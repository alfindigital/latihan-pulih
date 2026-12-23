// Motif aplikasi ini: dua kolom "asli | kembali" dengan tanda di tengahnya. Keadaan selalu tertulis, bukan hanya warna.
import { h, nama } from './ui.js';
import { tulisUkuran, tulisBulat } from './angka.js';
import { tulisWaktu } from './waktu.js';

const TANDA = { sama: '=', pindah: '=', beda: '≠', takbaca: '?', belum: '...' };
// r: [keadaan, letak asli, ukuran, ubah, letak kembali, ukuran, ubah]. Untuk "belum", kolom ke-6 = jumlah berkas lain yang bernama sama.
export function alasanBaris([s, , ua, , , uh], asli = false) {
  if (s === 'sama') return asli ? 'Tidak berubah.' : 'Sama persis.';
  if (s === 'pindah') return 'Sama persis, nama atau letak berubah.';
  if (s === 'takbaca') return 'Tidak bisa dibaca, jadi tidak dihitung sama.';
  if (s === 'belum') return uh ? `Belum kembali. Ada ${tulisBulat(uh)} berkas lain bernama sama, tetapi tidak bisa dipastikan pasangannya.` : 'Belum kembali.';
  if (uh === 0) return 'Berbeda: yang ini kosong (0 byte).';
  return ua === uh ? 'Berbeda, walau ukurannya sama.' : `Berbeda: ${tulisUkuran(ua)} jadi ${tulisUkuran(uh)}.`;
}
const sel = (letak, ukuran, ubah) => h('div', { class: 'sel' }, nama(letak), h('small', {}, tulisUkuran(ukuran)), ubah ? h('small', {}, `diubah ${tulisWaktu(ubah)}`) : null);
export function barisPasang(r, asli = false) {
  const [s, la, ua, ta, lh, uh, th] = r;
  return h('li', { class: `pasang pasang--${s}` }, sel(la, ua, ta), h('span', { class: 'tanda', 'aria-hidden': 'true' }, TANDA[s]),
    s === 'belum' ? h('div', { class: 'sel sel--kosong' }, 'belum ada') : sel(lh, uh, th), h('p', { class: 'pasang-ket' }, alasanBaris(r, asli)));
}
export const pasangan = (l, { kiri = 'Asli', kanan = 'Kembali', asli = false } = {}) => h('div', { class: 'pasangan' },
  h('div', { class: 'pasang-kepala' }, h('b', {}, kiri), h('b', {}, kanan)), h('ul', {}, l.map((r) => barisPasang(r, asli))));
