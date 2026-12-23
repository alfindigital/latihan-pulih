// Tepi: nama berkas asing, berkas sistem, tidak bisa dibaca, waktu, kalender, CSV, lembar pulih.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, hitung, kebaris, pilihan, jam, HARI, h } from './bantu.js';
import { susunPilihan, tampilNama, sampahSistem } from '../js/berkas.js';
import { cocokkan, ringkaskan } from '../js/cocok.js';
import { putusan, kekurangan, saran, berhasil } from '../js/keadaan.js';
import { lamaPulih, umurCadangan, tulisLama, dariIsian, keIsian, bandingBatas, LAMA_MAKS } from '../js/waktu.js';
import { acara, lipat } from '../js/ics.js';
import { susunLembar, teksLembar } from '../js/lembar.js';
import { csvRiwayat } from '../js/ekspor.js';
import { isiMenit, tulisUkuran } from '../js/angka.js';
import { alasanBaris } from '../js/pasangan.js';
import { MAKS } from '../js/skema.js';

const cocok = async (harap, hasil) => { const p = await hitung(hasil); const r = cocokkan(kebaris(await hitung(harap)), p.daftar); return { s: r.baris.map((b) => b.s), k: ringkaskan(r, { at: 1, sampah: p.sampah }).ringkas, r }; };

