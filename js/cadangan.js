// Berkas cadangan aplikasi: JSON biasa, satu catatan per baris, supaya yang besar bisa dibaca bertahap. Murni.
import { Ditolak, tolak } from './galat.js';
import { sha256 } from './sha256.js';
import { APP, VERSI_CADANGAN, STORES, STORE_ISI, BATAS, MAKS, MAKS_BERKAS, berbentuk, lepaskanYatim } from './skema.js';

// s: isi dari repo. isi: { isiSidik, rincian, bekal } berisi larik. Hasilnya potongan teks untuk Blob.
export function susunCadangan(s, isi, at) {
  const out = [];
  for (const store of STORES) for (const row of s[store].values()) out.push(JSON.stringify([store, row]));
  // isi milik catatan yang sudah dipisah sebagai rusak tetap ikut, tetapi sebagai rusak
  const pemilik = { isiSidik: s.sidik, rincian: s.latihan, bekal: s.latihan };
  for (const store of STORE_ISI) for (const row of isi[store]) out.push(JSON.stringify(berbentuk(store, row) && pemilik[store].has(row.id) ? [store, row] : ['rusak', { store, row }]));
  for (const x of s.rusak) out.push(JSON.stringify(['rusak', x]));
  const bagian = [`{"app":"${APP}","versi":${VERSI_CADANGAN},"at":${at},"jumlah":${out.length},"baris":[\n`];
  out.forEach((x, i) => bagian.push(i < out.length - 1 ? `${x},\n` : `${x}\n`));
  bagian.push(']}\n');
  return bagian;
}

async function* baris(blob) {
  const pembaca = blob.stream().pipeThrough(new TextDecoderStream()).getReader();
  let sisa = [];
  for (;;) {
    // berkas bisa hilang atau berubah saat dibaca (dipindah, unduhan belum selesai)
    const { value, done } = await pembaca.read().catch(() => tolak('Berkas tidak bisa dibaca sampai selesai. Pastikan unduhannya sudah selesai, lalu pilih lagi.'));
    if (done) break;
    let mulai = 0;
    for (let i = value.indexOf('\n'); i >= 0; i = value.indexOf('\n', mulai)) {
      sisa.push(value.slice(mulai, i));
      yield sisa.join('');
      sisa = [];
      mulai = i + 1;
    }
    sisa.push(value.slice(mulai));
  }
  const ekor = sisa.join('');
  if (ekor) yield ekor;
}

const BUKAN = 'Ini bukan berkas cadangan Latihan Pulih.';
const TERPOTONG = 'Berkas cadangan terpotong atau rusak di bagian bingkainya. Tidak ada yang dipulihkan.';

function penampung() {
  const data = Object.fromEntries(STORES.map((k) => [k, new Map()]));
  const isi = Object.fromEntries(STORE_ISI.map((k) => [k, new Map()]));
  const rusak = [];
  let lama = 0;
  return {
    masuk(pasang) {
      const [store, row] = Array.isArray(pasang) ? pasang : [];
      if (store === 'rusak') { lama += 1; return; }
      const ke = STORES.includes(store) ? data[store] : STORE_ISI.includes(store) ? isi[store] : null;
      if (!ke || !berbentuk(store, row) || ke.has(row.id)) { rusak.push({ store: String(store), row }); return; }
      ke.set(row.id, row);
    },
    cacat() { rusak.push({ store: 'baris', row: null }); },
    selesai() {
      // isi sidik harus sama dengan sidiknya sendiri: satu huruf yang berubah pun ketahuan
      for (const [id, r] of isi.isiSidik) {
        const m = data.sidik.get(id);
        if (m && m.jumlah === r.baris.length && m.cek === sha256(JSON.stringify(r.baris))) continue;
        isi.isiSidik.delete(id);
        rusak.push({ store: 'isiSidik', row: null });
      }
      rusak.push(...lepaskanYatim(data, isi.isiSidik));
      const punya = { rincian: (l) => l.hasil !== null, bekal: (l) => !l.data && l.selesai === null };
      for (const [store, cocok] of Object.entries(punya)) {
        for (const id of [...isi[store].keys()]) { const l = data.latihan.get(id); if (!l || !cocok(l)) { isi[store].delete(id); rusak.push({ store, row: null }); } }
        for (const l of data.latihan.values()) if (cocok(l) && !isi[store].has(l.id)) rusak.push({ store, row: null });
      }
      const total = (k, f) => { let n = 0; for (const r of data[k].values()) n += r[f]; return n; };
      if (STORES.some((k) => data[k].size > BATAS[k]) || total('sidik', 'jumlah') > MAKS.baris || total('sidik', 'ruang') > MAKS.byteSidik || total('latihan', 'ruang') > MAKS.byteRinci) tolak('Isi cadangan melebihi batas aplikasi. Tidak dipulihkan.');
      return { data, isi, rusak, rusakLama: lama, jumlah: Object.fromEntries(STORES.map((k) => [k, data[k].size])) };
    },
  };
}

export async function bacaCadangan(blob) {
  if (blob.size > MAKS_BERKAS) tolak('Berkas terlalu besar.');
  const p = penampung();
  let jumlah = null;
  let n = 0;
  let tutup = false;
  let lain = false;
  for await (const mentah of baris(blob)) {
    const b = mentah.replace(/\r$/, '').replace(/^\uFEFF/, '');
    if (jumlah === null) {
      let kepala = null;
      if (b.endsWith('"baris":[')) { try { kepala = JSON.parse(`${b}]}`); } catch { /* diperiksa di bawah */ } }
      if (!kepala) { lain = true; break; }
      if (kepala.app !== APP) tolak(BUKAN);
      if (kepala.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
      jumlah = kepala.jumlah;
      continue;
    }
    if (tutup) { if (b.trim()) tolak(TERPOTONG); continue; }
    if (b === ']}') { tutup = true; continue; }
    n += 1;
    let pasang;
    try { pasang = JSON.parse(b.replace(/,$/, '')); } catch { p.cacat(); continue; }
    p.masuk(pasang);
  }
  if (lain) return bacaUtuh(blob);
  if (!tutup || n !== jumlah) tolak(TERPOTONG);
  return p.selesai();
}

// Berkas yang susunan barisnya sudah diubah (misalnya dirapikan editor) dibaca sekaligus.
async function bacaUtuh(blob) {
  let obj;
  try { obj = JSON.parse((await blob.text()).replace(/^\uFEFF/, '')); } catch { throw new Ditolak('Isi berkas rusak, terpotong, atau bukan cadangan Latihan Pulih.'); }
  if (!obj || obj.app !== APP || !Array.isArray(obj.baris)) tolak(BUKAN);
  if (obj.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
  if (obj.baris.length !== obj.jumlah) tolak(TERPOTONG);
  const p = penampung();
  for (const x of obj.baris) p.masuk(x);
  return p.selesai();
}
