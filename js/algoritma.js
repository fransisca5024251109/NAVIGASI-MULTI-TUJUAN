/*
 * algoritma.js
 * Berisi seluruh algoritma struktur data dan pencarian rute.
 * Aturan penting: tidak boleh ada kode tampilan (DOM/Leaflet) di dalam file ini.
 */

// 1. Menghitung jarak garis lurus di permukaan bumi (rumus Haversine) dalam satuan meter.
// Rumus ini memperhitungkan kelengkungan bumi menggunakan koordinat lintang (lat) dan bujur (lng).
function hitungJarakMeter(lat1, lng1, lat2, lng2) {
  // Jari-jari rata-rata bumi dalam meter
  const radiusBumi = 6371000;

  // Mengubah derajat ke radian karena fungsi sin/cos di JavaScript memakai satuan radian
  const konversiRadian = Math.PI / 180;
  const selisihLat = (lat2 - lat1) * konversiRadian;
  const selisihLng = (lng2 - lng1) * konversiRadian;

  const lat1Radian = lat1 * konversiRadian;
  const lat2Radian = lat2 * konversiRadian;

  // Bagian inti rumus Haversine untuk mencari nilai sudut pusat antara dua titik
  const a =
    Math.sin(selisihLat / 2) * Math.sin(selisihLat / 2) +
    Math.cos(lat1Radian) *
      Math.cos(lat2Radian) *
      Math.sin(selisihLng / 2) *
      Math.sin(selisihLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Mengembalikan jarak bulat dalam meter agar mudah dibaca pengguna
  return Math.round(radiusBumi * c);
}

// 2. Mengubah daftar lokasi dan daftar jalan menjadi struktur Graph berbentuk Adjacency List.
// Contoh hasil: { perpus: [{ ke: "rektorat", jarak: 150 }, ...], ... }
function buatGraph(daftarLokasiInput, daftarJalanInput) {
  const graph = {};
  const kamusLokasi = {};

  // Langkah 1: Siapkan wadah array kosong untuk setiap lokasi dan simpan kamus pencarian lokasi
  // agar kita bisa mengambil koordinat lat/lng dengan cepat lewat id.
  for (let i = 0; i < daftarLokasiInput.length; i++) {
    const lokasi = daftarLokasiInput[i];
    graph[lokasi.id] = [];
    kamusLokasi[lokasi.id] = lokasi;
  }

  // Langkah 2: Baca setiap pasangan jalan, hitung panjangnya, lalu masukkan ke dua arah
  // karena seluruh jalan kampus di aplikasi ini bisa dilewati bolak-balik.
  for (let i = 0; i < daftarJalanInput.length; i++) {
    const idA = daftarJalanInput[i][0];
    const idB = daftarJalanInput[i][1];

    const lokasiA = kamusLokasi[idA];
    const lokasiB = kamusLokasi[idB];

    // Lewati jika salah satu id jalan tidak terdaftar untuk menghindari error
    if (!lokasiA || !lokasiB) {
      continue;
    }

    const jarak = hitungJarakMeter(lokasiA.lat, lokasiA.lng, lokasiB.lat, lokasiB.lng);

    // Tambahkan tetangga dari A ke B, dan sebaliknya dari B ke A
    graph[idA].push({ ke: idB, jarak: jarak });
    graph[idB].push({ ke: idA, jarak: jarak });
  }

  return graph;
}

// 3. Breadth-First Search (BFS): menelusuri graph melebar lapis demi lapis dari titik awal.
// Menggunakan Queue (antrean FIFO) dengan array.shift(), dan mengembalikan urutan id yang dikunjungi.
function bfs(graph, idAwal) {
  // Jika titik awal tidak ada di graph, kembalikan array kosong
  if (!graph[idAwal]) {
    return [];
  }

  const antrean = [idAwal];
  const sudahDikunjungi = {};
  const urutanKunjungan = [];

  // Tandai titik awal sudah dikunjungi SEBELUM masuk loop agar tidak dimasukkan lagi ke antrean oleh tetangganya
  sudahDikunjungi[idAwal] = true;

  while (antrean.length > 0) {
    // Ambil elemen paling depan dari antrean (konsep FIFO: First In, First Out)
    const nodeSekarang = antrean.shift();
    urutanKunjungan.push(nodeSekarang);

    // Periksa semua tetangga yang terhubung langsung dengan node sekarang
    const daftarTetangga = graph[nodeSekarang];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      // Hanya masukkan ke antrean jika tetangga ini belum pernah dikunjungi sebelumnya
      if (!sudahDikunjungi[idTetangga]) {
        sudahDikunjungi[idTetangga] = true;
        antrean.push(idTetangga);
      }
    }
  }

  return urutanKunjungan;
}

