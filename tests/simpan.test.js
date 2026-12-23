// Penyimpanan: dua tab, klik ganda, gagal simpan, urungkan, cadangan utuh dan rusak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, tolakTetap, jam, HARI, hitung, kebaris, acak } from './bantu.js';
import { bacaCadangan } from '../js/cadangan.js';
import { createRepo, tandaPeriksa, perluCadangan } from '../js/repo.js';
import { buatTiga } from '../js/tiga.js';
import { riwayat, berhasil, sidikDiganti, berjalan } from '../js/keadaan.js';
import { keIsian } from '../js/waktu.js';

const ISI = { 'Kas/2026/jan.txt': 'satu', 'Kas/2026/feb.txt': 'dua', 'Kas/ringkas.txt': 'tiga' };
async function siap(f = {}) { const w = dunia(); const d = await w.data({ nama: 'Catatan kas', ...f }); await w.sidik(d, ISI); return { w, d }; }

test('klik ganda dan dua tab tidak membuat dua latihan', async () => {
  const { w, d } = await siap();
  const b = w.lain();
  const [x, y, z] = await Promise.all([w.repo.mulaiLatihan('a', d), w.repo.mulaiLatihan('b', d), b.mulaiLatihan('c', d)]);
  assert.equal(new Set([x, y, z]).size, 1);
  const tiga = await Promise.all(['t1', 't2'].map((id) => w.repo.mulaiTiga(id, (k) => buatTiga(acak, 'x', k))));
  assert.equal(tiga[0], tiga[1]);
  assert.equal((await w.s()).latihan.size, 2);
});
test('posisi langkah tersimpan, dan maju hanya kalau layar sebelumnya lengkap', async () => {
  const w = dunia();
  const id = await w.repo.mulaiTiga(w.id(), (k) => buatTiga(acak, 'x', k));
  await tolakTetap(w, async () => w.repo.keLangkah(id, await w.v(id), 2), /Belum ketiganya disimpan/);
  for (const i of [0, 1, 2]) await w.repo.tandaiUnduh(id, i);
  await w.repo.keLangkah(id, await w.v(id), 2);
  await tolakTetap(w, async () => w.repo.keLangkah(id, await w.v(id), 3), /tempat dan waktu cadangannya/);
  await tolakTetap(w, async () => w.repo.mulaiWaktu(id, await w.v(id)), /tempat dan waktu cadangannya/);
  await w.pulihkan(id);
  assert.equal((await w.lain().muat()).latihan.get(id).langkah, 4, 'dibuka lagi: langkah yang sama');
  await tolakTetap(w, async () => w.repo.keLangkah(id, await w.v(id), 5), /belum diperiksa/);
  await w.periksa(id, await w.bekal(id), '');
  await tolakTetap(w, async () => w.repo.keLangkah(id, await w.v(id), 5), /kamu ambil dari mana/);
  await tolakTetap(w, async () => w.repo.selesaikan(id, await w.v(id)), /belum diperiksa/);
});
test('byte berkas latihan tetap sama setiap diunduh ulang, dan kode tidak berulang', async () => {
  const w = dunia();
  const id = await w.tiga();
  const a = await w.bekal(id), b = Object.fromEntries((await w.lain().bekal(id)).map((x) => [x.nama, x.isi]));
  assert.deepEqual(a, b);
  const { kode } = await w.get('latihan', id);
  for (const [nama, isi] of Object.entries(a)) {
    assert.match(nama, new RegExp(`^latihan-${kode}-(catatan\\.txt|penjualan\\.csv|gambar\\.png)$`));
    assert.match(new TextDecoder('latin1').decode(isi), /BERKAS LATIHAN/);
  }
  const tetap = (n) => new Uint8Array(n).fill(3);
  const dua = buatTiga(tetap, 'x', new Set()).kode;
  let ke = 0;
  assert.notEqual(buatTiga((n) => new Uint8Array(n).fill((ke += 1) < 2 ? 3 : 4), 'x', new Set([dua])).kode, dua);
});
test('sidik dikunci saat latihan dimulai', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  const lama = (await w.get('latihan', id)).sidik;
  await w.sidik(d, { 'Kas/baru.txt': 'lain sekali' });
  const s = await w.s();
  assert.ok(s.sidik.has(lama), 'sidik lama masih disimpan selama latihannya jalan');
  assert.equal(s.sidik.size, 2);
  await w.pulihkan(id);
  await w.periksa(id, { 'x/2026/jan.txt': 'satu', 'x/2026/feb.txt': 'dua', 'x/ringkas.txt': 'tiga' });
  const l = await w.selesai(id);
  assert.ok(berhasil(l));
  const s2 = await w.s();
  assert.equal(s2.sidik.size, 1, 'sidik lama dilepas sesudah selesai');
  assert.match(sidikDiganti(s2.data.get(d), s2.sidik.get(s2.data.get(d).sidik), l), /saat latihan ini berjalan/);
});
test('sidik baru sesudah berhasil: tanggal latihan tetap, dan disebut sudah diganti', async () => {
  const { w, d } = await siap({ ulang: '30' });
  const l = await w.latih(d, { 'h/2026/jan.txt': 'satu', 'h/2026/feb.txt': 'dua', 'h/ringkas.txt': 'tiga' });
  assert.equal(sidikDiganti(await w.get('data', d), (await w.s()).sidik.get((await w.get('data', d)).sidik), l), '');
  w.maju(60);
  await w.sidik(d, { 'Kas/baru.txt': 'x' });
  const s = await w.s();
  assert.equal(sidikDiganti(s.data.get(d), s.sidik.get(s.data.get(d).sidik), l), 'sidiknya sudah diganti sesudah latihan ini');
  assert.equal(riwayat(s, d)[0].tgl, HARI);
});
test('hasil selesai dibekukan: mengubah nama, batas, atau sidik tidak mengubahnya', async () => {
  const { w, d } = await siap({ batas: '1' });
  const l = await w.latih(d, { 'h/ringkas.txt': 'tiga' });
  const r = await w.get('data', d);
  await w.repo.simpanData({ id: d, v: r.v, nama: 'Nama baru', cadangan: 'lain', batas: '5', satuan: 'menit' });
  await w.sidik(d, { 'q.txt': 'q' });
  assert.deepEqual(await w.get('latihan', l.id), l);
  assert.equal(l.nama, 'Catatan kas');
  assert.equal(l.batas, 60);
  await tolakTetap(w, () => w.repo.keLangkah(l.id, l.v, 4), /sudah diselesaikan/);
  await tolakTetap(w, () => w.repo.lanjutkanWaktu(l.id, l.v), /sudah diselesaikan/);
});
test('dua tab memeriksa latihan yang sama: satu yang tersimpan, yang lain diberi tahu', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  await w.pulihkan(id);
  const a = await w.hitungCocok(id, { 'h/2026/jan.txt': 'satu' }), b = await w.hitungCocok(id, { 'h/ringkas.txt': 'tiga' });
  await w.repo.simpanHasil(id, a.tanda, a.x);
  await tolakTetap(w, () => w.lain().simpanHasil(id, b.tanda, b.x), /sudah diperiksa atau diubah di tab lain/);
  await w.repo.jawabSumber(id, await w.v(id), 'pulih');
  await w.repo.keLangkah(id, await w.v(id), 5);
  const v = await w.v(id);
  const [x, y] = await Promise.allSettled([w.repo.selesaikan(id, v), w.lain().selesaikan(id, v)]);
  assert.deepEqual([x.status, y.status], ['fulfilled', 'rejected']);
  assert.match(y.reason.message, /sudah diselesaikan di tab lain/);
  assert.equal(riwayat(await w.s()).length, 1);
});
test('waktu diteruskan atau diulangi: hasil lama tidak tampil seolah masih berlaku', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  await w.pulihkan(id, { lama: 10 });
  await w.periksa(id, { 'h/ringkas.txt': 'tiga' });
  const { mulai } = await w.get('latihan', id);
  await w.repo.lanjutkanWaktu(id, await w.v(id));
  let l = await w.get('latihan', id);
  assert.deepEqual([l.mulai, l.kembali, l.hasil, l.sumber, l.langkah], [mulai, null, null, '', 3]);
  assert.equal(await w.repo.rincian(id), null);
  w.maju(20);
  await w.repo.hentikanWaktu(id, await w.v(id));
  assert.ok((await w.get('latihan', id)).kembali - mulai >= 30 * 60000);
  await w.periksa(id, { 'h/ringkas.txt': 'tiga' });
  await w.repo.periksaLagi(id, await w.v(id));
  l = await w.get('latihan', id);
  assert.deepEqual([l.hasil, l.sumber], [null, ''], 'periksa lagi: asal berkas ditanya ulang');
  await w.repo.ulangiWaktu(id, await w.v(id));
  assert.equal((await w.get('latihan', id)).mulai, null);
});
test('waktu cadangan: sesudah mulai ditolak, belum tiba ditolak, belum lengkap ditolak', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  const isi = async (f) => w.repo.isiCadangan({ id, v: await w.v(id), tempat: 'awan', ket: '', tahu: 'ya', ...f });
  await tolakTetap(w, () => isi({ waktu: keIsian(w.t + 120000) }), /belum tiba/);
  for (const waktu of ['', '?', '2027-02-30T10:00', '2027-02']) await tolakTetap(w, () => isi({ waktu }), /belum lengkap/);
  await tolakTetap(w, () => isi({ tahu: '', waktu: '' }), /belum dipilih/);
  await tolakTetap(w, () => isi({ tempat: 'x', waktu: '' }), /belum dipilih/);
  await tolakTetap(w, () => isi({ tempat: 'lain', waktu: keIsian(w.t) }), /Keterangan tempat belum diisi/);
  await isi({ waktu: keIsian(w.t - 60000) });
  w.ke(w.t - 3600000); // jam perangkat dimundurkan
  await tolakTetap(w, async () => w.repo.mulaiWaktu(id, await w.v(id)), /sesudah jam perangkat/);
  w.ke(w.t + 3600000);
  await w.repo.mulaiWaktu(id, await w.v(id));
  w.maju(30);
  await tolakTetap(w, () => isi({ waktu: keIsian(w.t - 60000) }), /sesudah kamu mulai memulihkan/);
  await isi({ tahu: 'tidak', waktu: '' });
  assert.equal((await w.get('latihan', id)).cadanganAt, null);
});
test('menandai waktu tidak mewakili, dan membatalkannya', async () => {
  const { w, d } = await siap({ batas: '1' });
  const l = await w.latih(d, { 'h/ringkas.txt': 'tiga' });
  await tolakTetap(w, () => w.repo.tandaiWaktu({ id: l.id, v: l.v, wakil: ' ' }), /Alasan belum diisi/);
  await w.repo.tandaiWaktu({ id: l.id, v: l.v, wakil: 'internet mati' });
  const y = await w.get('latihan', l.id);
  assert.equal(y.wakil, 'internet mati');
  assert.deepEqual({ ...y, v: 0, wakil: '' }, { ...l, v: 0 });
  await tolakTetap(w, () => w.lain().tandaiWaktu({ id: l.id, v: l.v, wakil: 'lain' }), /tab lain/);
  await w.repo.tandaiWaktu({ id: l.id, v: y.v, batal: true });
  assert.equal((await w.get('latihan', l.id)).wakil, '');
});
test('data penting: id sama isi beda, nama kembar, data basi, isian buruk', async () => {
  const w = dunia();
  const f = { id: 'x', nama: 'Kas', asal: '', cadangan: 'a\nb', buka: '', langkah: '', ulang: '7', batas: '1,5', satuan: 'jam' };
  await w.repo.simpanData(f);
  const awal = w.db.snapshot();
  await w.repo.simpanData(f);
  assert.equal(w.db.snapshot(), awal, 'ketukan dobel');
  assert.equal((await w.get('data', 'x')).batas, 90);
  await tolakTetap(w, () => w.repo.simpanData({ ...f, nama: 'Lain' }), (e) => e.kembar && /BELUM disimpan/.test(e.message));
  await tolakTetap(w, () => w.repo.simpanData({ ...f, id: 'y', nama: 'KAS' }), /Sudah ada data bernama "Kas"/);
  for (const [g, pola] of [[{ nama: '' }, /Nama data belum diisi/], [{ cadangan: '' }, /Tempat cadangan belum diisi/], [{ cadangan: 'a\nb\nc\nd' }, /paling banyak 3 baris/], [{ ulang: '0' }, /paling sedikit 1/], [{ ulang: '1,5' }, /angka bulat/], [{ ulang: '9999' }, /paling banyak 3\.650/], [{ batas: 'x' }, /harus angka/], [{ batas: '0' }, /paling sedikit 1 menit/], [{ batas: '200' }, /paling lama 7 hari/], [{ nama: 'a'.repeat(81) }, /terlalu panjang/]]) {
    await tolakTetap(w, () => w.repo.simpanData({ ...f, id: 'z', nama: 'Z', ...g }), pola);
  }
  await w.repo.simpanData({ ...f, v: 1, nama: 'Kas toko' });
  await tolakTetap(w, () => w.lain().simpanData({ ...f, v: 1, nama: 'Kas lain' }), /sudah diubah atau dihapus/);
});
test('sidik: tab lain lebih dulu, klik ganda, kosong, terlalu banyak', async () => {
  const { w, d } = await siap();
  const lihat = (await w.get('data', d)).sidik;
  const baris = kebaris(await hitung({ 'a.txt': '1' }));
  await w.repo.simpanSidik({ id: 's9', data: d, lihat }, baris);
  await w.repo.simpanSidik({ id: 's9', data: d, lihat }, baris);
  assert.equal((await w.s()).sidik.size, 1);
  await tolakTetap(w, () => w.lain().simpanSidik({ id: 's10', data: d, lihat }, baris), /diganti di tab lain/);
  await tolakTetap(w, () => w.repo.simpanSidik({ id: 's11', data: d, lihat: 's9' }, []), /Tidak ada berkas yang bisa dibaca/);
  await tolakTetap(w, () => w.repo.simpanSidik({ id: 's12', data: d, lihat: 's9' }, Array.from({ length: 5001 }, (_, i) => [`f${i}`, 1, 1, baris[0][3]])), /Isian belum benar/);
  await tolakTetap(w, () => w.repo.simpanSidik({ id: 's13', data: 'hilang', lihat: '' }, baris), /sudah dihapus/);
  const kosong = await w.data();
  await tolakTetap(w, () => w.repo.mulaiLatihan('q', kosong), /Catat sidik dulu/);
});

