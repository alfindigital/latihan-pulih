// Temuan peninjau putaran 1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, h, jam, tolakTetap } from './bantu.js';
import { hitungBerkas } from '../js/sha256.js';
import { susunPilihan } from '../js/berkas.js';
import { cocokkan, ringkaskan } from '../js/cocok.js';
import { berhasil, keadaan, urutanHalaman, riwayat } from '../js/keadaan.js';
import { susunLembar, teksLembar } from '../js/lembar.js';
import { csvRiwayat } from '../js/ekspor.js';
import { tandaPeriksa } from '../js/repo.js';

// Yang diberikan Chrome untuk jalur lebih dari 259 huruf: ukuran 0, slice() diam-diam kosong, arrayBuffer() gagal.
const takTerjangkau = () => ({ name: 'kas.csv', size: 0, lastModified: 5, slice: () => new Blob([]), arrayBuffer: async () => { throw new DOMException('x', 'NotFoundError'); } });
test('berkas tak terjangkau yang dilaporkan 0 byte tidak pernah punya sidik, berkas kosong sungguhan tetap punya', async () => {
  assert.deepEqual(await hitungBerkas([takTerjangkau(), new Blob([]), new Blob(['a'])]), [{ galat: 'NotFoundError' }, { hash: h('') }, { hash: h('a') }]);
  const membesar = { size: 0, slice: () => new Blob([]), arrayBuffer: async () => new ArrayBuffer(3) };
  assert.deepEqual(await hitungBerkas([membesar]), [{ galat: 'Error' }]);
  // sidiknya tercatat kosong sungguhan, yang kembali tak terjangkau: tidak dihitung sama
  const p = susunPilihan([{ jalan: 'K/kas.csv', file: takTerjangkau(), galat: '' }]);
  const [x] = await hitungBerkas(p.daftar.map((d) => d.file));
  const r = ringkaskan(cocokkan([['kas.csv', 0, 5, h('')]], [{ ...p.daftar[0], hash: x.hash || '' }]), { at: 1 });
  assert.equal(r.ringkas.sama, 0);
  assert.equal(r.ringkas.takbaca, 1);
});
test('berkas yang tidak masuk sidik disebut di hasil, halaman pertama, lembar, dan CSV, juga sesudah sidik diganti', async () => {
  const w = dunia();
  const d = await w.data();
  const isi = { 'K/a.txt': 'a' };
  await w.sidik(d, isi, { lewat: 2 });
  const l = await w.latih(d, isi);
  assert.ok(berhasil(l));
  assert.equal(l.lewat, 2);
  w.maju(10);
  await w.sidik(d, { 'K/a.txt': 'b' });
  const s = await w.s(), data = await w.get('data', d);
  for (const t of [urutanHalaman(s, '2027-02-05')[0].alasan, teksLembar(susunLembar(data, l, '2027-02-05', s.sidik.get(data.sidik)))]) {
    assert.match(t, /2 berkas lain tidak ikut diperiksa karena tidak bisa dibaca/);
    assert.match(t, /sidiknya sudah diganti sesudah latihan ini/i);
  }
  assert.match(csvRiwayat(s, '2027-02-05'), /Tidak ikut diperiksa/);
  // tanpa yang terlewat dan tanpa sidik baru: tidak ada tambahan kalimat
  const e = await w.data();
  await w.sidik(e, isi);
  const m = await w.latih(e, isi);
  assert.doesNotMatch(keadaan(await w.get('data', e), m, '2027-02-05', (await w.s()).sidik.get((await w.get('data', e)).sidik)).alasan, /tidak ikut|diganti/i);
});
test('tanggal latihan adalah hari berkasnya kembali, bukan hari tombol Selesai ditekan', async () => {
  const w = dunia(jam('2027-01-05'));
  const d = await w.data({ ulang: '30' });
  await w.sidik(d, { 'K/a.txt': 'a' });
  const id = await w.mulai(d);
  await w.pulihkan(id);
  await w.periksa(id, { 'P/a.txt': 'a' });
  w.ke(jam('2027-03-20'));
  const l = await w.selesai(id);
  assert.equal(l.tgl, '2027-01-05');
  assert.equal(keadaan(await w.get('data', d), l, '2027-03-20').kelas, 'lewat');
  // jam perangkat dimundurkan sesudah berkasnya kembali: tanggalnya tidak pernah di masa depan
  const id2 = await w.mulai(d);
  await w.pulihkan(id2);
  await w.periksa(id2, { 'P/a.txt': 'a' });
  w.ke(jam('2027-02-01'));
  assert.equal((await w.selesai(id2)).tgl, '2027-02-01');
  assert.equal(riwayat(await w.s(), d)[0].id, id2);
});
test('mengganti jawaban asal sesudah hasil terlihat mengosongkan hasilnya', async () => {
  const w = dunia();
  const d = await w.data();
  await w.sidik(d, { 'K/a.txt': 'a' });
  const id = await w.mulai(d);
  await w.pulihkan(id);
  await w.periksa(id, { 'K/a.txt': 'a' }, 'asli');
  await w.repo.jawabSumber(id, await w.v(id), 'asli');
  assert.equal((await w.get('latihan', id)).hasil.sama, 1, 'jawaban yang sama tidak mengubah apa pun');
  await w.repo.jawabSumber(id, await w.v(id), 'pulih');
  const l = await w.get('latihan', id);
  assert.deepEqual([l.hasil, l.asli, l.sumber, l.langkah], [null, null, 'pulih', 4]);
  assert.equal(await w.repo.rincian(id), null);
  await tolakTetap(w, async () => w.repo.keLangkah(id, await w.v(id), 5), /belum diperiksa/);
});
test('jawaban asal yang diganti di tab lain saat berkas masih dihitung membuat hasilnya tidak dipakai', async () => {
  const w = dunia();
  const d = await w.data();
  await w.sidik(d, { 'K/a.txt': 'a' });
  const id = await w.mulai(d);
  await w.pulihkan(id);
  await w.repo.jawabSumber(id, await w.v(id), 'asli');
  const { tanda, x } = await w.hitungCocok(id, { 'K/a.txt': 'a' });
  await w.repo.jawabSumber(id, await w.v(id), 'pulih');
  await tolakTetap(w, () => w.repo.simpanHasil(id, tanda, x), /diubah di tab lain/);
  assert.notEqual(tanda, tandaPeriksa(await w.get('latihan', id)));
});
