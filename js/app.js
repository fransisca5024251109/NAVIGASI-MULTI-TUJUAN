/*
 * app.js
 * Mengatur tampilan peta Leaflet, marker, jalan, interaksi pengguna, dan gambar rute.
 */

// 1. Membuat objek peta Leaflet pada elemen #peta berpusat di ITS Sukolilo
const peta = L.map("peta").setView([PUSAT_PETA.lat, PUSAT_PETA.lng], PUSAT_PETA.zoom);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(peta);

// Bangun adjacency list graph kampus menggunakan fungsi di algoritma.js
const graphKampus = buatGraph(daftarLokasi, daftarJalan);

// Palet warna berbeda untuk setiap ruas rute agar mudah dibedakan di peta dan panel
const WARNA_RUAS = [
  "#e11d48",
  "#2563eb",
  "#d97706",
  "#7c3aed",
  "#059669",
  "#db2777",
  "#0891b2",
  "#ea580c"
];

// Menyimpan pilihan pengguna, layer garis rute aktif, urutan angka marker, dan status Mode Belajar
let titikAwal = null;
let daftarTujuan = [];
let urutanTujuanAktif = null;
const kamusMarker = {};
let layerRutePeta = [];
let statusBelajar = {};
let timerAnimasiBelajar = null;
let markerKendaraan = null;
let timerKendaraan = null;
let ruteAktifTerakhir = null;

// Mencari objek lokasi dari daftarLokasi berdasarkan id
function cariLokasiDenganId(idDicari) {
  for (let i = 0; i < daftarLokasi.length; i++) {
    if (daftarLokasi[i].id === idDicari) {
      return daftarLokasi[i];
    }
  }
  return null;
}

// Mengembalikan indeks lokasi di suatu array id, atau -1 jika belum ada
function cariIndeksDiArray(arrayId, idLokasi) {
  for (let i = 0; i < arrayId.length; i++) {
    if (arrayId[i] === idLokasi) {
      return i;
    }
  }
  return -1;
}

// Menggambar semua ruas jalan sebagai garis abu-abu putus-putus di bawah marker
function gambarSemuaJalan() {
  for (let i = 0; i < daftarJalan.length; i++) {
    const idAsal = daftarJalan[i][0];
    const idTujuan = daftarJalan[i][1];

    const lokasiAsal = cariLokasiDenganId(idAsal);
    const lokasiTujuan = cariLokasiDenganId(idTujuan);

    if (lokasiAsal !== null && lokasiTujuan !== null) {
      const titikGaris = [
        [lokasiAsal.lat, lokasiAsal.lng],
        [lokasiTujuan.lat, lokasiTujuan.lng]
      ];

      L.polyline(titikGaris, {
        color: "#8b633c",
        weight: 3.5,
        dashArray: "6, 6",
        opacity: 0.9
      }).addTo(peta);
    }
  }
}