// 4. Depth-First Search (DFS): menelusuri graph sedalam mungkin di satu cabang sebelum mundur (backtrack).
// Menggunakan REKURSI, dan mengembalikan urutan id node yang dikunjungi.
function dfs(graph, idAwal) {
  if (!graph[idAwal]) {
    return [];
  }

  const sudahDikunjungi = {};
  const urutanKunjungan = [];

  // Fungsi rekursif internal agar urutan dan catatan kunjungan tetap tersimpan rapi dalam satu panggilan dfs()
  function telusuri(idSekarang) {
    // Tandai dan catat node saat pertama kali dimasuki
    sudahDikunjungi[idSekarang] = true;
    urutanKunjungan.push(idSekarang);

    const daftarTetangga = graph[idSekarang];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      // Jika tetangga belum dikunjungi, langsung masuk lebih dalam ke cabang tersebut
      if (!sudahDikunjungi[idTetangga]) {
        telusuri(idTetangga);
      }
    }
  }

  // Mulai penelusuran rekursif dari titik awal
  telusuri(idAwal);

  return urutanKunjungan;
}

// 5. Mengecek apakah seluruh titik tujuan dapat dicapai dari titik awal.
// Memanfaatkan BFS karena BFS pasti mengunjungi semua node yang berada dalam satu komponen terhubung.
function semuaTerhubung(graph, idAwal, daftarIdTujuan) {
  // Jika belum ada tujuan yang dipilih, dianggap aman/terhubung
  if (!daftarIdTujuan || daftarIdTujuan.length === 0) {
    return true;
  }

  // Jalankan BFS dari titik awal untuk mendapatkan seluruh lokasi yang bisa dijangkau
  const hasilBfs = bfs(graph, idAwal);

  // Simpan hasil BFS ke dalam objek kamus agar pengecekan tiap tujuan cepat dan jelas
  const bisaDicapai = {};
  for (let i = 0; i < hasilBfs.length; i++) {
    bisaDicapai[hasilBfs[i]] = true;
  }

  // Periksa satu per satu apakah semua tujuan ada di dalam daftar yang bisa dicapai
  for (let i = 0; i < daftarIdTujuan.length; i++) {
    const idTujuan = daftarIdTujuan[i];
    if (!bisaDicapai[idTujuan]) {
      return false;
    }
  }

  return true;
}

