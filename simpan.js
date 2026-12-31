// Penyimpanan planner.
// Setiap perubahan masuk dulu ke antrean di perangkat (localStorage), lalu dikirim ke
// penyimpanan online milik pengguna. Yang tampil = data online + antrean yang belum terkirim.
const KOLEKSI = ['hari', 'tugas', 'capai', 'sunnah', 'target', 'uang', 'atur'];
// Dokumen koleksi ini dibuat sendiri saat pertama diisi (satu per tanggal / satu pengaturan).
const OTOMATIS = { hari: true, atur: true };
const KUNCI = 'planner2027.antrean';

const Simpan = (() => {
  const server = {}, segar = {};
  KOLEKSI.forEach((k) => { server[k] = {}; segar[k] = false; });
  let antrean = {};       // { 'tugas/abc': { op: 'set'|'ubah'|'hapus', data } }
  let pemilik = null;     // akun yang menulis antrean di perangkat ini
  let kirim = null;       // operasi yang sedang dikirim: { jalur, op, data }
  let db = null, uid = null;
  let status = 'memuat';  // memuat | siap | terputus | tidakada
  let galat = '', tunda = 0, jam = null, pendengar = () => {}, tampung = null;

  const campur = (a, b) => {
    const o = { ...(a || {}) };
    for (const k in b) {
      const v = b[k];
      o[k] = v && typeof v === 'object' && !Array.isArray(v) ? campur(o[k], v) : v;
    }
    return o;
  };
  const terap = (isi, o) => o.op === 'hapus' ? undefined : o.op === 'set' ? o.data : campur(isi, o.data);

  const bacaLokal = () => {
    try {
      const x = JSON.parse(localStorage.getItem(KUNCI) || 'null');
      if (x && x.antrean) { antrean = x.antrean; pemilik = x.uid || null; }
    } catch (e) { /* penyimpanan perangkat tidak tersedia */ }
  };
    const tulisLokal = () => {
    const semua = { ...antrean };
    if (kirim) {
      const n = antrean[kirim.jalur];
      semua[kirim.jalur] = !n ? { op: kirim.op, data: kirim.data } : gabung(kirim, n);
    }
    try {
      if (Object.keys(semua).length) localStorage.setItem(KUNCI, JSON.stringify({ uid: uid || pemilik, antrean: semua }));
      else localStorage.removeItem(KUNCI);
    } catch (e) { /* tetap jalan tanpa cadangan perangkat */ }
  };
  const gabung = (lama, baru) => {
    if (!lama || baru.op !== 'ubah') return { op: baru.op, data: baru.data };
    if (lama.op === 'hapus') return { op: 'set', data: baru.data };
    return { op: lama.op, data: campur(lama.data, baru.data) };
  };

  const segarkan = () => { tampung = null; pendengar(); };

  // Semua data gabungan, dihitung sekali per perubahan.
  const semua = () => {
    if (tampung) return tampung;
    const o = {};
    KOLEKSI.forEach((k) => { o[k] = { ...server[k] }; });
    const pakai = (jalur, x) => {
      const [k, id] = jalur.split('/');
      const v = terap(o[k][id], x);
      if (v === undefined) delete o[k][id]; else o[k][id] = v;
    };
    if (kirim) pakai(kirim.jalur, kirim);
    for (const j in antrean) pakai(j, antrean[j]);
    return (tampung = o);
  };

  const antre = (jalur, x) => {
    antrean[jalur] = gabung(antrean[jalur], x);
    galat = '';
    tulisLokal();
    segarkan();
    jadwal(700);
  };

  const jadwal = (ms) => { clearTimeout(jam); jam = setTimeout(kirimkan, ms); };

  async function kirimkan() {
    if (!db || kirim) return;
    const jalur = Object.keys(antrean)[0];
    if (!jalur) return;
    const [k, id] = jalur.split('/');
    // Menulis sebelum data online terbaca bisa menimpa catatan dari perangkat lain.
    if (!segar[k]) return;
    kirim = { jalur, ...antrean[jalur] };
    delete antrean[jalur];
    segarkan();
    const doc = db.collection(tempat(k)).doc(id);
    try {
      if (kirim.op === 'hapus') await doc.delete();
      else if (kirim.op === 'set') await doc.set(kirim.data);
      else {
        const ada = await doc.get();
        if (ada.exists) await gabungkan(doc, kirim.data);
        else if (OTOMATIS[k]) await doc.set(kirim.data);
        // Selain itu: sudah dihapus di perangkat lain, jadi perubahannya tidak perlu dikirim.
        else kirim.op = 'hapus';
      }
      const v = terap(server[k][id], kirim);
      if (v === undefined) delete server[k][id]; else server[k][id] = v;
      kirim = null; tunda = 0; galat = '';
      if (status === 'terputus') status = 'siap';
      tulisLokal(); segarkan();
      if (Object.keys(antrean).length) jadwal(60);
    } catch (e) {
      const gagal = kirim; kirim = null;
      const kode = (e && e.code) || 'unavailable';
      const ulang = { [gagal.jalur]: antrean[gagal.jalur] ? gabung(gagal, antrean[gagal.jalur]) : { op: gagal.op, data: gagal.data } };
      // Yang ditolak pindah ke belakang supaya tidak menahan catatan lain.
      antrean = kode === 'invalid_argument' ? { ...lain(gagal.jalur), ...ulang } : { ...ulang, ...lain(gagal.jalur) };
      if (kode === 'quota_exceeded') galat = 'Penyimpanan penuh. Hapus catatan yang tidak dipakai supaya yang baru bisa disimpan.';
      else if (kode === 'invalid_argument') galat = 'Catatan terakhir ditolak penyimpanan online. Salinannya masih ada di perangkat ini.';
      else status = 'terputus';
      tunda = Math.min(60000, (tunda || 2500) * 2);
      tulisLokal(); segarkan(); jadwal(tunda);
    }
  }
  const lain = (jalur) => { const o = { ...antrean }; delete o[jalur]; return o; };
  let tempat = null, gabungkan = null, adaSalinan = false;

  // gudang: { db, uid, tempat, gabungkan } dari pintu.js. Kosong berarti belum ada penyimpanan online.
  async function mulai(cariGudang) {
    bacaLokal();
    segarkan();
    const lambat = setTimeout(() => { if (status === 'memuat') { status = 'terputus'; segarkan(); } }, 10000);
    const g = await cariGudang();
    if (!g) { clearTimeout(lambat); status = 'tidakada'; segarkan(); return; }
    db = g.db; uid = g.uid; tempat = g.tempat; gabungkan = g.gabungkan;
    // Antrean milik akun lain disisihkan, dan kembali saat akun itu masuk lagi.
    try {
      if (pemilik && pemilik !== uid) { localStorage.setItem(KUNCI + '.' + pemilik, JSON.stringify(antrean)); antrean = {}; localStorage.removeItem(KUNCI); }
      const simpanan = JSON.parse(localStorage.getItem(KUNCI + '.' + uid) || 'null');
      if (simpanan) { antrean = { ...simpanan, ...antrean }; localStorage.removeItem(KUNCI + '.' + uid); }
    } catch (e) { if (pemilik && pemilik !== uid) antrean = {}; }
    pemilik = uid; tulisLokal();
    KOLEKSI.forEach((k) => {
      db.collection(tempat(k)).onSnapshot(...(g.opsi ? [g.opsi] : []), (s) => {
        const o = {};
        s.docs.forEach((x) => { o[x.id] = x.data(); });
        server[k] = o;
        if (!s.metadata.fromCache) segar[k] = true; else if (s.docs.length) adaSalinan = true;
        if (KOLEKSI.every((q) => segar[q])) { clearTimeout(lambat); if (status !== 'siap') { status = 'siap'; } jadwal(50); }
        if (status === 'memuat' && s.metadata.fromCache && navigator.onLine === false) status = 'terputus';
        segarkan();
      }, () => { clearTimeout(lambat); status = 'terputus'; db = null; segarkan(); });
    });
    window.addEventListener('online', () => { tunda = 0; jadwal(100); });
    window.addEventListener('offline', segarkan);
    document.addEventListener('visibilitychange', () => jadwal(document.hidden ? 0 : 200));
  }

  const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  return {
    mulai, semua,
    dengar: (f) => { pendengar = f; },
    // Angka yang dihitung dari nilai lama hanya boleh diubah setelah data online terbaca.
    // Saat tanpa internet, salinan terakhir di perangkat dipakai sebagai dasarnya.
    siap: () => KOLEKSI.every((k) => segar[k]) || (adaSalinan && navigator.onLine === false),
    status: () => status,
    galat: () => galat,
    menunggu: () => Object.keys(antrean).length + (kirim ? 1 : 0),
    tambah: (k, data) => { const id = idBaru(); antre(k + '/' + id, { op: 'set', data }); return id; },
    pulihkan: (k, id, data) => antre(k + '/' + id, { op: 'set', data }),
    ubah: (k, id, data) => antre(k + '/' + id, { op: 'ubah', data }),
    hapus: (k, id) => antre(k + '/' + id, { op: 'hapus' })
  };
})();
