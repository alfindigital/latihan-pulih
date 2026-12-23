// Penghitung sidik diuji silang dengan node:crypto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Sha256, sha256, hitungBerkas, POTONGAN } from '../js/sha256.js';
import { acak, h } from './bantu.js';

const node = (d) => createHash('sha256').update(d).digest('hex');
test('ukuran tepi sama dengan node:crypto, sekaligus maupun dipotong-potong', () => {
  for (const n of [0, 1, 3, 55, 56, 57, 63, 64, 65, 119, 120, 127, 128, 129, 1000, 4096, 65537]) {
    const d = acak(n);
    assert.equal(sha256(d), node(d), `${n} byte`);
    for (const p of [1, 7, 55, 63, 64, 65, 200]) {
      if (n > 5000 && p < 50) continue;
      const s = new Sha256();
      for (let i = 0; i < n; i += p) s.tambah(d.subarray(i, i + p));
      assert.equal(s.hex(), node(d), `${n} byte per ${p}`);
    }
  }
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
test('berkas di sekitar batas potongan', async () => {
  const isi = [POTONGAN - 1, POTONGAN, POTONGAN + 1].map((n) => { const d = new Uint8Array(n).fill(9); d.set(acak(500), n - 500); return d; });
  const maju = [];
  assert.deepEqual(await hitungBerkas(isi.map((d) => new Blob([d])), (i, b) => maju.push([i, b])), isi.map((d) => ({ hash: node(d) })));
  assert.deepEqual(maju.at(-1), [3, POTONGAN * 3]);
  const kecil = acak(1000);
  for (const p of [1000, 999, 64, 7]) assert.deepEqual(await hitungBerkas([new Blob([kecil])], undefined, p), [{ hash: node(kecil) }]);
});
test('berkas yang gagal atau berubah di tengah tidak pernah punya sidik', async () => {
  const buruk = { size: 10, slice: () => ({ arrayBuffer: async () => { throw new DOMException('x', 'NotReadableError'); } }) };
  const susut = { size: 10, slice: () => ({ arrayBuffer: async () => new ArrayBuffer(4) }) };
  const maju = [];
  assert.deepEqual(await hitungBerkas([buruk, new Blob(['a']), susut], (i, b) => maju.push([i, b])), [{ galat: 'NotReadableError' }, { hash: h('a') }, { galat: 'Error' }]);
  assert.deepEqual(maju.at(-1), [3, 21], 'kemajuan tetap sampai penuh');
});