// 6. Algoritma Dijkstra (versi sederhana tanpa heap/priority queue):
// Mencari jalur terpendek (total bobot meter paling kecil) dari node "asal" ke "tujuan".
// Mengembalikan objek { jarak, jalur }.
function dijkstra(graph, asal, tujuan) {
  // Validasi awal: pastikan asal dan tujuan benar-benar ada di dalam graph
  if (!graph[asal] || !graph[tujuan]) {
    return { jarak: Infinity, jalur: [] };
  }

  const daftarSemuaNode = Object.keys(graph);
  const jarakTerpendek = {};
  const nodeSebelumnya = {};
  const sudahDiproses = {};

  // Langkah 1: Siapkan kondisi awal semua node.
  // Jarak ke semua node dianggap tak hingga (Infinity), kecuali titik asal yang berjarak 0.
  for (let i = 0; i < daftarSemuaNode.length; i++) {
    const namaNode = daftarSemuaNode[i];
    jarakTerpendek[namaNode] = Infinity;
    nodeSebelumnya[namaNode] = null;
    sudahDiproses[namaNode] = false;
  }
  jarakTerpendek[asal] = 0;

  // Langkah 2: Loop utama memproses satu per satu node terdekat yang belum selesai
  while (true) {
    // Cari node yang belum diproses dengan jarakTerpendek paling kecil memakai loop biasa
    let nodeTerdekat = null;
    let jarakMinimum = Infinity;

    for (let i = 0; i < daftarSemuaNode.length; i++) {
      const namaNode = daftarSemuaNode[i];
      if (!sudahDiproses[namaNode] && jarakTerpendek[namaNode] < jarakMinimum) {
        jarakMinimum = jarakTerpendek[namaNode];
        nodeTerdekat = namaNode;
      }
    }

    // Jika tidak ada lagi node yang bisa dijangkau, hentikan pencarian
    if (nodeTerdekat === null) {
      break;
    }

    // Jika node tujuan terpilih sebagai yang terdekat, jarak terpendek ke tujuan sudah pasti final
    if (nodeTerdekat === tujuan) {
      break;
    }

    // Tandai node ini selesai diproses agar tidak dipilih lagi pada putaran berikutnya
    sudahDiproses[nodeTerdekat] = true;

    // Langkah 3 (Relaksasi): Cek semua tetangga nodeTerdekat.
    // Jika lewat nodeTerdekat menghasilkan total jarak lebih kecil, perbarui catatannya.
    const daftarTetangga = graph[nodeTerdekat];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const tetangga = daftarTetangga[i];
      const idTetangga = tetangga.ke;

      if (sudahDiproses[idTetangga]) {
        continue;
      }

      const jarakBaru = jarakTerpendek[nodeTerdekat] + tetangga.jarak;
      if (jarakBaru < jarakTerpendek[idTetangga]) {
        jarakTerpendek[idTetangga] = jarakBaru;
        nodeSebelumnya[idTetangga] = nodeTerdekat;
      }
    }
  }

  // Jika jarak tujuan tetap Infinity, artinya tidak ada jalan dari asal ke tujuan
  if (jarakTerpendek[tujuan] === Infinity) {
    return { jarak: Infinity, jalur: [] };
  }

  // Langkah 4: Susun jalur secara mundur dari tujuan ke asal lewat catatan nodeSebelumnya
  const jalurTerbalik = [];
  let nodeSekarang = tujuan;
  while (nodeSekarang !== null) {
    jalurTerbalik.push(nodeSekarang);
    nodeSekarang = nodeSebelumnya[nodeSekarang];
  }

  // Balikkan urutan array agar menjadi jalur maju: asal -> ... -> tujuan
  const jalur = [];
  for (let i = jalurTerbalik.length - 1; i >= 0; i--) {
    jalur.push(jalurTerbalik[i]);
  }

  return {
    jarak: jarakTerpendek[tujuan],
    jalur: jalur
  };
}

// 8. Menghitung rute multi-tujuan sesuai urutan input pengguna.
// Setiap ruas perjalanan dari satu titik ke titik berikutnya dicari jalur terpendeknya memakai Dijkstra.
// Mengembalikan format: { urutan: [...], ruas: [{ dari, ke, jarak, jalur }, ...], total }
function ruteSesuaiUrutan(graph, idAwal, daftarIdTujuan) {
  if (!idAwal || !daftarIdTujuan || daftarIdTujuan.length === 0) {
    return null;
  }

  // Pastikan seluruh tujuan bisa dicapai dari titik awal memakai BFS (semuaTerhubung)
  if (!semuaTerhubung(graph, idAwal, daftarIdTujuan)) {
    return null;
  }

  // Gabungkan titik awal dan seluruh daftar tujuan menjadi urutan perjalanan lengkap
  const urutan = [idAwal];
  for (let i = 0; i < daftarIdTujuan.length; i++) {
    urutan.push(daftarIdTujuan[i]);
  }

  const ruas = [];
  let total = 0;

  // Hitung jalur terpendek untuk tiap pasangan titik yang bersebelahan: [0->1], [1->2], dst.
  for (let i = 0; i < urutan.length - 1; i++) {
    const dari = urutan[i];
    const ke = urutan[i + 1];

    const hasilDijkstra = dijkstra(graph, dari, ke);
    if (hasilDijkstra.jarak === Infinity) {
      return null;
    }

    ruas.push({
      dari: dari,
      ke: ke,
      jarak: hasilDijkstra.jarak,
      jalur: hasilDijkstra.jalur
    });

    total = total + hasilDijkstra.jarak;
  }

  return {
    urutan: urutan,
    ruas: ruas,
    total: total
  };
}

