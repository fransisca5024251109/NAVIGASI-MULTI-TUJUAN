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

// Fungsi pengujian sederhana untuk Tahap 3 agar hasil Dijkstra bisa dicek lewat tombol maupun console
function jalankanTesTahap3() {
  const hasil1 = dijkstra(graphKampus, "grha", "asrama");
  const hasil2 = dijkstra(graphKampus, "masjid", "informatika");
  const hasil3 = dijkstra(graphKampus, "robotika", "tower_2");

  const ringkasan =
    "1) grha -> asrama\n" +
    "   Jarak: " + hasil1.jarak + " meter\n" +
    "   Jalur: " + hasil1.jalur.join(" -> ") + "\n\n" +
    "2) masjid -> informatika\n" +
    "   Jarak: " + hasil2.jarak + " meter\n" +
    "   Jalur: " + hasil2.jalur.join(" -> ") + "\n\n" +
    "3) robotika -> tower_2\n" +
    "   Jarak: " + hasil3.jarak + " meter\n" +
    "   Jalur: " + hasil3.jalur.join(" -> ");

  document.getElementById("hasil-tes-tahap3").textContent = ringkasan;

  console.log("=== TES TAHAP 3 (DIJKSTRA) ===");
  console.log("grha -> asrama:", hasil1);
  console.log("masjid -> informatika:", hasil2);
  console.log("robotika -> tower_2:", hasil3);
}

const tombolTesTahap3 = document.getElementById("tombol-tes-tahap3");
if (tombolTesTahap3) {
  tombolTesTahap3.addEventListener("click", jalankanTesTahap3);
}
