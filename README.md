# Latihan Pulih

Coba kembalikan berkas dari cadangan, lalu lihat apakah isinya kembali sama persis dan berapa lama prosesnya. Untuk pemilik usaha kecil. Satu perangkat, tanpa server, tanpa akun, tanpa AI.

**Coba langsung:** https://latihan-pulih.toolsbisnis.tech

Tiga pertanyaan yang dijawab:

- Aku punya cadangan, tapi apakah benar bisa dikembalikan?
- Berapa lama kalau sungguhan?
- Kapan terakhir dicoba?

## Yang perlu diketahui dulu

Aplikasi ini **hanya membandingkan isi berkas yang kamu pilih**.

- Ia tidak membuat cadangan.
- Ia tidak bisa melihat dari mana berkas itu diambil. Karena itu ia bertanya, dan jawabannya tergantung kejujuranmu.
- Ia tidak tahu apakah berkasnya bisa dibuka programnya. Isi yang sama persis berarti byte-nya sama.
- Ia hanya membaca. Tidak ada berkasmu yang ditulis, dipindah, atau dihapus olehnya.

Selalu pulihkan ke folder baru. Jangan menimpa yang asli.

## Cara memakai

**Latihan 3 berkas** cocok untuk pertama kali. Aplikasi membuat tiga berkas kecil berisi karangan. Kamu mencadangkannya dengan cara biasa, memulihkannya ke folder baru, lalu memilih hasilnya untuk dibandingkan. Boleh ditutup di tengah, nanti lanjut di langkah yang sama.

**Data penting** untuk berkas usahamu sendiri. Catat tempat asli, tempat cadangan, siapa yang bisa membukanya, dan langkah memulihkannya. Lalu catat *sidik* berkasnya: nama, letak, ukuran, tanggal ubah, dan kode SHA-256. Isi berkasnya tidak disimpan. Saat latihan, berkas yang kembali dibandingkan dengan sidik itu.

**Lembar pulih** bisa dicetak atau disalin. Simpan di luar komputer itu.

## Cara membandingkan

Satu berkas hasil hanya dihitung untuk satu berkas yang diharapkan. Urutannya:

| Keadaan | Tertulis |
|---|---|
| Letak dan isi sama | Sama persis |
| Isi sama, nama atau letak lain, misalnya `catatan (1).txt` | Sama persis, nama atau letak berubah |
| Letak sama, isi lain | Berbeda |
| Nama sama dan hanya satu pasangan yang mungkin, isi lain | Berbeda |
| Gagal dibaca | Tidak bisa dibaca, tidak pernah dihitung sama |
| Sisanya | Belum kembali, atau berkas lain |

Nama folder teratas tidak ikut dibandingkan. Beda huruf besar dan kecil dihitung nama berubah. `Thumbs.db`, `desktop.ini`, `.DS_Store`, serta berkas berawalan `~$` dan `._` dilewati, dan jumlahnya disebut.

**Berhasil** hanya kalau semua berkas yang diharapkan sama persis dan kamu menjawab berkasnya dari folder hasil pemulihan. Kalau jawabannya folder asli atau tidak yakin, latihannya tercatat belum membuktikan pemulihan.

**Berbeda belum tentu rusak.** Bisa jadi berkasnya kamu ubah sesudah sidik dicatat, cadangannya lebih lama, layanannya mengecilkan foto, atau berkasnya rusak. Aplikasi menampilkan tanggal dan ukurannya, tetapi tidak menebak.

## Waktu

- Lama pemulihan dihitung dari "Mulai hitung waktu" sampai "Semua sudah kembali". Zona waktu dan pergantian jam musim tidak mengubahnya.
- Kalau jam perangkat mundur atau lamanya lebih dari 7 hari, tertulis "tidak bisa dihitung".
- Umur cadangan dihitung dari waktu cadangan dibuat, sesuai isianmu, sampai kamu mulai memulihkan.
- Aplikasi tidak bisa mengirim pengingat. Untuk itu ada berkas kalender `.ics`.

## Datamu

- Disimpan di browser ini saja (IndexedDB). Tidak ada permintaan ke server lain.
- Cadangan aplikasi berbentuk JSON dan **tidak dikunci sandi**. Isinya memuat nama dan letak berkasmu, tempat cadangan, dan siapa yang bisa membukanya. Isi berkasmu tidak ikut.
- Menghapus data situs atau memakai mode samaran menghilangkan catatan latihan.
- Memulihkan cadangan aplikasi mengganti semua catatan di perangkat itu, tidak menggabungkan. Catatan yang rusak dipisah dan disebut jumlahnya.

| Batas | Jumlah |
|---|---|
| Data penting | 100 |
| Berkas per sidik | 5.000 |
| Berkas di semua sidik | 50.000 |
| Berkas yang dipilih saat memeriksa | 10.000 |
| Ukuran sekali periksa | 20 GB |
| Latihan | 1.000 |
| Rincian per latihan | 500 berkas bermasalah, dan 100 untuk berkas asli. Jumlahnya tetap lengkap |

Ada juga batas ruang total untuk nama berkas (24 MB) dan rincian hasil (40 MB). Kalau rincian terpotong, layar menyebutnya. Aplikasi memberi tahu mulai 90 persen.

## Keterbatasan

- Kecepatan membaca berkas besar tergantung perangkat. Selama berjalan, halamannya jangan ditutup.
- Folder yang tidak boleh dibuka, atau yang letaknya terlalu dalam, bisa dilewati browser tanpa memberi tahu aplikasi. Di Windows itu terjadi kalau jalur lengkapnya lebih dari 259 huruf. Cocokkan jumlah berkas di layar dengan isi foldermu.
- Berkas yang masih terlihat tetapi jalurnya terlalu panjang tertulis "tidak bisa dibaca". Salin foldernya ke letak yang lebih pendek, lalu catat sidiknya dari salinan itu.
- Di browser yang tidak bisa memilih folder, pilih beberapa berkas sekaligus. Letak foldernya tidak ikut tercatat.

## Menjalankan sendiri

Perlu Node 22 atau lebih baru. Tanpa dependensi dan tanpa build.

```
npm start   # http://localhost:8181
npm test    # semua tes, dua zona waktu
```

Untuk di-host, unggah berkas statisnya (`index.html`, `css/`, `js/`, `icons/`, `sw.js`, `manifest.webmanifest`, `_headers`). Setiap kali berkas aplikasi berubah, naikkan `VERSI` di `sw.js`.

## Lisensi

MIT
