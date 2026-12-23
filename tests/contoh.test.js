// Data contoh: empat keadaan yang dijanjikan, kapan pun dibuka.
import test from 'node:test';
import assert from 'node:assert/strict';
import { memDb } from './memdb.js';
import { jam } from './bantu.js';
import { isiContoh } from '../js/contoh.js';
import { createRepo } from '../js/repo.js';
import { urutanHalaman, riwayat } from '../js/keadaan.js';
import { hariDari } from '../js/tanggal.js';

test('satu berhasil, satu berbeda dua berkas, satu belum pernah, satu lewat jadwal', async () => {
  for (const t of [jam('2027-02-05', 9), jam('2027-03-15', 0, 5), jam('2026-11-01', 23, 59)]) {
    const db = memDb();
    await isiContoh(db, t);
    const s = await createRepo({ db, contoh: true, now: () => t }).muat();
    assert.equal(s.rusak.length, 0);
    assert.deepEqual(urutanHalaman(s, hariDari(t)).map((x) => [x.kelas, x.d.nama]), [['gagal', 'Foto produk'], ['pernah', 'Nota pemasok'], ['lewat', 'Daftar pelanggan'], ['sisa', 'Catatan kas']]);
    assert.equal(riwayat(s).find((l) => l.nama === 'Foto produk').hasil.beda, 2);
    assert.ok([...s.sidik.values()].every((m) => m.at <= t));
  }
});
