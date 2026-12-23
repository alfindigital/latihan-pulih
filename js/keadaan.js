// Putusan satu latihan, keadaan tiap data penting, dan urutan halaman pertama. Murni.
import { jadwal, tulisJadwal } from './waktu.js';
import { tulisHari } from './tanggal.js';
import { tulisBulat } from './angka.js';
import { NAMA_TIGA } from './skema.js';

const semuaSama = (l) => !!l.hasil && l.hasil.sama === l.hasil.jumlah;
export const berhasil = (l) => semuaSama(l) && l.sumber === 'pulih';
export const kalimatSama = (r) => `${tulisBulat(r.sama)} dari ${tulisBulat(r.jumlah)} isinya sama persis`;
export const putusan = (l) => (berhasil(l) ? 'Berhasil' : semuaSama(l) ? 'Belum membuktikan pemulihan' : 'Belum berhasil');
// Apa yang kurang, satu alasan per butir. Kosong = berhasil.
export function kekurangan(l) {
  const r = l.hasil, out = [];
  if (r.belum) out.push(`${tulisBulat(r.belum)} belum kembali`);
  if (r.takbaca) out.push(`${tulisBulat(r.takbaca)} tidak bisa dibaca`);
  if (r.beda) out.push(`${tulisBulat(r.beda)} isinya berbeda${r.kosong ? ` (${tulisBulat(r.kosong)} di antaranya kosong)` : ''}`);
  if (l.sumber === 'asli') out.push('yang diperiksa dari folder asli, jadi belum membuktikan pemulihan');
  if (l.sumber === 'ragu') out.push('asal berkasnya tidak yakin, jadi belum membuktikan pemulihan');
  return out;
}
// Berkas yang sejak awal tidak masuk sidik: tidak ikut diperiksa, jadi selalu disebut di samping hasilnya.
export const tidakIkut = (l) => (l.lewat ? `${tulisBulat(l.lewat)} berkas lain tidak ikut diperiksa karena tidak bisa dibaca saat sidik dicatat` : '');
// Satu saran, menurut kekurangan yang paling dulu perlu dibereskan. ke = '' kalau tidak ada halaman yang dituju.
export function saran(l) {
  const r = l.hasil;
  const lagi = 'pulihkan lagi ke folder baru, jangan menimpa yang asli';
  if (r.belum) return `Buka cadanganmu dan lihat apakah berkas yang belum kembali memang ada di situ. Kalau ada, ${lagi}. Kalau tidak ada, cara mencadangkannya yang perlu dibetulkan.`;
  if (r.takbaca) return `Coba salin berkas yang tidak bisa dibaca itu dari cadangan sekali lagi, ke folder baru yang letaknya pendek (misalnya langsung di dalam Dokumen), jangan menimpa yang asli. Lalu latihan lagi.`;
  if (r.beda) return 'Buka berkas yang berbeda itu dari folder hasil pemulihan dengan programnya, lalu bandingkan isinya dengan yang asli.';
  if (l.sumber !== 'pulih') return `Ulangi latihannya: ${lagi}, lalu pilih berkas dari folder baru itu.`;
  return l.data ? 'Simpan lembar pulih di luar komputer ini, supaya langkahnya masih ada saat komputernya rusak.' : 'Lanjutkan dengan berkas usahamu sendiri: catat satu data penting, lalu latih memulihkannya.';
}

export const selesaiTerbaru = (a, b) => b.nomor - a.nomor || b.selesai - a.selesai || (a.id < b.id ? 1 : -1);
export const riwayat = (s, dataId) => [...s.latihan.values()].filter((l) => l.selesai !== null && (dataId === undefined || l.data === dataId)).sort(selesaiTerbaru);
export const berjalan = (s, dataId) => [...s.latihan.values()].filter((l) => l.selesai === null && (dataId === undefined || l.data === dataId)).sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
export const namaLatihan = (s, l) => l.nama || (l.data ? s.data.get(l.data)?.nama : NAMA_TIGA) || '';
// Sidik yang dipakai latihan ini masih yang sekarang?
export function sidikDiganti(d, sidik, l) {
  if (!d || !sidik || d.sidik === l.sidik) return '';
  return sidik.at >= l.selesai ? 'sidiknya sudah diganti sesudah latihan ini' : 'sidiknya sudah diganti saat latihan ini berjalan';
}
export const KELAS = ['gagal', 'pernah', 'lewat', 'kini', 'sisa'];
// terakhir: latihan selesai yang paling baru, atau undefined.
export function keadaan(d, terakhir, hariIni, sidik) {
  if (!terakhir) return { kelas: 'pernah', alasan: 'Belum pernah dilatih', terakhir: null, jadwal: null };
  const catatan = [tidakIkut(terakhir), sidikDiganti(d, sidik, terakhir)].filter(Boolean).map((x) => `. ${x[0].toUpperCase()}${x.slice(1)}`).join('');
  if (!berhasil(terakhir)) return { kelas: 'gagal', alasan: `Latihan terakhir (${tulisHari(terakhir.tgl)}): ${putusan(terakhir).toLowerCase()}, ${kalimatSama(terakhir.hasil)}${catatan}`, terakhir, jadwal: null };
  const j = jadwal(terakhir.tgl, d.ulang, hariIni);
  const kelas = !j || j.sisa > 0 ? 'sisa' : j.sisa === 0 ? 'kini' : 'lewat';
  return { kelas, alasan: `Berhasil ${tulisHari(terakhir.tgl)}, ${j ? tulisJadwal(j) : 'jadwal ulang belum diisi'}${catatan}`, terakhir, jadwal: j };
}
export function urutanHalaman(s, hariIni) {
  const akhir = new Map();
  for (const l of s.latihan.values()) {
    if (l.selesai === null || !l.data) continue;
    const x = akhir.get(l.data);
    if (!x || selesaiTerbaru(l, x) < 0) akhir.set(l.data, l);
  }
  return [...s.data.values()].map((d) => ({ d, ...keadaan(d, akhir.get(d.id), hariIni, s.sidik.get(d.sidik)) }))
    .sort((a, b) => KELAS.indexOf(a.kelas) - KELAS.indexOf(b.kelas) || (a.jadwal?.sisa ?? 1e9) - (b.jadwal?.sisa ?? 1e9) || a.d.nama.localeCompare(b.d.nama, 'id') || (a.d.id < b.d.id ? -1 : 1));
}
