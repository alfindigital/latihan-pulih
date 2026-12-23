// Lama, umur cadangan, dan jadwal ulang. Lama dihitung dari waktu nyata (ms), jadi zona waktu tidak berpengaruh. Murni.
import { hariDari, geser, selisih, tulisHari } from './tanggal.js';

const MENIT = 60000, JAM = 60 * MENIT, HARI = 24 * JAM;
export const LAMA_MAKS = 7 * HARI;
const p = (n) => String(n).padStart(2, '0');
const jamDari = (ms, tanda) => { const d = new Date(ms); return `${p(d.getHours())}${tanda}${p(d.getMinutes())}`; };
export const tulisWaktu = (ms) => `${tulisHari(hariDari(ms))} ${jamDari(ms, '.')}`;
export const keIsian = (ms) => `${hariDari(ms)}T${jamDari(ms, ':')}`;
// Isian datetime-local jadi ms. null = belum lengkap atau jamnya tidak ada (dilompati pergantian jam musim).
export function dariIsian(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(s || '');
  if (!m) return null;
  const ms = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
  return Number.isFinite(ms) && keIsian(ms) === s.slice(0, 16) ? ms : null;
}
// null = tidak bisa dihitung (jam perangkat mundur, atau lebih dari 7 hari).
export function lamaPulih(l) {
  if (l.mulai === null || l.kembali === null) return null;
  const n = l.kembali - l.mulai;
  return n < 0 || n > LAMA_MAKS ? null : n;
}
export const umurCadangan = (l) => (l.cadanganAt === null || l.mulai === null || l.cadanganAt > l.mulai ? null : l.mulai - l.cadanganAt);
// Dua satuan terbesar, dipotong ke bawah.
export function tulisLama(ms) {
  if (ms < 1000) return 'kurang dari 1 detik';
  if (ms < MENIT) return `${Math.floor(ms / 1000)} detik`;
  const h = Math.floor(ms / HARI), j = Math.floor((ms % HARI) / JAM), m = Math.floor((ms % JAM) / MENIT);
  const l = h ? [[h, 'hari'], [j, 'jam']] : [[j, 'jam'], [m, 'menit']];
  return l.filter(([n]) => n).map(([n, s]) => `${n} ${s}`).join(' ');
}
export const tulisMenit = (n) => tulisLama(n * MENIT);
// Dibanding batas yang diinginkan. Kosong = tidak ada yang bisa dibandingkan.
export function bandingBatas(l, batas) {
  const lama = lamaPulih(l);
  if (batas === null || lama === null || l.wakil) return '';
  const lebih = lama - batas * MENIT;
  return lebih > 0 ? `Lebih lama ${tulisLama(lebih)} dari batasmu (${tulisMenit(batas)}).` : `Tidak melewati batasmu (${tulisMenit(batas)}).`;
}
// { tgl, sisa }: sisa hari sampai jadwal, 0 = hari ini, minus = sudah lewat.
export function jadwal(tgl, ulang, hariIni) {
  if (!ulang || !tgl) return null;
  const ke = geser(tgl, ulang);
  return { tgl: ke, sisa: selisih(hariIni, ke) };
}
export const tulisJadwal = (x) => (x.sisa === 0 ? 'jadwalnya hari ini' : x.sisa < 0 ? `lewat ${-x.sisa} hari` : `latihan berikutnya ${tulisHari(x.tgl)}`);
