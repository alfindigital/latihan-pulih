# Cara menguji Latihan Pulih

## Perubahan isi berkas

Jalankan dari akar repositori dengan data rekaan.

```sh
node --test --test-concurrency=1 tests/acuan.test.js tests/contoh.test.js
```

Semua kasus harus lulus. Dari tiga pasangan berkas, dua identik dan satu berbeda satu bita. Hasil harus memisahkan pasangan yang berubah tanpa menulis ke berkas asli.

## Pemeriksaan situs

Buka [Latihan Pulih](https://latihan-pulih.toolsbisnis.tech/). Gunakan berkas contoh dan salinannya untuk mencoba pemulihan.
Jika hasil berbeda, cocokkan `js/cocok.js` dan `sw.js` yang dilayani situs dengan berkas dari revisi yang diuji.
Untuk memeriksa kedua zona waktu, jalankan `npm test`.
