/*
 * app.js
 * Mengatur tampilan peta Leaflet, marker, jalan, dan interaksi pengguna.
 */

// 1. Membuat objek peta Leaflet pada elemen #peta berpusat di ITS Sukolilo
const peta = L.map("peta").setView([PUSAT_PETA.lat, PUSAT_PETA.lng], PUSAT_PETA.zoom);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(peta);

// Bangun adjacency list graph kampus menggunakan fungsi di algoritma.js
const graphKampus = buatGraph(daftarLokasi, daftarJalan);

// Menyimpan pilihan pengguna dan referensi marker di peta
let titikAwal = null;
let daftarTujuan = [];
const kamusMarker = {};

// Mencari objek lokasi dari daftarLokasi berdasarkan id
function cariLokasiDenganId(idDicari) {
  for (let i = 0; i < daftarLokasi.length; i++) {
    if (daftarLokasi[i].id === idDicari) {
      return daftarLokasi[i];
    }
  }
  return null;
}

// Mengembalikan indeks lokasi di daftarTujuan, atau -1 jika belum ada
function cariIndeksTujuan(idLokasi) {
  for (let i = 0; i < daftarTujuan.length; i++) {
    if (daftarTujuan[i] === idLokasi) {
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
        color: "#8c836c",
        weight: 3,
        dashArray: "6, 6",
        opacity: 0.8
      }).addTo(peta);
    }
  }
}

// Membuat ikon marker sesuai status lokasi: awal (hijau S), tujuan (oranye bernomor), atau biasa (biru)
function buatIkonMarker(idLokasi) {
  if (idLokasi === titikAwal) {
    return L.divIcon({
      className: "",
      html: '<div class="marker-awal">S</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  const indeksTujuan = cariIndeksTujuan(idLokasi);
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

// Memperbarui warna dan label seluruh marker di peta setiap kali pilihan berubah
function perbaruiSemuaMarker() {
  for (let i = 0; i < daftarLokasi.length; i++) {
    const idLokasi = daftarLokasi[i].id;
    const marker = kamusMarker[idLokasi];
    if (marker) {
      marker.setIcon(buatIkonMarker(idLokasi));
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

    // Saat marker diklik, kirim id lokasi tersebut ke fungsi pengatur pilihan
    marker.on("click", function () {
      tanganiKlikMarker(lokasi.id);
    });

    kamusMarker[lokasi.id] = marker;
  }
}

// Logika interaksi klik marker: klik pertama = titik awal, berikutnya = tambah/batal tujuan
function tanganiKlikMarker(idLokasi) {
  // Jika belum ada titik awal, jadikan lokasi ini sebagai titik awal
  if (titikAwal === null) {
    titikAwal = idLokasi;
    perbaruiSemuaMarker();
    perbaruiPanelPilihan();
    return;
  }

  // Jika yang diklik adalah titik awal sendiri, abaikan agar tidak masuk ke daftar tujuan
  if (idLokasi === titikAwal) {
    return;
  }

  // Jika lokasi sudah ada di daftar tujuan, batalkan (hapus) dari daftar tujuan
  const indeksTujuan = cariIndeksTujuan(idLokasi);
  if (indeksTujuan !== -1) {
    daftarTujuan.splice(indeksTujuan, 1);
  } else {
    daftarTujuan.push(idLokasi);
  }

  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

// Menghapus satu tujuan berdasarkan posisinya di daftarTujuan (dipanggil oleh tombol ×)
function hapusTujuan(indeks) {
  daftarTujuan.splice(indeks, 1);
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

// Menghapus titik awal (dipanggil oleh tombol × pada titik awal)
function hapusTitikAwal() {
  titikAwal = null;
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

// Mengosongkan semua pilihan (titik awal dan seluruh daftar tujuan)
function resetPilihan() {
  titikAwal = null;
  daftarTujuan = [];
  perbaruiSemuaMarker();
  perbaruiPanelPilihan();
}

// Menggambar ulang isi kartu "1. Pilih titik di peta" di panel kiri agar selalu sinkron dengan peta
function perbaruiPanelPilihan() {
  const wadahAwal = document.getElementById("tampilan-titik-awal");
  const wadahTujuan = document.getElementById("daftar-tujuan-panel");

  // 1. Perbarui tampilan Titik Awal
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

  // 2. Perbarui tampilan Daftar Tujuan bernomor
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

    // Simpan nilai indeks i dalam variabel const lokal agar tiap tombol menghapus itemnya sendiri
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

// Hubungkan tombol Reset Pilihan di panel dengan fungsi resetPilihan()
const tombolReset = document.getElementById("tombol-reset");
tombolReset.addEventListener("click", resetPilihan);

// Jalankan gambar jalan, marker, dan sinkronisasi panel saat halaman pertama kali dibuka
gambarSemuaJalan();
gambarSemuaMarker();
perbaruiPanelPilihan();