test('berkas sistem tidak ikut, jumlahnya disebut', async () => {
  for (const n of ['Thumbs.db', 'thumbs.DB', 'desktop.ini', '.DS_Store', '~$jan.xlsx', '._jan.xlsx']) assert.ok(sampahSistem(n), n);
  for (const n of ['jan.xlsx', 'Thumbs.db.txt', '~jan.xlsx', '.env', '$x']) assert.ok(!sampahSistem(n), n);
  const p = susunPilihan(pilihan({ 'K/a.txt': '1', 'K/Thumbs.db': 'x', 'K/s/._a.txt': 'x' }));
  assert.deepEqual([p.daftar.map((d) => d.letak), p.sampah, p.folder], [['a.txt'], 2, 'K']);
  assert.throws(() => susunPilihan(pilihan({ 'K/Thumbs.db': 'x' })), /hanya ada 1 berkas sistem/);
  assert.throws(() => susunPilihan([]), /Tidak ada berkas/);
});
test('folder teratas dibuang hanya kalau semua berada di dalamnya', () => {
  assert.deepEqual(susunPilihan(pilihan({ 'A/x.txt': '1', 'B/x.txt': '2' })).daftar.map((d) => d.letak), ['A/x.txt', 'B/x.txt']);
  assert.deepEqual(susunPilihan(pilihan({ 'x.txt': '1', 'y.txt': '2' })).daftar.map((d) => d.letak), ['x.txt', 'y.txt']);
});
test('nama dinormalkan NFC, beda huruf besar kecil = nama berubah', async () => {
  assert.deepEqual((await cocok({ 'K/caf\u00e9.txt': '1' }, { 'K/cafe\u0301.txt': '1' })).s, ['sama']);
  assert.deepEqual((await cocok({ 'K/Jan.TXT': '1' }, { 'K/jan.txt': '1' })).s, ['pindah']);
});
test('isi berbeda: letak sama, atau nama sama dengan satu pasangan', async () => {
  assert.deepEqual((await cocok({ 'K/a.txt': '1' }, { 'K/a.txt': '2' })).s, ['beda']);
  assert.deepEqual((await cocok({ 'K/s/a.txt': '1', 'K/z.txt': 'z' }, { 'K/a.txt': '2', 'K/z.txt': 'z' })).s, ['beda', 'sama']);
  // dua calon: tidak ditebak
  const dua = await cocok({ 'K/s/a.txt': '1', 'K/z.txt': 'z' }, { 'K/p/a.txt': '2', 'K/q/a.txt': '3', 'K/z.txt': 'z' });
  assert.deepEqual([dua.s, dua.k.lain], [['belum', 'sama'], 2]);
  assert.match(alasanBaris(ringkaskan(dua.r, { at: 1 }).rinci[0]), /Ada 2 berkas lain bernama sama/);
  const kosong = await cocok({ 'K/a.txt': '1' }, { 'K/a.txt': '' });
  assert.deepEqual([kosong.s, kosong.k.kosong], [['beda'], 1]);
  assert.match(alasanBaris(ringkaskan(kosong.r, { at: 1 }).rinci[0]), /kosong \(0 byte\)/);
});
test('yang tidak bisa dibaca tidak pernah dihitung sama, dan tidak merebut pasangan yang benar', async () => {
  assert.deepEqual((await cocok({ 'K/a.txt': '1', 'K/b.txt': '2' }, { 'K/a.txt': null, 'K/b.txt': '2' })).s, ['takbaca', 'sama']);
  assert.deepEqual((await cocok({ 'K/s/a.txt': '1', 'K/b.txt': '2' }, { 'K/a.txt': null, 'K/b.txt': '2' })).s, ['takbaca', 'sama']);
  assert.deepEqual((await cocok({ 'K/a.txt': '1', 'K/b.txt': '2' }, { 'K/a.txt': null, 'K/a (1).txt': '1', 'K/b.txt': '2' })).s, ['pindah', 'sama']);
  // ada yang terbaca dan tidak terbaca dengan nama sama: tidak ditebak lewat nama
  const { s, k } = await cocok({ 'K/s/a.txt': '1', 'K/b.txt': '2' }, { 'K/p/a.txt': '9', 'K/q/a.txt': null, 'K/b.txt': '2' });
  assert.deepEqual([s, k.lain, k.lainTakbaca], [['belum', 'sama'], 2, 1]);
});
test('berkas lain tidak menggagalkan', async () => {
  const w = dunia();
  const d = await w.data();
  await w.sidik(d, { 'K/a.txt': '1' });
  const l = await w.latih(d, { 'K/a.txt': '1', 'K/b.txt': '2', 'K/Thumbs.db': '3' });
  assert.ok(berhasil(l));
  assert.deepEqual([l.hasil.lain, l.hasil.sampah], [1, 1]);
});
test('nama asing tampil sebagai teks, pengubah arah terlihat', () => {
  assert.equal(tampilNama('a\u202Egpj.exe'), 'a[U+202E]gpj.exe');
  assert.equal(tampilNama('a\u2066b\u200Fc\nd'), 'a[U+2066]b[U+200F]c[U+000A]d');
  assert.equal(tampilNama('<b>"x"</b> \u{1F600} \u0634.txt'), '<b>"x"</b> \u{1F600} \u0634.txt');
  assert.equal(tampilNama('x\ud800y'), 'x[U+D800]y');
});
test('nama aneh pulih lewat penyimpanan dan cadangan apa adanya', async () => {
  const w = dunia();
  const d = await w.data();
  const isi = Object.fromEntries(['<b>.txt', '"kutip\'.txt', 'a\u202Eb.txt', '\u{1F600}.txt', 'x\ud800y.txt', '__proto__', 'constructor'].map((n, i) => [`K/${n}`, String(i)]));
  isi['K/__proto__x'] = 'z';
  const l = await w.latih((await w.sidik(d, isi), d), isi);
  assert.equal(l.hasil.sama, l.hasil.jumlah);
  assert.equal(l.hasil.pindah, 0);
});
test('batas pilihan: jumlah, panjang nama, ukuran', () => {
  const satu = { size: 1, lastModified: 1 };
  const banyak = (n) => Array.from({ length: n }, (_, i) => ({ jalan: `K/${i}`, file: satu }));
  assert.equal(susunPilihan(banyak(5000), MAKS.sidik).daftar.length, 5000);
  assert.throws(() => susunPilihan(banyak(5001), MAKS.sidik), /5\.001 berkas, paling banyak 5\.000/);
  assert.throws(() => susunPilihan([{ jalan: `K/${'x'.repeat(1001)}`, file: satu }]), /terlalu panjang/);
  assert.throws(() => susunPilihan([{ jalan: 'a', file: { size: 20e9 + 1 } }]), /paling banyak 20 GB/);
  assert.equal(susunPilihan([{ jalan: 'a', file: { size: 20e9, lastModified: -5 } }]).daftar[0].ubah, 0);
});

