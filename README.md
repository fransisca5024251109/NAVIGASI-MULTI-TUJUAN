# Navigasi Multi Tujuan — Kampus ITS Sukolilo

Proyek 2 Mata Kuliah **Struktur Data dan Analisa Algoritma (EC234303)**, Departemen Teknik Komputer ITS.

Aplikasi web ini berfungsi layaknya fitur **multi-tujuan** pada aplikasi transportasi (*Grab/Gojek*) untuk area **Kampus ITS Sukolilo, Surabaya**. Pengguna memilih **1 titik awal (`S`)** dan **beberapa titik tujuan** langsung di peta, lalu aplikasi menghitung rute terpendek melewati jaringan jalan kampus menggunakan algoritma yang ditulis sendiri (tanpa API routing eksternal maupun framework).

---

## Fitur Utama

1. **Peta Interaktif Kampus ITS Sukolilo**
   * Menampilkan 15 lokasi populer di ITS dan 23 ruas jalan dua arah di atas peta OpenStreetMap (Leaflet.js 1.9.4).
   * Marker berwarna jelas: **biru** (lokasi biasa), **hijau `S`** (titik awal), **oranye bernomor** (daftar tujuan), dan **ungu bernomor** (Mode Belajar).
   * Klik marker pertama untuk memilih titik awal, klik berikutnya untuk menambah tujuan, dan klik tujuan yang sama untuk membatalkan.
2. **Dua Mode Perhitungan Rute Wajib**
   * **Sesuai Urutan:** mengunjungi seluruh tujuan persis sesuai urutan input pengguna; setiap ruas dicari jalur terpendeknya dengan **Dijkstra**.
   * **Otomatis (Greedy):** mengabaikan urutan input; dari posisi saat ini selalu menuju tujuan belum dikunjungi yang jarak jalannya paling dekat (*Nearest Neighbor* berbasis Dijkstra).
   * Dilengkapi kalimat perbandingan otomatis antara total jarak kedua mode.
3. **Visualisasi Rute, Animasi Stickman, & Efek Musim Gugur**
   * Setiap ruas digambar dengan warna berbeda beralas garis putih. Ruas lebih awal digambar lebih tebal agar ruas yang melewati jalan sama tetap terlihat.
   * Kamera peta otomatis *zoom* pas ke seluruh rute, angka marker tujuan berubah mengikuti urutan kunjungan sebenarnya, dan ikon **stickman kepala botak** bergerak di sepanjang rute.
   * Dilengkapi efek visual daun berguguran (*autumn*) beserta tumpukan daun di bagian bawah peta (bisa dinyalakan/dimatikan).
4. **Mode Belajar (BFS, DFS, dan Tree)**
   * **Jalankan BFS** & **Jalankan DFS:** menyalakan marker ungu bernomor satu per satu sesuai urutan penelusuran dan menuliskan urutannya di panel.
   * **Tampilkan Pohon:** membangun struktur **Tree** dari hasil BFS dan menampilkannya sebagai diagram pohon berindentasi.
5. **Tampilan Responsif (Desktop & HP)**
   * Di layar besar: panel kiri (`380px`) + peta di kanan. Di layar HP: peta di atas dan panel kontrol di bawahnya.

---

## Cara Menjalankan

Aplikasi ini hanya memakai HTML, CSS, dan JavaScript biasa tanpa perlu instalasi `npm` atau *build tool*:

1. Pastikan komputer terhubung ke internet (dibutuhkan untuk memuat Leaflet.js CDN dan gambar peta OpenStreetMap).
2. Pilih salah satu cara berikut:
   * **Lewat VS Code (disarankan):** buka folder proyek di VS Code, klik kanan `index.html`, lalu pilih **Open with Live Server**.
   * **Langsung di browser:** *double-click* file `index.html` di File Explorer.
3. *(Penting)* Koordinat di `js/data.js` adalah perkiraan awal. Sebelum presentasi, cocokkan koordinat masing-masing gedung dengan Google Maps / OpenStreetMap lalu perbarui jika ada yang bergeser.

---

## Penjelasan Tiap Algoritma (`js/algoritma.js`)

Seluruh algoritma ditulis terpisah dari kode tampilan agar mudah dipelajari dan diuji:

1. **Rumus Haversine — `hitungJarakMeter(lat1, lng1, lat2, lng2)`**
   Menghitung jarak garis lurus dua titik koordinat di permukaan bumi yang melengkung (radius bumi `6.371.000` meter) ke satuan meter bulat. Dipakai untuk menghitung panjang tiap ruas jalan secara otomatis.
2. **Representasi Graph (Adjacency List) — `buatGraph(daftarLokasi, daftarJalan)`**
   Mengubah daftar lokasi (15 *node*) dan jalan (23 *edge* dua arah) menjadi struktur **Adjacency List**: setiap lokasi menyimpan daftar tetangga langsung beserta jarak meternya, misalnya:
   `{ perpus: [{ ke: "rektorat", jarak: 118 }, ...] }`.
3. **Breadth-First Search (BFS) — `bfs(graph, idAwal)` & `semuaTerhubung(graph, idAwal, daftarIdTujuan)`**
   Menelusuri graph **melebar lapis demi lapis** memakai struktur **Queue** (*FIFO* dengan `array.shift()`). `semuaTerhubung()` memakai hasil BFS untuk memastikan seluruh tujuan bisa dicapai dari titik awal sebelum rute dihitung.
