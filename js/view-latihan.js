// Satu latihan: satu layar per langkah, lalu halaman hasil. Langkahnya dibaca dari penyimpanan, jadi bisa dilanjutkan kapan pun.
import { h, button, link, hint, note, peringatan, actions, judul, section, field, teks, radio, waktu, unduh, daftarBaris } from './ui.js';
import { app, aksi, hooks } from './ctx.js';
import { halamanIsian, konfirmasi, tidakAda, pilihan } from './form.js';
import { tandaPeriksa } from './repo.js';
import { cocokkan, ringkaskan, BERMASALAH } from './cocok.js';
import { namaLatihan, putusan, kekurangan, tidakIkut, kalimatSama, saran, berhasil, sidikDiganti } from './keadaan.js';
import { lamaPulih, umurCadangan, tulisLama, tulisWaktu, bandingBatas, keIsian } from './waktu.js';
import { tulisHari, hariDari } from './tanggal.js';
import { tulisBulat, tulisUkuran } from './angka.js';
import { TEMPAT, SUMBER, TAHU, MAKS } from './skema.js';
import { JENIS_TIGA } from './tiga.js';
import { pekerjaan, panelKerja, mulaiKerja, pemilih } from './kerja.js';
import { pasangan } from './pasangan.js';
import { langkahKe } from './view-awal.js';

const LANGKAH = ['', 'Simpan tiga berkas', 'Cadangkan', 'Pulihkan', 'Periksa hasilnya', 'Periksa yang asli', 'Hasil'];
const repo = () => app.repo;
const lakukan = (fn, kabar) => aksi(fn, kabar);

function kepala(s, l) {
  const mulai = l.data ? 2 : 1;
  return [h('p', { class: 'remah' }, h('a', { href: '#/', id: 'kembali', class: 'tautan' }, 'Kembali ke Latihan')),
    h('div', { class: 'jejak' }, h('p', {}, h('b', {}, namaLatihan(s, l)), `, ${langkahKe(l)}`),
      h('ol', { 'aria-hidden': 'true' }, LANGKAH.slice(mulai).map((_, i) => h('li', { class: i + mulai < l.langkah ? 'lewat' : i + mulai === l.langkah ? 'kini' : null })))),
    judul(LANGKAH[l.langkah])];
}
const mundur = (l) => (l.langkah > (l.data ? 2 : 1) ? button('Langkah sebelumnya', () => lakukan(() => repo().keLangkah(l.id, l.v, l.langkah - 1)), '', { id: 'mundur' }) : null);
const buang = (s, l) => h('p', { class: 'kaki' }, button('Hapus latihan ini dari aplikasi', () => konfirmasi('Hapus latihan ini?', 'Yang dihapus hanya catatan latihannya di aplikasi ini. Berkas di perangkat dan cadanganmu tidak disentuh. Bisa diurungkan sampai kamu menghapus catatan lain atau menutup halaman ini.', 'Hapus catatannya', async () => {
  const x = await repo().hapusLatihan(l.id, l.v);
  hooks.urung(`Latihan "${namaLatihan(s, l)}" dihapus dari aplikasi.`, () => repo().urungkan(x));
  history.replaceState(null, '', '#/');
}), 'btn--small btn--bahaya', { id: 'hapus' }));

// ---------- langkah 1 ----------
const daftarUnduh = (l, bekal) => h('ul', { class: 'daftar-unduh' }, bekal.map((b, i) => h('li', {}, h('div', {}, h('b', {}, JENIS_TIGA[i][0]), h('small', {}, `${b.nama}, ${tulisUkuran(b.isi.length)}`)),
  button(l.unduh[i] ? 'Simpan lagi' : `Simpan ${JENIS_TIGA[i][0].toLowerCase()}`, () => lakukan(async () => { unduh(b.nama, b.isi, JENIS_TIGA[i][1]); await repo().tandaiUnduh(l.id, i); }, `${b.nama} dikirim ke folder unduhan.`), l.unduh[i] ? '' : 'btn--primary', { id: `unduh-${i}`, 'aria-label': `Simpan ${b.nama}${l.unduh[i] ? ' lagi' : ''}` }))));