test('hapus dan urungkan: data dengan semua latihannya, latihan berjalan, latihan selesai', async () => {
  const { w, d } = await siap();
  const l = await w.latih(d, { 'h/ringkas.txt': 'tiga' });
  const jalan = await w.mulai(d);
  await w.pulihkan(jalan);
  await w.periksa(jalan, { 'h/ringkas.txt': 'tiga' });
  await w.sidik(d, { 'Kas/baru.txt': 'x' }); // latihan berjalan memegang sidik lama
  const isi = () => JSON.stringify([...w.db.data].filter(([k]) => k !== 'kv').map(([k, m]) => [k, [...m].sort()]));
  const awal = isi();
  for (const [store, id] of [['data', d], ['latihan', jalan], ['latihan', l.id]]) {
    const x = await w.hapus(store, id);
    assert.notEqual(isi(), awal);
    await w.repo.urungkan(x);
    assert.equal(isi(), awal, `${store} kembali utuh`);
    await w.repo.urungkan(x); // tekan dua kali
    assert.equal(isi(), awal);
  }
  await w.hapus('data', d);
  for (const [k, m] of w.db.data) if (k !== 'kv') assert.equal(m.size, 0, `${k} tidak meninggalkan sisa`);
});
test('urungkan ditolak kalau artinya sudah berubah, dengan jalan keluar', async () => {
  const { w, d } = await siap();
  const jalan = await w.mulai(d);
  const x = await w.hapus('latihan', jalan);
  await w.mulai(d);
  await tolakTetap(w, () => w.repo.urungkan(x), /Latihan baru untuk data ini sudah berjalan.*Tutup/);
  const y = await w.hapus('data', d);
  await tolakTetap(w, () => w.repo.urungkan(x), /Data pentingnya sudah dihapus.*Tutup/);
  await w.data({ nama: 'catatan KAS' });
  await tolakTetap(w, () => w.repo.urungkan(y), /sudah dipakai data lain.*Urungkan lagi/);
  const z = dunia();
  const p = await bacaCadangan(new Blob((await z.repo.cadangan()).potongan));
  await w.repo.pulihkan(p);
  await tolakTetap(w, () => w.repo.urungkan(y), /diganti dari cadangan.*Tutup/);
});

