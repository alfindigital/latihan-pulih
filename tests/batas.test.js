// Di batas: cadangan terbesar di bawah batas berkas dan pulih utuh, halaman tetap cepat, dan peringatan muncul sebelum penuh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, h, HARI, tolakTetap } from './bantu.js';
import { BATAS, MAKS, MAKS_BEKAL, MAKS_BERKAS, PANJANG as P, STORES, berbentuk } from '../js/skema.js';
import { susunCadangan, bacaCadangan } from '../js/cadangan.js';
import { hampirPenuh, oktet, barisSidik } from '../js/repo.js';
import { urutanHalaman, riwayat } from '../js/keadaan.js';
import { cocokkan, ringkaskan } from '../js/cocok.js';
import { csvRiwayat } from '../js/ekspor.js';
import { sha256 } from '../js/sha256.js';

const x = (n) => '\u{20000}'.repeat(n); // 4 byte per huruf
const id = (a, i) => `${a}${String(i).padStart(23, '0')}`;
const larik = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const T = 8e15, H = 'f'.repeat(64);
const ringkas = (n) => ({ at: T, jumlah: 5000, sama: 0, pindah: 0, beda: 5000, kosong: 5000, takbaca: 0, belum: 0, lain: 5000, lainTakbaca: 5000, sampah: 1e9, simpan: n });
const latihan = (i, f = {}) => ({
  id: id('l', i), v: 1e9, at: T, data: id('d', i % 100), kode: '', langkah: 6, sidik: id('s', i % 100), sidikAt: T, lewat: MAKS.sidik, unduh: [], tahu: 'ya', tempat: 'flashdisk', ket: x(P.ket), cadanganAt: 1, mulai: T, kembali: T, sumber: 'pulih',
  hasil: ringkas(500), asli: ringkas(100), wakil: x(P.alasan), ruang: 0, nomor: 1e9 - i, selesai: T, tgl: HARI, nama: x(P.nama), batas: MAKS.batas, ...f,
});
// Semua penuh. panjang = letak berkas sepanjang ruang yang tersedia; kalau tidak, nama yang wajar.
function penuh(panjang) {
  const nama = (i, n) => (panjang ? `${i}-${'"'.repeat(n)}` : `Folder/2026/berkas penjualan ${i}.xlsx`);
  const isiSidik = larik(100, (i) => ({ id: id('s', i), baris: larik(500, (j) => [nama(j, 185), 1e15, T, H]) }));
  const sidik = isiSidik.map((r, i) => { const t = JSON.stringify(r.baris); return { id: r.id, v: 1e9, at: T, data: id('d', i), jumlah: 500, byte: 1e15, folder: x(100), sampah: 1e9, lewat: 5000, ruang: Buffer.byteLength(t), cek: sha256(t) }; });
  const rinci = (n) => larik(n, (j) => ['beda', nama(j, 5), 12345678, 1.7e12, nama(j, 5), 0, 1.7e12]);
  const rincian = larik(BATAS.latihan, (i) => ({ id: id('l', i), hasil: rinci(panjang ? 370 : 250), asli: rinci(panjang ? 100 : 20) }));
  const data = larik(BATAS.data, (i) => ({ id: id('d', i), v: 1e9, at: T, nama: x(P.nama - 3) + String(i).padStart(3, '0'), asal: x(P.tempat), cadangan: larik(3, () => x(P.tempat)), buka: x(P.buka), langkah: x(P.langkah), ulang: 1, batas: MAKS.batas, sidik: id('s', i) }));
  return { s: { data, sidik, latihan: rincian.map((r, i) => latihan(i, { ruang: oktet(r) })) }, isi: { isiSidik, rincian, bekal: [] } };
}
const peta = (s) => ({ ...Object.fromEntries(STORES.map((k) => [k, new Map(s[k].map((r) => [r.id, r]))])), kv: {}, rusak: [] });
const total = (l, k) => l.reduce((a, r) => a + r[k], 0);

