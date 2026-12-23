// Satu pekerjaan latar: menghitung sidik berkas pilihan. Halaman tetap bisa dipakai, dan Batal mematikan pekerjanya.
import { h, button, actions, peringatan, nama } from './ui.js';
import { hooks, jelaskan } from './ctx.js';
import { tolak } from './galat.js';
import { susunPilihan } from './berkas.js';
import { tulisBulat, tulisUkuran } from './angka.js';
import { tulisLama } from './waktu.js';

let kini = null; // { untuk, ket, hash, p, tahap: hitung | tanya | gagal, i, byte, mula, pekerja, simpan, pesan, tanya }
export const pekerjaan = (untuk) => (kini && (!untuk || kini.untuk === untuk) ? kini : null);
const umumkan = (t) => { document.getElementById('umumkan').textContent = t; };

export function hentikan() {
  kini?.pekerja?.terminate();
  kini = null;
}
const batal = async () => {
  if (kini?.tahap === 'simpan') { hooks.kabar('Sudah selesai dibaca dan sedang disimpan, jadi tidak bisa dibatalkan lagi.'); return; }
  hentikan();
  hooks.kabar('Dibatalkan. Tidak ada yang disimpan.');
  await hooks.render();
};
async function coba(k) {
  k.tahap = 'simpan';
  const tombol = document.getElementById('batal-kerja');
  if (tombol) tombol.disabled = true;
  try {
    const kabar = await k.simpan(k.p);
    if (kini === k) kini = null;
    umumkan('');
    hooks.kabar(kabar);
  } catch (err) {
    k.tahap = 'gagal';
    k.pesan = jelaskan(err);
    k.buntu = /di tab lain/.test(k.pesan); // latihannya sudah berubah: mengulang simpan pasti ditolak lagi
  }
  await hooks.segar(k.hash);
}
// untuk: penanda halaman pemilik. mentah: [{ jalan, file, galat }]. simpan(p) mengembalikan kalimat kabar.
// tanya: berkas yang tidak bisa dibaca harus disetujui dulu sebelum disimpan.
export async function mulaiKerja({ untuk, ket, mentah, simpan, maks, tanya = false }) {
  if (kini) tolak(`Masih ada penghitungan lain (${kini.ket}). Tunggu selesai, atau batalkan dulu.`);
  const p = susunPilihan(mentah, maks);
  const k = { untuk, ket, hash: location.hash, p, tahap: 'hitung', i: 0, byte: 0, mula: performance.now(), simpan, tanya, umum: 0 };
  kini = k;
  const baca = p.daftar.filter((d) => d.file);
  const gagal = async (pesan) => { if (kini !== k) return; k.pekerja.terminate(); k.tahap = 'gagal'; k.buntu = true; k.pesan = pesan; await hooks.segar(k.hash); };
  k.pekerja = new Worker('js/pekerja.js', { type: 'module' });
  k.pekerja.onerror = () => gagal('Pekerja latar berhenti sebelum selesai, jadi tidak ada yang disimpan. Muat ulang halaman, lalu pilih berkasnya lagi.');
  k.pekerja.onmessage = async ({ data }) => {
    if (kini !== k) return;
    if (data.maju) { [k.i, k.byte] = data.maju; perbarui(); return; }
    k.pekerja.terminate();
    baca.forEach((d, i) => { d.hash = data.hasil[i].hash || ''; d.galat = data.hasil[i].galat || ''; });
    for (const d of p.daftar) d.file = null;
    if (tanya && p.daftar.some((d) => !d.hash)) { k.tahap = 'tanya'; umumkan('Ada berkas yang tidak bisa dibaca. Pilih lanjut atau batal.'); await hooks.segar(k.hash); return; }
    await coba(k);
  };
  k.pekerja.postMessage(baca.map((d) => d.file));
  umumkan(`Mulai membaca ${tulisBulat(p.daftar.length)} berkas.`);
  await hooks.render();
}

