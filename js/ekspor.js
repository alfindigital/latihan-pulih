// CSV riwayat latihan. Murni.
import { csv } from './teks.js';
import { riwayat, putusan } from './keadaan.js';
import { lamaPulih, umurCadangan, tulisWaktu } from './waktu.js';
import { TEMPAT, SUMBER } from './skema.js';

const menit = (ms) => (ms === null ? 'tidak bisa dihitung' : Math.floor(ms / 60000));
export const csvRiwayat = (s, hariIni, contoh) => csv([['Riwayat Latihan Pulih'], ['Dibuat', hariIni], ...(contoh ? [['DATA CONTOH, semuanya karangan']] : []), [],
  ['Tanggal', 'Data', 'Hasil', 'Jumlah berkas', 'Sama persis', 'Di antaranya nama atau letak berubah', 'Berbeda', 'Tidak bisa dibaca', 'Belum kembali', 'Tidak ikut diperiksa', 'Berkas lain', 'Diambil dari', 'Tempat cadangan', 'Keterangan tempat', 'Waktu cadangan dibuat', 'Mulai memulihkan', 'Lama (menit)', 'Batas (menit)', 'Waktu tidak mewakili karena', 'Umur cadangan (menit)', 'Berkas asli tidak berubah'],
  ...riwayat(s).map((l) => {
    const r = l.hasil, umur = umurCadangan(l);
    return [l.tgl, l.nama, putusan(l), r.jumlah, r.sama, r.pindah, r.beda, r.takbaca, r.belum, l.lewat, r.lain, SUMBER[l.sumber], TEMPAT[l.tempat], l.ket, l.cadanganAt === null ? 'tidak diketahui' : tulisWaktu(l.cadanganAt), tulisWaktu(l.mulai),
      menit(lamaPulih(l)), l.batas ?? '', l.wakil, l.cadanganAt === null ? 'tidak diketahui' : menit(umur), l.asli ? `${l.asli.sama} dari ${l.asli.jumlah}` : 'belum diperiksa'];
  })]);