test('gagal simpan di penulisan ke berapa pun: tidak ada yang berubah setengah', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  await w.pulihkan(id);
  const { tanda, x } = await w.hitungCocok(id, { 'h/ringkas.txt': 'tiga' });
  const langkah = [
    () => w.repo.simpanHasil(id, tanda, x), async () => w.repo.jawabSumber(id, await w.v(id), 'pulih'), async () => w.repo.keLangkah(id, await w.v(id), 5), async () => w.repo.selesaikan(id, await w.v(id)),
    async () => w.repo.mulaiTiga('tt', (k) => buatTiga(acak, 'x', k)), async () => w.sidik(d, { 'a/b.txt': '1' }), async () => w.hapus('latihan', 'tt'), async () => w.hapus('data', d),
  ];
  for (const fn of langkah) {
    const awal = w.db.snapshot();
    for (let n = 1; ; n += 1) {
      w.db.arm(n);
      let gagal = false;
      try { await fn(); } catch (err) { gagal = true; assert.match(err.message, /QuotaExceededError/); }
      if (!gagal) break;
      assert.equal(w.db.snapshot(), awal, `${fn} gagal di tulisan ${n}`);
      assert.ok(n < 30);
    }
    w.db.arm(0);
  }
  w.db.failCommit = true;
  await tolakTetap(w, () => w.data(), /AbortError/);
});