const kalimatMaju = (k) => {
  const detik = (performance.now() - k.mula) / 1000;
  const laju = k.byte / detik;
  const sisa = detik > 2 && k.byte ? ` Kira-kira ${tulisLama(((k.p.byte - k.byte) / laju) * 1000)} lagi kalau kecepatannya tetap (${tulisUkuran(Math.round(laju))} per detik).` : '';
  return `Berkas ${tulisBulat(Math.min(k.i + 1, k.p.daftar.length))} dari ${tulisBulat(k.p.daftar.length)}, ${tulisUkuran(k.byte)} dari ${tulisUkuran(k.p.byte)}.${sisa}`;
};
// Kemajuan ditulis langsung ke tempatnya, tanpa menggambar ulang halaman.
function perbarui() {
  const k = kini;
  const el = document.getElementById('maju-teks');
  if (el) el.textContent = kalimatMaju(k);
  const bar = document.getElementById('maju-bar');
  if (bar) bar.value = k.byte;
  // pembaca layar cukup diberi tahu tiap seperempat jalan
  const empat = Math.floor((k.byte / (k.p.byte || 1)) * 4);
  if (empat > k.umum && empat < 4) { k.umum = empat; umumkan(`${empat * 25} persen selesai.`); }
}
export function panelKerja(k) {
  if (k.tahap === 'hitung' || k.tahap === 'simpan') {
    return h('div', { class: 'maju', id: 'panel-kerja' }, h('p', {}, h('b', {}, `Membaca berkas: ${k.ket}`)),
      h('progress', { id: 'maju-bar', max: String(k.p.byte || 1), value: String(k.byte), 'aria-label': 'Kemajuan membaca berkas' }), h('p', { id: 'maju-teks' }, kalimatMaju(k)),
      h('p', { class: 'hint' }, 'Berkasnya hanya dibaca di perangkat ini. Kamu boleh membuka menu lain, asal halaman ini tidak ditutup.'), actions(button('Batal', batal, '', { id: 'batal-kerja', disabled: k.tahap === 'simpan' })));
  }
  if (k.tahap === 'tanya') {
    const buruk = k.p.daftar.filter((d) => !d.hash);
    const sisa = k.p.daftar.length - buruk.length;
    return h('div', { class: 'awas', id: 'panel-kerja' }, h('p', {}, h('b', {}, `${tulisBulat(buruk.length)} berkas tidak bisa dibaca:`)),
      h('ul', { class: 'daftar-nama' }, buruk.map((d) => h('li', {}, nama(d.letak)))),
      h('p', {}, sisa ? 'Kalau dilanjutkan, berkas itu tidak ikut diperiksa di latihan mana pun. Mungkin sedang dibuka program lain, izinnya terbatas, atau letaknya terlalu dalam (di Windows, jalur lengkapnya lebih dari 259 huruf).' : 'Tidak ada berkas yang bisa dibaca, jadi tidak ada yang bisa dicatat.'),
      actions(sisa ? button(`Catat ${tulisBulat(sisa)} berkas, tanpa ${tulisBulat(buruk.length)} itu`, () => coba(k), 'btn--primary', { id: 'lanjut-tanpa' }) : null, button('Batal', batal, '', { id: 'batal-kerja' })));
  }
  return h('div', { id: 'panel-kerja' }, peringatan(k.pesan), actions(k.buntu ? null : button('Coba simpan lagi', () => coba(k), 'btn--primary', { id: 'simpan-lagi' }), button('Buang hasil hitungan ini', batal, '', { id: 'batal-kerja' })));
}

// ---------- memilih berkas: hanya dibaca ----------
const dariInput = (el) => [...el.files].map((file) => ({ jalan: file.webkitRelativePath || file.name, file }));
async function dariSeret(dt) {
  // titipan harus diambil sebelum menunggu apa pun, sesudah itu browser mengosongkannya
  const awal = [...dt.items].filter((x) => x.kind === 'file').map((x) => x.webkitGetAsEntry?.() || x.getAsFile()).filter(Boolean);
  const out = [];
  const telusuri = async (e, jalan) => {
    if (e instanceof File) { out.push({ jalan: e.name, file: e }); return; }
    if (e.isFile) {
      await new Promise((ok) => { e.file((file) => { out.push({ jalan, file }); ok(); }, (err) => { out.push({ jalan, file: null, galat: err.name }); ok(); }); });
      return;
    }
    const pembaca = e.createReader();
    for (;;) {
      let gagal = false;
      const l = await new Promise((ok) => { pembaca.readEntries(ok, () => { gagal = true; ok([]); }); });
      if (gagal) out.push({ jalan: `${jalan}/(isi folder ini tidak bisa dibuka)`, file: null, galat: 'Folder' });
      if (!l.length) break;
      for (const x of l) await telusuri(x, `${jalan}/${x.name}`);
    }
  };
  for (const e of awal) await telusuri(e, e.name);
  return out;
}
// terima(mentah) boleh menolak. folder: tawarkan juga memilih satu folder. utama: kelas tombol pertamanya.
export function pemilih(id, { folder = false, mati = false, utama = 'btn--primary', terima }) {
  const satu = (akhir, label, attrs, cls) => {
    const el = h('input', { type: 'file', id: `${id}-${akhir}`, class: 'tersembunyi', tabindex: '-1', 'aria-hidden': 'true', multiple: true, disabled: mati, ...attrs });
    el.addEventListener('change', () => { const l = dariInput(el); el.value = ''; if (l.length) terima(l); });
    return [el, button(label, () => el.click(), cls, { id: `${id}-${akhir}-tombol`, disabled: mati })];
  };
  const bisaFolder = folder && 'webkitdirectory' in HTMLInputElement.prototype;
  const kotak = h('div', { class: 'pemilih' }, actions(bisaFolder ? satu('folder', 'Pilih satu folder', { webkitdirectory: true }, utama) : null, satu('berkas', 'Pilih berkas', {}, bisaFolder ? '' : utama)),
    h('p', { class: 'hint' }, `Atau seret ${folder ? 'berkas atau foldernya' : 'berkasnya'} ke kotak ini.${bisaFolder ? ' Browser mungkin memakai kata "upload" saat bertanya. Berkasnya tidak dikirim ke mana pun.' : ''}`));
  if (!mati) {
    kotak.addEventListener('dragover', (e) => { e.preventDefault(); kotak.classList.add('pemilih--siap'); });
    kotak.addEventListener('dragleave', () => kotak.classList.remove('pemilih--siap'));
    kotak.addEventListener('drop', async (e) => { e.preventDefault(); kotak.classList.remove('pemilih--siap'); const l = await dariSeret(e.dataTransfer); if (l.length) terima(l); });
  }
  return kotak;
}