test('lama: tepat 7 hari boleh, lebih atau mundur tidak bisa dihitung', () => {
  const l = (n) => lamaPulih({ mulai: 1e12, kembali: 1e12 + n });
  assert.equal(l(LAMA_MAKS), LAMA_MAKS);
  assert.equal(l(LAMA_MAKS + 1), null);
  assert.equal(l(-1), null);
  assert.equal(l(0), 0);
  assert.equal(lamaPulih({ mulai: null, kembali: null }), null);
  assert.equal(umurCadangan({ cadanganAt: 5, mulai: 4 }), null);
  assert.equal(umurCadangan({ cadanganAt: null, mulai: 4 }), null);
  assert.deepEqual([500, 42000, 60000, 3600000, 5100000, 86400000, 2 * 86400000 + 3 * 3600000 + 59 * 60000].map(tulisLama), ['kurang dari 1 detik', '42 detik', '1 menit', '1 jam', '1 jam 25 menit', '1 hari', '2 hari 3 jam']);
});
test('batas waktu: pas, lewat sedikit, tidak mewakili', () => {
  const l = (n, wakil = '') => ({ mulai: 0, kembali: n, wakil });
  assert.equal(bandingBatas(l(3600000), 60), 'Tidak melewati batasmu (1 jam).');
  assert.equal(bandingBatas(l(3630000), 60), 'Lebih lama 30 detik dari batasmu (1 jam).');
  assert.equal(bandingBatas(l(9e6, 'mati lampu'), 60), '');
});
test('isian waktu: bolak-balik, tidak lengkap, jam yang dilompati', () => {
  assert.equal(dariIsian(keIsian(jam(HARI, 13, 5))), jam(HARI, 13, 5));
  for (const s of ['', '?', '2027-02-05', '2027-13-01T10:00', '2027-02-30T10:00', '2027-02-05T25:00', null]) assert.equal(dariIsian(s), null, String(s));
  if (process.env.TZ === 'America/New_York') assert.equal(dariIsian('2027-03-14T02:30'), null, 'jam 02.30 tidak ada malam itu');
  assert.equal(isiMenit('1.5', 'jam', 'x', 999), 90);
  assert.deepEqual([0, 999, 1000, 1536, 2.5e6, 1.07e9].map(tulisUkuran), ['0 byte', '999 byte', '1 KB', '1,5 KB', '2,5 MB', '1,1 GB']);
});
test('saran selalu satu, sesuai kekurangan, dan melarang menimpa yang asli', () => {
  const r = { jumlah: 3, sama: 3, beda: 0, takbaca: 0, belum: 0, kosong: 0 };
  const l = (x, sumber = 'pulih') => ({ data: 'd', sumber, hasil: { ...r, ...x } });
  assert.equal(putusan(l({})), 'Berhasil');
  assert.deepEqual(kekurangan(l({})), []);
  assert.match(saran(l({ sama: 1, belum: 1, beda: 1 })), /belum kembali.*folder baru, jangan menimpa yang asli/);
  assert.match(saran(l({ sama: 2, takbaca: 1 })), /tidak bisa dibaca/);
  assert.match(saran(l({ sama: 2, beda: 1 })), /bandingkan isinya/);
  assert.match(saran(l({}, 'asli')), /folder baru, jangan menimpa yang asli/);
  assert.deepEqual(kekurangan(l({ sama: 0, belum: 1, takbaca: 1, beda: 1, kosong: 1 }, 'ragu')).length, 4);
});

