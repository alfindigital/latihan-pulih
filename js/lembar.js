// Lembar pulih: satu susunan untuk layar, cetak, dan teks siap salin. Murni.
import { tulisHari } from './tanggal.js';
import { putusan, kalimatSama, tidakIkut, sidikDiganti } from './keadaan.js';
import { lamaPulih, tulisLama } from './waktu.js';

export const PESAN_LEMBAR = 'Simpan lembar ini di luar komputer itu: dicetak, atau di perangkat lain. Kalau komputernya rusak, lembar di dalamnya ikut tidak terbaca.';
const KOSONG = 'belum diisi';
export function susunLembar(d, terakhir, hariIni, sidik) {
  const catatan = terakhir ? [tidakIkut(terakhir), sidikDiganti(d, sidik, terakhir)].filter(Boolean) : [];
  const lama = terakhir ? lamaPulih(terakhir) : null;
  return {
    judul: `Lembar pulih: ${d.nama}`, dibuat: `Dibuat ${tulisHari(hariIni)}`, pesan: PESAN_LEMBAR,
    baris: [
      ['Tempat asli', d.asal || KOSONG], ['Tempat cadangan', d.cadangan.join('\n')], ['Yang bisa membuka', d.buka || KOSONG], ['Langkah memulihkan', d.langkah || KOSONG],
      ['Ingat', 'Pulihkan ke folder baru, jangan menimpa yang asli.'],
      ['Latihan terakhir', terakhir ? `${tulisHari(terakhir.tgl)}: ${putusan(terakhir).toLowerCase()}, ${kalimatSama(terakhir.hasil)}` : 'belum pernah dilatih'],
      ...(catatan.length ? [['Catatan latihan itu', `${catatan.join('; ')}.`]] : []),
      ...(terakhir ? [['Lama pemulihan', `${lama === null ? 'tidak bisa dihitung' : tulisLama(lama)}${terakhir.wakil ? ` (tidak mewakili: ${terakhir.wakil})` : ''}`]] : []),
    ],
  };
}
export const teksLembar = (x) => `${[x.judul.toUpperCase(), `${x.dibuat}. ${x.pesan}`, ...x.baris.map(([a, b]) => (b.includes('\n') ? `${a}:\n${b}` : `${a}: ${b}`))].join('\n\n')}\n`;