// Membuat ikon marker sesuai status lokasi: belajar (ungu), awal (hijau S), tujuan (oranye), atau biasa (biru)
function buatIkonMarker(idLokasi) {
  if (statusBelajar[idLokasi] !== undefined) {
    return L.divIcon({
      className: "",
      html: '<div class="marker-belajar">' + statusBelajar[idLokasi] + "</div>",
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
  }

  if (idLokasi === titikAwal) {
    return L.divIcon({
      className: "",
      html: '<div class="marker-awal">S</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  // Jika rute sudah dihitung, gunakan angka urutan kunjungan sebenarnya; jika belum, gunakan urutan input
  const sumberUrutan = urutanTujuanAktif !== null ? urutanTujuanAktif : daftarTujuan;
  const indeksTujuan = cariIndeksDiArray(sumberUrutan, idLokasi);

  if (indeksTujuan !== -1) {
    const nomorUrut = indeksTujuan + 1;
    return L.divIcon({
      className: "",
      html: '<div class="marker-tujuan">' + nomorUrut + "</div>",
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
  }

  return L.divIcon({
    className: "",
    html: '<div class="marker-lokasi"></div>',
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
}

// Memperbarui warna, label, dan urutan tumpukan (z-index) seluruh marker di peta
function perbaruiSemuaMarker() {
  for (let i = 0; i < daftarLokasi.length; i++) {
    const idLokasi = daftarLokasi[i].id;
    const marker = kamusMarker[idLokasi];
    if (marker) {
      marker.setIcon(buatIkonMarker(idLokasi));

      // Marker penting (awal, belajar, tujuan) ditaruh lebih di depan agar tidak tertindih marker biasa
      if (idLokasi === titikAwal) {
        marker.setZIndexOffset(1000);
      } else if (statusBelajar[idLokasi] !== undefined) {
        marker.setZIndexOffset(950);
      } else {
        const sumberUrutan = urutanTujuanAktif !== null ? urutanTujuanAktif : daftarTujuan;
        if (cariIndeksDiArray(sumberUrutan, idLokasi) !== -1) {
          marker.setZIndexOffset(900);
        } else {
          marker.setZIndexOffset(0);
        }
      }
    }
  }
}

// Menggambar 15 marker lokasi di peta dan memasang event klik pada masing-masing marker
function gambarSemuaMarker() {
  for (let i = 0; i < daftarLokasi.length; i++) {
    const lokasi = daftarLokasi[i];

    const marker = L.marker([lokasi.lat, lokasi.lng], {
      icon: buatIkonMarker(lokasi.id)
    }).addTo(peta);

    marker.bindTooltip(lokasi.nama, {
      direction: "top",
      offset: [0, -10]
    });

    marker.on("click", function () {
      tanganiKlikMarker(lokasi.id);
    });

    kamusMarker[lokasi.id] = marker;
  }
}

// Menghentikan animasi Mode Belajar yang berjalan dan membersihkan marker ungu
function bersihkanModeBelajar(sembunyikanWadah) {
  if (timerAnimasiBelajar !== null) {
    clearInterval(timerAnimasiBelajar);
    timerAnimasiBelajar = null;
  }

  statusBelajar = {};
  perbaruiSemuaMarker();

  document.getElementById("pesan-belajar").classList.add("tersembunyi");
  if (sembunyikanWadah) {
    document.getElementById("wadah-hasil-belajar").classList.add("tersembunyi");
  }
}

// Menghentikan animasi kendaraan yang sedang berjalan dan menghapus ikonnya dari peta
function hentikanAnimasiKendaraan() {
  if (timerKendaraan !== null) {
    clearInterval(timerKendaraan);
    timerKendaraan = null;
  }

  if (markerKendaraan !== null) {
    peta.removeLayer(markerKendaraan);
    markerKendaraan = null;
  }
}

// Menghapus garis rute yang sebelumnya digambar dan menyembunyikan kartu hasil
function bersihkanHasilRute() {
  bersihkanModeBelajar(true);
  hentikanAnimasiKendaraan();
  ruteAktifTerakhir = null;

  for (let i = 0; i < layerRutePeta.length; i++) {
    peta.removeLayer(layerRutePeta[i]);
  }
  layerRutePeta = [];
  urutanTujuanAktif = null;

  document.getElementById("kartu-hasil").classList.add("tersembunyi");
  sembunyikanPeringatan();
}

function tampilkanPeringatan(teks) {
  const elemenPeringatan = document.getElementById("pesan-peringatan");
  elemenPeringatan.textContent = teks;
  elemenPeringatan.classList.remove("tersembunyi");
}

function sembunyikanPeringatan() {
  const elemenPeringatan = document.getElementById("pesan-peringatan");
  elemenPeringatan.textContent = "";
  elemenPeringatan.classList.add("tersembunyi");
}

// Logika interaksi klik marker: klik pertama = titik awal, berikutnya = tambah/batal tujuan
function tanganiKlikMarker(idLokasi) {
  // Setiap kali pengguna mengubah pilihan titik, hapus rute lama agar panel tidak menipu
  bersihkanHasilRute();

  if (titikAwal === null) {
    titikAwal = idLokasi;
    perbaruiSemuaMarker();
    perbaruiPanelPilihan();
    return;
  }

  if (idLokasi === titikAwal) {
    return;
  }

  const indeksTujuan = cariIndeksDiArray(daftarTujuan, idLokasi);
  if (indeksTujuan !== -1) {
    daftarTujuan.splice(indeksTujuan, 1);
  } else {
    daftarTujuan.push(idLokasi);
  }

  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

function hapusTujuan(indeks) {
  bersihkanHasilRute();
  daftarTujuan.splice(indeks, 1);
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

function hapusTitikAwal() {
  bersihkanHasilRute();
  titikAwal = null;
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

function resetPilihan() {
  bersihkanHasilRute();
  titikAwal = null;
  daftarTujuan = [];
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();

  // Kembalikan pandangan kamera ke pusat kampus ITS saat di-reset
  peta.setView([PUSAT_PETA.lat, PUSAT_PETA.lng], PUSAT_PETA.zoom);
}

// Menggambar ulang isi kartu "1. Pilih titik di peta" di panel kiri
function perbaruiPanelPilihan() {
  const wadahAwal = document.getElementById("tampilan-titik-awal");
  const wadahTujuan = document.getElementById("daftar-tujuan-panel");

  wadahAwal.innerHTML = "";
  if (titikAwal === null) {
    wadahAwal.className = "kotak-kosong";
    wadahAwal.textContent = "Belum dipilih — klik satu titik di peta";
  } else {
    const lokasiAwal = cariLokasiDenganId(titikAwal);
    wadahAwal.className = "";

    const barisAwal = document.createElement("div");
    barisAwal.className = "item-lokasi";

    const infoAwal = document.createElement("div");
    infoAwal.className = "info-item-lokasi";

    const lencanaS = document.createElement("span");
    lencanaS.className = "lencana-bulat lencana-awal";
    lencanaS.textContent = "S";

    const namaAwal = document.createElement("span");
    namaAwal.className = "nama-item-lokasi";
    namaAwal.textContent = lokasiAwal.nama;

    const tombolHapusAwal = document.createElement("button");
    tombolHapusAwal.className = "tombol-hapus";
    tombolHapusAwal.type = "button";
    tombolHapusAwal.title = "Hapus titik awal";
    tombolHapusAwal.textContent = "×";
    tombolHapusAwal.addEventListener("click", hapusTitikAwal);

    infoAwal.appendChild(lencanaS);
    infoAwal.appendChild(namaAwal);
    barisAwal.appendChild(infoAwal);
    barisAwal.appendChild(tombolHapusAwal);
    wadahAwal.appendChild(barisAwal);
  }

  wadahTujuan.innerHTML = "";
  if (daftarTujuan.length === 0) {
    const itemKosong = document.createElement("li");
    itemKosong.className = "kotak-kosong";
    itemKosong.textContent = "Belum ada tujuan dipilih";
    wadahTujuan.appendChild(itemKosong);
    return;
  }

  for (let i = 0; i < daftarTujuan.length; i++) {
    const idTujuan = daftarTujuan[i];
    const lokasiTujuan = cariLokasiDenganId(idTujuan);

    const itemLi = document.createElement("li");
    itemLi.className = "item-lokasi";

    const infoTujuan = document.createElement("div");
    infoTujuan.className = "info-item-lokasi";

    const lencanaNomor = document.createElement("span");
    lencanaNomor.className = "lencana-bulat lencana-tujuan";
    lencanaNomor.textContent = String(i + 1);

    const namaTujuan = document.createElement("span");
    namaTujuan.className = "nama-item-lokasi";
    namaTujuan.textContent = lokasiTujuan.nama;

    const tombolHapusItem = document.createElement("button");
    tombolHapusItem.className = "tombol-hapus";
    tombolHapusItem.type = "button";
    tombolHapusItem.title = "Hapus tujuan ini";
    tombolHapusItem.textContent = "×";

    const indeksSaatIni = i;
    tombolHapusItem.addEventListener("click", function () {
      hapusTujuan(indeksSaatIni);
    });

    infoTujuan.appendChild(lencanaNomor);
    infoTujuan.appendChild(namaTujuan);
    itemLi.appendChild(infoTujuan);
    itemLi.appendChild(tombolHapusItem);
    wadahTujuan.appendChild(itemLi);
  }
}

// Mengubah daftar id node menjadi daftar koordinat [lat, lng] untuk Leaflet polyline
function ubahJalurKeKoordinat(daftarIdJalur) {
  const daftarKoordinat = [];
  for (let i = 0; i < daftarIdJalur.length; i++) {
    const lokasi = cariLokasiDenganId(daftarIdJalur[i]);
    if (lokasi !== null) {
      daftarKoordinat.push([lokasi.lat, lokasi.lng]);
    }
  }
  return daftarKoordinat;
}

// Menggambar semua ruas rute di peta: garis putih dulu baru garis berwarna.
// Ruas lebih awal dibuat lebih tebal agar tetap terlihat jika dua ruas melewati jalan yang sama.
function gambarRuteDiPeta(hasilRute) {
  const jumlahRuas = hasilRute.ruas.length;
  const semuaKoordinatRute = [];

  // Siapkan data koordinat, warna, dan ketebalan untuk setiap ruas
  const daftarGambar = [];
  for (let i = 0; i < jumlahRuas; i++) {
    const koordinatRuas = ubahJalurKeKoordinat(hasilRute.ruas[i].jalur);
    const warnaRuas = WARNA_RUAS[i % WARNA_RUAS.length];

    // Ruas awal (i kecil) mendapat ketebalan paling besar, mengecil bertahap pada ruas berikutnya
    const tebalWarna = 4 + (jumlahRuas - 1 - i) * 3;
    const tebalPutih = tebalWarna + 4;

    daftarGambar.push({
      koordinat: koordinatRuas,
      warna: warnaRuas,
      tebalWarna: tebalWarna,
      tebalPutih: tebalPutih
    });

    for (let j = 0; j < koordinatRuas.length; j++) {
      semuaKoordinatRute.push(koordinatRuas[j]);
    }
  }

  // Tahap 1: Gambar semua garis putih terlebih dahulu sebagai alas kontras
  for (let i = 0; i < daftarGambar.length; i++) {
    const garisPutih = L.polyline(daftarGambar[i].koordinat, {
      color: "#ffffff",
      weight: daftarGambar[i].tebalPutih,
      opacity: 0.95
    }).addTo(peta);
    layerRutePeta.push(garisPutih);
  }

  // Tahap 2: Gambar semua garis berwarna di atas alas putih agar tidak saling tertutup garis putih
  for (let i = 0; i < daftarGambar.length; i++) {
    const garisWarna = L.polyline(daftarGambar[i].koordinat, {
      color: daftarGambar[i].warna,
      weight: daftarGambar[i].tebalWarna,
      opacity: 0.95
    }).addTo(peta);
    layerRutePeta.push(garisWarna);
  }

  // Zoom kamera peta otomatis agar seluruh rute terlihat pas di layar
  if (semuaKoordinatRute.length > 0) {
    peta.fitBounds(semuaKoordinatRute, { padding: [45, 45] });
  }
}

// Menampilkan chip urutan kunjungan, rincian tiap ruas, dan total jarak pada kartu hasil
function tampilkanKartuHasil(hasilRute) {
  const kartuHasil = document.getElementById("kartu-hasil");
  const wadahChip = document.getElementById("wadah-chip-urutan");
  const wadahRuas = document.getElementById("wadah-daftar-ruas");
  const angkaTotal = document.getElementById("angka-total-jarak");

  // 1. Isi chip urutan kunjungan: [S Awal] -> [1 Tujuan1] -> ...
  wadahChip.innerHTML = "";
  for (let i = 0; i < hasilRute.urutan.length; i++) {
    const lokasi = cariLokasiDenganId(hasilRute.urutan[i]);

    const chip = document.createElement("span");
    chip.className = "chip-lokasi";

    const lencana = document.createElement("span");
    if (i === 0) {
      lencana.className = "chip-lencana lencana-awal";
      lencana.textContent = "S";
    } else {
      lencana.className = "chip-lencana lencana-tujuan";
      lencana.textContent = String(i);
    }

    const teksNama = document.createElement("span");
    teksNama.textContent = lokasi.nama;

    chip.appendChild(lencana);
    chip.appendChild(teksNama);
    wadahChip.appendChild(chip);

    if (i < hasilRute.urutan.length - 1) {
      const panah = document.createElement("span");
      panah.className = "chip-panah";
      panah.textContent = "→";
      wadahChip.appendChild(panah);
    }
  }

  // 2. Isi rincian tiap ruas dengan strip warna yang sama persis seperti garis di peta
  wadahRuas.innerHTML = "";
  for (let i = 0; i < hasilRute.ruas.length; i++) {
    const ruas = hasilRute.ruas[i];
    const warnaRuas = WARNA_RUAS[i % WARNA_RUAS.length];

    const lokasiDari = cariLokasiDenganId(ruas.dari);
    const lokasiKe = cariLokasiDenganId(ruas.ke);

    // Ubah daftar id node yang dilewati menjadi nama lokasi agar mudah dibaca pengguna
    const daftarNamaJalur = [];
    for (let j = 0; j < ruas.jalur.length; j++) {
      const nodeLokasi = cariLokasiDenganId(ruas.jalur[j]);
      daftarNamaJalur.push(nodeLokasi.nama);
    }

    const kartuRuas = document.createElement("div");
    kartuRuas.className = "kartu-ruas";

    const stripWarna = document.createElement("div");
    stripWarna.className = "strip-warna-ruas";
    stripWarna.style.backgroundColor = warnaRuas;

    const isiRuas = document.createElement("div");
    isiRuas.className = "isi-kartu-ruas";

    const barisAtas = document.createElement("div");
    barisAtas.className = "baris-atas-ruas";

    const judulRuas = document.createElement("span");
    judulRuas.className = "judul-ruas";
    judulRuas.textContent = lokasiDari.nama + " → " + lokasiKe.nama;

    const jarakRuas = document.createElement("span");
    jarakRuas.className = "jarak-ruas";
    jarakRuas.textContent = ruas.jarak.toLocaleString("id-ID") + " m";

    const teksJalur = document.createElement("div");
    teksJalur.className = "jalur-ruas";
    teksJalur.textContent = "Lewat: " + daftarNamaJalur.join(" → ");

    barisAtas.appendChild(judulRuas);
    barisAtas.appendChild(jarakRuas);
    isiRuas.appendChild(barisAtas);
    isiRuas.appendChild(teksJalur);

    kartuRuas.appendChild(stripWarna);
    kartuRuas.appendChild(isiRuas);
    wadahRuas.appendChild(kartuRuas);
  }

  // 3. Tampilkan total jarak di kotak gelap (dengan pemisah ribuan agar mudah dibaca)
  angkaTotal.textContent = hasilRute.total.toLocaleString("id-ID") + " m";
  kartuHasil.classList.remove("tersembunyi");
}

// Membaca mode yang sedang dipilih pada tombol radio ("urutan" atau "greedy")
function ambilModeTerpilih() {
  const daftarRadio = document.getElementsByName("mode-rute");
  for (let i = 0; i < daftarRadio.length; i++) {
    if (daftarRadio[i].checked) {
      return daftarRadio[i].value;
    }
  }
  return "urutan";
}

// Memperbarui border aktif pada kartu pilihan mode
function perbaruiTampilanKartuMode() {
  const modeAktif = ambilModeTerpilih();
  const kartuUrutan = document.getElementById("kartu-mode-urutan");
  const kartuGreedy = document.getElementById("kartu-mode-greedy");

  if (modeAktif === "urutan") {
    kartuUrutan.classList.add("aktif");
    kartuGreedy.classList.remove("aktif");
  } else {
    kartuUrutan.classList.remove("aktif");
    kartuGreedy.classList.add("aktif");
  }
}

// Membuat satu kalimat perbandingan antara total jarak mode aktif dengan mode lainnya
function buatKalimatPerbandingan(modeAktif, totalAktif, totalPembanding) {
  const selisih = Math.abs(totalAktif - totalPembanding);

  if (selisih === 0) {
    return "Total jarak mode Sesuai Urutan dan Otomatis (Greedy) sama persis (" + totalAktif + " m).";
  }

  if (modeAktif === "urutan") {
    if (totalPembanding < totalAktif) {
      return "Jika memakai Otomatis (Greedy), rute lebih pendek " + selisih + " m (total " + totalPembanding + " m).";
    }
    return "Mode Sesuai Urutan justru lebih pendek " + selisih + " m dibanding Otomatis (Greedy) yang totalnya " + totalPembanding + " m.";
  }

  // Jika mode aktif adalah "greedy"
  if (totalAktif < totalPembanding) {
    return "Lebih pendek " + selisih + " m dibanding mode Sesuai Urutan (total " + totalPembanding + " m).";
  }
  return "Mode Sesuai Urutan lebih pendek " + selisih + " m (total " + totalPembanding + " m) — contoh bahwa Greedy tidak selalu paling singkat.";
}

// Dipanggil saat pengguna menekan tombol "Hitung Rute"
function jalankanHitungRute() {
  bersihkanHasilRute();

  if (titikAwal === null) {
    tampilkanPeringatan("Pilih titik awal (S) di peta terlebih dahulu.");
    return;
  }

  if (daftarTujuan.length === 0) {
    tampilkanPeringatan("Pilih minimal satu titik tujuan di peta.");
    return;
  }

  const modeAktif = ambilModeTerpilih();
  const hasilUrutan = ruteSesuaiUrutan(graphKampus, titikAwal, daftarTujuan);
  const hasilGreedy = ruteGreedy(graphKampus, titikAwal, daftarTujuan);

  if (hasilUrutan === null || hasilGreedy === null) {
    tampilkanPeringatan("Sebagian tujuan tidak dapat dijangkau dari titik awal.");
    return;
  }

  const hasilDipilih = modeAktif === "greedy" ? hasilGreedy : hasilUrutan;
  const hasilLainnya = modeAktif === "greedy" ? hasilUrutan : hasilGreedy;

  // Simpan urutan kunjungan tujuan (tanpa titik awal di indeks 0) agar angka marker sesuai urutan sebenarnya
  urutanTujuanAktif = [];
  for (let i = 1; i < hasilDipilih.urutan.length; i++) {
    urutanTujuanAktif.push(hasilDipilih.urutan[i]);
  }

  perbaruiSemuaMarker();
  gambarRuteDiPeta(hasilDipilih);
  tampilkanKartuHasil(hasilDipilih);

  const elemenPerbandingan = document.getElementById("kalimat-perbandingan");
  elemenPerbandingan.textContent = buatKalimatPerbandingan(
    modeAktif,
    hasilDipilih.total,
    hasilLainnya.total
  );

  // Simpan rute aktif lalu mulai animasi kendaraan di sepanjang rute
  ruteAktifTerakhir = hasilDipilih;
  jalankanAnimasiKendaraan(hasilDipilih);
}

// Menggabungkan koordinat seluruh ruas perjalanan menjadi satu daftar berurutan tanpa titik kembar di persambungan
function kumpulkanKoordinatPerjalanan(hasilRute) {
  const daftarTitik = [];

  for (let i = 0; i < hasilRute.ruas.length; i++) {
    const jalurRuas = hasilRute.ruas[i].jalur;
    for (let j = 0; j < jalurRuas.length; j++) {
      // Lewati node pertama pada ruas kedua dst. karena sama dengan node terakhir ruas sebelumnya
      if (i > 0 && j === 0) {
        continue;
      }
      const lokasi = cariLokasiDenganId(jalurRuas[j]);
      if (lokasi !== null) {
        daftarTitik.push([lokasi.lat, lokasi.lng]);
      }
    }
  }

  return daftarTitik;
}

// Menggerakkan ikon kendaraan secara halus di sepanjang rute menggunakan interpolasi linear
function jalankanAnimasiKendaraan(hasilRute) {
  hentikanAnimasiKendaraan();

  if (!hasilRute) {
    return;
  }

  const daftarTitik = kumpulkanKoordinatPerjalanan(hasilRute);
  if (daftarTitik.length < 2) {
    return;
  }

  const svgStickmanBotak =
    '<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">' +
    '<circle cx="16" cy="7.5" r="4.8" fill="#fde68a" stroke="#3f3526" stroke-width="1.8"/>' +
    '<path d="M13.8 5.2 Q15.3 4.2 17 4.9" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>' +
    '<circle cx="14.5" cy="7.8" r="0.7" fill="#3f3526"/>' +
    '<circle cx="17.5" cy="7.8" r="0.7" fill="#3f3526"/>' +
    '<line x1="16" y1="12.3" x2="16" y2="21.5" stroke="#3f3526" stroke-width="2" stroke-linecap="round"/>' +
    '<line x1="16" y1="15" x2="10.5" y2="18.5" stroke="#3f3526" stroke-width="1.9" stroke-linecap="round"/>' +
    '<line x1="16" y1="15" x2="21.5" y2="17.5" stroke="#3f3526" stroke-width="1.9" stroke-linecap="round"/>' +
    '<line x1="16" y1="21.5" x2="11.5" y2="28.5" stroke="#3f3526" stroke-width="2" stroke-linecap="round"/>' +
    '<line x1="16" y1="21.5" x2="20.5" y2="28.5" stroke="#3f3526" stroke-width="2" stroke-linecap="round"/>' +
    "</svg>";

  const ikonKendaraan = L.divIcon({
    className: "",
    html: '<div class="marker-kendaraan" title="Stickman Kepala Botak">' + svgStickmanBotak + "</div>",
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });

  markerKendaraan = L.marker(daftarTitik[0], {
    icon: ikonKendaraan,
    zIndexOffset: 1200,
    interactive: false
  }).addTo(peta);

  let indeksSegmen = 0;
  let langkahSekarang = 0;

  // Hitung jumlah langkah animasi berdasarkan panjang segmen agar laju kendaraan terasa stabil
  function hitungTotalLangkah(titikA, titikB) {
    const jarakMeter = hitungJarakMeter(titikA[0], titikA[1], titikB[0], titikB[1]);
    return Math.max(12, Math.round(jarakMeter / 10));
  }

  let totalLangkahSegmen = hitungTotalLangkah(daftarTitik[0], daftarTitik[1]);

  timerKendaraan = setInterval(function () {
    if (indeksSegmen >= daftarTitik.length - 1) {
      clearInterval(timerKendaraan);
      timerKendaraan = null;
      return;
    }

    const titikA = daftarTitik[indeksSegmen];
    const titikB = daftarTitik[indeksSegmen + 1];

    // Rasio kemajuan dari 0 (di titikA) hingga 1 (di titikB)
    const rasio = langkahSekarang / totalLangkahSegmen;
    const latBaru = titikA[0] + (titikB[0] - titikA[0]) * rasio;
    const lngBaru = titikA[1] + (titikB[1] - titikA[1]) * rasio;

    markerKendaraan.setLatLng([latBaru, lngBaru]);
    langkahSekarang = langkahSekarang + 1;

    if (langkahSekarang > totalLangkahSegmen) {
      indeksSegmen = indeksSegmen + 1;
      langkahSekarang = 0;

      if (indeksSegmen < daftarTitik.length - 1) {
        totalLangkahSegmen = hitungTotalLangkah(
          daftarTitik[indeksSegmen],
          daftarTitik[indeksSegmen + 1]
        );
      } else {
        clearInterval(timerKendaraan);
        timerKendaraan = null;
      }
    }
  }, 35);
}

// Hubungkan tombol putar ulang animasi kendaraan di Kartu 3
document.getElementById("tombol-putar-kendaraan").addEventListener("click", function () {
  jalankanAnimasiKendaraan(ruteAktifTerakhir);
});

// Hubungkan perubahan radio mode agar border kartu langsung pindah dan hasil ikut menyesuaikan jika sedang tampil
const daftarRadioMode = document.getElementsByName("mode-rute");
for (let i = 0; i < daftarRadioMode.length; i++) {
  daftarRadioMode[i].addEventListener("change", function () {
    perbaruiTampilanKartuMode();
    const kartuHasilTersembunyi = document.getElementById("kartu-hasil").classList.contains("tersembunyi");
    if (!kartuHasilTersembunyi) {
      jalankanHitungRute();
    }
  });
}

// Hubungkan tombol Hitung Rute dan Reset di panel
document.getElementById("tombol-hitung").addEventListener("click", jalankanHitungRute);
document.getElementById("tombol-reset").addEventListener("click", resetPilihan);

// Menampilkan pesan peringatan di kartu Mode Belajar (misal jika titik awal belum dipilih)
function tampilkanPesanBelajar(teks) {
  const elemenPesan = document.getElementById("pesan-belajar");
  elemenPesan.textContent = teks;
  elemenPesan.classList.remove("tersembunyi");
}

// Menyalakan marker ungu satu per satu sesuai urutan penelusuran BFS atau DFS
function animasikanPenelusuran(namaAlgoritma, urutanId) {
  bersihkanModeBelajar(false);

  const wadahHasil = document.getElementById("wadah-hasil-belajar");
  const judulHasil = document.getElementById("judul-hasil-belajar");
  const isiHasil = document.getElementById("isi-hasil-belajar");

  wadahHasil.classList.remove("tersembunyi");
  judulHasil.textContent = "Urutan " + namaAlgoritma + " (sedang berjalan...)";
  isiHasil.classList.remove("teks-pohon");
  isiHasil.textContent = "";

  const daftarTeksLangkah = [];
  let langkah = 0;

  // Fungsi kecil untuk memproses satu langkah animasi
  function jalankanSatuLangkah() {
    if (langkah >= urutanId.length) {
      clearInterval(timerAnimasiBelajar);
      timerAnimasiBelajar = null;
      judulHasil.textContent = "Urutan " + namaAlgoritma + " (" + urutanId.length + " lokasi):";
      return;
    }

    const idLokasi = urutanId[langkah];
    const nomorLangkah = langkah + 1;
    statusBelajar[idLokasi] = nomorLangkah;

    // Perbarui marker lokasi yang baru dikunjungi saja agar animasi pop-nya tidak berulang di marker lama
    const marker = kamusMarker[idLokasi];
    if (marker) {
      marker.setIcon(buatIkonMarker(idLokasi));
    }

    const lokasi = cariLokasiDenganId(idLokasi);
    daftarTeksLangkah.push(nomorLangkah + ". " + lokasi.nama);
    isiHasil.textContent = daftarTeksLangkah.join(" → ");

    langkah = langkah + 1;

    if (langkah >= urutanId.length) {
      clearInterval(timerAnimasiBelajar);
      timerAnimasiBelajar = null;
      judulHasil.textContent = "Urutan " + namaAlgoritma + " (" + urutanId.length + " lokasi):";
    }
  }

  // Jalankan langkah pertama langsung, lalu lanjutkan tiap 450 ms untuk langkah berikutnya
  jalankanSatuLangkah();
  if (langkah < urutanId.length) {
    timerAnimasiBelajar = setInterval(jalankanSatuLangkah, 450);
  }
}

// Mengubah struktur data Tree dari buatPohon() menjadi teks pohon berindentasi menggunakan rekursi
function formatPohonBerindentasi(node, awalanBaris, adalahAnakTerakhir, adalahAkar) {
  const lokasi = cariLokasiDenganId(node.id);
  let hasilTeks = "";

  if (adalahAkar) {
    hasilTeks = lokasi.nama + " (Akar)\n";
  } else {
    const simbolCabang = adalahAnakTerakhir ? "└── " : "├── ";
    hasilTeks = awalanBaris + simbolCabang + lokasi.nama + "\n";
  }

  // Siapkan jarak indentasi untuk seluruh anak dari node ini
  let awalanAnak = "";
  if (!adalahAkar) {
    awalanAnak = awalanBaris + (adalahAnakTerakhir ? "    " : "│   ");
  }

  for (let i = 0; i < node.anak.length; i++) {
    const anakTerakhir = i === node.anak.length - 1;
    hasilTeks =
      hasilTeks +
      formatPohonBerindentasi(node.anak[i], awalanAnak, anakTerakhir, false);
  }

  return hasilTeks;
}

function jalankanBelajarBfs() {
  if (titikAwal === null) {
    tampilkanPesanBelajar("Pilih Titik Awal (S) di peta terlebih dahulu untuk menjalankan BFS.");
    return;
  }
  const urutan = bfs(graphKampus, titikAwal);
  animasikanPenelusuran("BFS", urutan);
}

function jalankanBelajarDfs() {
  if (titikAwal === null) {
    tampilkanPesanBelajar("Pilih Titik Awal (S) di peta terlebih dahulu untuk menjalankan DFS.");
    return;
  }
  const urutan = dfs(graphKampus, titikAwal);
  animasikanPenelusuran("DFS", urutan);
}

function jalankanTampilkanPohon() {
  if (titikAwal === null) {
    tampilkanPesanBelajar("Pilih Titik Awal (S) di peta terlebih dahulu untuk menampilkan pohon.");
    return;
  }

  bersihkanModeBelajar(false);

  const akarPohon = buatPohon(graphKampus, titikAwal);
  const wadahHasil = document.getElementById("wadah-hasil-belajar");
  const judulHasil = document.getElementById("judul-hasil-belajar");
  const isiHasil = document.getElementById("isi-hasil-belajar");

  wadahHasil.classList.remove("tersembunyi");
  judulHasil.textContent = "Struktur Tree hasil BFS dari Titik Awal:";
  isiHasil.classList.add("teks-pohon");
  isiHasil.textContent = formatPohonBerindentasi(akarPohon, "", true, true);
}

// Hubungkan 3 tombol Mode Belajar dengan fungsinya masing-masing
document.getElementById("tombol-bfs").addEventListener("click", jalankanBelajarBfs);
document.getElementById("tombol-dfs").addEventListener("click", jalankanBelajarDfs);
document.getElementById("tombol-pohon").addEventListener("click", jalankanTampilkanPohon);

// ============================================================================
// Efek Visual Musim Gugur (Autumn): daun berguguran + tumpukan daun di dasar peta
// ============================================================================
let efekDaunAktif = true;

function mulaiEfekDaunAutumn() {
  const kanvas = document.getElementById("kanvas-daun");
  if (!kanvas) {
    return;
  }

  const ctx = kanvas.getContext("2d");
  const warnaDaunAutumn = ["#d97724", "#b45309", "#eab308", "#c2410c", "#7b9142"];

  // Menyamakan resolusi kanvas dengan ukuran kotak peta saat ini
  function sesuaikanUkuranKanvas() {
    kanvas.width = kanvas.parentElement.clientWidth;
    kanvas.height = kanvas.parentElement.clientHeight;
  }
  sesuaikanUkuranKanvas();

  // Membuat daftar 26 helai daun yang melayang turun
  const daftarDaunJatuh = [];
  for (let i = 0; i < 26; i++) {
    daftarDaunJatuh.push({
      x: Math.random() * kanvas.width,
      y: Math.random() * kanvas.height,
      ukuran: 7 + Math.random() * 6,
      kecepatanY: 0.7 + Math.random() * 1.1,
      sudutGoyang: Math.random() * Math.PI * 2,
      kecepatanGoyang: 0.02 + Math.random() * 0.02,
      sudutPutar: Math.random() * Math.PI * 2,
      kecepatanPutar: (Math.random() - 0.5) * 0.04,
      warna: warnaDaunAutumn[i % warnaDaunAutumn.length]
    });
  }

  // Membuat daftar 50 helai daun yang menumpuk di sepanjang bagian bawah peta
  const daftarDaunTumpuk = [];
  for (let i = 0; i < 50; i++) {
    daftarDaunTumpuk.push({
      rasioX: i / 49 + (Math.random() - 0.5) * 0.02,
      jarakDariBawah: 4 + Math.random() * 16,
      ukuran: 6 + Math.random() * 5,
      sudutPutar: Math.random() * Math.PI * 2,
      warna: warnaDaunAutumn[i % warnaDaunAutumn.length]
    });
  }

  // Menggambar satu helai daun berbentuk oval runcing lengkap dengan tulang daun di tengah
  function gambarSatuDaun(x, y, ukuran, sudut, warna) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sudut);

    ctx.fillStyle = warna;
    ctx.beginPath();
    ctx.moveTo(0, -ukuran);
    ctx.quadraticCurveTo(ukuran * 0.85, 0, 0, ukuran);
    ctx.quadraticCurveTo(-ukuran * 0.85, 0, 0, -ukuran);
    ctx.fill();

    // Garis tulang daun tipis di tengah agar bentuk daun terlihat jelas
    ctx.strokeStyle = "rgba(63, 53, 38, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -ukuran * 0.8);
    ctx.lineTo(0, ukuran * 0.9);
    ctx.stroke();

    ctx.restore();
  }

  // Menggambar lapisan gundukan dan taburan daun di dasar bawah peta (mirip tumpukan salju)
  function gambarTumpukanDaunDiBawah() {
    const lebar = kanvas.width;
    const tinggi = kanvas.height;

    // Lapisan gundukan belakang berwarna cokelat keemasan lembut
    ctx.fillStyle = "rgba(180, 108, 42, 0.38)";
    ctx.beginPath();
    ctx.moveTo(0, tinggi);
    for (let x = 0; x <= lebar; x = x + 20) {
      const gelombang = Math.sin(x * 0.022) * 5 + Math.cos(x * 0.05) * 3;
      ctx.lineTo(x, tinggi - 17 - gelombang);
    }
    ctx.lineTo(lebar, tinggi);
    ctx.closePath();
    ctx.fill();

    // Lapisan gundukan depan berwarna oranye musim gugur hangat
    ctx.fillStyle = "rgba(217, 119, 36, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, tinggi);
    for (let x = 0; x <= lebar; x = x + 20) {
      const gelombang = Math.cos(x * 0.028) * 4 + Math.sin(x * 0.06) * 2.5;
      ctx.lineTo(x, tinggi - 11 - gelombang);
    }
    ctx.lineTo(lebar, tinggi);
    ctx.closePath();
    ctx.fill();

    // Taburan helai daun kecil di atas tumpukan bawah
    for (let i = 0; i < daftarDaunTumpuk.length; i++) {
      const daun = daftarDaunTumpuk[i];
      const posisiX = daun.rasioX * lebar;
      const posisiY = tinggi - daun.jarakDariBawah;
      gambarSatuDaun(posisiX, posisiY, daun.ukuran, daun.sudutPutar, daun.warna);
    }
  }

  function perbaruiFrameDaun() {
    ctx.clearRect(0, 0, kanvas.width, kanvas.height);

    if (efekDaunAktif) {
      gambarTumpukanDaunDiBawah();

      for (let i = 0; i < daftarDaunJatuh.length; i++) {
        const daun = daftarDaunJatuh[i];

        // Gerakkan daun turun sambil bergoyang kiri-kanan dan berputar pelan
        daun.y = daun.y + daun.kecepatanY;
        daun.sudutGoyang = daun.sudutGoyang + daun.kecepatanGoyang;
        daun.x = daun.x + Math.sin(daun.sudutGoyang) * 0.7;
        daun.sudutPutar = daun.sudutPutar + daun.kecepatanPutar;

        // Jika sudah mencapai tumpukan bawah, kembalikan ke atas layar
        if (daun.y > kanvas.height - 12) {
          daun.y = -15;
          daun.x = Math.random() * kanvas.width;
        }

        gambarSatuDaun(daun.x, daun.y, daun.ukuran, daun.sudutPutar, daun.warna);
      }
    }

    requestAnimationFrame(perbaruiFrameDaun);
  }

  window.addEventListener("resize", sesuaikanUkuranKanvas);
  requestAnimationFrame(perbaruiFrameDaun);
}

// Hubungkan tombol nyala/mati efek daun di pojok kanan atas peta
const tombolDaun = document.getElementById("tombol-daun");
if (tombolDaun) {
  tombolDaun.addEventListener("click", function () {
    efekDaunAktif = !efekDaunAktif;
    tombolDaun.textContent = efekDaunAktif ? "🍂 Daun: Nyala" : "🍂 Daun: Mati";
  });
}

// Pastikan ukuran peta Leaflet menyesuaikan ulang saat ukuran jendela atau orientasi HP berubah
window.addEventListener("resize", function () {
  peta.invalidateSize();
});

// Jalankan gambar jalan, marker, sinkronisasi panel, dan efek daun saat halaman dibuka
gambarSemuaJalan();
gambarSemuaMarker();
perbaruiPanelPilihan();
perbaruiTampilanKartuMode();
mulaiEfekDaunAutumn();
