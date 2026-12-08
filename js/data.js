/*
 * data.js
 * Berisi daftar lokasi (node) dan daftar jalan penghubung (edge) di Kampus ITS Sukolilo.
 * File ini hanya menyimpan data mentah; perhitungan jarak dilakukan otomatis di algoritma.js.
 */

const PUSAT_PETA = {
  lat: -7.2818,
  lng: 112.7948,
  zoom: 16
};

const daftarLokasi = [
  { id: "grha", nama: "Grha Sepuluh Nopember", lat: -7.276753029123019, lng: 112.79220725254649 },
  { id: "robotika", nama: "Gedung Robotika ITS", lat: -7.277532440124423, lng: 112.79743639943042 },
  { id: "tower_1", nama: "Tower 1 (ITS Tower 1)", lat: -7.284789290318205, lng: 112.79389699540438 },
  { id: "tower_2", nama: "Tower 2 (ITS Tower 2)", lat: -7.2850557059923595, lng: 112.7952545800602 },
  { id: "kantin_pusat", nama: "Kantin Pusat", lat: -7.283609809480886, lng: 112.79395526656877 },
  { id: "research_center", nama: "Research Center", lat: -7.280956115555487, lng: 112.79735140889701 },
  { id: "perpus", nama: "Perpustakaan ITS", lat: -7.281429588806171, lng: 112.79564759540433 },
  { id: "rektorat", nama: "Rektorat", lat: -7.281238423284733, lng: 112.79427017820854 },
  { id: "taman_alumni", nama: "Taman Alumni", lat: -7.280495115380566, lng: 112.79197519355259 },
  { id: "taman_infinits", nama: "Taman INFINITS", lat: -7.286284295640082, lng: 112.79577835122471 },
  { id: "masjid", nama: "Masjid Manarul Ilmi ITS", lat: -7.282159019969118, lng: 112.79307535307699 },
  { id: "tekkom", nama: "Departemen Teknik Komputer", lat: -7.284808339324546, lng: 112.7964627819125 },
  { id: "informatika", nama: "Gedung Teknik Informatika (TC)", lat: -7.279515060882135, lng: 112.79760751074835 },
  { id: "asrama", nama: "Asrama Mahasiswa ITS", lat: -7.288029691777204, lng: 112.79272772424038 },
  { id: "medical_center", nama: "Medical Center ITS", lat: -7.290274061186627, lng: 112.79276105122405 }
];

const daftarJalan = [
  ["grha", "research_center"],
  ["grha", "taman_alumni"],
  ["taman_alumni", "masjid"],
  ["taman_alumni", "rektorat"],
  ["masjid", "rektorat"],
  ["masjid", "medical_center"],
  ["research_center", "tower_1"],
  ["research_center", "rektorat"],
  ["tower_1", "tower_2"],
  ["tower_1", "perpus"],
  ["tower_2", "tekkom"],
  ["tower_2", "informatika"],
  ["rektorat", "perpus"],
  ["rektorat", "taman_infinits"],
  ["perpus", "taman_infinits"],
  ["perpus", "tekkom"],
  ["taman_infinits", "kantin_pusat"],
  ["taman_infinits", "asrama"],
  ["tekkom", "informatika"],
  ["informatika", "asrama"],
  ["kantin_pusat", "robotika"],
  ["kantin_pusat", "asrama"],
  ["robotika", "medical_center"]
];
