// Satu acara kalender seharian (RFC 5545): escape teks, lipatan 75 oktet, akhir baris CRLF. Murni.
import { geser } from './tanggal.js';

const teks = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n?|\n/g, '\\n').replace(/[\u0000-\u001f\u007f]/g, '');
const oktet = (c) => { const n = c.codePointAt(0); return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; };
// Dilipat tanpa memotong satu huruf di tengah. Baris lanjutan diawali satu spasi.
export function lipat(s) {
  let out = '', n = 0;
  for (const c of s) {
    const o = oktet(c);
    if (n + o > 75) { out += '\r\n '; n = 1; }
    out += c;
    n += o;
  }
  return out;
}
export function acara({ id, nama, tgl, cadangan, at }) {
  const hari = (t) => t.replace(/-/g, '');
  const cap = new Date(at).toISOString().replace(/\.\d+/, '').replace(/[-:]/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Latihan Pulih//ID', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${id}-${hari(tgl)}@latihan-pulih`, `DTSTAMP:${cap}`,
    `DTSTART;VALUE=DATE:${hari(tgl)}`, `DTEND;VALUE=DATE:${hari(geser(tgl, 1))}`, `SUMMARY:${teks(`Latihan pulih: ${nama}`)}`,
    `DESCRIPTION:${teks(`Coba pulihkan ke folder baru, jangan menimpa yang asli.\nTempat cadangan: ${cadangan.join(' / ')}`)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', '',
  ].map(lipat).join('\r\n');
}
