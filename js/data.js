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
  { id: "grha", nama: "Grha Sepuluh Nopember", lat: -7.2793, lng: 112.7905 },
  { id: "robotika", nama: "Gedung Robotika ITS", lat: -7.2856, lng: 112.7942 },
  { id: "tower_1", nama: "Tower 1 (ITS Tower 1)", lat: -7.2776, lng: 112.7948 },
  { id: "tower_2", nama: "Tower 2 (ITS Tower 2)", lat: -7.2778, lng: 112.7960 },
  { id: "kantin_pusat", nama: "Kantin Pusat", lat: -7.2842, lng: 112.7951 },
  { id: "research_center", nama: "Research Center", lat: -7.2788, lng: 112.7932 },
  { id: "perpus", nama: "Perpustakaan ITS", lat: -7.2814, lng: 112.7952 },
  { id: "rektorat", nama: "Rektorat", lat: -7.2823, lng: 112.7942 },
  { id: "taman_alumni", nama: "Taman Alumni", lat: -7.2812, lng: 112.7918 },
  { id: "taman_infinits", nama: "Taman INFINITS", lat: -7.2829, lng: 112.7955 },
  { id: "masjid", nama: "Masjid Manarul Ilmi ITS", lat: -7.2828, lng: 112.7916 },
  { id: "tekkom", nama: "Departemen Teknik Komputer", lat: -7.2798, lng: 112.7966 },
  { id: "informatika", nama: "Gedung Teknik Informatika (TC)", lat: -7.2792, lng: 112.7985 },
  { id: "asrama", nama: "Asrama Mahasiswa ITS", lat: -7.2830, lng: 112.7995 },
  { id: "medical_center", nama: "Medical Center ITS", lat: -7.2862, lng: 112.7924 }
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
