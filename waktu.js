// Tanggal, hijriah, dan perkiraan jam shalat. Semua dihitung di perangkat.
const dua = (n) => String(n).padStart(2, '0');
const kunci = (d) => d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate());
const dariKunci = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const geser = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const masehi = (d) => HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear();
const formatHij = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
const hij = (d, g) => { const o = {}; formatHij.formatToParts(geser(d, g || 0)).forEach((p) => { o[p.type] = parseInt(p.value, 10); }); return o; };
const hijriah = (d, g) => { const h = hij(d, g); return h.day + ' ' + HIJ[h.month - 1] + ' ' + h.year + ' H'; };

const SHALAT = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
// [nama, lintang, bujur, zona]
const KOTA = [
  ['Ambon', -3.695, 128.181, 9], ['Balikpapan', -1.268, 116.829, 8], ['Banda Aceh', 5.548, 95.324, 7], ['Bandar Lampung', -5.397, 105.267, 7],
  ['Bandung', -6.917, 107.619, 7], ['Banjarmasin', -3.317, 114.590, 8], ['Batam', 1.130, 104.053, 7], ['Bekasi', -6.238, 106.976, 7],
  ['Bengkulu', -3.793, 102.261, 7], ['Bogor', -6.595, 106.817, 7], ['Cirebon', -6.732, 108.552, 7], ['Denpasar', -8.650, 115.217, 8],
  ['Depok', -6.402, 106.794, 7], ['Gorontalo', 0.544, 123.059, 8], ['Jakarta', -6.175, 106.827, 7], ['Jambi', -1.610, 103.613, 7],
  ['Jayapura', -2.533, 140.717, 9], ['Kendari', -3.998, 122.513, 8], ['Kupang', -10.178, 123.607, 8], ['Makassar', -5.148, 119.432, 8],
  ['Malang', -7.967, 112.633, 7], ['Mamuju', -2.678, 118.886, 8], ['Manado', 1.475, 124.842, 8], ['Manokwari', -0.861, 134.062, 9],
  ['Mataram', -8.583, 116.117, 8], ['Medan', 3.595, 98.672, 7], ['Padang', -0.947, 100.417, 7], ['Palangka Raya', -2.208, 113.917, 7],
  ['Palembang', -2.976, 104.775, 7], ['Palu', -0.900, 119.870, 8], ['Pangkalpinang', -2.129, 106.114, 7], ['Pekanbaru', 0.507, 101.448, 7],
  ['Pontianak', -0.026, 109.342, 7], ['Samarinda', -0.502, 117.154, 8], ['Semarang', -6.967, 110.417, 7], ['Serang', -6.120, 106.150, 7],
  ['Sorong', -0.876, 131.256, 9], ['Surabaya', -7.250, 112.750, 7], ['Surakarta', -7.567, 110.817, 7], ['Tangerang', -6.178, 106.630, 7],
  ['Tanjungpinang', 0.918, 104.447, 7], ['Tarakan', 3.300, 117.633, 8], ['Ternate', 0.790, 127.384, 9], ['Yogyakarta', -7.797, 110.369, 7],
  ['Makkah', 21.423, 39.826, 3], ['Madinah', 24.468, 39.611, 3], ['Kuala Lumpur', 3.139, 101.687, 8], ['Singapura', 1.352, 103.820, 8]
];
const kotaBawaan = () => { const z = -new Date().getTimezoneOffset() / 60; return z === 8 ? 'Makassar' : z === 9 ? 'Jayapura' : 'Jakarta'; };
const cariKota = (n) => KOTA.find((k) => k[0] === n) || KOTA.find((k) => k[0] === 'Jakarta');

// Sudut Subuh 20° dan Isya 18° seperti jadwal Kemenag, Ashar satu bayangan, ditambah ihtiyat 2 menit.
// Hasil: menit sejak tengah malam waktu kota itu.
function jamShalat(d, kota) {
  const [, lat, lon, zona] = kota, R = Math.PI / 180;
  const D = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12 - zona) / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * D) * R, q = 280.459 + 0.98564736 * D;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R, e = (23.439 - 0.00000036 * D) * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15;
  let eot = (q / 15 - ra) % 24; if (eot > 12) eot -= 24; if (eot < -12) eot += 24;
  const dek = Math.asin(Math.sin(e) * Math.sin(L)), f = lat * R;
  const siang = 12 + zona - lon / 15 - eot;
  const sudut = (a) => Math.acos(Math.max(-1, Math.min(1, (Math.sin(a) - Math.sin(f) * Math.sin(dek)) / (Math.cos(f) * Math.cos(dek))))) / R / 15;
  const ashar = Math.atan(1 / (1 + Math.tan(Math.abs(f - dek))));
  return [siang - sudut(-20 * R), siang, siang + sudut(ashar), siang + sudut(-0.833 * R), siang + sudut(-18 * R)].map((j) => Math.ceil(j * 60) + 2);
}
const jam = (m) => dua(Math.floor(m / 60) % 24) + '.' + dua(m % 60);
const menitKota = (kota) => { const n = new Date(); return ((n.getUTCHours() + kota[3]) * 60 + n.getUTCMinutes() + 1440) % 1440; };
const fase = () => { const h = new Date().getHours(); return h >= 4 && h < 10 ? 'pagi' : h >= 10 && h < 15 ? 'siang' : h >= 15 && h < 18 ? 'sore' : 'malam'; };

const rupiah = (n) => (n < 0 ? '−' : '') + 'Rp\u00a0' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const angka = (s) => parseInt(String(s == null ? '' : s).replace(/\D/g, ''), 10) || 0;
const ribuan = (s) => { const n = String(s == null ? '' : s).replace(/\D/g, '').replace(/^0+(?=\d)/, ''); return n ? Number(n).toLocaleString('id-ID') : ''; };