async function dunia3() {
  const { w, d } = await siap({ ulang: '30', langkah: 'satu\ndua' });
  await w.latih(d, { 'h/2026/jan.txt': 'satu', 'h/2026/feb.txt': 'BEDA', 'h/lain.txt': '?' });
  const jalan = await w.tiga();
  await w.pulihkan(jalan);
  return { w, d, jalan };
}
test('cadangan sendiri selalu pulih utuh, juga latihan yang sedang berjalan', async () => {
  const { w, jalan } = await dunia3();
  const { potongan, tanda } = await w.repo.cadangan();
  assert.equal(tanda, true);
  const p = await bacaCadangan(new Blob(potongan));
  assert.deepEqual([p.rusak.length, p.rusakLama], [0, 0]);
  const t = dunia();
  await t.repo.pulihkan(p);
  const [a, b] = [await w.s(), await t.s()];
  for (const k of ['data', 'sidik', 'latihan']) assert.deepEqual([...b[k].values()].map((r) => ({ ...r, v: 0 })), [...a[k].values()].map((r) => ({ ...r, v: 0 })), k);
  assert.deepEqual(await t.bekal(jalan), await w.bekal(jalan));
  await t.periksa(jalan, await t.bekal(jalan));
  assert.ok(berhasil(await t.selesai(jalan)));
  assert.equal(perluCadangan(await w.s(), w.t), false);
  assert.equal(perluCadangan(await w.s(), w.t + 8 * 86400000), true);
});
test('cadangan tetap keluar saat menulis tanda waktunya gagal', async () => {
  const { w } = await dunia3();
  w.db.arm(1);
  const { potongan, tanda } = await w.repo.cadangan();
  assert.equal(tanda, false);
  assert.equal((await bacaCadangan(new Blob(potongan))).rusak.length, 0);
});
test('cadangan rusak: yang rusak dipisah dan disebut, yang terpotong ditolak', async () => {
  const { w } = await dunia3();
  const teks = await new Blob((await w.repo.cadangan()).potongan).text();
  const baca = (s) => bacaCadangan(new Blob([s]));
  await assert.rejects(baca(teks.slice(0, -40)), /terpotong/);
  await assert.rejects(baca(teks.replace('latihan-pulih', 'kit-bukti')), /bukan berkas cadangan/);
  await assert.rejects(baca('halo'), /bukan cadangan Latihan Pulih/);
  await assert.rejects(baca(teks.replace('"versi":1', '"versi":9')), /tidak dikenal/);
  await assert.rejects(baca(''), /terpotong|bukan cadangan/);
  // disusun ulang oleh editor: tetap terbaca
  assert.equal((await baca(JSON.stringify(JSON.parse(teks), null, 1))).rusak.length, 0);
  // satu huruf di kode SHA-256 berubah: sidiknya ketahuan, tidak dipakai diam-diam
  const baris = teks.split('\n');
  const i = baris.findIndex((b) => b.startsWith('["isiSidik"') && b.includes('jan.txt'));
  const m = [...baris];
  m[i] = m[i].replace(/([0-9a-f]{63})([0-9a-f])"/, (_, a, c) => `${a}${c === '0' ? '1' : '0'}"`);
  const p = await baca(m.join('\n'));
  assert.ok(p.rusak.length >= 1);
  const t = dunia();
  await t.repo.pulihkan(p);
  const s = await t.s();
  assert.equal(s.data.size, 1, 'datanya sendiri tetap ada');
  assert.equal(s.sidik.has([...s.data.values()][0].sidik), false);
  await assert.rejects(t.mulai([...s.data.keys()][0]), /Catat sidik dulu/);
  // satu baris jadi sampah
  const n = [...baris];
  n[1] = '{{{,';
  assert.ok((await baca(n.join('\n'))).rusak.length >= 1);
});
test('pemulihan cadangan yang gagal di tengah tidak meninggalkan data campuran', async () => {
  const { w } = await dunia3();
  const p = await bacaCadangan(new Blob((await w.repo.cadangan()).potongan));
  const t = dunia();
  await t.sidik(await t.data({ nama: 'Milik sendiri' }), { 'z.txt': 'z' });
  for (const n of [1, 3, 6, 9]) { t.db.arm(n); await tolakTetap(t, () => t.repo.pulihkan(p), /Quota/); }
});
test('isian lama di tab lain ditolak sesudah pemulihan', async () => {
  const { w, d } = await siap();
  const lama = await w.get('data', d);
  await w.repo.pulihkan(await bacaCadangan(new Blob((await w.repo.cadangan()).potongan)));
  await tolakTetap(w, () => w.repo.simpanData({ ...lama, cadangan: 'x', ulang: '', batas: '' }), /tab lain/);
});
test('mode contoh menolak cadangan dan pemulihan', async () => {
  const { w } = await siap();
  const p = await bacaCadangan(new Blob((await w.repo.cadangan()).potongan));
  const c = createRepo({ db: w.db, contoh: true });
  await assert.rejects(c.cadangan(), /Keluar dari contoh/);
  await tolakTetap(w, () => c.pulihkan(p), /Keluar dari contoh/);
});
test('catatan rusak di penyimpanan dipisah, disebut, dan ikut ke cadangan', async () => {
  const { w, d } = await siap();
  const id = await w.mulai(d);
  const l = w.db.data.get('latihan').get(id);
  w.db.data.get('latihan').set('buruk', { ...l, id: 'buruk', langkah: 99 });
  w.db.data.get('isiSidik').get(l.sidik).baris[0][3] = 'f'.repeat(64);
  const s = await w.lain().muat();
  assert.equal(s.rusak.length, 1);
  assert.equal(berjalan(s).length, 1);
  await assert.rejects(w.repo.isiSidik(l.sidik), /rusak di penyimpanan/);
  const teks = await new Blob((await w.lain().cadangan()).potongan).text();
  assert.match(teks, /"rusak",\{"store":"latihan"/);
});
test('tanda keadaan berubah kalau waktu atau hasilnya berubah', () => {
  const l = { mulai: 1, kembali: 2, hasil: null, asli: null };
  const set = new Set([l, { ...l, kembali: 3 }, { ...l, hasil: { at: 5 } }, { ...l, hasil: { at: 5 }, asli: { at: 5 } }].map(tandaPeriksa));
  assert.equal(set.size, 4);
  assert.ok(jam(HARI));
});
