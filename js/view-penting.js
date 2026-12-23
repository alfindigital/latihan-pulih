// Data penting: daftar, isian, halaman satu data dengan sidiknya, dan lembar pulih.
import { h, button, link, hint, note, peringatan, actions, judul, kembali, section, field, teks, daftarBaris, salin, unduh } from './ui.js';
import { app, aksi, hooks, idBaru } from './ctx.js';
import { halamanIsian, konfirmasi, tidakAda, berdampingan, pilihan } from './form.js';
import { keadaan, riwayat, berjalan, urutanHalaman } from './keadaan.js';
import { tulisHari, hariDari } from './tanggal.js';
import { tulisMenit } from './waktu.js';
import { tulisBulat, tulisUkuran } from './angka.js';
import { PANJANG, MAKS, BATAS } from './skema.js';
import { jadiNama, namaBerkas } from './teks.js';
import { acara } from './ics.js';
import { susunLembar, teksLembar } from './lembar.js';
import { pekerjaan, panelKerja, mulaiKerja, pemilih } from './kerja.js';
import { mulaiData, tabelRiwayat, langkahKe } from './view-awal.js';

const RAHASIA = 'Jangan tulis kata sandi di sini.';
export function viewDaftar(s) {
  const l = urutanHalaman(s, app.repo.hariIni());
  return [judul('Data penting', link('Tambah data', '#/penting/baru', 'btn--primary', { id: 'data-baru' })),
    l.length ? h('ul', { class: 'daftar' }, l.map(({ d, alasan }) => h('li', {}, h('a', { href: `#/penting/${d.id}`, class: 'baris-tautan' }, h('b', {}, d.nama), h('span', {}, s.sidik.has(d.sidik) ? alasan : 'Sidik belum dicatat')))))
      : h('p', {}, 'Belum ada. Mulai dari satu yang paling merepotkan kalau hilang, misalnya catatan kas atau daftar pelanggan.'),
    hint(`${l.length} dari ${BATAS.data} data.`)];
}
export function viewIsi(s, id) {
  const d = id ? s.data.get(id) : null;
  if (id && !d) return tidakAda('Data ini', '#/penting');
  const jam = d?.batas && d.batas % 60 === 0;
  return halamanIsian({
    kunci: `data:${id || 'baru'}`, judul: d ? `Ubah ${d.nama}` : 'Data penting baru', rec: d, asal: d ? `#/penting/${id}` : '#/penting', pulang: (x) => `#/penting/${x}`,
    awal: () => ({ nama: d?.nama || '', asal: d?.asal || '', cadangan: d?.cadangan.join('\n') || '', buka: d?.buka || '', langkah: d?.langkah || '', ulang: d?.ulang ? String(d.ulang) : '', batas: d?.batas ? String(jam ? d.batas / 60 : d.batas) : '', satuan: d?.batas && !jam ? 'menit' : 'jam' }),
    bangun: (f) => [note(RAHASIA),
      field('Nama data', teks('nama', f, 'nama', { maxlength: '160' }), 'Contoh: Catatan kas'), field('Tempat asli (opsional)', teks('asal', f, 'asal', { maxlength: '400' }), 'Contoh: laptop toko, folder Dokumen/Kas'),
      field('Tempat cadangan', teks('cadangan', f, 'cadangan', { rows: '3' }), 'Satu tempat per baris, paling banyak tiga.'), field('Siapa yang bisa membukanya (opsional)', teks('buka', f, 'buka', { maxlength: '400' }), `Nama orangnya. ${RAHASIA}`),
      field('Langkah memulihkan (opsional)', teks('langkah', f, 'langkah', { rows: '5' }), `Tulis seperti memberi tahu orang lain. ${RAHASIA} Paling banyak ${tulisBulat(PANJANG.langkah)} huruf.`),
      field('Ulangi latihan tiap berapa hari (opsional)', teks('ulang', f, 'ulang', { inputmode: 'numeric', maxlength: '6' }), 'Boleh kosong. Kalau diisi, halaman pertama memberi tahu saat waktunya lewat.'),
      berdampingan(field('Batas lama pulih (opsional)', teks('batas', f, 'batas', { inputmode: 'decimal', maxlength: '8' }), 'Paling lama berapa data ini boleh tidak ada.'), pilihan('Satuan', 'satuan', f, 'satuan', { menit: 'menit', jam: 'jam' }))],
    simpan: (f) => app.repo.simpanData(f),
  });
}

