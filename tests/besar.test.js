// Lebih dari 512 MB: panjang dalam bit melewati 32 bit. Satu potongan dipakai berulang, jadi tidak memakan memori.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Sha256 } from '../js/sha256.js';

test('541 MB lebih 3 byte sama dengan node:crypto', () => {
  const d = new Uint8Array(4 * 1024 * 1024).map((_, i) => (i * 31) & 255);
  const a = new Sha256(), b = createHash('sha256');
  for (let i = 0; i < 129; i += 1) { a.tambah(d); b.update(d); }
  a.tambah(d.subarray(0, 3)); b.update(d.subarray(0, 3));
  assert.ok(a.panjang * 8 > 2 ** 32);
  assert.equal(a.hex(), b.digest('hex'));
});
