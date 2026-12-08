const peta = L.map("peta").setView([PUSAT_PETA.lat, PUSAT_PETA.lng], PUSAT_PETA.zoom);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(peta);

function cariLokasiDenganId(idDicari) {
  for (let i = 0; i < daftarLokasi.length; i++) {
    if (daftarLokasi[i].id === idDicari) {
      return daftarLokasi[i];
    }
  }
  return null;
}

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
        color: "#9ca3af",
        weight: 3,
        dashArray: "6, 6",
        opacity: 0.85
      }).addTo(peta);
    }
  }
}

function gambarSemuaMarker() {
  for (let i = 0; i < daftarLokasi.length; i++) {
    const lokasi = daftarLokasi[i];

    const ikonBiru = L.divIcon({
      className: "",
      html: '<div class="marker-lokasi"></div>',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    const marker = L.marker([lokasi.lat, lokasi.lng], { icon: ikonBiru }).addTo(peta);

    marker.bindTooltip(lokasi.nama, {
      direction: "top",
      offset: [0, -8]
    });
  }
}

gambarSemuaJalan();
gambarSemuaMarker();

// Bangun adjacency list graph kampus dari data lokasi dan jalan menggunakan fungsi di algoritma.js
const graphKampus = buatGraph(daftarLokasi, daftarJalan);

// Fungsi pengujian sederhana untuk Tahap 2 agar bisa dicek lewat tombol di panel maupun console
function jalankanTesTahap2() {
  const lokasiAwalUji = "grha";
  const daftarTujuanUji = ["perpus", "robotika", "asrama"];

  const hasilBfs = bfs(graphKampus, lokasiAwalUji);
  const hasilDfs = dfs(graphKampus, lokasiAwalUji);
  const statusTerhubung = semuaTerhubung(graphKampus, lokasiAwalUji, daftarTujuanUji);

  // Ambil contoh jarak satu ruas dari adjacency list (tetangga pertama Perpustakaan)
  const tetanggaPerpus = graphKampus["perpus"];
  const contohRuas = "perpus -> " + tetanggaPerpus[0].ke + " = " + tetanggaPerpus[0].jarak + " meter";

  const ringkasan =
    "Jumlah node di graph: " + Object.keys(graphKampus).length + "\n" +
    "Contoh edge: " + contohRuas + "\n\n" +
    "BFS dari " + lokasiAwalUji + " (" + hasilBfs.length + " node):\n" +
    hasilBfs.join(" -> ") + "\n\n" +
    "DFS dari " + lokasiAwalUji + " (" + hasilDfs.length + " node):\n" +
    hasilDfs.join(" -> ") + "\n\n" +
    "Semua tujuan [" + daftarTujuanUji.join(", ") + "] terhubung? " + statusTerhubung;

  document.getElementById("hasil-tes-tahap2").textContent = ringkasan;

  // Cetak juga struktur lengkap graph ke Console browser agar bisa diinspeksi
  console.log("=== TES TAHAP 2 ===");
  console.log("Adjacency List graphKampus:", graphKampus);
  console.log("BFS dari " + lokasiAwalUji + ":", hasilBfs);
  console.log("DFS dari " + lokasiAwalUji + ":", hasilDfs);
  console.log("semuaTerhubung:", statusTerhubung);
}

const tombolTesTahap2 = document.getElementById("tombol-tes-tahap2");
if (tombolTesTahap2) {
  tombolTesTahap2.addEventListener("click", jalankanTesTahap2);
}
