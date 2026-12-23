// Tiga berkas latihan: catatan, penjualan, gambar. Isinya karangan dan unik tiap latihan, jadi sisa latihan lama tidak dianggap cocok. Murni.
import { sha256 } from './sha256.js';

// Huruf 5 x 5 titik. Hanya huruf yang dipakai "BERKAS LATIHAN" dan kode, tanpa yang mudah tertukar (0/O, 1/I).
const HURUF = {
  A: '0111010001100011111110001', B: '1111010001111101000111110', E: '1111110000111101000011111', H: '1000110001111111000110001', I: '1111100100001000010011111', K: '1000110010111001001010001',
  L: '1000010000100001000011111', N: '1000111001101011001110001', R: '1111010001111101001010001', S: '0111110000011100000111110', T: '1111100100001000010000100', P: '1111010001111101000010000',
  X: '1000101010001000101010001', Y: '1000101010001000010000100', 2: '1111000001011101000011111', 3: '1111000001011100000111110', 4: '1000110001111110000100001', 6: '0111110000111101000101110',
  7: '1111100001000100010000100', 8: '0111010001011101000101110', 9: '0111010001011110000111110',
};
export const ABJAD = 'ABEHKLNRSTPXY2346789';
export function kodeBaru(acak, terpakai = new Set()) {
  for (;;) {
    const kode = Array.from(acak(4), (x) => ABJAD[x % ABJAD.length]).join('');
    if (!terpakai.has(kode)) return kode;
  }
}

const TABEL = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (d) => { let c = 0xffffffff; for (const x of d) c = TABEL[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const adler32 = (d) => { let a = 1, b = 0; for (const x of d) { a = (a + x) % 65521; b = (b + a) % 65521; } return ((b << 16) | a) >>> 0; };
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s) => Array.from(s, (c) => c.charCodeAt(0));
const bagian = (jenis, isi) => { const d = [...ascii(jenis), ...isi]; return [...u32(isi.length), ...d, ...u32(crc32(d))]; };

const L = 320, T = 180; // titik gambar
// Gambar kuning hitam 1 bit bertuliskan BERKAS LATIHAN dan kodenya, tanpa pemampatan.
export function gambarPng(kode, tanda) {
  const baris = L / 8 + 1;
  const d = new Uint8Array(baris * T);
  const titik = (x, y) => { d[y * baris + 1 + (x >> 3)] |= 128 >> (x & 7); };
  const kotak = (x, y, w, h) => { for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) titik(i, j); };
  const tulis = (s, y, n) => {
    let x = Math.floor((L - (s.length * 6 - 1) * n) / 2);
    for (const c of s) { if (c !== ' ') for (let i = 0; i < 25; i += 1) if (HURUF[c][i] === '1') kotak(x + (i % 5) * n, y + Math.floor(i / 5) * n, n, n); x += 6 * n; }
  };
  for (const [x, y, w, h] of [[8, 8, L - 16, 4], [8, T - 12, L - 16, 4], [8, 8, 4, T - 16], [L - 12, 8, 4, T - 16]]) kotak(x, y, w, h);
  tulis('BERKAS LATIHAN', 34, 3);
  tulis(kode, 80, 11);
  const zlib = [0x78, 0x01, 0x01, d.length & 255, d.length >> 8, ~d.length & 255, (~d.length >> 8) & 255, ...d, ...u32(adler32(d))];
  return new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...bagian('IHDR', [...u32(L), ...u32(T), 1, 3, 0, 0, 0]), ...bagian('PLTE', [0xff, 0xcf, 0x00, 0x16, 0x15, 0x0f]),
    ...bagian('tEXt', [...ascii('Comment'), 0, ...ascii(`BERKAS LATIHAN ${kode} ${tanda}`)]), ...bagian('IDAT', zlib), ...bagian('IEND', [])]);
}

const BARANG = ['Kopi susu', 'Teh tarik', 'Roti bakar', 'Nasi telur', 'Air mineral', 'Pisang goreng'];
// acak(n) memberi n byte acak. tgl: teks tanggal pembuatan.
export function buatTiga(acak, tgl, terpakai) {
  const kode = kodeBaru(acak, terpakai);
  const tanda = Array.from(acak(12), (x) => x.toString(16).padStart(2, '0')).join('');
  const b = acak(24);
  const teks = (s) => new TextEncoder().encode(s);
  const catatan = ['BERKAS LATIHAN', '', `Kode latihan: ${kode}`, `Dibuat: ${tgl}`, `Tanda unik: ${tanda}`, '', 'Isi berkas ini karangan, hanya untuk mencoba memulihkan dari cadangan.', '',
    `- Belanja bahan: ${20 + (b[0] % 60)} ribu`, `- Pesanan Bu Contoh: ${1 + (b[1] % 9)} kotak`, `- Uang kembalian di laci: ${50 + b[2]} ribu`, ''].join('\r\n');
  const jual = [`BERKAS LATIHAN,kode ${kode},tanda ${tanda},isinya karangan`, 'Nomor,Barang,Jumlah,Harga', ...Array.from({ length: 10 }, (_, i) => `${i + 1},${BARANG[b[3 + i] % BARANG.length]},${1 + (b[13 + i] % 12)},${(5 + (b[(i * 2) % 24] % 20)) * 1000}`), ''].join('\r\n');
  const berkas = [['catatan.txt', teks(catatan)], ['penjualan.csv', teks(jual)], ['gambar.png', gambarPng(kode, tanda)]]
    .map(([akhir, isi]) => ({ nama: `latihan-${kode}-${akhir}`, isi, hash: sha256(isi) }));
  return { kode, berkas };
}
export const JENIS_TIGA = [['Catatan', 'text/plain'], ['Penjualan', 'text/csv'], ['Gambar', 'image/png']];
export const keBase64 = (d) => { let s = ''; for (const x of d) s += String.fromCharCode(x); return btoa(s); };
export const dariBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
