// Semua operasi. Tiap perubahan satu transaksi dan diperiksa terhadap isi terbaru di dalam transaksi itu,
// jadi dua tab tidak bisa saling menimpa diam-diam.
import { Ditolak, tolak, Kembar } from './galat.js';
import { hariDari } from './tanggal.js';
import { isiTeks, isiBaris } from './teks.js';
import { kosong, isiBulat, isiMenit, tulisBulat } from './angka.js';
import { dariIsian } from './waktu.js';
import { sha256 } from './sha256.js';
import { keBase64, dariBase64 } from './tiga.js';
import { riwayat, berjalan } from './keadaan.js';
import { susunCadangan } from './cadangan.js';
import * as S from './skema.js';

export { Ditolak, tolak };
const { STORES, KV, BATAS, MAKS, PANJANG: P } = S;
export const acakByte = (n) => crypto.getRandomValues(new Uint8Array(n));
export const idBaru = () => Array.from(acakByte(12), (x) => x.toString(16).padStart(2, '0')).join('');
const BASI = 'Data ini sudah diubah atau dihapus (mungkin di tab lain). Isianmu belum disimpan. Ambil data terbaru, lalu ulangi.';
const SUDAH = 'Latihan ini sudah diselesaikan di tab lain. Hasilnya sudah tersimpan, jadi yang di tab ini tidak dipakai.';
export const perluCadangan = (s, now) => (s.data.size > 0 || riwayat(s).length > 0) && (!s.kv.backup || now - s.kv.backup.at > 7 * 86400000);
const jumlahkan = (m, k) => { let n = 0; for (const r of m.values()) n += r[k]; return n; };
export const barisSidik = (s) => jumlahkan(s.sidik, 'jumlah');
const ruangSidik = (s) => jumlahkan(s.sidik, 'ruang');
const ruangRinci = (s) => jumlahkan(s.latihan, 'ruang');
// Nama bagian yang sudah terisi 90 persen atau lebih.
export const hampirPenuh = (s) => [...['data', 'latihan'].filter((k) => s[k].size >= BATAS[k] * 0.9).map((k) => S.NAMA_STORE[k]),
  ...(barisSidik(s) >= MAKS.baris * 0.9 || ruangSidik(s) >= MAKS.byteSidik * 0.9 ? ['berkas di semua sidik'] : []), ...(ruangRinci(s) >= MAKS.byteRinci * 0.9 ? ['rincian hasil'] : [])];
export const oktet = (x) => new TextEncoder().encode(JSON.stringify(x)).length;

function serupa(a, b, abai = []) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys({ ...a, ...b }).every((k) => abai.includes(k) || serupa(a[k], b[k]));
}
const pilih = (x, o, label) => (typeof x === 'string' && Object.hasOwn(o, x) ? x : tolak(`${label} belum dipilih.`));
// Tanda keadaan latihan yang dilihat saat pemeriksaan dimulai. Berubah = hasilnya bukan lagi untuk keadaan itu.
export const tandaPeriksa = (l) => [l.mulai, l.kembali, l.hasil?.at ?? 0, l.asli?.at ?? 0, l.sumber].join(':');
// Rincian dipotong supaya muat di ruang yang tersisa.
function muatkan(baris, sisa) {
  const out = [];
  let n = 2;
  for (const b of baris) { n += oktet(b) + 1; if (n > sisa) break; out.push(b); }
  return out;
}

