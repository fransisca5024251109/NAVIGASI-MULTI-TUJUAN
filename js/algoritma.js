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
