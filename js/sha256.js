// SHA-256 bertahap (FIPS 180-4). WebCrypto hanya menerima seluruh isi sekaligus, jadi berkas besar tidak muat di memori. Murni.
const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);

export class Sha256 {
  constructor() {
    this.h = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    this.w = new Int32Array(64);
    this.sisa = new Uint8Array(64);
    this.isi = 0; // byte yang menunggu di sisa
    this.panjang = 0; // seluruh byte, tetap tepat sampai 2^53
  }

  blok(d, dari, sampai) {
    const { h, w } = this;
    let a0 = h[0], b0 = h[1], c0 = h[2], d0 = h[3], e0 = h[4], f0 = h[5], g0 = h[6], h0 = h[7];
    for (let p = dari; p < sampai; p += 64) {
      for (let i = 0, j = p; i < 16; i += 1, j += 4) w[i] = (d[j] << 24) | (d[j + 1] << 16) | (d[j + 2] << 8) | d[j + 3];
      for (let i = 16; i < 64; i += 1) {
        const x = w[i - 15], y = w[i - 2];
        w[i] = (w[i - 16] + w[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      let a = a0, b = b0, c = c0, z = d0, e = e0, f = f0, g = g0, q = h0;
      for (let i = 0; i < 64; i += 1) {
        const t1 = (q + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + (g ^ (e & (f ^ g))) + K[i] + w[i]) | 0;
        const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) | (c & (a | b)))) | 0;
        q = g; g = f; f = e; e = (z + t1) | 0; z = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + z) | 0;
      e0 = (e0 + e) | 0; f0 = (f0 + f) | 0; g0 = (g0 + g) | 0; h0 = (h0 + q) | 0;
    }
    h.set([a0, b0, c0, d0, e0, f0, g0, h0]);
  }

  tambah(d) {
    this.panjang += d.length;
    let p = 0;
    if (this.isi) {
      p = Math.min(64 - this.isi, d.length);
      this.sisa.set(d.subarray(0, p), this.isi);
      this.isi += p;
      if (this.isi < 64) return this;
      this.blok(this.sisa, 0, 64);
      this.isi = 0;
    }
    const utuh = p + Math.floor((d.length - p) / 64) * 64;
    this.blok(d, p, utuh);
    this.sisa.set(d.subarray(utuh));
    this.isi = d.length - utuh;
    return this;
  }

  hex() {
    const n = this.panjang;
    const ekor = new Uint8Array(this.isi < 56 ? 64 : 128);
    ekor.set(this.sisa.subarray(0, this.isi));
    ekor[this.isi] = 0x80;
    const v = new DataView(ekor.buffer);
    // panjang dalam bit memakai 64 bit: bagian atas terisi mulai 512 MB
    v.setUint32(ekor.length - 8, Math.floor(n / 0x20000000));
    v.setUint32(ekor.length - 4, (n % 0x20000000) * 8);
    this.blok(ekor, 0, ekor.length);
    return Array.from(this.h, (x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
}
export const sha256 = (d) => new Sha256().tambah(typeof d === 'string' ? new TextEncoder().encode(d) : d).hex();

export const POTONGAN = 4 * 1024 * 1024;
// daftar: File atau Blob. Hasil per berkas: { hash } atau { galat }. Tidak pernah memuat lebih dari satu potongan.
export async function hitungBerkas(daftar, maju = () => {}, potong = POTONGAN) {
  const hasil = [];
  let byte = 0;
  for (let i = 0; i < daftar.length; i += 1) {
    const f = daftar[i];
    const sebelum = byte;
    try {
      const s = new Sha256();
      for (let p = 0; p < f.size; p += potong) {
        const d = new Uint8Array(await f.slice(p, p + potong).arrayBuffer());
        s.tambah(d);
        byte += d.length;
        maju(i, byte);
      }
      // Berkas yang tidak terjangkau (misalnya jalur terlalu panjang di Windows) dilaporkan browser berukuran 0 tanpa galat.
      // Hanya arrayBuffer() dari berkasnya sendiri yang mengaku gagal; slice() diam-diam memberi 0 byte.
      if (!f.size) s.tambah(new Uint8Array(await f.arrayBuffer()));
      if (s.panjang !== f.size) throw new Error('UkuranBerubah');
      hasil.push({ hash: s.hex() });
    } catch (err) {
      hasil.push({ galat: String(err?.name || 'Error').slice(0, 40) });
      byte = sebelum + f.size;
    }
    maju(i + 1, byte);
  }
  return hasil;
}
