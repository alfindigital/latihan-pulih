// Halaman isian dengan draf per tab. Isian tidak hilang karena pindah menu, dan tidak menimpa data yang lebih baru.
import { h, fill, button, link, hint, note, actions, judul as judulHalaman, dialog, field, teks, pilih } from './ui.js';
import { app, draf, buangDraf, simpanIsian, idBaru, jelaskan, gantiKe, hooks, dalamDialog } from './ctx.js';

// Jalan keluar dari sebuah penolakan, dibaca dari kalimatnya. Isian tetap tersimpan selama pindah halaman.
const TUJUAN = [[/riwayat latihan/i, 'Buka riwayat latihan', '#/riwayat'], [/data penting yang tidak dipakai/i, 'Buka data penting', '#/penting'], [/catat sidik/i, 'Buka data penting', '#/penting'], [/unduh cadangan/i, 'Buka Pengaturan data', '#/data'], [/yang berjalan|sudah diselesaikan/i, 'Buka halaman Latihan', '#/']];
export function jalanKeluar(pesan) {
  // datanya berubah di tempat lain: isian tetap ada, tampilannya diambil ulang
  if (/data terbaru|di tab lain|hasil yang sudah ada/i.test(pesan)) return [button('Muat tampilan terbaru', () => { document.getElementById('dlg').close(); return hooks.render(); }, 'btn--small', { id: 'muat-terbaru' })];
  return TUJUAN.filter(([pola, , ke]) => pola.test(pesan) && ke !== (location.hash || '#/')).slice(0, 2).map(([, label, ke]) => link(label, ke, 'btn--small'));
}
export function isiPesan(el, pesan) {
  const keluar = jalanKeluar(pesan);
  fill(el, h('span', {}, pesan), keluar.length ? actions(keluar) : null);
  el.hidden = false;
}

// rec: catatan yang diubah (null = baru). pulang(hasil): alamat sesudah simpan. asal: alamat kalau batal.
export function halamanIsian({ kunci, judul, rec, awal, bangun, simpan, pulang, asal, label = 'Simpan', kabar = 'Tersimpan.', atas = null, batalLabel = 'Batal' }) {
  const nama = `form:${kunci}`;
  const baru = () => { const nilai = awal(); return { ...nilai, id: rec?.id || idBaru(), v: rec ? rec.v : null, mula: JSON.stringify(nilai) }; };
  let d = draf(nama, baru);
  const tersentuh = () => { const { id, v, mula, ...nilai } = d; return JSON.stringify(nilai) !== mula; };
  // isian yang belum disentuh selalu mengambil data terbaru
  const dikembalikan = tersentuh();
  if (!dikembalikan) { buangDraf(nama); d = draf(nama, baru); }
  simpanIsian();
  const basi = rec && d.v !== rec.v;
  const wadah = h('div', {});
  const pesan = h('div', { class: 'problem', role: 'alert', id: 'pesan-isian', hidden: true });
  const gambar = (fokus) => {
    const f = fokus || document.activeElement?.id;
    fill(wadah, bangun(d, gambar));
    simpanIsian();
    if (f) document.getElementById(f)?.focus({ preventScroll: !fokus });
  };
  gambar();
  const buang = () => { buangDraf(nama); return hooks.render(); };
  let sibuk = false;
  const kirim = async () => {
    if (sibuk) return;
    sibuk = true;
    pesan.hidden = true;
    try {
      const tgl = [...form.querySelectorAll('input[type=date], input[type=datetime-local]')].find((x) => x.validity.badInput);
      if (tgl) { tgl.focus(); throw new Error(`${tgl.labels?.[0]?.textContent || 'Tanggal'} belum lengkap.`); }
      let hasil;
      try { hasil = await simpan({ ...d, v: d.v ?? undefined }); } catch (err) {
        // tab digandakan: formulir ini diberi tanda baru, jadi Simpan berikutnya jadi catatan sendiri
        if (err.kembar) { d.id = idBaru(); simpanIsian(); }
        throw new Error(jelaskan(err));
      }
      buangDraf(nama);
      hooks.kabar(kabar);
      await gantiKe(pulang(hasil));
    } catch (err) {
      isiPesan(pesan, err.message);
      pesan.scrollIntoView({ block: 'center' });
    }
    sibuk = false;
  };
  const batal = () => {
    const keluar = async () => { buangDraf(nama); await gantiKe(asal); };
    if (!tersentuh()) keluar();
    else dialog('Buang isian ini?', h('p', {}, 'Isian yang belum disimpan di halaman ini akan hilang.'), [['Buang isian', keluar, 'btn--bahaya']], 'Lanjut mengisi');
  };
  const form = h('form', { novalidate: true, class: 'isian', onsubmit: (e) => { e.preventDefault(); kirim(); },
    // tolakan lama hilang begitu isiannya diubah, kecuali yang memuat jalan keluar
    oninput: () => { if (!pesan.querySelector('.btn')) pesan.hidden = true; } },
    app.contoh ? note('Ini data contoh. Isian di sini DIBUANG saat keluar dari contoh.') : null,
    basi ? h('div', { class: 'problem' }, h('p', {}, 'Data ini berubah sejak kamu mulai mengisi (mungkin di tab lain). Isianmu masih ada, tetapi tidak akan menimpa.'),
      actions(button('Buang isianku, ambil data terbaru', buang, '', { id: 'ambil-baru' })))
      : dikembalikan ? hint('Isian yang belum disimpan tadi dikembalikan.') : null,
    wadah, pesan,
    actions(h('button', { type: 'submit', class: 'btn btn--primary', id: 'simpan' }, label), button(batalLabel, batal, '', { id: 'batal' })));
  return [atas, judul ? judulHalaman(judul) : null, form];
}

export function konfirmasi(judul, pesan, tombol, fn, kabar, kelas = 'btn--bahaya') {
  dialog(judul, h('p', {}, pesan), [[tombol, () => dalamDialog(fn, kabar), kelas]]);
}
export const tidakAda = (apa, href) => [judulHalaman(`${apa} tidak ada`), h('p', {}, 'Mungkin sudah dihapus.'), link('Kembali', href, 'btn--primary')];

// ---------- isian yang sering dipakai ----------
export const berdampingan = (...c) => h('div', { class: 'baris-isian' }, ...c);
export const isian = (label, id, d, k, attrs = {}, ket) => field(label, teks(id, d, k, attrs), ket);
export const pilihan = (label, id, d, k, o, onubah, ket) => field(label, pilih(id, d, k, Array.isArray(o) ? o : Object.entries(o), onubah), ket);