async function layarSimpan(s, l) {
  const bekal = await repo().bekal(l.id);
  return [h('p', {}, 'Simpan ketiganya di satu folder. Isinya karangan, dan kodenya ', h('b', {}, l.kode), ' hanya untuk latihan ini.'),
    daftarUnduh(l, bekal),
    hint('Jangan diubah atau dibuka lalu disimpan ulang, supaya isinya tetap sama.'),
    actions(button('Ketiganya sudah kusimpan', () => lakukan(() => repo().keLangkah(l.id, l.v, 2)), l.unduh.includes(false) ? '' : 'btn--primary', { id: 'maju' }))];
}
// ---------- langkah 2 ----------
async function layarCadangan(s, l) {
  const d = s.data.get(l.data), bekal = l.data ? null : await repo().bekal(l.id);
  return halamanIsian({
    kunci: `cadangan:${l.id}`, judul: '', rec: l, asal: '#/', label: 'Lanjut memulihkan', batalLabel: 'Nanti saja', kabar: '',
    awal: () => ({ tempat: l.tempat, ket: l.ket, tahu: l.tahu, waktu: l.cadanganAt === null ? '' : keIsian(l.cadanganAt) }),
    atas: [l.data ? h('p', {}, 'Pakai cadangan yang sudah ada, atau buat yang baru dengan cara biasa. Lalu isi dari mana kamu akan memulihkannya.') : h('p', {}, 'Cadangkan tiga berkas itu dengan cara yang biasa kamu pakai. Sesudah itu isi tempatnya.'),
      d ? note(h('b', {}, 'Tempat yang kamu catat: '), d.cadangan.join(' / ')) : null,
      bekal ? h('details', { id: 'unduh-lagi' }, h('summary', {}, 'Simpan ulang tiga berkasnya'), daftarUnduh(l, bekal)) : null],
    bangun: (f, gambar) => [pilihan('Tempat cadangan', 'tempat', f, 'tempat', TEMPAT, () => gambar('tempat')), field(f.tempat === 'lain' ? 'Tempatnya apa' : 'Tepatnya di mana (opsional)', teks('ket', f, 'ket', { maxlength: '200' }), 'Contoh: flashdisk merah di laci kasir'),
      radio('tahu', 'Kapan cadangan itu dibuat?', f, 'tahu', Object.entries(TAHU), (v) => gambar(`tahu-${v}`)), f.tahu === 'ya' ? field('Waktu cadangan dibuat', waktu('waktu', f, 'waktu', { type: 'datetime-local' }), 'Tanggal dan jam. Perkiraan terdekat sudah cukup.') : null],
    simpan: (f) => repo().isiCadangan(f), pulang: () => `#/latihan/${l.id}`,
  });
}
// ---------- langkah 3 ----------
const CARA = {
  flashdisk: 'Colokkan flashdisknya, lalu salin berkasnya ke folder baru, jangan menimpa yang asli.',
  hdd: 'Sambungkan hard disknya, cari berkasnya, lalu salin ke folder baru, jangan menimpa yang asli.',
  awan: 'Buka layanannya, pilih berkasnya, lalu unduh ke folder baru, jangan menimpa yang asli. Hindari pilihan yang mengembalikan langsung ke tempat semula.',
  komputer: 'Ambil berkasnya dari komputer itu, lalu simpan ke folder baru di sini, jangan menimpa yang asli.',
  lain: 'Ambil berkasnya dari tempat itu, lalu simpan ke folder baru, jangan menimpa yang asli.',
};
const jamJalan = (ms) => { if (ms < 0) return 'jam perangkat mundur'; const t = Math.floor(ms / 1000), p = (n) => String(n).padStart(2, '0'); return `${Math.floor(t / 3600)}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`; };
export function detak() {
  const el = document.getElementById('jalan');
  if (el) el.textContent = jamJalan(Date.now() - Number(el.dataset.mulai));
}
const tulisLamaL = (l) => { const n = lamaPulih(l); return n === null ? 'tidak bisa dihitung' : tulisLama(n); };
function layarPulih(s, l) {
  const d = s.data.get(l.data);
  const cara = [h('p', { class: 'lead' }, CARA[l.tempat]), d?.langkah ? section('Langkah yang kamu catat', h('p', { class: 'baris-teks kutipan' }, d.langkah)) : null];
  if (l.mulai === null) return [...cara, hint('Tekan tombolnya tepat sebelum mulai mencari berkasnya. Waktunya tetap berjalan walau halaman ini ditutup.'), actions(button('Mulai hitung waktu', () => lakukan(() => repo().mulaiWaktu(l.id, l.v)), 'btn--primary btn--besar', { id: 'mulai' }), mundur(l))];
  const ulangi = button('Ulangi dari nol', () => konfirmasi('Ulangi hitung waktu?', 'Waktu yang tercatat dan hasil pemeriksaan latihan ini dikosongkan.', 'Ulangi dari nol', () => repo().ulangiWaktu(l.id, l.v), ''), '', { id: 'ulangi' });
  if (l.kembali === null) {
    return [h('div', { class: 'papan-waktu' }, h('p', {}, `Mulai ${tulisWaktu(l.mulai)}`), h('p', { class: 'angka-besar', id: 'jalan', role: 'timer', 'data-mulai': String(l.mulai) }, jamJalan(Date.now() - l.mulai)),
      actions(button('Semua sudah kembali', () => lakukan(() => repo().hentikanWaktu(l.id, l.v)), 'btn--primary btn--besar', { id: 'kembali-semua' }))), ...cara, actions(ulangi, mundur(l))];
  }
  return [h('div', { class: 'papan-waktu' }, h('p', {}, `${tulisWaktu(l.mulai)} sampai ${tulisWaktu(l.kembali)}`), h('p', { class: 'angka-besar' }, tulisLamaL(l))),
    actions(button('Lanjut memeriksa', () => lakukan(() => repo().keLangkah(l.id, l.v, 4)), 'btn--primary', { id: 'maju' }), button('Belum semua, teruskan waktunya', () => lakukan(() => repo().lanjutkanWaktu(l.id, l.v)), '', { id: 'teruskan' }), ulangi, mundur(l)),
    l.hasil ? hint('Kalau waktunya diteruskan atau diulangi, hasil pemeriksaan yang sudah ada dikosongkan.') : null];
}
// ---------- langkah 4 dan 5 ----------
async function bandingkan(l, p, asli) {
  const c = cocokkan(await repo().isiSidik(l.sidik), p.daftar);
  return ringkaskan(c, { sampah: p.sampah, at: repo().now(), maks: asli ? MAKS.rinciAsli : MAKS.rinci, hanyaMasalah: asli });
}
const periksa = (s, l, jenis) => (mentah) => lakukan(() => {
  const tanda = tandaPeriksa(l), r = repo(), asli = jenis === 'asli';
  return mulaiKerja({
    untuk: `${l.id}:${jenis}`, ket: `${namaLatihan(s, l)}, ${asli ? 'berkas asli' : 'hasil pemulihan'}`, mentah,
    simpan: async (p) => { await r[asli ? 'simpanAsli' : 'simpanHasil'](l.id, tanda, await bandingkan(l, p, asli)); return asli ? 'Berkas asli selesai diperiksa.' : 'Berkas hasil pemulihan selesai diperiksa.'; },
  });
});
const lainnya = (r) => [r.lain ? `${tulisBulat(r.lain)} berkas lain ikut terpilih dan tidak dihitung${r.lainTakbaca ? ` (${tulisBulat(r.lainTakbaca)} tidak bisa dibaca)` : ''}.` : '', r.sampah ? `${tulisBulat(r.sampah)} berkas sistem dilewati, misalnya Thumbs.db.` : ''].filter(Boolean).join(' ');
function daftarRinci(r, baris, opsi = {}) {
  if (!baris && r.simpan) return peringatan('Rincian per berkas rusak di penyimpanan. Jumlahnya di atas tetap seperti saat diperiksa.');
  if (!baris?.length) return null;
  const masalah = baris.filter((b) => BERMASALAH.includes(b[0])).length, semua = opsi.asli ? r.beda + r.takbaca : r.beda + r.takbaca + r.belum;
  return [pasangan(baris, opsi), masalah < semua ? hint(`Rincian dipotong: ${tulisBulat(masalah)} dari ${tulisBulat(semua)} berkas bermasalah disimpan.`) : null, baris.length < r.jumlah && !opsi.asli ? hint('Berkas yang sama persis tidak didaftar satu per satu.') : null];
}
const bedaKenapa = (l) => (l.hasil.beda ? note(h('b', {}, 'Kenapa bisa berbeda? '), `Kemungkinannya: ${l.data ? `berkas diubah sesudah sidik dicatat (${tulisHari(hariDari(l.sidikAt))}), ` : ''}cadangan lebih lama, layanan mengecilkan foto, atau berkas rusak. Aplikasi tidak tahu yang mana. Bandingkan tanggal ubah dan ukurannya.`) : null);

