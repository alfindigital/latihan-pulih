// Contoh acuan dari brief, satu per satu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jam, hitung, kebaris, HARI } from './bantu.js';
import { cocokkan } from '../js/cocok.js';
import { berhasil, putusan, kekurangan, kalimatSama, keadaan } from '../js/keadaan.js';
import { lamaPulih, tulisLama, bandingBatas, umurCadangan, jadwal, tulisJadwal } from '../js/waktu.js';

const cocok = async (harap, hasil) => { const r = cocokkan(kebaris(await hitung(harap)), (await hitung(hasil)).daftar); return { s: Object.fromEntries(r.baris.map((b) => [b.a.letak, b.s])), lain: r.sisa.length, r }; };

test('tiga berkas: dua identik, satu berubah satu byte, asli tidak berubah', async () => {
  const w = dunia();
  const id = await w.tiga();
  await w.pulihkan(id);
  const asli = await w.bekal(id);
  const kembali = structuredClone(asli);
  const korban = Object.keys(asli)[1];
  kembali[korban][20] ^= 1;
  const r = await w.periksa(id, kembali);
  assert.equal(kalimatSama(r), '2 dari 3 isinya sama persis');
  assert.deepEqual([r.sama, r.beda, r.belum, r.lain, r.pindah], [2, 1, 0, 0, 0]);
  const b = (await w.repo.rincian(id)).hasil.find((x) => x[0] === 'beda');
  assert.equal(b[1], korban);
  assert.equal(b[2], b[5], 'ukurannya sama');
  const a = await w.periksaAsli(id, asli);
  assert.deepEqual([a.sama, a.beda, a.belum], [3, 0, 0]);
  const l = await w.selesai(id);
  assert.equal(berhasil(l), false);
  assert.equal(putusan(l), 'Belum berhasil');
});
test('semua sama tetapi dari folder asli atau tidak yakin: belum membuktikan pemulihan', async () => {
  for (const sumber of ['asli', 'ragu']) {
    const w = dunia();
    const id = await w.tiga();
    await w.pulihkan(id);
    await w.periksa(id, await w.bekal(id), sumber);
    const l = await w.selesai(id);
    assert.equal(l.hasil.sama, 3);
    assert.equal(berhasil(l), false);
    assert.equal(putusan(l), 'Belum membuktikan pemulihan');
    assert.match(kekurangan(l).join(), /belum membuktikan pemulihan/);
    assert.equal(keadaan({ ulang: null }, l, HARI).kelas, 'gagal');
  }
});
test('catatan (1).txt berisi sama: sama, nama berubah', async () => {
  assert.deepEqual((await cocok({ 'catatan.txt': 'a' }, { 'catatan (1).txt': 'a' })).s, { 'catatan.txt': 'pindah' });
});
test('dua berkas bertukar nama: dua-duanya sama dengan nama berubah', async () => {
  assert.deepEqual((await cocok({ 'a.txt': '1', 'b.txt': '2' }, { 'a.txt': '2', 'b.txt': '1' })).s, { 'a.txt': 'pindah', 'b.txt': 'pindah' });
});
test('berkas latihan sebelumnya: berkas lain, yang diharapkan belum kembali', async () => {
  const w = dunia();
  const lama = await w.tiga();
  const isiLama = await w.bekal(lama);
  await w.pulihkan(lama); await w.periksa(lama, isiLama); await w.selesai(lama);
  const id = await w.tiga();
  await w.pulihkan(id);
  const r = await w.periksa(id, isiLama);
  assert.deepEqual([r.sama, r.belum, r.lain], [0, 3, 3]);
});
test('Kas/2026/jan.xlsx dipulihkan sebagai Hasil/Kas/2026/jan.xlsx: ditemukan sama', async () => {
  assert.deepEqual((await cocok({ 'Kas/2026/jan.xlsx': 'x', 'Kas/2025/jan.xlsx': 'y' }, { 'Hasil/Kas/2026/jan.xlsx': 'x', 'Hasil/Kas/2025/jan.xlsx': 'y' })).s, { '2026/jan.xlsx': 'pindah', '2025/jan.xlsx': 'pindah' });
  // folder teratas berganti nama saja tidak dihitung berubah
  assert.deepEqual((await cocok({ 'Kas/2026/jan.xlsx': 'x' }, { 'Kas hasil/2026/jan.xlsx': 'x' })).s, { '2026/jan.xlsx': 'sama' });
});
test('kembar: kembali hanya A, jadi 1 dari 2', async () => {
  const { s, lain } = await cocok({ 'A.txt': 'z', 'B.txt': 'z' }, { 'A.txt': 'z' });
  assert.deepEqual(s, { 'A.txt': 'sama', 'B.txt': 'belum' });
  assert.equal(lain, 0);
});
test('mulai 09.10 selesai 10.35 batas 1 jam: 1 jam 25 menit, lebih 25 menit; jam mundur tidak bisa dihitung', () => {
  const l = { mulai: jam(HARI, 9, 10), kembali: jam(HARI, 10, 35), wakil: '' };
  assert.equal(tulisLama(lamaPulih(l)), '1 jam 25 menit');
  assert.equal(bandingBatas(l, 60), 'Lebih lama 25 menit dari batasmu (1 jam).');
  assert.equal(bandingBatas(l, null), '');
  assert.equal(lamaPulih({ mulai: l.kembali, kembali: l.mulai }), null);
});
test('malam pergantian jam di New York: 00.30 sampai 02.30 = 3 jam', () => {
  // ditulis dengan selisih UTC, jadi berlaku di zona waktu mana pun tes ini jalan
  assert.equal(tulisLama(lamaPulih({ mulai: Date.parse('2026-11-01T00:30:00-04:00'), kembali: Date.parse('2026-11-01T02:30:00-05:00') })), '3 jam');
  if (process.env.TZ === 'America/New_York') assert.equal(tulisLama(lamaPulih({ mulai: jam('2026-11-01', 0, 30), kembali: jam('2026-11-01', 2, 30) })), '3 jam');
});
test('ulangi tiap 30 hari dari 1 Feb 2027: 3 Mar, hari ini, lalu lewat 1 hari', async () => {
  assert.equal(jadwal('2027-02-01', 30, '2027-02-01').tgl, '2027-03-03');
  assert.equal(tulisJadwal(jadwal('2027-02-01', 30, '2027-03-02')), 'latihan berikutnya 3 Mar 2027');
  assert.equal(tulisJadwal(jadwal('2027-02-01', 30, '2027-03-03')), 'jadwalnya hari ini');
  assert.equal(tulisJadwal(jadwal('2027-02-01', 30, '2027-03-04')), 'lewat 1 hari');
  // lewat aplikasi, juga saat selesainya mendekati tengah malam
  const w = dunia(jam('2027-02-01', 23, 30));
  const d = await w.data({ ulang: '30' });
  await w.sidik(d, { 'a.txt': '1' });
  const l = await w.latih(d, { 'a.txt': '1' });
  assert.equal(l.tgl, '2027-02-01');
  assert.equal(keadaan(await w.get('data', d), l, '2027-03-03').kelas, 'kini');
  assert.equal(keadaan(await w.get('data', d), l, '2027-03-04').kelas, 'lewat');
});
test('berkas 0 byte yang aslinya 0 byte: sama persis', async () => {
  assert.deepEqual((await cocok({ 'kosong.txt': '' }, { 'kosong.txt': '' })).s, { 'kosong.txt': 'sama' });
});
test('umur cadangan: 2 hari 3 jam', () => {
  assert.equal(tulisLama(umurCadangan({ cadanganAt: jam('2027-02-03', 6), mulai: jam('2027-02-05', 9) })), '2 hari 3 jam');
});
