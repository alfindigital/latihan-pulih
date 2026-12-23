// Bentuk tiap catatan. Dipakai saat membaca penyimpanan, menyimpan, dan memulihkan cadangan.
import { hariBenar } from './tanggal.js';
import { jumlahHuruf } from './teks.js';

export const APP = 'latihan-pulih';
export const VERSI_CADANGAN = 1;
export const STORES = ['data', 'sidik', 'latihan'];
// Isi yang besar dipisah dari keterangannya, supaya halaman pertama tetap ringan dibaca.
export const STORE_ISI = ['isiSidik', 'rincian', 'bekal'];
export const SEMUA_STORE = [...STORES, ...STORE_ISI, 'kv'];
export const BATAS = { data: 100, sidik: 201, latihan: 1000 };
export const NAMA_STORE = { data: 'data penting', sidik: 'sidik', latihan: 'latihan' };
export const MAKS = {
  sidik: 5000, baris: 50000, letak: 1000, byte: 20e9,
  pilihan: 10000, // berkas hasil boleh lebih banyak dari yang diharapkan
  rinci: 500, rinciAsli: 100, rinciSama: 50,
  byteSidik: 24e6, byteRinci: 40e6, // ruang teks JSON untuk semua sidik dan semua rincian
  ulang: 3650, batas: 10080,
};
export const PANJANG = { nama: 80, tempat: 200, buka: 200, langkah: 2000, ket: 200, alasan: 200 };
// Batas berkas pulihkan diturunkan dari kasus terbesar: semua penuh, teks sepanjang batas dengan huruf 4 byte. Diukur di tests/batas.test.js.
const BYTE_TERBESAR = { data: 13400, sidik: 1600, latihan: 3300 };
export const MAKS_BEKAL = 60000;
export const MAKS_BERKAS = Math.ceil((STORES.reduce((a, s) => a + BATAS[s] * BYTE_TERBESAR[s], 0) + MAKS.byteSidik + MAKS.byteRinci + MAKS_BEKAL) * 1.1);

export const TEMPAT = { flashdisk: 'Flashdisk', hdd: 'Hard disk luar', awan: 'Layanan awan', komputer: 'Komputer lain', lain: 'Lain' };
export const SUMBER = { pulih: 'Folder hasil pemulihan', asli: 'Folder asli', ragu: 'Tidak yakin' };
export const TAHU = { ya: 'Aku tahu waktunya', tidak: 'Tidak tahu' };
export const KEADAAN = { sama: 'Sama persis', pindah: 'Sama persis, nama atau letak berubah', beda: 'Berbeda', takbaca: 'Tidak bisa dibaca', belum: 'Belum kembali' };
export const NAMA_TIGA = 'Latihan 3 berkas';

const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max, min = 0) => typeof x === 'string' && x.length >= min && (x.length <= max || (x.length <= max * 2 && jumlahHuruf(x) <= max));
const bil = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const atau = (x, f) => x === null || f(x);
const pilih = (x, o) => typeof x === 'string' && Object.hasOwn(o, x);
const id = (x) => str(x, 40, 1);
const ms = (x) => bil(x, 0, 8e15);
const uk = (x) => bil(x, 0, 1e15);
const letak = (x) => typeof x === 'string' && x.length >= 1 && x.length <= MAKS.letak;
const hash = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
const daftar = (x, maks, f) => Array.isArray(x) && x.length <= maks && x.every((y) => f(y));
const dasar = (r) => id(r.id) && bil(r.v, 1, 1e9) && ms(r.at);
const P = PANJANG;

const ringkas = (r) => obj(r) && ms(r.at) && bil(r.jumlah, 1, MAKS.sidik) && ['sama', 'pindah', 'beda', 'kosong', 'takbaca', 'belum'].every((k) => bil(r[k], 0, r.jumlah))
  && r.sama + r.beda + r.takbaca + r.belum === r.jumlah && r.pindah <= r.sama && r.kosong <= r.beda
  && bil(r.lain, 0, MAKS.pilihan) && bil(r.lainTakbaca, 0, r.lain) && bil(r.sampah, 0, 1e9) && bil(r.simpan, 0, MAKS.rinci);
const barisRinci = (b) => Array.isArray(b) && b.length === 7 && Object.hasOwn(KEADAAN, b[0]) && letak(b[1]) && uk(b[2]) && ms(b[3])
  && (b[0] === 'belum' ? b[4] === '' && bil(b[5], 0, MAKS.pilihan) && b[6] === 0 : letak(b[4]) && uk(b[5]) && ms(b[6]));