async function layarPeriksa(s, l) {
  const k = pekerjaan(`${l.id}:hasil`);
  if (k) return [panelKerja(k)];
  const f = { sumber: l.sumber };
  const asal = radio('sumber', 'Berkas ini kamu ambil dari mana?', f, 'sumber', Object.entries(SUMBER), (v) => lakukan(() => repo().jawabSumber(l.id, l.v, v)));
  const ragu = l.sumber === 'pulih' || !l.sumber ? null : peringatan('Dengan jawaban ini, latihannya tercatat belum membuktikan pemulihan.');
  if (!l.hasil) {
    return [h('p', {}, l.data ? 'Pilih folder hasil pemulihannya, bukan folder yang asli.' : 'Pilih tiga berkas yang baru saja kembali dari cadangan, bukan yang asli.'), asal,
      l.sumber ? ragu : hint('Jawab dulu, baru berkasnya bisa dipilih.'), pemilih('hasil', { folder: !!l.data, mati: !l.sumber, terima: periksa(s, l, 'hasil') }), actions(mundur(l))];
  }
  const rinci = await repo().rincian(l.id);
  return [h('p', { class: 'angka-besar', id: 'ringkas-hasil' }, kalimatSama(l.hasil)), daftarRinci(l.hasil, rinci?.hasil), bedaKenapa(l), lainnya(l.hasil) ? hint(lainnya(l.hasil)) : null,
    l.sumber ? [h('p', { id: 'asal-kini' }, 'Diambil dari: ', h('b', {}, SUMBER[l.sumber]), '.'), hint('Salah jawab? Tekan "Periksa berkas lain". Hasil ini dikosongkan, lalu kamu menjawab dan memilih berkasnya lagi.')] : asal,
    ragu,
    actions(button('Lanjut', () => lakukan(() => repo().keLangkah(l.id, l.v, 5)), 'btn--primary', { id: 'maju' }), button('Periksa berkas lain', () => lakukan(() => repo().periksaLagi(l.id, l.v)), '', { id: 'periksa-lagi' }), mundur(l)),
    l.hasil.belum ? hint('Masih mau memulihkan yang belum kembali? Buka langkah sebelumnya dan teruskan waktunya, supaya lamanya tetap jujur.') : null];
}
const kalimatAsli = (r) => [`${tulisBulat(r.sama)} dari ${tulisBulat(r.jumlah)} tidak berubah`, r.beda ? `${tulisBulat(r.beda)} isinya berbeda` : '', r.takbaca ? `${tulisBulat(r.takbaca)} tidak bisa dibaca` : '', r.belum ? `${tulisBulat(r.belum)} belum diperiksa` : ''].filter(Boolean).join(', ');
const bedaAsli = (l) => (l.data ? `Dibandingkan dengan sidik ${tulisHari(hariDari(l.sidikAt))}. Berkas yang memang kamu ubah sesudah itu juga tercatat berbeda.` : 'Ketiga berkas latihan seharusnya tidak berubah. Kalau berbeda, mungkin tertimpa atau tersimpan ulang.');
async function layarAsli(s, l) {
  const k = pekerjaan(`${l.id}:asli`);
  if (k) return [panelKerja(k)];
  const rinci = l.asli ? await repo().rincian(l.id) : null;
  return [h('p', {}, 'Boleh dilewati. Pilih berkas aslinya untuk melihat apakah ada yang ikut berubah selama latihan.'),
    l.asli ? [h('p', { class: 'angka-besar', id: 'ringkas-asli' }, kalimatAsli(l.asli)), l.asli.beda ? hint(bedaAsli(l)) : null, daftarRinci(l.asli, rinci?.asli, { kiri: 'Tercatat', kanan: 'Sekarang', asli: true })] : hint('Berkas asli: belum diperiksa.'),
    pemilih('asli', { folder: !!l.data, utama: '', terima: periksa(s, l, 'asli') }),
    actions(button(l.asli ? 'Selesai, lihat hasil' : 'Lewati, lihat hasil', () => lakukan(() => repo().selesaikan(l.id, l.v)), 'btn--primary', { id: 'selesai' }), mundur(l)), hint('Sesudah selesai, hasilnya dibekukan dan tidak berubah lagi.')];
}

