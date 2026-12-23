// Cadangan aplikasi, tema, isi penyimpanan, dan data contoh.
import { h, button, hint, note, peringatan, actions, judul, section, field, pilih, dialog, beriTahu, unduh, tandaSibuk, gambarDulu, daftarBaris } from './ui.js';
import { app, aksi, dalamDialog, jelaskan, buangSemuaIsian, tutupContoh, tema, hooks } from './ctx.js';
import { namaBerkas } from './teks.js';
import { BATAS, MAKS } from './skema.js';
import { bacaCadangan } from './cadangan.js';
import { barisSidik } from './repo.js';
import { hentikan } from './kerja.js';
import { tulisBulat, tulisUkuran } from './angka.js';
import { tombolContoh } from './view-awal.js';

export async function unduhCadangan() {
  tandaSibuk(true);
  await gambarDulu();
  let hasil;
  try { hasil = await app.repo.cadangan(); } finally { tandaSibuk(false); }
  unduh(namaBerkas('cadangan', app.repo.hariIni(), 'json'), hasil.potongan, 'application/json');
  if (hasil.tanda) hooks.kabar('Cadangan aplikasi diunduh. Simpan juga di luar perangkat ini.');
  else beriTahu('Cadangan diunduh, tandanya tidak tersimpan', 'Berkas cadangan sudah keluar. Waktu cadangannya tidak bisa dicatat (penyimpanan penuh atau diblokir), jadi pengingat cadangan akan tetap muncul.');
}
// Yang disebut ke pemakai: data penting, latihan, dan banyaknya berkas di sidik.
const hitungan = ({ data, latihan, berkas }) => (data + latihan ? `${tulisBulat(data)} data penting, ${tulisBulat(latihan)} latihan, sidik ${tulisBulat(berkas)} berkas` : 'belum ada isinya');
const jumlah = (s) => ({ data: s.data.size, latihan: s.latihan.size, berkas: barisSidik(s) });
async function pilihBerkas(input) {
  const f = input.files?.[0];
  if (!f) return;
  let p, ada;
  tandaSibuk(true);
  await gambarDulu();
  try {
    p = await bacaCadangan(f);
    ada = await app.repo.muat();
  } catch (err) {
    beriTahu('Berkas tidak bisa dipakai', jelaskan(err));
    return;
  } finally { input.value = ''; tandaSibuk(false); }
  dialog('Pulihkan cadangan?', h('div', {},
    h('p', {}, `Berkas berisi: ${hitungan(jumlah(p.data))}.`), h('p', {}, `Di perangkat ini sekarang: ${hitungan(jumlah(ada))}.`),
    p.rusak.length ? peringatan(`${p.rusak.length} catatan di berkas rusak dan TIDAK ikut dipulihkan. Periksa lagi daftar datamu sesudah ini.`) : null,
    p.rusakLama ? peringatan(`Waktu cadangan dibuat, sudah ada ${p.rusakLama} catatan rusak yang dipisah. Catatan itu tidak ikut.`) : null,
    peringatan('Semua data di perangkat ini diganti dengan isi berkas.')),
  [['Ganti data saya', () => dalamDialog(async () => { await app.repo.pulihkan(p); hooks.buangUrung(); buangSemuaIsian(); hentikan(); }, 'Cadangan dipulihkan.'), 'btn--bahaya']]);
}
export function viewData(s) {
  const t = { tema: tema.get() };
  const berkas = h('input', { type: 'file', id: 'berkas', accept: '.json,application/json' });
  berkas.addEventListener('change', () => pilihBerkas(berkas));
  const keluar = (id, ke, cls = '') => button('Keluar dari contoh', () => aksi(async () => { hooks.buangUrung(); await tutupContoh(); location.hash = ke; }), cls, { id });
  return [
    judul('Pengaturan data'),
    section('Di mana datanya',
      h('p', {}, 'Semua catatan latihan hanya ada di browser di perangkat ini. Tidak ada akun, dan tidak ada yang dikirim ke mana pun.'),
      note('Cadangan aplikasi tidak dikunci sandi. Isinya memuat nama dan letak berkasmu, tempat cadangan, dan siapa yang bisa membukanya. Isi berkasmu tidak ikut.')),
    section('Cadangan aplikasi ini', hint('Yang dicadangkan di sini hanya catatan latihan dan sidik, bukan berkas usahamu.'),
      app.contoh ? [note('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.'), actions(keluar('keluar-cadangan', '#/data', 'btn--primary'))] : [
        hint(s.kv.backup ? `Cadangan terakhir: ${new Date(s.kv.backup.at).toLocaleString('id')}.` : 'Belum pernah dicadangkan.'),
        actions(button('Unduh cadangan', () => aksi(unduhCadangan), 'btn--primary', { id: 'cadang' })),
        field('Pulihkan dari berkas cadangan', berkas, 'Semua data di perangkat ini diganti. Kamu ditanya dulu sebelum itu terjadi.'),
        hint(app.persisted ? 'Browser setuju tidak menghapus catatan ini sendiri. Tetap cadangkan: perangkat bisa rusak atau hilang.' : 'Browser masih bisa menghapus catatan ini sendiri saat ruang penuh. Cadangkan secara rutin.')],
      s.rusak.length ? peringatan(`${s.rusak.length} catatan rusak di penyimpanan dipisah dan tidak ikut dihitung. Isinya ikut tersimpan di berkas cadangan.`) : null),
    section('Tampilan', field('Tema', pilih('tema', t, 'tema', [['', 'Ikut perangkat'], ['terang', 'Terang'], ['gelap', 'Gelap']], (v) => tema.set(v)))),
    section('Data contoh', app.contoh ? actions(keluar('keluar-contoh2', '#/')) : [hint('Empat data karangan untuk melihat-lihat. Disimpan terpisah, catatanmu tidak disentuh.'), actions(tombolContoh())]),
    h('details', { id: 'isi-penyimpanan' }, h('summary', {}, 'Isi penyimpanan dan batasnya'), daftarBaris([['Data penting', `${tulisBulat(s.data.size)} dari ${tulisBulat(BATAS.data)}`], ['Latihan', `${tulisBulat(s.latihan.size)} dari ${tulisBulat(BATAS.latihan)}`],
      ['Berkas di semua sidik', `${tulisBulat(barisSidik(s))} dari ${tulisBulat(MAKS.baris)}`], ['Berkas per sidik', `paling banyak ${tulisBulat(MAKS.sidik)}`], ['Sekali periksa', `paling banyak ${tulisUkuran(MAKS.byte)}`]], 'rinci')),
  ];
}