const BENTUK = {
  data: (r) => dasar(r) && str(r.nama, P.nama, 1) && str(r.asal, P.tempat) && daftar(r.cadangan, 3, (x) => str(x, P.tempat, 1)) && r.cadangan.length > 0 && str(r.buka, P.buka) && str(r.langkah, P.langkah)
    && atau(r.ulang, (x) => bil(x, 1, MAKS.ulang)) && atau(r.batas, (x) => bil(x, 1, MAKS.batas)) && (r.sidik === '' || id(r.sidik)),
  sidik: (r) => dasar(r) && (r.data === '' || id(r.data)) && bil(r.jumlah, 1, MAKS.sidik) && uk(r.byte) && typeof r.folder === 'string' && r.folder.length <= 300 && bil(r.sampah, 0, 1e9) && bil(r.lewat, 0, MAKS.sidik) && bil(r.ruang, 2, MAKS.byteSidik) && hash(r.cek),
  latihan: (r) => dasar(r) && (r.data === '' ? /^[A-Z2-9]{4}$/.test(r.kode) && daftar(r.unduh, 3, (x) => typeof x === 'boolean') && r.unduh.length === 3 : id(r.data) && r.kode === '' && Array.isArray(r.unduh) && !r.unduh.length)
    && id(r.sidik) && ms(r.sidikAt) && bil(r.langkah, r.data ? 2 : 1, 6) && (r.tahu === '' || pilih(r.tahu, TAHU)) && (r.tempat === '' || pilih(r.tempat, TEMPAT)) && (r.tahu === '') === (r.tempat === '') && str(r.ket, P.ket)
    && (r.tahu === 'ya' ? ms(r.cadanganAt) : r.cadanganAt === null) && atau(r.mulai, ms) && atau(r.kembali, ms) && (r.kembali === null || r.mulai !== null) && (r.langkah < 3 || r.tahu !== '') && (r.langkah < 4 || r.kembali !== null)
    && (r.sumber === '' || pilih(r.sumber, SUMBER)) && atau(r.hasil, ringkas) && atau(r.asli, ringkas) && (r.langkah < 5 || (r.hasil !== null && r.sumber !== '')) && str(r.wakil, P.alasan) && bil(r.ruang, 0, MAKS.byteRinci)
    && (r.selesai === null ? r.langkah < 6 && r.tgl === '' && r.nama === '' && r.nomor === 0 && r.batas === null
      : r.langkah === 6 && ms(r.selesai) && hariBenar(r.tgl) && str(r.nama, P.nama, 1) && bil(r.nomor, 1, 1e9) && atau(r.batas, (x) => bil(x, 1, MAKS.batas))),
  isiSidik: (r) => id(r.id) && daftar(r.baris, MAKS.sidik, (b) => Array.isArray(b) && b.length === 4 && letak(b[0]) && uk(b[1]) && ms(b[2]) && hash(b[3])) && r.baris.length > 0,
  rincian: (r) => id(r.id) && daftar(r.hasil, MAKS.rinci, barisRinci) && daftar(r.asli, MAKS.rinciAsli, barisRinci),
  bekal: (r) => id(r.id) && daftar(r.berkas, 3, (b) => obj(b) && letak(b.nama) && typeof b.b64 === 'string' && b.b64.length <= MAKS_BEKAL / 3 - 200 && /^[A-Za-z0-9+/]+=*$/.test(b.b64)) && r.berkas.length === 3,
};
export function berbentuk(store, row) {
  try { return obj(row) && BENTUK[store](row) === true; } catch { return false; }
}
export const KV = {
  backup: (v) => obj(v) && ms(v.at),
  // naik tiap kali data diganti dari cadangan, supaya "Urungkan" dari data lama ditolak
  zaman: (v) => bil(v, 0, 1e9),
};
const pakaiSidik = (l) => l.selesai === null;
// Catatan yang induknya hilang dipisah, tidak dihitung diam-diam. s: { data, sidik, latihan } berisi Map. isi: Set id di isiSidik.
export function lepaskanYatim(s, isi) {
  const out = [];
  const lepas = (store, r) => { s[store].delete(r.id); out.push({ store, row: r }); };
  for (const r of [...s.sidik.values()]) if (!isi.has(r.id)) lepas('sidik', r);
  for (const r of [...s.latihan.values()]) if ((r.data && !s.data.has(r.data)) || (pakaiSidik(r) && !s.sidik.has(r.sidik))) lepas('latihan', r);
  const dipakai = new Set([...[...s.data.values()].map((d) => d.sidik), ...[...s.latihan.values()].filter(pakaiSidik).map((l) => l.sidik)]);
  for (const r of [...s.sidik.values()]) if (!dipakai.has(r.id)) lepas('sidik', r);
  return out;
}