// ---------- hasil ----------
export function kalimatUmur(l) {
  if (l.cadanganAt === null) return 'Umur cadangan tidak diketahui.';
  const n = umurCadangan(l);
  return n === null ? 'Umur cadangan tidak bisa dihitung.' : `Kalau berkasmu hilang saat itu, catatan ${tulisLama(n)} terakhir tidak ada di cadangan ini.`;
}
async function layarHasil(s, l) {
  const rinci = await repo().rincian(l.id);
  const d = s.data.get(l.data), kurang = kekurangan(l), ganti = sidikDiganti(d, s.sidik.get(d?.sidik), l), banding = bandingBatas(l, l.batas);
  return [h('p', { class: 'remah' }, h('a', { href: d ? `#/penting/${d.id}` : '#/', id: 'kembali', class: 'tautan' }, `Kembali ke ${d ? d.nama : 'Latihan'}`)),
    h('div', { class: `rambu ${berhasil(l) ? 'rambu--ya' : 'rambu--belum'}` }, h('h1', {}, kalimatSama(l.hasil)), h('p', { class: 'putusan' }, `${putusan(l)}${kurang.length ? ':' : '.'}`), kurang.length ? h('ul', {}, kurang.map((x) => h('li', {}, x))) : null, l.lewat ? h('p', { id: 'tidak-ikut' }, `${tidakIkut(l)}.`) : null,
      h('p', { class: 'rambu-ket' }, `${l.nama}, ${tulisHari(l.tgl)}`)),
    h('div', { class: 'saran' }, h('h2', {}, 'Langkah berikutnya'), h('p', {}, saran(l)), actions(d ? [link('Lembar pulih', `#/penting/${d.id}/lembar`, berhasil(l) ? 'btn--primary' : '', { id: 'ke-lembar' }), link(`Buka ${d.nama}`, `#/penting/${d.id}`)] : link('Catat data penting', '#/penting/baru', berhasil(l) ? 'btn--primary' : '', { id: 'data-baru' }))),
    section('Waktu', daftarBaris([['Lama pemulihan', tulisLamaL(l)], ['Mulai', tulisWaktu(l.mulai)], ['Semua kembali', tulisWaktu(l.kembali)]]),
      lamaPulih(l) === null ? hint('Jam perangkat mundur, atau waktunya lebih dari 7 hari.') : null, banding ? h('p', {}, h('b', {}, banding)) : null,
      l.wakil ? note(h('b', {}, 'Waktunya tidak mewakili: '), l.wakil) : null, h('p', {}, kalimatUmur(l)),
      actions(l.wakil ? button('Waktunya mewakili lagi', () => lakukan(() => repo().tandaiWaktu({ id: l.id, v: l.v, wakil: '', batal: true })), 'btn--small', { id: 'wakil-lagi' }) : link('Waktunya tidak mewakili', `#/latihan/${l.id}/waktu`, 'btn--small', { id: 'tandai' }))),
    section('Per berkas', daftarRinci(l.hasil, rinci?.hasil) || h('p', {}, `Semua ${tulisBulat(l.hasil.jumlah)} berkas sama persis, jadi tidak didaftar satu per satu.`), bedaKenapa(l), lainnya(l.hasil) ? hint(lainnya(l.hasil)) : null),
    section('Berkas asli', h('p', { id: 'ringkas-asli' }, l.asli ? `${kalimatAsli(l.asli)}.` : 'Belum diperiksa.'), l.asli?.beda ? hint(bedaAsli(l)) : null, l.asli ? daftarRinci(l.asli, rinci?.asli, { kiri: 'Tercatat', kanan: 'Sekarang', asli: true }) : null),
    section('Dari mana', daftarBaris([['Tempat cadangan', l.ket ? `${TEMPAT[l.tempat]}: ${l.ket}` : TEMPAT[l.tempat]], ['Cadangan dibuat', l.cadanganAt === null ? 'tidak diketahui' : tulisWaktu(l.cadanganAt)], ['Yang diperiksa diambil dari', SUMBER[l.sumber]], ['Sidik dicatat', tulisHari(hariDari(l.sidikAt))]], 'rinci'), ganti ? note(`Untuk data ini, ${ganti}.`) : null),
    buang(s, l)];
}
const viewWaktu = (s, l) => halamanIsian({
  kunci: `waktu:${l.id}`, judul: 'Waktunya tidak mewakili', rec: l, asal: `#/latihan/${l.id}`, awal: () => ({ wakil: l.wakil }), kabar: 'Ditandai. Latihan ini tidak ikut dibandingkan dengan batas waktumu.',
  bangun: (f) => field('Alasannya', teks('wakil', f, 'wakil', { maxlength: '200' }), 'Contoh: ditinggal melayani pembeli, atau internet mati'), simpan: (f) => repo().tandaiWaktu(f), pulang: () => `#/latihan/${l.id}`,
});

const LAYAR = { 1: layarSimpan, 2: layarCadangan, 3: layarPulih, 4: layarPeriksa, 5: layarAsli };
export async function viewLatihan(s, id, aksiNama = '') {
  const l = s.latihan.get(id);
  if (!l) return tidakAda('Latihan ini', '#/');
  if (l.selesai !== null) return aksiNama === 'waktu' ? viewWaktu(s, l) : layarHasil(s, l);
  return [...kepala(s, l), await LAYAR[l.langkah](s, l), buang(s, l)];
}