function bagianSidik(s, d) {
  const m = s.sidik.get(d.sidik), k = pekerjaan(`sidik:${d.id}`), r = app.repo;
  if (k) return section('Sidik berkas', panelKerja(k));
  const terima = (mentah) => aksi(() => {
    const id = idBaru();
    return mulaiKerja({
      untuk: `sidik:${d.id}`, ket: `sidik ${d.nama}`, mentah, maks: MAKS.sidik, tanya: true,
      simpan: async (p) => {
        const baris = p.daftar.filter((x) => x.hash).map((x) => [x.letak, x.ukuran, x.ubah, x.hash]);
        await r.simpanSidik({ id, data: d.id, lihat: d.sidik, folder: p.folder, sampah: p.sampah, lewat: p.daftar.length - baris.length }, baris);
        return `Sidik ${tulisBulat(baris.length)} berkas dicatat.`;
      },
    });
  });
  const pilih = pemilih('sidik', { folder: true, terima });
  const terang = hint('Sidik adalah nama, letak, ukuran, tanggal ubah, dan kode SHA-256 tiap berkas. Isi berkasnya tidak disimpan.');
  if (!m) return section('Sidik berkas', d.sidik ? peringatan('Sidiknya rusak atau hilang dari penyimpanan. Catat lagi dari berkas aslinya.') : h('p', {}, 'Pilih berkas asli data ini. Sidiknya dipakai membandingkan saat latihan.'), terang, pilih);
  return section('Sidik berkas', h('p', { id: 'sidik-kini' }, h('b', {}, `${tulisBulat(m.jumlah)} berkas, ${tulisUkuran(m.byte)}`), `, sidik dicatat ${tulisHari(hariDari(m.at))}.`),
    h('p', { id: 'sidik-cocokkan' }, `Saat sidik dicatat, browser memberi ${tulisBulat(m.jumlah + m.lewat + m.sampah)} berkas. Kalau yang kamu pilih waktu itu lebih banyak, ada yang terlewat: folder yang tidak boleh dibuka atau letaknya terlalu dalam bisa hilang tanpa pemberitahuan.`), terang,
    m.lewat ? hint(`${tulisBulat(m.lewat)} berkas tidak bisa dibaca saat itu dan tidak ikut.`) : null, m.sampah ? hint(`${tulisBulat(m.sampah)} berkas sistem dilewati.`) : null,
    h('details', { id: 'sidik-baru' }, h('summary', {}, 'Catat sidik baru'), h('p', {}, 'Lakukan sesudah berkasnya banyak berubah. Sidik yang sekarang diganti. Latihan yang sedang berjalan tetap memakai sidik lama.'), pilih));
}
export function viewSatu(s, id) {
  const d = s.data.get(id);
  if (!d) return tidakAda('Data ini', '#/penting');
  const D = app.repo.hariIni(), l = riwayat(s, id), m = s.sidik.get(d.sidik), x = keadaan(d, l[0], D, m), sedang = berjalan(s, id)[0];
  const ics = () => aksi(async () => { unduh(namaBerkas(`jadwal-${jadiNama(d.nama) || 'data'}`, x.jadwal.tgl, 'ics'), acara({ id: d.id, nama: d.nama, tgl: x.jadwal.tgl, cadangan: d.cadangan, at: app.repo.now() }), 'text/calendar'); hooks.kabar('Berkas kalender diunduh. Buka berkasnya untuk memasukkannya ke kalendermu.'); });
  return [kembali('Data penting', '#/penting'), judul(d.nama), h('p', { class: `status status--${x.kelas}` }, `${x.alasan}.`),
    actions(sedang ? link(`Lanjutkan latihan, ${langkahKe(sedang)}`, `#/latihan/${sedang.id}`, 'btn--primary', { id: 'lanjut' }) : m ? mulaiData(d) : null, link('Lembar pulih', `#/penting/${id}/lembar`, '', { id: 'ke-lembar' }), link('Ubah', `#/penting/${id}/ubah`, '', { id: 'ubah' })),
    h('div', { class: 'dua-kolom' }, bagianSidik(s, d),
      section('Rinciannya', daftarBaris([['Tempat asli', d.asal || 'belum diisi'], ['Tempat cadangan', h('span', { class: 'baris-teks' }, d.cadangan.join('\n'))], ['Yang bisa membuka', d.buka || 'belum diisi'], ['Langkah memulihkan', h('span', { class: 'baris-teks' }, d.langkah || 'belum diisi')], ['Ulangi tiap', d.ulang ? `${tulisBulat(d.ulang)} hari` : 'belum diisi'], ['Batas lama pulih', d.batas ? tulisMenit(d.batas) : 'belum diisi']], 'rinci'))),
    section('Pengingat kalender', x.jadwal && x.jadwal.sisa >= 0 ? [h('p', {}, `Latihan berikutnya ${tulisHari(x.jadwal.tgl)}.`), hint('Aplikasi ini tidak bisa mengirim pengingat sendiri. Masukkan ke kalendermu lewat berkas ini.'), actions(button('Unduh berkas kalender', ics, '', { id: 'ics' }))]
      : hint(x.jadwal ? 'Jadwalnya sudah lewat. Latih dulu, lalu tanggal berikutnya muncul di sini.' : !d.ulang ? 'Isi "Ulangi latihan tiap berapa hari" lewat tombol Ubah, supaya ada tanggal berikutnya.' : 'Tanggalnya muncul sesudah ada latihan yang berhasil.')),
    section('Riwayat', l.length ? tabelRiwayat(l.slice(0, 100)) : hint('Belum pernah dilatih.'), l.length > 100 ? hint(`Tampil 100 terbaru dari ${tulisBulat(l.length)}.`) : null),
    h('p', { class: 'kaki' }, button('Hapus catatan data ini', () => konfirmasi(`Hapus catatan "${d.nama}"?`, `Yang dihapus hanya catatan di aplikasi ini: rincian, sidik, dan ${tulisBulat(l.length)} riwayat latihannya. Berkas di perangkat dan cadanganmu tidak disentuh. Bisa diurungkan sampai kamu menghapus catatan lain atau menutup halaman ini.`, 'Hapus catatannya', async () => {
      const y = await app.repo.hapusData(id, d.v);
      hooks.urung(`Catatan "${d.nama}" dihapus dari aplikasi.`, () => app.repo.urungkan(y));
      history.replaceState(null, '', '#/penting');
    }), 'btn--small btn--bahaya', { id: 'hapus' }))];
}
export function viewLembar(s, id) {
  const d = s.data.get(id);
  if (!d) return tidakAda('Data ini', '#/penting');
  const x = susunLembar(d, riwayat(s, id)[0], app.repo.hariIni(), s.sidik.get(d.sidik));
  return [kembali(d.nama, `#/penting/${id}`), judul('Lembar pulih'), actions(button('Cetak', () => window.print(), 'btn--primary', { id: 'cetak' }), button('Salin teksnya', async () => { if (await salin(teksLembar(x))) { hooks.kabar('Teks disalin.'); } }, '', { id: 'salin' })),
    h('article', { class: 'lembar' }, h('h2', {}, x.judul), h('p', { class: 'lembar-pesan' }, x.pesan), h('dl', {}, x.baris.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', { class: 'baris-teks' }, b)))), h('p', { class: 'hint' }, `${x.dibuat}${app.contoh ? '. DATA CONTOH, semuanya karangan.' : '. Tidak memuat kata sandi, kecuali kamu menulisnya sendiri.'}`))];
}