4. **Depth-First Search (DFS) — `dfs(graph, idAwal)`**
   Menelusuri graph **sedalam mungkin** pada satu cabang sebelum mundur (*backtrack*) menggunakan **rekursi**.
5. **Algoritma Dijkstra — `dijkstra(graph, asal, tujuan)`**
   Mencari rute terpendek dari `asal` ke `tujuan` pada graph berbobot non-negatif (versi sederhana memakai loop `for` untuk mencari jarak minimum tanpa *heap*). Setiap langkah melonggarkan (*relaxation*) jarak tetangga dan mencatat `nodeSebelumnya`, lalu jalur akhir disusun mundur dari tujuan ke asal.
6. **Rute Sesuai Urutan & Greedy — `ruteSesuaiUrutan(...)` & `ruteGreedy(...)`**
   * `ruteSesuaiUrutan` menjalankan Dijkstra berurutan untuk setiap pasangan titik `[awal -> tujuan1 -> tujuan2 -> ...]`.
   * `ruteGreedy` (*Nearest Neighbor*) menjalankan Dijkstra dari posisi sekarang ke seluruh tujuan yang tersisa, lalu memilih tujuan dengan **jarak lewat jalan** paling pendek sebagai tujuan berikutnya.
7. **Struktur Tree — `buatPohon(graph, idAwal)`**
   Membangun pohon penelusuran (*BFS Spanning Tree*) di mana `idAwal` menjadi **akar (root)** (`induk: null`), dan setiap node memiliki daftar `anak` yang pertama kali dijangkau lewat BFS sehingga bebas siklus.

---

## Catatan Penting: Greedy Tidak Selalu Menghasilkan Rute Total Terpendek

Strategi **Greedy (Nearest Neighbor)** hanya mengambil keputusan terbaik **secara lokal** pada setiap langkah (selalu memilih tujuan terdekat dari posisi saat ini), tanpa mempertimbangkan dampaknya terhadap langkah-langkah sisa di belakang.

**Mengapa bisa tidak optimal secara global?**
Misalkan dari titik `S` ada dua tujuan: `A` (jarak 100 m ke kiri) dan `B` (jarak 120 m ke kanan), sedangkan tujuan terakhir `C` berada di ujung kanan dekat `B`.
* **Greedy** akan memilih `A` dulu (karena `100 m < 120 m`), lalu harus berbalik jauh melewati `S` menuju `B` dan `C`.
* Padahal rute `S -> B -> C -> A` atau rute lain bisa memiliki **total jarak lebih pendek**.

Meskipun tidak selalu optimal untuk masalah urutan kunjungan banyak titik (*Traveling Salesperson Problem*), Greedy memiliki kompleksitas jauh lebih cepat (`O(k^2)` pemanggilan Dijkstra untuk `k` tujuan) dibanding mencoba seluruh permutasi (`O(k!)`), sehingga sangat praktis untuk aplikasi nyata.

---

## Kaitan dengan Materi EAS (EC234303)

| Materi EAS | Konsep yang Diterapkan | Implementasi di Proyek |
| :--- | :--- | :--- |
| **Graph** | Representasi simpul (lokasi), sisi dua arah (jalan), dan bobot (jarak meter Haversine) dalam bentuk *Adjacency List*. | `daftarLokasi`, `daftarJalan`, `buatGraph()` |
| **Tree** | Struktur hierarkis bebas siklus dengan akar (`induk: null`), induk, dan anak hasil penelusuran melebar. | `buatPohon()` & tampilan pohon berindentasi |
| **BFS** | Penelusuran melebar lapis demi lapis memakai *Queue* (`shift`), dipakai untuk cek keterhubungan dan pohon. | `bfs()` & `semuaTerhubung()` |
| **DFS** | Penelusuran mendalam dengan *backtracking* menggunakan fungsi rekursif. | `dfs()` |
| **Dijkstra** | Pencarian jalur terpendek (*single-source shortest path*) pada graph berbobot dengan relaksasi dan pelacakan `nodeSebelumnya`. | `dijkstra()` |
| **Greedy** | Pengambilan keputusan terbaik di tiap langkah (*Nearest Neighbor* berdasar jarak jalan Dijkstra) beserta analisis bahwa hasil lokal belum tentu optimal global. | `ruteGreedy()` & kalimat perbandingan |

---

## Struktur File

```text
.
├── index.html          -> Kerangka halaman web & urutan pemanggilan script
├── css/
│   └── style.css       -> Pengaturan tata letak panel/peta, tema warna, & responsif HP
├── js/
│   ├── data.js         -> Daftar 15 lokasi (node) & 23 jalan dua arah (edge) di ITS
│   ├── algoritma.js    -> Seluruh algoritma (Haversine, Graph, BFS, DFS, Dijkstra, Tree, Greedy)
│   └── app.js          -> Peta Leaflet, interaksi marker, gambar rute, Mode Belajar, & animasi kendaraan
└── README.md           -> Dokumentasi proyek dan rangkuman materi presentasi
```

Urutan pemuatan script di `index.html`:
`Leaflet 1.9.4` → `js/data.js` → `js/algoritma.js` → `js/app.js`.

---

## Screenshot

> Tambahkan gambar tangkapan layar aplikasi sebelum pengumpulan atau presentasi (misalnya simpan sebagai `screenshot.png` di folder utama lalu aktifkan baris di bawah):

```markdown
![Tampilan Aplikasi Navigasi Multi Tujuan ITS](screenshot.png)
```
