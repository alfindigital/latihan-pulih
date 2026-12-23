// Angka bulat dan desimal pendek bergaya Indonesia. Murni.
import { tolak } from './galat.js';

export const tulisBulat = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export const kosong = (x) => x === undefined || x === null || String(x).trim() === '';
export function isiBulat(x, label, lo, hi) {
  const t = String(x ?? '').trim();
  if (!/^\d{1,9}$/.test(t)) tolak(`${label} harus angka bulat, misalnya ${lo}.`);
  const n = Number(t);
  if (n < lo || n > hi) tolak(`${label} paling sedikit ${tulisBulat(lo)}, paling banyak ${tulisBulat(hi)}.`);
  return n;
}
// "1,5" jam = 90 menit. Titik juga diterima sebagai koma.
export function isiMenit(x, satuan, label, maks) {
  const t = String(x ?? '').trim().replace('.', ',');
  if (!/^\d{1,6}(,\d{1,2})?$/.test(t)) tolak(`${label} harus angka, misalnya 45 atau 1,5.`);
  const n = Math.round(Number(t.replace(',', '.')) * (satuan === 'jam' ? 60 : 1));
  if (n < 1 || n > maks) tolak(`${label} paling sedikit 1 menit, paling lama ${tulisBulat(maks / 1440)} hari.`);
  return n;
}
const desimal = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
export function tulisUkuran(b) {
  if (b < 1000) return `${b} byte`;
  if (b < 1e6) return `${desimal(b / 1e3)} KB`;
  if (b < 1e9) return `${desimal(b / 1e6)} MB`;
  return `${desimal(b / 1e9)} GB`;
}
