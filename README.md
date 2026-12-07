# Portofolio Rafi Arzaki

Website statis (HTML, CSS, JavaScript murni). Tidak perlu build; langsung bisa di-deploy ke GitHub Pages.

## Struktur
```
index.html      struktur halaman + template diagram
style.css       desain, tema terang/gelap, responsif
script.js       parallax, tema, viewer dokumentasi, musik
projects.js     DATA project & dokumentasi (file yang paling sering diedit)
music.js        mesin musik latar (dibuat di browser, bebas hak cipta)
ascii-bg.js     background satelit ASCII 3D (ikut scroll)
assets/img/     gambar yang sudah dioptimalkan (WebP)
assets/projects/<nama-project>/   tempat foto/video dokumentasi baru
assets/CV-Rafi-Arzaki.pdf         <-- TARUH CV DI SINI (belum ada)
```

## Fitur
- **Parallax**: layer hero bereaksi pada scroll dan gerak mouse, gambar project bergeser di dalam bingkai, timeline terisi saat di-scroll.
- **Pola radiasi interaktif** di hero: berputar mengikuti scroll, titik ukur menyala per 15° (merujuk Tugas Akhir antena Yagi).
- **Background satelit ASCII**: model 3D satelit (badan, panel surya, parabola, antena Yagi) dirender realtime menjadi karakter ASCII. Berputar, mengorbit melintasi layar dari awal sampai akhir halaman mengikuti scroll, ada bintang berparalaks dan gelombang sinyal. Tombol di navbar untuk mematikan. Cukup ringan (sekitar 1 ms per frame) dan otomatis menurunkan frame rate di perangkat lambat.
- **Skill berbasis bukti**: tiap keahlian menampilkan jumlah project/sertifikat dan chip yang membuka dokumentasinya (dihitung otomatis dari `projects.js`).
- **Mode terang / gelap**: tombol di navbar, mengikuti pengaturan sistem, pilihan pengunjung tersimpan.
- **Musik latar uplifting** (instrumental, ambient): tombol di navbar. Tidak otomatis berbunyi (aturan browser), ada pengatur volume.
- **Dokumentasi project**: klik project untuk membuka studi kasus + galeri (foto, diagram, video). Navigasi dengan panah, keyboard, atau geser.
- **Sertifikasi**: filter kategori dan lightbox ukuran penuh.

## Menambah dokumentasi project
1. Simpan file di `assets/projects/yagi/` (disarankan WebP/JPG lebar maks 1600 px, video MP4).
2. Buka `projects.js`, tambahkan satu baris di array `docs`:
```js
{ type: "image", src: "assets/projects/yagi/prototype.webp",
  caption: "Prototype pengarah antena Yagi", alt: "Foto prototype" },
{ type: "video", src: "assets/projects/yagi/demo.mp4", caption: "Demo rotasi 360°" },
{ type: "video", src: "https://www.youtube.com/embed/VIDEO_ID", caption: "Demo di YouTube" },
```
Selesai, galeri dan jumlah dokumentasi diperbarui otomatis.

## Menyetel background ASCII
Di bagian atas `ascii-bg.js`: `ORB_X` / `ORB_Y` (lebar orbit), ukuran satelit (variabel `S`), dan kecerahan (`base`). Model satelit ada di fungsi `buildSatellite()`.

## Memakai lagu sendiri (opsional)
Taruh file di `assets/audio/` lalu isi `MUSIC_FILE` di bagian atas `script.js`:
`var MUSIC_FILE = "assets/audio/background.mp3";`
Pastikan Anda punya lisensi lagu tersebut. Jika file gagal dimuat, musik bawaan dipakai.

## Deploy ke GitHub Pages
Upload semua file ke repository, lalu Settings, Pages, Deploy from branch (`main`, folder `/root`).
