// Data contoh. SEMUANYA KARANGAN. Dicatat lewat repo yang sama dengan data asli, dengan jam yang dimajukan.
import { createRepo, tandaPeriksa } from './repo.js';
import { cocokkan, ringkaskan } from './cocok.js';
import { sha256 } from './sha256.js';
import { geser, hariDari } from './tanggal.js';
import { keIsian } from './waktu.js';

export async function isiContoh(db, sekarang) {
  let jam = sekarang, n = 0;
  const id = () => `contoh-${(n += 1)}`;
  const repo = createRepo({ db, contoh: true, now: () => jam, newId: id });
  const ke = (hari, j, m = 0) => { const [y, b, d] = geser(hariDari(sekarang), hari).split('-').map(Number); jam = Math.min(new Date(y, b - 1, d, j, m).getTime(), sekarang); };
  const versi = async (i) => (await repo.muat()).latihan.get(i).v;
  const berkas = (letak, kb, hari) => [letak, kb * 1024 + 37, jam + hari * 86400000, sha256(`contoh ${letak} ${kb}`)];
  async function data(f, isi) {
    const d = id();
    await repo.simpanData({ id: d, ulang: '', batas: '', satuan: 'menit', ...f });
    if (isi) await repo.simpanSidik({ id: id(), data: d, lihat: '', folder: f.nama }, isi);
    return d;
  }
  // menit: lama memulihkan. umur: jam sejak cadangan dibuat. ubah(hasil) menirukan yang kembali.
  async function latihan(d, isi, { hari, tempat, ket, umur, menit, ubah = (x) => x }) {
    ke(hari, 9, 10);
    const l = await repo.mulaiLatihan(id(), d);
    await repo.isiCadangan({ id: l, v: await versi(l), tempat, ket, tahu: 'ya', waktu: keIsian(jam - umur * 3600000) });
    await repo.mulaiWaktu(l, await versi(l));
    jam += menit * 60000;
    await repo.hentikanWaktu(l, await versi(l));
    const hasil = ubah(isi.map(([letak, ukuran, ubahKe, hash]) => ({ letak, ukuran, ubah: ubahKe, hash })));
    await repo.simpanHasil(l, tandaPeriksa((await repo.muat()).latihan.get(l)), ringkaskan(cocokkan(isi, hasil), { at: jam }));
    await repo.jawabSumber(l, await versi(l), 'pulih');
    await repo.keLangkah(l, await versi(l), 5);
    await repo.selesaikan(l, await versi(l));
  }
  ke(-70, 8);
  const pelanggan = [berkas('pelanggan.xlsx', 88, -3), berkas('alamat-kirim.csv', 21, -2)];
  const p = await data({ nama: 'Daftar pelanggan', asal: 'Laptop toko, folder Pelanggan', cadangan: 'Hard disk hitam di lemari', buka: 'Contoh Rina', langkah: 'Sambungkan hard disk.\nSalin folder Pelanggan ke folder baru.', ulang: '30', batas: '30' }, pelanggan);
  await latihan(p, pelanggan, { hari: -45, tempat: 'hdd', ket: 'Hard disk hitam', umur: 70, menit: 22 });
  ke(-21, 8);
  const kas = [berkas('2026/jan.xlsx', 46, -300), berkas('2026/feb.xlsx', 48, -270), berkas('2026/mar.xlsx', 51, -240), berkas('ringkasan.xlsx', 33, -1)];
  const k = await data({ nama: 'Catatan kas', asal: 'Laptop toko, folder Kas', cadangan: 'Flashdisk merah di laci kasir\nLayanan awan akun toko', buka: 'Contoh Rina dan Contoh Budi', langkah: 'Ambil flashdisk merah.\nSalin folder Kas ke folder baru, misalnya "Kas hasil".\nBuka berkas bulan terakhir, cocokkan saldonya.', ulang: '90', batas: '60' }, kas);
  await latihan(k, kas, { hari: -20, tempat: 'flashdisk', ket: 'Flashdisk merah', umur: 51, menit: 18 });
  ke(-6, 8);
  const foto = Array.from({ length: 6 }, (_, i) => berkas(`produk-${i + 1}.jpg`, 1800 + i * 90, -20 - i));
  const f = await data({ nama: 'Foto produk', asal: 'HP toko', cadangan: 'Layanan awan akun toko', buka: 'Contoh Budi', langkah: '', ulang: '60', batas: '60' }, foto);
  await latihan(f, foto, { hari: -5, tempat: 'awan', ket: 'Akun toko', umur: 20, menit: 85, ubah: (l) => l.map((x, i) => (i === 1 || i === 4 ? { ...x, ukuran: Math.round(x.ukuran / 6), hash: sha256(`kecil ${i}`) } : x)) });
  ke(-1, 10);
  await data({ nama: 'Nota pemasok', asal: 'Laptop toko, folder Nota', cadangan: 'Komputer rumah', buka: '', langkah: '' }, [berkas('nota-januari.pdf', 210, -30), berkas('nota-februari.pdf', 190, -9)]);
}