export function createRepo({ db, now = Date.now, newId = idBaru, onChange = () => {}, contoh = false }) {
  let cache = null;
  const hariIni = () => hariDari(now());

  async function muat(t) {
    const rev = (await t.get('kv', 'rev'))?.v || 0;
    if (cache && cache.rev === rev) return cache;
    const s = { rev, rusak: [], kv: {} };
    const semua = await Promise.all(STORES.map((store) => t.all(store)));
    const isi = new Set(await t.keys('isiSidik'));
    for (const store of STORES) {
      s[store] = new Map();
      for (const row of semua.shift()) {
        if (S.berbentuk(store, row)) s[store].set(row.id, row); else s.rusak.push({ store, row });
      }
    }
    s.rusak.push(...S.lepaskanYatim(s, isi));
    for (const [k, cek] of Object.entries(KV)) {
      const row = await t.get('kv', k);
      if (row === undefined) continue;
      if (cek(row.v)) s.kv[k] = row.v; else s.rusak.push({ store: 'kv', row });
    }
    cache = s;
    return s;
  }
  const baca = () => db.tx('readonly', muat);

  // fn(w, s): w menulis, s isi terbaru (jangan diubah langsung). Kembalikan { hasil, tetap }.
  async function tulis(fn) {
    const patch = [];
    let lama = null;
    let ulang = false;
    const out = await db.tx('readwrite', async (t) => {
      const s = await muat(t);
      lama = s.rev;
      const jumlah = Object.fromEntries(STORES.map((k) => [k, s[k].size]));
      const adaKini = new Map(); // yang ditambah atau dihapus di transaksi ini
      const w = {
        put: async (store, v) => {
          if (store !== 'kv' && !S.berbentuk(store, v)) tolak('Isian belum benar.');
          if (STORES.includes(store) && !(adaKini.get(v.id) ?? s[store].has(v.id))) {
            adaKini.set(v.id, true);
            jumlah[store] += 1;
            if (jumlah[store] > BATAS[store]) tolak(`Penyimpanan penuh: paling banyak ${tulisBulat(BATAS[store])} ${S.NAMA_STORE[store]}. Unduh cadangan, lalu hapus ${store === 'latihan' ? 'riwayat latihan lama' : 'yang tidak dipakai'} di aplikasi ini.`);
          }
          await t.put(store, v); patch.push([store, v.id ?? v.k, v]);
        },
        del: async (store, k) => {
          if (STORES.includes(store) && (adaKini.get(k) ?? s[store].has(k))) { adaKini.set(k, false); jumlah[store] -= 1; }
          await t.del(store, k); patch.push([store, k, undefined]);
        },
        clear: async (store) => { await t.clear(store); ulang = true; },
        putMany: async (store, rows) => { await t.putMany(store, rows); ulang = true; },
        get: t.get,
      };
      const r = await fn(w, s);
      if (r?.tetap) patch.length = 0;
      else await t.put('kv', { k: 'rev', v: s.rev + 1 });
      return r;
    });
    if (out?.tetap) return out.hasil;
    if (ulang || !cache || cache.rev !== lama) cache = null;
    else {
      for (const [store, k, v] of patch) {
        if (S.STORE_ISI.includes(store)) continue;
        if (store === 'kv') cache.kv[k] = v.v;
        else if (v === undefined) cache[store].delete(k); else cache[store].set(k, v);
      }
      cache.rev = lama + 1;
    }
    onChange();
    return out?.hasil;
  }

  const versi = (ada, v) => { if (!ada || ada.v !== v) tolak(BASI); return ada; };
  const zaman = (s) => s.kv.zaman || 0;

  // ---------- sidik ----------
  // Sidik dilepas hanya kalau tidak dipakai data mana pun dan tidak dikunci latihan yang berjalan.
  async function lepasSidik(w, s, id, { data = '', latihan = '' }) {
    const m = s.sidik.get(id);
    if (!m || [...s.data.values()].some((d) => d.sidik === id && d.id !== data) || berjalan(s).some((l) => l.sidik === id && l.id !== latihan)) return [];
    const isi = await w.get('isiSidik', id);
    await w.del('sidik', id);
    await w.del('isiSidik', id);
    return [['sidik', m], ['isiSidik', isi]];
  }
  const cekRuangSidik = (s, tambah, lepas = null) => {
    if (barisSidik(s) + tambah.jumlah - (lepas?.jumlah || 0) > MAKS.baris) tolak(`Tempat sidik penuh: semua sidik paling banyak ${tulisBulat(MAKS.baris)} berkas. Selesaikan latihan yang berjalan, atau hapus data penting yang tidak dipakai di aplikasi ini.`);
    if (ruangSidik(s) + tambah.ruang - (lepas?.ruang || 0) > MAKS.byteSidik) tolak('Tempat sidik penuh karena nama berkasnya panjang-panjang. Pilih folder yang lebih kecil, atau hapus data penting yang tidak dipakai di aplikasi ini.');
  };
  const susunSidik = (id, data, baris, f, at) => {
    const teks = JSON.stringify(baris);
    return { id, v: 1, at, data, jumlah: baris.length, byte: baris.reduce((a, b) => a + b[1], 0), folder: [...(f.folder || '')].slice(0, 100).join(''), sampah: f.sampah || 0, lewat: f.lewat || 0, ruang: new TextEncoder().encode(teks).length, cek: sha256(teks) };
  };
  const latihanBaru = (id, data, m, x = {}) => ({
    id, v: 1, at: now(), data, kode: '', langkah: 2, sidik: m.id, sidikAt: m.at, lewat: m.lewat, unduh: [], tahu: '', tempat: '', ket: '', cadanganAt: null, mulai: null, kembali: null, sumber: '',
    hasil: null, asli: null, wakil: '', ruang: 0, nomor: 0, selesai: null, tgl: '', nama: '', batas: null, ...x,
  });

  // ---------- latihan ----------
  const jalan = (s, id, v) => {
    const l = s.latihan.get(id) || tolak('Latihan ini sudah dihapus (mungkin di tab lain).');
    if (l.selesai !== null) tolak(SUDAH);
    if (v !== undefined && l.v !== v) tolak(BASI);
    return l;
  };
  const ubah = (id, v, fn) => tulis(async (w, s) => {
    const l = jalan(s, id, v);
    const r = await fn(l, s, w);
    if (serupa(l, r)) return { tetap: true, hasil: id };
    await w.put('latihan', { ...r, v: l.v + 1 });
    return { hasil: id };
  });
  const tanpaHasil = async (w, l) => {
    const r = await w.get('rincian', l.id);
    if (r) await w.del('rincian', l.id);
    return { ...l, hasil: null, asli: null, sumber: '', ruang: 0 };
  };
  // jenis: hasil | asli. x: { ringkas, rinci } dari js/cocok.js. tanda: keadaan saat pemeriksaan dimulai.
  const simpanPeriksa = (jenis, id, tanda, x) => ubah(id, undefined, async (l, s, w) => {
    if (tandaPeriksa(l) !== tanda) tolak('Latihan ini sudah diperiksa atau diubah di tab lain sejak pemeriksaan ini dimulai, jadi hasil ini tidak disimpan. Lihat dulu hasil yang sudah ada, lalu periksa lagi kalau perlu.');
    if (l.kembali === null) tolak('Waktunya belum dihentikan. Tekan "Semua sudah kembali" dulu.');
    if (jenis === 'asli' && !l.hasil) tolak('Periksa dulu berkas hasil pemulihannya.');
    const ada = (await w.get('rincian', id)) || { id, hasil: [], asli: [] };
    const lain = jenis === 'hasil' ? [] : ada.hasil;
    const isi = muatkan(x.rinci, MAKS.byteRinci - (ruangRinci(s) - l.ruang) - oktet(lain) - 200);
    const r = { id, hasil: jenis === 'hasil' ? isi : ada.hasil, asli: jenis === 'asli' ? isi : [] };
    await w.put('rincian', r);
    const ringkas = { ...x.ringkas, simpan: isi.length };
    return { ...l, langkah: jenis === 'hasil' ? 4 : 5, hasil: jenis === 'hasil' ? ringkas : l.hasil, asli: jenis === 'asli' ? ringkas : null, ruang: oktet(r) };
  });

  const paket = (s, baris) => ({ baris: baris.filter(([, r]) => r), zaman: zaman(s) });
  async function buangLatihan(w, s, l) {
    const baris = [['latihan', l]];
    for (const store of ['rincian', 'bekal']) {
      const r = await w.get(store, l.id);
      if (r) { baris.push([store, r]); await w.del(store, l.id); }
    }
    await w.del('latihan', l.id);
    return baris;
  }

  return {
    muat: baca,
    hariIni,
    now,
    newId,

    // ---------- data penting ----------
    simpanData: (f) => tulis(async (w, s) => {
      const lama = s.data.get(f.id) || null;
      const baru = f.v === undefined || f.v === null;
      const susun = () => {
        const cadangan = isiBaris(f.cadangan, 3 * P.tempat + 10, 'Tempat cadangan', true).split('\n').filter(Boolean);
        if (cadangan.length > 3) tolak(`Tempat cadangan paling banyak 3 baris, sekarang ${cadangan.length}.`);
        return {
          nama: isiTeks(f.nama, P.nama, 'Nama data', true), asal: isiTeks(f.asal, P.tempat, 'Tempat asli'), cadangan: cadangan.map((x) => isiTeks(x, P.tempat, 'Satu baris tempat cadangan')),
          buka: isiTeks(f.buka, P.buka, 'Siapa yang bisa membukanya'), langkah: isiBaris(f.langkah, P.langkah, 'Langkah memulihkan'),
          ulang: kosong(f.ulang) ? null : isiBulat(f.ulang, 'Ulangi latihan tiap', 1, MAKS.ulang), batas: kosong(f.batas) ? null : isiMenit(f.batas, f.satuan, 'Batas lama pulih', MAKS.batas),
        };
      };
      if (baru && lama) {
        let sama = false;
        try { sama = serupa({ ...lama, ...susun() }, lama); } catch { /* isinya beda */ }
        if (!sama) throw new Kembar('Isian ini bertanda sama dengan yang sudah tersimpan (biasanya karena tab digandakan), tetapi isinya berbeda, jadi BELUM disimpan. Periksa dulu yang sudah tersimpan. Kalau isian ini memang tambahan, tekan Simpan sekali lagi.');
        return { tetap: true, hasil: f.id };
      }
      if (!baru) versi(lama, f.v);
      const r = { id: f.id, v: lama ? lama.v + 1 : 1, at: lama ? lama.at : now(), ...susun(), sidik: lama ? lama.sidik : '' };
      const kembar = [...s.data.values()].find((d) => d.id !== f.id && d.nama.toLowerCase() === r.nama.toLowerCase());
      if (kembar) tolak(`Sudah ada data bernama "${kembar.nama}". Beri nama lain supaya riwayatnya tidak tertukar.`);
      if (lama && serupa(lama, r, ['v'])) return { tetap: true, hasil: f.id };
      await w.put('data', r);
      return { hasil: f.id };
    }),
    // f: { id, data, lihat, folder, sampah, lewat }. lihat: sidik yang tampil saat memilih berkas. baris: [[letak, ukuran, ubah, hash]]
    simpanSidik: (f, baris) => tulis(async (w, s) => {
      if (s.sidik.has(f.id)) return { tetap: true, hasil: f.id };
      const d = s.data.get(f.data) || tolak('Data penting ini sudah dihapus, jadi sidiknya tidak disimpan.');
      if (d.sidik !== f.lihat) tolak('Sidik data ini baru saja diganti di tab lain, jadi yang ini tidak disimpan. Lihat dulu sidik yang sekarang.');
      if (!baris.length) tolak('Tidak ada berkas yang bisa dibaca, jadi sidiknya tidak disimpan.');
      const m = susunSidik(f.id, d.id, baris, f, now());
      const lama = await lepasSidik(w, s, d.sidik, { data: d.id });
      cekRuangSidik(s, m, lama[0]?.[1]);
      await w.put('sidik', m);
      await w.put('isiSidik', { id: m.id, baris });
      await w.put('data', { ...d, v: d.v + 1, sidik: m.id });
      return { hasil: f.id };
    }),
    isiSidik: (id) => db.tx('readonly', async (t) => {
      const [m, r] = [await t.get('sidik', id), await t.get('isiSidik', id)];
      if (!S.berbentuk('isiSidik', r) || sha256(JSON.stringify(r.baris)) !== m?.cek) tolak('Sidik ini rusak di penyimpanan, jadi tidak dipakai membandingkan. Catat sidik baru, lalu mulai latihan lagi.');
      return r.baris;
    }),

    // ---------- latihan ----------
    // Klik ganda atau dua tab: latihan yang sedang berjalan dilanjutkan, tidak dibuat dua.
    mulaiLatihan: (id, data) => tulis(async (w, s) => {
      const ada = berjalan(s, data)[0];
      if (ada) return { tetap: true, hasil: ada.id };
      const d = s.data.get(data) || tolak('Data penting ini sudah dihapus.');
      const m = s.sidik.get(d.sidik) || tolak('Sidik berkasnya belum ada. Catat sidik dulu, supaya ada yang dibandingkan.');
      await w.put('latihan', latihanBaru(id, data, m));
      return { hasil: id };
    }),
    // buat(kode yang sudah terpakai): { kode, berkas } dari js/tiga.js
    mulaiTiga: (id, buat) => tulis(async (w, s) => {
      const ada = berjalan(s, '')[0];
      if (ada) return { tetap: true, hasil: ada.id };
      const { kode, berkas } = buat(new Set([...s.latihan.values()].map((l) => l.kode)));
      const baris = berkas.map((b) => [b.nama, b.isi.length, now(), b.hash]);
      const m = susunSidik(`${id}-s`, '', baris, {}, now());
      cekRuangSidik(s, m);
      await w.put('sidik', m);
      await w.put('isiSidik', { id: m.id, baris });
      await w.put('bekal', { id, berkas: berkas.map((b) => ({ nama: b.nama, b64: keBase64(b.isi) })) });
      await w.put('latihan', latihanBaru(id, '', m, { kode, langkah: 1, unduh: [false, false, false] }));
      return { hasil: id };
    }),
    bekal: (id) => db.tx('readonly', async (t) => {
      const r = await t.get('bekal', id);
      if (!S.berbentuk('bekal', r)) tolak('Berkas latihannya rusak di penyimpanan. Hapus latihan ini dari aplikasi, lalu mulai yang baru.');
      return r.berkas.map((b) => ({ nama: b.nama, isi: dariBase64(b.b64) }));
    }),
    tandaiUnduh: (id, i) => ubah(id, undefined, (l) => ({ ...l, unduh: l.unduh.map((x, j) => x || j === i) })),
    // Pindah layar. Maju hanya kalau layar sebelumnya sudah lengkap.
    keLangkah: (id, v, n) => ubah(id, v, (l) => {
      if (n > 1 && l.unduh.includes(false)) tolak('Belum ketiganya disimpan. Tekan tombol simpan untuk tiap berkas dulu.');
      if (n > 2 && !l.tahu) tolak('Isi dulu tempat dan waktu cadangannya.');
      if (n > 3 && l.kembali === null) tolak('Waktunya belum dihentikan. Tekan "Semua sudah kembali" dulu.');
      if (n > 4 && !l.hasil) tolak('Berkas hasil pemulihannya belum diperiksa.');
      if (n > 4 && !l.sumber) tolak('Jawab dulu: berkas ini kamu ambil dari mana?');
      return { ...l, langkah: Math.max(l.data ? 2 : 1, Math.min(5, n)) };
    }),
    isiCadangan: (f) => ubah(f.id, f.v, (l) => {
      const tempat = pilih(f.tempat, S.TEMPAT, 'Tempat cadangan');
      const ket = isiTeks(f.ket, P.ket, 'Keterangan tempat', tempat === 'lain');
      const tahu = pilih(f.tahu, S.TAHU, 'Waktu cadangan dibuat');
      if (tahu === 'tidak') return { ...l, langkah: 3, tempat, ket, tahu, cadanganAt: null };
      const at = dariIsian(f.waktu) ?? tolak('Waktu cadangan dibuat belum lengkap atau belum benar.');
      if (at > now()) tolak('Waktu cadangannya belum tiba. Periksa tanggal dan jamnya.');
      if (l.mulai !== null && at > l.mulai) tolak('Waktu cadangannya sesudah kamu mulai memulihkan. Cadangan yang dipulihkan pasti dibuat sebelum itu.');
      return { ...l, langkah: 3, tempat, ket, tahu, cadanganAt: at };
    }),
    mulaiWaktu: (id, v) => ubah(id, v, (l) => {
      if (l.mulai !== null) return l;
      if (!l.tahu) tolak('Isi dulu tempat dan waktu cadangannya.');
      if (l.cadanganAt !== null && l.cadanganAt > now()) tolak('Waktu cadangannya sesudah jam perangkat sekarang. Kembali ke langkah sebelumnya dan betulkan waktunya, atau periksa jam perangkat.');
      return { ...l, langkah: 3, mulai: now() };
    }),
    hentikanWaktu: (id, v) => ubah(id, v, (l) => (l.mulai === null ? tolak('Waktunya belum dimulai.') : l.kembali !== null ? l : { ...l, langkah: 4, kembali: now() })),
    // Ternyata masih ada yang belum kembali: waktunya diteruskan dari mulai yang sama. Hasil pemeriksaan lama tidak berlaku lagi.
    lanjutkanWaktu: (id, v) => ubah(id, v, async (l, s, w) => ({ ...await tanpaHasil(w, l), langkah: 3, kembali: null })),
    ulangiWaktu: (id, v) => ubah(id, v, async (l, s, w) => ({ ...await tanpaHasil(w, l), langkah: 3, mulai: null, kembali: null })),
    // Jawaban yang diganti sesudah hasilnya terlihat mengosongkan hasil itu: berkasnya harus dipilih lagi dari tempat yang baru disebut.
    jawabSumber: (id, v, sumber) => ubah(id, v, async (l, s, w) => {
      pilih(sumber, S.SUMBER, 'Asal berkas');
      return l.hasil && l.sumber && l.sumber !== sumber ? { ...await tanpaHasil(w, l), langkah: 4, sumber } : { ...l, sumber };
    }),
    // Periksa lagi: hasil dan jawaban asalnya dikosongkan, karena berkas yang dipilih berikutnya bisa dari tempat lain.
    periksaLagi: (id, v) => ubah(id, v, async (l, s, w) => ({ ...await tanpaHasil(w, l), langkah: 4 })),
    simpanHasil: (id, tanda, x) => simpanPeriksa('hasil', id, tanda, x),
    simpanAsli: (id, tanda, x) => simpanPeriksa('asli', id, tanda, x),
    rincian: (id) => db.tx('readonly', async (t) => { const r = await t.get('rincian', id); return S.berbentuk('rincian', r) ? r : null; }),
    // Tanggalnya hari berkasnya kembali, bukan hari tombol selesai ditekan.
    // Membekukan hasil. Nama dan batas ikut disalin, jadi perubahan sesudah ini tidak mengubah hasil lama.
    selesaikan: (id, v) => ubah(id, v, async (l, s, w) => {
      if (!l.hasil || !l.sumber) tolak('Berkas hasil pemulihannya belum diperiksa.');
      const d = s.data.get(l.data);
      await lepasSidik(w, s, l.sidik, { latihan: l.id });
      if (!l.data) await w.del('bekal', l.id);
      return { ...l, langkah: 6, selesai: now(), tgl: hariDari(Math.min(l.kembali, now())), nama: d ? d.nama : S.NAMA_TIGA, batas: d ? d.batas : null, nomor: (riwayat(s)[0]?.nomor || 0) + 1 };
    }),
    // alasan kosong = waktunya mewakili lagi
    tandaiWaktu: (f) => tulis(async (w, s) => {
      const l = versi(s.latihan.get(f.id), f.v);
      if (l.selesai === null) tolak('Selesaikan latihannya dulu.');
      const wakil = isiTeks(f.wakil, P.alasan, 'Alasan', !f.batal);
      if (wakil === l.wakil) return { tetap: true };
      await w.put('latihan', { ...l, v: l.v + 1, wakil });
      return {};
    }),

    // ---------- hapus dan urungkan (hanya catatan di aplikasi ini) ----------
    hapusLatihan: (id, v) => tulis(async (w, s) => {
      const l = versi(s.latihan.get(id), v);
      const baris = await buangLatihan(w, s, l);
      if (l.selesai === null) {
        const lepas = await lepasSidik(w, s, l.sidik, { latihan: id });
        baris.push(...(lepas.length ? lepas : [['sidik', s.sidik.get(l.sidik)], ['isiSidik', await w.get('isiSidik', l.sidik)]]));
      }
      return { hasil: { jenis: 'latihan', ...paket(s, baris) } };
    }),
    hapusData: (id, v) => tulis(async (w, s) => {
      const d = versi(s.data.get(id), v);
      const baris = [['data', d]];
      const milik = [...s.latihan.values()].filter((l) => l.data === id);
      for (const l of milik) baris.push(...await buangLatihan(w, s, l));
      for (const sid of new Set([d.sidik, ...milik.filter((l) => l.selesai === null).map((l) => l.sidik)])) {
        const m = s.sidik.get(sid);
        if (!m) continue;
        baris.push(['sidik', m], ['isiSidik', await w.get('isiSidik', sid)]);
        await w.del('sidik', sid);
        await w.del('isiSidik', sid);
      }
      await w.del('data', id);
      return { hasil: { jenis: 'data', ...paket(s, baris) } };
    }),
    // Kembalikan yang dihapus, diperiksa terhadap keadaan sekarang.
    urungkan: (x) => tulis(async (w, s) => {
      if (zaman(s) !== x.zaman) tolak('Data sudah diganti dari cadangan sesudah ini dihapus, jadi tidak bisa diurungkan. Tekan Tutup.');
      const [store, r] = x.baris[0];
      if (s[store].has(r.id)) return serupa(s[store].get(r.id), r, ['v']) ? { tetap: true } : tolak('Catatan ini sudah dibuat lagi dengan isi lain, jadi yang lama tidak dikembalikan. Tekan Tutup.');
      if (x.jenis === 'data' && [...s.data.values()].some((d) => d.nama.toLowerCase() === r.nama.toLowerCase())) tolak(`Nama "${r.nama}" sudah dipakai data lain. Ganti dulu nama data itu, lalu tekan Urungkan lagi.`);
      if (x.jenis === 'latihan') {
        if (r.data && !s.data.has(r.data)) tolak('Data pentingnya sudah dihapus, jadi latihan ini tidak bisa dikembalikan. Tekan Tutup.');
        if (r.selesai === null && berjalan(s, r.data).length) tolak('Latihan baru untuk data ini sudah berjalan, jadi yang lama tidak dikembalikan. Selesaikan yang baru, atau tekan Tutup.');
      }
      const baru = x.baris.filter(([k, y]) => k === 'sidik' && !s.sidik.has(y.id)).map(([, y]) => y);
      cekRuangSidik(s, { jumlah: baru.reduce((a, y) => a + y.jumlah, 0), ruang: baru.reduce((a, y) => a + y.ruang, 0) });
      if (ruangRinci(s) + x.baris.filter(([k]) => k === 'latihan').reduce((a, [, y]) => a + y.ruang, 0) > MAKS.byteRinci) tolak('Tempat rincian hasil sudah terpakai. Hapus riwayat latihan lain dulu, lalu tekan Urungkan lagi.');
      for (const [k, y] of x.baris) if (!(k === 'sidik' || k === 'isiSidik') || !s.sidik.has(y.id)) await w.put(k, y);
      return {};
    }),

    // ---------- cadangan aplikasi ----------
    // Dibaca lewat transaksi baca saja, jadi tetap keluar walau penyimpanan penuh.
    // Tanda waktu ditulis terpisah dan memakai saat DIBACA, supaya perubahan sesudahnya tidak dianggap ikut.
    cadangan: async () => {
      if (contoh) tolak('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.');
      const at = now();
      const potongan = await db.tx('readonly', async (t) => {
        const s = await muat(t);
        const isi = Object.fromEntries(await Promise.all(S.STORE_ISI.map(async (k) => [k, await t.all(k)])));
        return susunCadangan(s, isi, at);
      });
      let tanda = true;
      try {
        await tulis(async (w) => { await w.put('kv', { k: 'backup', v: { at } }); return {}; });
      } catch { tanda = false; }
      return { potongan, tanda };
    },
    // p: hasil bacaCadangan. Semua diganti dalam satu transaksi, atau tidak sama sekali.
    pulihkan: (p) => tulis(async (w, s) => {
      if (contoh) tolak('Keluar dari contoh dulu untuk memulihkan cadangan.');
      for (const store of S.SEMUA_STORE) await w.clear(store);
      for (const store of STORES) {
        // versi dinaikkan, supaya isian lama di tab lain tidak dianggap isian terbaru
        await w.putMany(store, [...p.data[store].values()].map((r) => ({ ...r, v: Math.min(1e9, Math.max(r.v, (s[store].get(r.id)?.v || 0) + 1)) })));
      }
      for (const store of S.STORE_ISI) await w.putMany(store, [...p.isi[store].values()]);
      await w.put('kv', { k: 'zaman', v: zaman(s) + 1 });
      return {};
    }),
  };
}
