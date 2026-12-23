// Nama dan letak berkas pilihan pemakai. Nama berkas adalah data asing: disimpan apa adanya, ditampilkan lewat tampilNama(). Murni.
import { tolak } from './galat.js';
import { tulisBulat, tulisUkuran } from './angka.js';
import { MAKS } from './skema.js';

export const namaDari = (letak) => letak.slice(letak.lastIndexOf('/') + 1);
// Berkas buatan sistem, bukan isi yang dicadangkan orang.
export const sampahSistem = (nama) => /^(thumbs\.db|desktop\.ini|\.ds_store)$/i.test(nama) || nama.startsWith('~$') || nama.startsWith('._');
// Karakter kendali dan pengubah arah tulisan dibuat terlihat, supaya "gpj.exe" tidak bisa menyamar.
export const tampilNama = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff\ud800-\udfff]/gu, (c) => `[U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}]`);

// mentah: [{ jalan, file, galat }]. jalan = letak relatif dari browser, dengan nama folder teratas.
// Folder teratas dibuang kalau semua berkas berada di folder yang sama.
export function susunPilihan(mentah, maks = MAKS.pilihan) {
  const isi = mentah.map((x) => ({ ...x, jalan: x.jalan.normalize('NFC').replace(/^\/+/, '') }));
  const atas = isi[0]?.jalan.split('/')[0];
  const sefolder = isi.length > 0 && isi.every((x) => x.jalan.startsWith(`${atas}/`));
  const daftar = isi.filter((x) => !sampahSistem(namaDari(x.jalan)))
    .map((x) => ({ letak: sefolder ? x.jalan.slice(atas.length + 1) : x.jalan, ukuran: x.file?.size ?? 0, ubah: Math.max(0, Math.floor(x.file?.lastModified || 0)), file: x.file || null, galat: x.galat || '' }));
  const sampah = isi.length - daftar.length;
  if (!daftar.length) tolak(sampah ? `Di pilihan itu hanya ada ${sampah} berkas sistem. Pilih berkas atau folder lain.` : 'Tidak ada berkas di pilihan itu. Pilih berkas atau folder lain.');
  if (daftar.length > maks) tolak(`Pilihan itu berisi ${tulisBulat(daftar.length)} berkas, paling banyak ${tulisBulat(maks)}. Pilih folder yang lebih dalam.`);
  const panjang = daftar.find((x) => x.letak.length > MAKS.letak);
  if (panjang) tolak(`Nama dan letak satu berkas terlalu panjang (${tulisBulat(panjang.letak.length)} huruf, paling banyak ${tulisBulat(MAKS.letak)}): ${tampilNama(panjang.letak.slice(0, 60))}...`);
  const byte = daftar.reduce((a, x) => a + x.ukuran, 0);
  if (byte > MAKS.byte) tolak(`Pilihan itu ${tulisUkuran(byte)}, paling banyak ${tulisUkuran(MAKS.byte)} sekali periksa. Pilih sebagian dulu.`);
  return { daftar, sampah, byte, folder: sefolder ? atas : '' };
}
