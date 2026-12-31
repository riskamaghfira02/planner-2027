// Pintu masuk: dari mana data dibaca dan siapa yang masuk.
// Di Claude dipakai akun Claude. Di web sendiri dipakai Firebase, dengan isian di config.js.
const Pintu = (() => {
  const fb = window.PLANNER_FIREBASE && window.firebase ? window.firebase : null;
  const diClaude = !!(window.claude && window.claude.use);
  let auth = null, db = null;
  if (fb) {
    fb.initializeApp(window.PLANNER_FIREBASE);
    auth = fb.auth(); db = fb.firestore();
    auth.languageCode = 'id';
    if (window.PLANNER_UJI) { auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 8080); }
  }
  const PESAN = {
    'auth/invalid-email': 'Alamat email belum benar.', 'auth/missing-password': 'Kata sandi belum diisi.',
    'auth/invalid-credential': 'Email atau kata sandi tidak cocok.', 'auth/wrong-password': 'Email atau kata sandi tidak cocok.', 'auth/user-not-found': 'Email atau kata sandi tidak cocok.',
    'auth/email-already-in-use': 'Email ini sudah terdaftar. Pilih “Masuk”.', 'auth/weak-password': 'Kata sandi minimal 6 huruf atau angka.',
    'auth/password-does-not-meet-requirements': 'Kata sandi kurang kuat. Coba yang lebih panjang, dengan huruf dan angka.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.', 'auth/network-request-failed': 'Tidak ada koneksi internet.',
    'auth/operation-not-allowed': 'Pendaftaran akun baru sedang ditutup.', 'auth/admin-restricted-operation': 'Pendaftaran akun baru sedang ditutup.'
  };
  const pesan = (e) => PESAN[e && e.code] || 'Belum berhasil. Coba sekali lagi.';
  return {
    pakaiLogin: !diClaude, tersambung: !!fb, pesan,
    pantau: (f) => auth.onAuthStateChanged(f),
    masuk: (email, sandi) => auth.signInWithEmailAndPassword(email, sandi),
    daftar: (email, sandi) => auth.createUserWithEmailAndPassword(email, sandi),
    lupa: (email) => auth.sendPasswordResetEmail(email),
    keluar: () => auth.signOut(),
    async gudang() {
      if (diClaude) {
        const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const uid = d && u ? await u.id() : null;
        return uid ? { db: d, uid, tempat: (k) => 'data/users/' + uid + '/daftar/' + k, gabungkan: (doc, data) => doc.update(data) } : null;
      }
      if (!auth || !auth.currentUser) return null;
      const uid = auth.currentUser.uid;
      // Salinan di perangkat, supaya planner bisa dibuka tanpa internet.
      await db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
      // update() milik Firestore mengganti seluruh isi 'jurnal' atau 'shalat', jadi harus set dengan merge.
      return { db, uid, tempat: (k) => 'pengguna/' + uid + '/' + k, gabungkan: (doc, data) => doc.set(data, { merge: true }), opsi: { includeMetadataChanges: true } };
    }
  };
})();
