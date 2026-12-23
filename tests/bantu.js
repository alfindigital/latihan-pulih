import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { memDb } from './memdb.js';
import { createRepo, tandaPeriksa } from '../js/repo.js';
import { cocokkan, ringkaskan } from '../js/cocok.js';
import { susunPilihan } from '../js/berkas.js';
import { hitungBerkas } from '../js/sha256.js';
import { buatTiga } from '../js/tiga.js';
import { keIsian } from '../js/waktu.js';
import { MAKS } from '../js/skema.js';

export const HARI = '2027-02-05';
export const jam = (hari, j = 9, m = 0) => { const [y, b, d] = hari.split('-').map(Number); return new Date(y, b - 1, d, j, m).getTime(); };
export const h = (s) => createHash('sha256').update(String(s)).digest('hex');
let benih = 1;
export const acak = (n) => Uint8Array.from({ length: n }, () => { benih = (Math.imul(benih, 1103515245) + 12345) >>> 0; return benih >>> 16 & 255; });
// Berkas dari { 'Folder/letak.txt': 'isi' }, seperti yang diberikan pemilih folder. null = tidak bisa dibaca.
export const pilihan = (o, ubah = 1e12) => Object.entries(o).map(([jalan, isi]) => ({ jalan, file: isi === null ? null : new File([isi], jalan.split('/').at(-1), { lastModified: ubah }), galat: isi === null ? 'NotReadableError' : '' }));
export async function hitung(o) {
  const p = susunPilihan(pilihan(o));
  const x = await hitungBerkas(p.daftar.map((d) => d.file || { size: 1, slice: () => ({ arrayBuffer: async () => { throw new DOMException('x', 'NotReadableError'); } }) }));
  return { ...p, daftar: p.daftar.map((d, i) => ({ ...d, hash: x[i].hash || '' })) };
}
export const kebaris = (p) => p.daftar.filter((d) => d.hash).map((d) => [d.letak, d.ukuran, d.ubah, d.hash]);

export function dunia(waktu = jam(HARI)) {
  const db = memDb();
  let n = 0;
  const w = {
    db, t: waktu,
    ke(t) { w.t = t; },
    maju(menit) { w.t += menit * 60000; },
    id: () => `i${(n += 1)}`,
    s: () => w.repo.muat(),
    async get(store, id) { return (await w.s())[store].get(id); },
    async data(f = {}) { const id = w.id(); await w.repo.simpanData({ id, nama: `Data ${id}`, asal: 'Laptop toko', cadangan: 'Flashdisk merah', buka: 'Rina', langkah: 'Colok, salin.', ulang: '', batas: '', satuan: 'jam', ...f }); return id; },
    async sidik(data, o, f = {}) { const p = await hitung(o); const id = w.id(); await w.repo.simpanSidik({ id, data, lihat: (await w.get('data', data)).sidik, folder: p.folder, sampah: p.sampah, lewat: 0, ...f }, kebaris(p)); return id; },
    v: async (id) => (await w.get('latihan', id)).v,
    async tiga() { const id = await w.repo.mulaiTiga(w.id(), (k) => buatTiga(acak, '5 Feb 2027', k)); for (const i of [0, 1, 2]) await w.repo.tandaiUnduh(id, i); await w.repo.keLangkah(id, await w.v(id), 2); return id; },
    async mulai(data) { return w.repo.mulaiLatihan(w.id(), data); },
    // langkah 2 dan 3. lama dalam menit
    async pulihkan(id, { umur = 60, lama = 10, tahu = 'ya', tempat = 'flashdisk' } = {}) {
      await w.repo.isiCadangan({ id, v: await w.v(id), tempat, ket: 'yang merah', tahu, waktu: keIsian(w.t - umur * 60000) });
      await w.repo.mulaiWaktu(id, await w.v(id));
      w.maju(lama);
      await w.repo.hentikanWaktu(id, await w.v(id));
    },
    async hitungCocok(id, o, asli = false) {
      const p = await hitung(o), l = await w.get('latihan', id);
      const c = cocokkan(await w.repo.isiSidik(l.sidik), p.daftar);
      return { tanda: tandaPeriksa(l), x: ringkaskan(c, { sampah: p.sampah, at: w.t += 1, maks: asli ? MAKS.rinciAsli : MAKS.rinci, hanyaMasalah: asli }) };
    },
    async periksa(id, o, sumber = 'pulih') { const { tanda, x } = await w.hitungCocok(id, o); await w.repo.simpanHasil(id, tanda, x); if (sumber) await w.repo.jawabSumber(id, await w.v(id), sumber); return (await w.get('latihan', id)).hasil; },
    async periksaAsli(id, o) { await w.repo.keLangkah(id, await w.v(id), 5); const { tanda, x } = await w.hitungCocok(id, o, true); await w.repo.simpanAsli(id, tanda, x); return (await w.get('latihan', id)).asli; },
    async selesai(id) { await w.repo.keLangkah(id, await w.v(id), 5); await w.repo.selesaikan(id, await w.v(id)); return w.get('latihan', id); },
    // satu latihan data utuh sampai selesai
    async latih(data, o, sumber = 'pulih', f = {}) { const id = await w.mulai(data); await w.pulihkan(id, f); await w.periksa(id, o, sumber); return w.selesai(id); },
    async hapus(store, id) { const v = (await w.get(store, id)).v; return store === 'data' ? w.repo.hapusData(id, v) : w.repo.hapusLatihan(id, v); },
    async bekal(id) { return Object.fromEntries((await w.repo.bekal(id)).map((b) => [b.nama, b.isi])); },
  };
  w.lain = () => createRepo({ db, now: () => w.t, newId: w.id });
  w.repo = w.lain();
  return w;
}
// Ditolak dengan pesan yang tepat, dan tidak satu pun catatan berubah.
export async function tolakTetap(w, fn, pola) {
  const awal = w.db.snapshot();
  await assert.rejects(fn, pola);
  assert.equal(w.db.snapshot(), awal, `data ikut berubah padahal ditolak (${pola})`);
}
