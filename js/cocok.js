// Mencocokkan berkas yang diharapkan dengan berkas hasil. Satu berkas hasil hanya memenuhi SATU yang diharapkan. Murni.
import { namaDari } from './berkas.js';
import { MAKS } from './skema.js';

function kelompok(l, kunci) {
  const m = new Map();
  for (const x of l) { const k = kunci(x); if (m.has(k)) m.get(k).push(x); else m.set(k, [x]); }
  return m;
}
// harap: [[letak, ukuran, ubah, hash]]. hasil: [{ letak, ukuran, ubah, hash }], hash kosong = tidak bisa dibaca.
// Hasil: { baris: [{ s, a, h, mirip }] seurut harap, sisa: berkas hasil yang tidak terpakai }.
// s: sama, pindah (sama persis, nama atau letak berubah), beda, takbaca, belum.
export function cocokkan(harap, hasil) {
  const A = harap.map(([letak, ukuran, ubah, hash], i) => ({ i, letak, nama: namaDari(letak), ukuran, ubah, hash }));
  const H = hasil.map((x) => ({ ...x, nama: namaDari(x.letak), pakai: false }));
  const baris = new Array(A.length).fill(null);
  const pasang = (a, h, s) => { h.pakai = true; baris[a.i] = { s, a, h }; };
  const bebasA = () => A.filter((a) => !baris[a.i]);
  const bebasH = (baca) => H.filter((h) => !h.pakai && !!h.hash === baca);
  // Tahap yang memakai kunci sama persis: dipasangkan satu-satu menurut urutan.
  const tahap = (kunciA, kunciH, s, baca = true) => {
    const ada = kelompok(bebasH(baca), kunciH);
    for (const a of bebasA()) { const h = ada.get(kunciA(a))?.shift(); if (h) pasang(a, h, s); }
  };
  // Nama sama, dan hanya satu pasangan yang mungkin di antara semua yang tersisa.
  const tunggal = (s, baca) => {
    const ada = kelompok(H.filter((h) => !h.pakai), (h) => h.nama);
    for (const [nama, l] of kelompok(bebasA(), (a) => a.nama)) {
      const c = ada.get(nama) || [];
      if (l.length === 1 && c.length === 1 && !!c[0].hash === baca) pasang(l[0], c[0], s);
    }
  };
  const isiLetak = (x) => `${x.hash}\n${x.letak}`;
  const isiNama = (x) => `${x.hash}\n${x.nama}`;
  tahap(isiLetak, isiLetak, 'sama');
  tahap(isiNama, isiNama, 'pindah');
  tahap((x) => x.hash, (x) => x.hash, 'pindah');
  tahap((x) => x.letak, (x) => x.letak, 'beda');
  tunggal('beda', true);
  tahap((x) => x.letak, (x) => x.letak, 'takbaca', false);
  tunggal('takbaca', false);
  const sisa = H.filter((h) => !h.pakai);
  const mirip = kelompok(sisa, (h) => h.nama.toLowerCase());
  for (const a of bebasA()) baris[a.i] = { s: 'belum', a, h: null, mirip: mirip.get(a.nama.toLowerCase())?.length || 0 };
  return { baris, sisa };
}

const URUT = { beda: 0, takbaca: 1, belum: 2, pindah: 3, sama: 4 };
export const BERMASALAH = ['beda', 'takbaca', 'belum'];
// Hitungan lengkap, dan rincian yang disimpan. Bermasalah dulu; yang sama ikut hanya kalau berkasnya sedikit.
export function ringkaskan({ baris, sisa }, { sampah = 0, at, maks = MAKS.rinci, hanyaMasalah = false }) {
  const n = { sama: 0, pindah: 0, beda: 0, takbaca: 0, belum: 0 };
  for (const b of baris) n[b.s] += 1;
  const ringkas = {
    at, jumlah: baris.length, sama: n.sama + n.pindah, pindah: n.pindah, beda: n.beda, kosong: baris.filter((b) => b.s === 'beda' && b.h.ukuran === 0).length,
    takbaca: n.takbaca, belum: n.belum, lain: sisa.length, lainTakbaca: sisa.filter((h) => !h.hash).length, sampah,
  };
  const ikut = baris.filter((b) => (hanyaMasalah ? b.s === 'beda' || b.s === 'takbaca' : b.s !== 'sama' || baris.length <= MAKS.rinciSama));
  const rinci = ikut.sort((x, y) => URUT[x.s] - URUT[y.s] || x.a.i - y.a.i).slice(0, maks)
    .map(({ s, a, h, mirip }) => [s, a.letak, a.ukuran, a.ubah, ...(h ? [h.letak, h.ukuran, h.ubah] : ['', mirip, 0])]);
  return { ringkas, rinci };
}