test('cadangan terbesar di bawah batas berkas dan pulih utuh', async () => {
  const { s, isi } = penuh(true);
  for (const k of ['data', 'sidik', 'latihan']) assert.ok(s[k].every((r) => berbentuk(k, r)), k);
  assert.equal(total(s.sidik, 'jumlah'), MAKS.baris);
  // kasus ujinya memang mendekati ruang yang tersedia, tidak melebihinya
  for (const [n, maks] of [[total(s.sidik, 'ruang'), MAKS.byteSidik], [total(s.latihan, 'ruang'), MAKS.byteRinci]]) assert.ok(n <= maks && n > maks * 0.8, `${n} dari ${maks}`);
  const blob = new Blob(susunCadangan(peta(s), isi, T));
  assert.ok(blob.size + MAKS_BEKAL <= MAKS_BERKAS, `${blob.size} > ${MAKS_BERKAS}`);
  assert.ok(blob.size > MAKS_BERKAS * 0.75, `batas terlalu longgar: ${blob.size} dari ${MAKS_BERKAS}`);
  const p = await bacaCadangan(blob);
  assert.equal(p.rusak.length, 0);
  const w = dunia();
  await w.repo.pulihkan(p);
  const st = await w.s();
  assert.deepEqual([st.data.size, st.latihan.size, barisSidik(st), st.rusak.length], [100, 1000, 50000, 0]);
  assert.equal((await w.repo.isiSidik(id('s', 7))).length, 500);
});
test('satu catatan terpanjang tidak melebihi perkiraan byte-nya', () => {
  const { s } = { s: penuh(true).s };
  const maks = { data: 13400, sidik: 800, latihan: 3300 };
  for (const [k, n] of Object.entries(maks)) { const b = Math.max(...s[k].slice(0, 5).map((r) => oktet([k, r]) + 2)); assert.ok(b <= n && b > n * 0.8, `${k}: ${b} dari ${n}`); }
});
test('cadangan yang isinya melebihi batas ditolak', async () => {
  const { s } = penuh(false);
  const lebih = { ...peta({ data: [...s.data, { ...s.data[0], id: 'lebih', sidik: '' }], sidik: [], latihan: [] }) };
  await assert.rejects(async () => bacaCadangan(new Blob(susunCadangan(lebih, { isiSidik: [], rincian: [], bekal: [] }, 1))), /melebihi batas/);
});
test('di batas, halaman pertama, CSV, dan pencocokan 5.000 berkas tetap cepat', async () => {
  const { s, isi } = penuh(false);
  const w = dunia();
  await w.db.tx('readwrite', async (t) => { for (const k of STORES) await t.putMany(k, s[k]); for (const k of Object.keys(isi)) await t.putMany(k, isi[k]); await t.put('kv', { k: 'rev', v: 9 }); });
  const ukur = async (nama, maks, fn) => { const a = performance.now(); const r = await fn(); const n = performance.now() - a; assert.ok(n < maks, `${nama}: ${Math.round(n)} ms`); return r; };
  const st = await ukur('muat', 3000, () => w.s());
  assert.equal(st.rusak.length, 0);
  await ukur('urutan halaman', 300, () => urutanHalaman(st, HARI));
  await ukur('CSV', 800, () => csvRiwayat(st, HARI));
  assert.equal(riwayat(st).length, 1000);
  const harap = larik(5000, (i) => [`f/${i % 70}/berkas ${i}.txt`, 1, 1, h(i % 4000)]);
  const hasil = larik(10000, (i) => ({ letak: `g/f/${i % 70}/berkas ${i}.txt`, ukuran: 1, ubah: 1, hash: h(i % 4500) }));
  const { ringkas: r } = await ukur('cocokkan', 800, () => ringkaskan(cocokkan(harap, hasil), { at: 1 }));
  assert.equal(r.sama, 5000);
  // penuh: ditolak dengan pesan dan jalan keluar
  await tolakTetap(w, () => w.data(), /Penyimpanan penuh: paling banyak 100 data penting/);
  await tolakTetap(w, () => w.mulai(id('d', 1)), /paling banyak 1\.000 latihan.*riwayat latihan lama/);
  await w.hapus('latihan', id('l', 5));
  await tolakTetap(w, () => w.tiga(), /Tempat sidik penuh.*Selesaikan latihan/);
  await w.mulai(id('d', 1));
  assert.deepEqual(hampirPenuh(await w.s()), ['data penting', 'latihan', 'berkas di semua sidik', ...(total(s.latihan, 'ruang') >= MAKS.byteRinci * 0.9 ? ['rincian hasil'] : [])]);
});
test('peringatan mulai 90 persen, bukan sebelumnya', async () => {
  const w = dunia();
  for (let i = 0; i < 89; i += 1) await w.data();
  assert.deepEqual(hampirPenuh(await w.s()), []);
  await w.data();
  assert.deepEqual(hampirPenuh(await w.s()), ['data penting']);
});
test('ruang rincian penuh: rincian baru dipotong, jumlahnya tetap lengkap', async () => {
  const w = dunia();
  const d = await w.data();
  await w.sidik(d, Object.fromEntries(larik(60, (i) => [`K/f${i}.txt`, String(i)])));
  const id2 = await w.mulai(d);
  await w.pulihkan(id2);
  await w.db.tx('readwrite', async (t) => { await t.put('latihan', latihan(1, { data: d, ruang: MAKS.byteRinci - 1500 })); await t.put('kv', { k: 'rev', v: 999 }); });
  const r = await w.periksa(id2, { 'K/lain.txt': 'x' });
  assert.equal(r.belum, 60);
  assert.ok(r.simpan > 0 && r.simpan < 60, `${r.simpan}`);
  const s = await w.s();
  assert.ok(total([...s.latihan.values()], 'ruang') <= MAKS.byteRinci);
});