// 7. Membangun struktur Tree (pohon) berdasarkan urutan penelusuran BFS dari titik awal.
// Setiap node di pohon memiliki: id, induk (null untuk akar), dan daftar anak ([]).
function buatPohon(graph, idAwal) {
  if (!graph[idAwal]) {
    return null;
  }

  // Node paling atas disebut akar (root) dan tidak memiliki induk
  const akar = {
    id: idAwal,
    induk: null,
    anak: []
  };

  // Gunakan Queue (array + shift) seperti BFS agar cabang pohon terbentuk lapis demi lapis
  const antrean = [akar];
  const sudahDikunjungi = {};
  sudahDikunjungi[idAwal] = true;

  while (antrean.length > 0) {
    const nodeSekarang = antrean.shift();
    const daftarTetangga = graph[nodeSekarang.id];

    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      // Hanya buat cabang anak ke tetangga yang belum pernah masuk ke pohon
      // agar tidak terbentuk siklus (tree tidak boleh punya siklus)
      if (!sudahDikunjungi[idTetangga]) {
        sudahDikunjungi[idTetangga] = true;

        const nodeAnak = {
          id: idTetangga,
          induk: nodeSekarang.id,
          anak: []
        };

        nodeSekarang.anak.push(nodeAnak);
        antrean.push(nodeAnak);
      }
    }
  }

  return akar;
}

// 9. Menghitung rute multi-tujuan dengan strategi Greedy (Nearest Neighbor).
// Urutan input pengguna diabaikan: dari posisi sekarang selalu memilih tujuan
// yang BELUM dikunjungi dengan jarak LEWAT JALAN (hasil Dijkstra) paling dekat.
// Mengembalikan format yang sama dengan ruteSesuaiUrutan: { urutan, ruas, total }.
function ruteGreedy(graph, idAwal, daftarIdTujuan) {
  if (!idAwal || !daftarIdTujuan || daftarIdTujuan.length === 0) {
    return null;
  }

  // Pastikan seluruh tujuan dapat dicapai dari titik awal memakai BFS
  if (!semuaTerhubung(graph, idAwal, daftarIdTujuan)) {
    return null;
  }

  // Salin daftar tujuan ke array baru agar daftar input asli milik pengguna tidak ikut berubah
  const belumDikunjungi = [];
  for (let i = 0; i < daftarIdTujuan.length; i++) {
    belumDikunjungi.push(daftarIdTujuan[i]);
  }

  let posisiSekarang = idAwal;
  const urutan = [idAwal];
  const ruas = [];
  let total = 0;

  // Ulangi terus selama masih ada tujuan yang belum dikunjungi
  while (belumDikunjungi.length > 0) {
    let indeksTerbaik = -1;
    let hasilTerbaik = null;
    let jarakTerpendek = Infinity;

    // Bandingkan jarak lewat jalan (Dijkstra) dari posisiSekarang ke semua tujuan yang tersisa
    for (let i = 0; i < belumDikunjungi.length; i++) {
      const calonTujuan = belumDikunjungi[i];
      const hasilCalon = dijkstra(graph, posisiSekarang, calonTujuan);

      if (hasilCalon.jarak < jarakTerpendek) {
        jarakTerpendek = hasilCalon.jarak;
        hasilTerbaik = hasilCalon;
        indeksTerbaik = i;
      }
    }

    if (indeksTerbaik === -1 || hasilTerbaik === null) {
      return null;
    }

    // Ambil tujuan terdekat, hapus dari daftar belumDikunjungi, lalu catat sebagai langkah berikutnya
    const tujuanTerpilih = belumDikunjungi[indeksTerbaik];
    belumDikunjungi.splice(indeksTerbaik, 1);

    urutan.push(tujuanTerpilih);
    ruas.push({
      dari: posisiSekarang,
      ke: tujuanTerpilih,
      jarak: hasilTerbaik.jarak,
      jalur: hasilTerbaik.jalur
    });

    total = total + hasilTerbaik.jarak;
    // Pindahkan posisiSekarang ke tujuan yang baru saja dikunjungi
    posisiSekarang = tujuanTerpilih;
  }

  return {
    urutan: urutan,
    ruas: ruas,
    total: total
  };
}
