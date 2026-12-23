// Tes acak: pencocokan berkas, keadaan, dan urutan halaman pertama dibandingkan dengan hitungan lugu yang ditulis terpisah.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cocokkan, ringkaskan } from '../js/cocok.js';
import { urutanHalaman } from '../js/keadaan.js';
import { h } from './bantu.js';

let x = 20270205;
const r = (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 2 ** 32) * n); };
const satu = (l) => l[r(l.length)];

// Lugu: cari satu per satu, tahap demi tahap, tanpa peta.
function lugu(harap, hasil) {
  const nama = (s) => s.split('/').pop();
  const st = harap.map(() => null), pakai = hasil.map(() => false);
  const coba = (syarat, s) => harap.forEach((a, i) => {
    if (st[i]) return;
    for (let j = 0; j < hasil.length; j += 1) if (!pakai[j] && syarat(a, hasil[j])) { pakai[j] = true; st[i] = [s, j]; return; }
  });
  const unik = (s, baca) => {
    const calon = harap.map((a, i) => {
      if (st[i]) return null;
      const lain = harap.filter((b, k) => !st[k] && nama(b[0]) === nama(a[0]));
      const c = hasil.map((_, j) => j).filter((j) => !pakai[j] && nama(hasil[j].letak) === nama(a[0]));
      return lain.length === 1 && c.length === 1 && (hasil[c[0]].hash !== '') === baca ? c[0] : null;
    });
    calon.forEach((j, i) => { if (j !== null) { pakai[j] = true; st[i] = [s, j]; } });
  };
  coba((a, b) => a[0] === b.letak && a[3] === b.hash, 'sama');
  coba((a, b) => a[3] === b.hash && nama(a[0]) === nama(b.letak), 'pindah');
  coba((a, b) => a[3] === b.hash, 'pindah');
  coba((a, b) => a[0] === b.letak && b.hash !== '', 'beda');
  unik('beda', true);
  coba((a, b) => a[0] === b.letak && b.hash === '', 'takbaca');
  unik('takbaca', false);
  return { st: st.map((y) => y || ['belum', -1]), sisa: pakai.filter((p) => !p).length };
}
test('pencocokan sama dengan pencocok lugu di 6.000 susunan', () => {
  const L = ['a.txt', 'b.txt', 'k/a.txt', 'k/b.txt', 'm/a.txt', 'k/m/a.txt', 'A.txt'], I = ['1', '2', '3', ''];
  const ragam = new Set();
  for (let n = 0; n < 6000; n += 1) {
    const huni = new Set();
    const harap = Array.from({ length: 1 + r(5) }, () => [satu(L), 5, 9, h(satu(I))]).filter((a) => !huni.has(a[0]) && huni.add(a[0]));
    const hasil = Array.from({ length: r(7) }, () => ({ letak: satu(L), ukuran: r(3), ubah: 9, hash: r(5) ? h(satu(I)) : '' }));
    const c = cocokkan(harap, hasil), y = lugu(harap, hasil);
    assert.deepEqual(c.baris.map((b) => b.s), y.st.map(([s]) => s), JSON.stringify([harap, hasil]));
    assert.equal(c.sisa.length, y.sisa);
    for (const b of c.baris) ragam.add(b.s);
    // aturan yang tidak boleh dilanggar
    const dipakai = c.baris.filter((b) => b.h).map((b) => b.h);
    assert.equal(new Set(dipakai).size, dipakai.length, 'satu berkas hasil dipakai dua kali');
    assert.equal(dipakai.length + c.sisa.length, hasil.length);
    for (const b of c.baris) {
      assert.equal(b.s === 'sama' || b.s === 'pindah', b.h?.hash === b.a.hash, 'sama hanya kalau isinya sama');
      if (b.s === 'belum') assert.ok(!c.sisa.some((z) => z.hash === b.a.hash), 'isi yang sama masih tersisa');
    }
    const { ringkas: k } = ringkaskan(c, { at: 1 });
    assert.equal(k.sama + k.beda + k.takbaca + k.belum, k.jumlah);
  }
  assert.equal(ragam.size, 5);
});
test('jumlah yang sama tidak tergantung urutan berkas', () => {
  for (let n = 0; n < 500; n += 1) {
    const harap = Array.from({ length: 6 }, (_, i) => [`f${i}`, 1, 1, h(r(3))]);
    const hasil = Array.from({ length: 6 }, () => ({ letak: `f${r(8)}`, ukuran: 1, ubah: 1, hash: h(r(3)) }));
    const hit = (a, b) => cocokkan(a, b).baris.filter((z) => z.s === 'sama' || z.s === 'pindah').length;
    assert.equal(hit(harap, hasil), hit([...harap].reverse(), [...hasil].sort(() => r(2) - 0.5)));
  }
});

const hariKe = (n) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
// Lugu: tulis ulang aturannya dengan pengulangan biasa.
function kelasLugu(d, latihan, kini) {
  let t = null;
  for (const l of latihan) if (l.data === d.id && l.selesai !== null && (!t || l.nomor > t.nomor)) t = l;
  if (!t) return [1, 0];
  if (t.sumber !== 'pulih' || t.hasil.sama < t.hasil.jumlah) return [0, 0];
  if (d.ulang === null) return [4, 1e9];
  let jatuh = 0;
  while (hariKe(jatuh) !== t.tgl) jatuh += 1;
  const sisa = jatuh + d.ulang - kini;
  return [sisa < 0 ? 2 : sisa === 0 ? 3 : 4, sisa];
}
test('keadaan dan urutan halaman pertama sama dengan hitungan lugu', () => {
  const ragam = new Set();
  for (let n = 0; n < 1500; n += 1) {
    const data = Array.from({ length: 1 + r(6) }, (_, i) => ({ id: `d${i}`, nama: `N${r(4)}`, ulang: r(3) ? 1 + r(6) : null }));
    let nomor = 0;
    const latihan = Array.from({ length: r(12) }, (_, i) => {
      const beres = r(5) > 0;
      return { id: `l${i}`, data: r(8) ? satu(data).id : '', selesai: beres ? i : null, nomor: beres ? (nomor += 1) : 0, tgl: beres ? hariKe(r(12)) : '', sumber: r(4) ? 'pulih' : 'asli', hasil: { jumlah: 2, sama: r(4) ? 2 : 1 } };
    });
    const kini = r(16);
    const s = { data: new Map(data.map((d) => [d.id, d])), sidik: new Map(), latihan: new Map([...latihan].sort(() => r(2) - 0.5).map((l) => [l.id, l])) };
    const dapat = urutanHalaman(s, hariKe(kini));
    const kelas = ['gagal', 'pernah', 'lewat', 'kini', 'sisa'];
    for (const y of dapat) { assert.equal(kelas.indexOf(y.kelas), kelasLugu(y.d, latihan, kini)[0]); ragam.add(y.kelas); }
    const kunci = (d) => { const [k, sisa] = kelasLugu(d, latihan, kini); return [k, k < 2 ? 0 : sisa, d.nama, d.id]; };
    const harap = [...data].sort((a, b) => { const p = kunci(a), q = kunci(b); for (let i = 0; i < 4; i += 1) if (p[i] !== q[i]) return p[i] < q[i] ? -1 : 1; return 0; });
    assert.deepEqual(dapat.map((y) => y.d.id), harap.map((d) => d.id));
  }
  assert.equal(ragam.size, 5);
});
