// Pekerja latar: menghitung sidik supaya halaman tetap bisa dipakai. Batal = pekerja ini dimatikan dari luar.
import { hitungBerkas } from './sha256.js';

self.onmessage = async (e) => {
  let lalu = 0;
  const hasil = await hitungBerkas(e.data, (i, byte) => {
    const t = performance.now();
    if (t - lalu < 200) return;
    lalu = t;
    self.postMessage({ maju: [i, byte] });
  });
  self.postMessage({ hasil });
};