test('kalender: CRLF, escape, lipatan 75 oktet, seharian', () => {
  const t = acara({ id: 'abc', nama: `Kas; "toko", a\\b ${'\u{1F600}\u00e9'.repeat(30)}\nX`, tgl: '2027-02-28', cadangan: ['Flashdisk, merah', 'Awan'], at: Date.UTC(2027, 0, 2, 3, 4, 5) });
  const baris = t.split('\r\n');
  assert.ok(!t.replace(/\r\n/g, '').match(/[\r\n]/));
  for (const b of baris) assert.ok(Buffer.byteLength(b) <= 75, b);
  assert.equal(baris.at(-1), '');
  const utuh = t.replace(/\r\n /g, '');
  assert.ok(utuh.includes('DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301\r\n'));
  assert.ok(utuh.includes('DTSTAMP:20270102T030405Z'));
  assert.ok(utuh.includes(`SUMMARY:Latihan pulih: Kas\\; "toko"\\, a\\\\b ${'\u{1F600}\u00e9'.repeat(30)}\\nX`));
  assert.ok(utuh.includes('jangan menimpa yang asli'));
  assert.match(utuh, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\nPRODID:[^\r]+\r\n/);
  assert.equal(lipat('x'.repeat(75)), 'x'.repeat(75));
  assert.equal(lipat('x'.repeat(76)), `${'x'.repeat(75)}\r\n x`);
});
test('CSV riwayat tidak dibaca sebagai rumus', async () => {
  const w = dunia();
  const d = await w.data({ nama: '=SUM(A1)' });
  await w.sidik(d, { 'a.txt': '1' });
  const l = await w.latih(d, { 'a.txt': '2' }, 'pulih', { tahu: 'tidak' });
  await w.repo.tandaiWaktu({ id: l.id, v: l.v, wakil: '+62 mati; -1' });
  const c = csvRiwayat(await w.s(), HARI, false);
  assert.ok(c.startsWith('\uFEFF') && c.includes("'=SUM(A1)") && c.includes("'+62 mati"));
  assert.doesNotMatch(c, /(^|[,;])"?\s*[=+@-]\D/m);
  assert.match(c, /tidak diketahui/);
  assert.match(csvRiwayat(await w.s(), HARI, true), /DATA CONTOH/);
});
test('lembar pulih memuat semua bagian, juga yang belum diisi', async () => {
  const w = dunia();
  const d = await w.data({ asal: '', buka: '', cadangan: 'Satu\nDua', langkah: 'a\nb' });
  await w.sidik(d, { 'a.txt': '1' });
  let t = teksLembar(susunLembar(await w.get('data', d), undefined, HARI));
  assert.match(t, /belum pernah dilatih/);
  assert.match(t, /Tempat asli: belum diisi/);
  assert.match(t, /di luar komputer itu/);
  const l = await w.latih(d, { 'a.txt': '1' });
  t = teksLembar(susunLembar(await w.get('data', d), l, HARI));
  assert.match(t, /5 Feb 2027: berhasil, 1 dari 1 isinya sama persis/);
  assert.match(t, /Lama pemulihan: 10 menit/);
  assert.match(t, /Tempat cadangan:\nSatu\nDua/);
});
test('rincian dipotong di 500 bermasalah, jumlahnya tetap lengkap', () => {
  const harap = Array.from({ length: 1200 }, (_, i) => [`f${i}`, 1, 1, h(i)]);
  const hasil = harap.slice(0, 600).map(([letak]) => ({ letak, ukuran: 2, ubah: 2, hash: h('x') }));
  const { ringkas, rinci } = ringkaskan(cocokkan(harap, hasil), { at: 1 });
  assert.deepEqual([ringkas.beda, ringkas.belum, rinci.length], [600, 600, 500]);
  assert.ok(rinci.every((r) => r[0] === 'beda'));
  const asli = ringkaskan(cocokkan(harap, hasil), { at: 1, maks: MAKS.rinciAsli, hanyaMasalah: true });
  assert.equal(asli.rinci.length, 100);
});
