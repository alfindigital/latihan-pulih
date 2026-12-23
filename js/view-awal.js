// Halaman pertama: yang sedang berjalan, lalu data penting menurut yang paling perlu dilatih.
import { h, button, link, hint, actions, judul, section, table, bertahap, unduh } from './ui.js';
import { app, aksi, mulaiContoh, hooks, idBaru } from './ctx.js';
import { acakByte } from './repo.js';
import { urutanHalaman, berjalan, riwayat, namaLatihan, putusan, kalimatSama } from './keadaan.js';
import { buatTiga } from './tiga.js';
import { tulisHari } from './tanggal.js';
import { lamaPulih, tulisLama } from './waktu.js';
import { tulisBulat } from './angka.js';
import { TEMPAT } from './skema.js';
import { pasangan } from './pasangan.js';
import { csvRiwayat } from './ekspor.js';
import { namaBerkas } from './teks.js';

export const tombolContoh = () => button('Lihat data contoh', () => aksi(async () => { hooks.buangUrung(); await mulaiContoh(); location.hash = '#/'; }), '', { id: 'lihat-contoh' });
export const tombolTiga = (cls = 'btn--primary') => button('Mulai latihan 3 berkas', () => aksi(async () => {
  location.hash = `#/latihan/${await app.repo.mulaiTiga(idBaru(), (kode) => buatTiga(acakByte, tulisHari(app.repo.hariIni()), kode))}`;
}), cls, { id: 'mulai-tiga' });
export const mulaiData = (d, label = 'Mulai latihan', cls = 'btn--primary') => button(label, () => aksi(async () => { location.hash = `#/latihan/${await app.repo.mulaiLatihan(idBaru(), d.id)}`; }), cls, { id: `latih-${d.id}`, 'aria-label': `${label}: ${d.nama}` });

export const langkahKe = (l) => (l.data ? `langkah ${l.langkah - 1} dari 5` : `langkah ${l.langkah} dari 6`);
const kotakJalan = (s, l) => h('li', { class: 'jalan' }, h('div', {}, h('b', {}, namaLatihan(s, l)), h('small', {}, `Sedang di ${langkahKe(l)}${l.mulai !== null && l.kembali === null ? ', waktunya berjalan' : ''}`)),
  link('Lanjutkan', `#/latihan/${l.id}`, 'btn--primary', { id: `lanjut-${l.id}`, 'aria-label': `Lanjutkan ${namaLatihan(s, l)}` }));

const LABEL = { gagal: 'Ulangi latihan', pernah: 'Mulai latihan', lewat: 'Mulai latihan', kini: 'Mulai latihan', sisa: 'Latihan lagi' };
function kotakData(s, { d, kelas, alasan }) {
  const jalan = berjalan(s, d.id)[0];
  return h('li', { class: `data data--${kelas}` }, h('a', { href: `#/penting/${d.id}`, class: 'data-isi' }, h('b', {}, d.nama), h('span', {}, alasan)),
    jalan ? h('span', { class: 'data-ket' }, 'latihan sedang berjalan') : s.sidik.has(d.sidik) ? mulaiData(d, LABEL[kelas], kelas === 'sisa' ? 'btn--small' : 'btn--small btn--primary') : link('Catat sidik', `#/penting/${d.id}`, 'btn--small', { 'aria-label': `Catat sidik ${d.nama}` }));
}
const GAMBARAN = [['sama', 'catatan.txt', 412, 0, 'catatan.txt', 412, 0], ['beda', 'penjualan.csv', 530, 0, 'penjualan.csv', 498, 0], ['belum', 'gambar.png', 7500, 0, '', 0, 0]];
export function viewAwal(s) {
  const D = app.repo.hariIni();
  const jalan = berjalan(s), data = urutanHalaman(s, D), tiga = riwayat(s, '');
  if (!jalan.length && !data.length && !tiga.length) {
    return [judul('Cadanganmu bisa dikembalikan?'),
      h('p', { class: 'lead' }, 'Coba pulihkan tiga berkas kecil dari cadangan, lalu lihat apakah isinya kembali sama persis dan berapa lama prosesnya.'),
      actions(tombolTiga('btn--primary btn--besar'), tombolContoh()),
      h('figure', { class: 'gambaran' }, h('figcaption', {}, 'Begini hasilnya nanti dibaca (karangan)'), pasangan(GAMBARAN)),
      hint('Aplikasi ini hanya membaca berkas yang kamu pilih dan membandingkan isinya. Ia tidak membuat cadangan dan tidak tahu dari mana berkas itu diambil.')];
  }
  return [judul('Latihan'),
    jalan.length ? section('Sedang berjalan', h('ul', { class: 'daftar-jalan' }, jalan.map((l) => kotakJalan(s, l)))) : null,
    data.length ? section('Data penting', bertahap('lagi-data', 'daftar-data', data, (x) => kotakData(s, x)))
      : section('Berkas usahamu sendiri', h('p', {}, 'Catat satu data penting, misalnya catatan kas, lalu latih memulihkannya.'), actions(link('Catat data penting', '#/penting/baru', 'btn--primary', { id: 'data-baru' }))),
    section('Latihan 3 berkas', tiga.length ? h('p', {}, h('a', { href: `#/latihan/${tiga[0].id}`, class: 'tautan' }, `Terakhir ${tulisHari(tiga[0].tgl)}: ${putusan(tiga[0]).toLowerCase()}, ${kalimatSama(tiga[0].hasil)}`)) : hint('Berkas karangan dari aplikasi ini, untuk mencoba caranya dulu.'),
      actions(berjalan(s, '').length ? null : tombolTiga(''), riwayat(s).length ? link('Riwayat semua latihan', '#/riwayat', '', { id: 'ke-riwayat' }) : null))];
}

export const tabelRiwayat = (l, denganNama = false) => table(`${tulisBulat(l.length)} latihan`, ['Tanggal', ...(denganNama ? ['Data'] : []), 'Hasil', 'Lama', 'Tempat cadangan'], l.map((x) => {
  const lama = lamaPulih(x);
  return [h('a', { href: `#/latihan/${x.id}`, class: 'tautan' }, tulisHari(x.tgl)), ...(denganNama ? [x.nama] : []), `${putusan(x)}, ${kalimatSama(x.hasil)}${x.lewat ? `, ${tulisBulat(x.lewat)} tidak ikut diperiksa` : ''}`, `${lama === null ? 'tidak bisa dihitung' : tulisLama(lama)}${x.wakil ? ' (tidak mewakili)' : ''}`, x.ket ? `${TEMPAT[x.tempat]}: ${x.ket}` : TEMPAT[x.tempat]];
}));
export function viewRiwayat(s) {
  const l = riwayat(s);
  return [judul('Riwayat latihan'), l.length ? [
    actions(button('Unduh CSV', () => aksi(async () => { unduh(namaBerkas('riwayat', app.repo.hariIni(), 'csv'), csvRiwayat(s, app.repo.hariIni(), app.contoh), 'text/csv'); hooks.kabar('CSV riwayat diunduh.'); }), '', { id: 'csv' })),
    tabelRiwayat(l.slice(0, 200), true), l.length > 200 ? hint(`Tampil 200 terbaru dari ${tulisBulat(l.length)}. Selebihnya ada di CSV dan di halaman tiap data.`) : null]
    : [h('p', {}, 'Belum ada latihan yang selesai.'), actions(tombolTiga())]];
}
