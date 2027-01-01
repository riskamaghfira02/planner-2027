# Planner 2027

Planner harian berbahasa Indonesia: tugas dan kalender Masehi–Hijriah, ibadah dan 30 juz Al-Qur'an, jurnal, master plan, dan keuangan. Bisa dipasang di HP dan laptop, bisa dibuka tanpa internet, dan datanya sama di semua perangkat.

Demi keamanan, planner keluar otomatis setelah 5 menit tanpa aktivitas, termasuk saat ditutup. Masuk lagi perlu internet. Lamanya diatur di `BATAS_DIAM` dalam `app.js`.

Aplikasinya disajikan oleh GitHub Pages. Login dan catatan disimpan di Firebase (paket gratis Spark).

## Menyambungkan Firebase (sekali saja)

1. Buka https://console.firebase.google.com, pilih **Create a project**. Google Analytics boleh dimatikan.
2. **Authentication** → **Get started** → **Sign-in method** → aktifkan **Email/Password**.
3. **Firestore Database** → **Create database** → lokasi `asia-southeast2 (Jakarta)` → mode **production**.
4. Di Firestore, buka tab **Rules**, ganti isinya dengan isi berkas `firestore.rules`, lalu **Publish**.
5. **Project settings** → **Your apps** → ikon web `</>` → beri nama. Salin isian `firebaseConfig`, lalu tempel di `config.js`:

   ```js
   window.PLANNER_FIREBASE = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
   ```

6. Setelah akun Anda dibuat di planner, tutup pendaftaran: **Authentication** → **Settings** → **User actions** → matikan **Enable create (sign-up)**.

## Menyajikan lewat GitHub Pages

**Settings** → **Pages** → **Deploy from a branch** → `main`, folder `/ (root)` → **Save**. Repositori harus **public** pada akun GitHub gratis. Yang terlihat umum hanya kode aplikasinya, bukan catatan Anda.

## Berkas

- `app.js` tampilan, `simpan.js` antrean dan penyimpanan, `pintu.js` login, `waktu.js` tanggal dan jam shalat
- `isi.js` kutipan dan warna, `juz/` teks Al-Qur'an, `dzikir.json` dzikir dan ratib, `sw.js` membuka tanpa internet

## Sumber

Teks dan terjemahan Al-Qur'an: The Noble Qur'an Encyclopedia melalui [quran-json](https://github.com/risan/quran-json) (CC BY 4.0). Dzikir pagi petang: [dua-dhikr](https://github.com/fitrahive/dua-dhikr) oleh Fitrahive (MIT, lihat `LISENSI-dzikir.txt`). Ratib Al-Haddad dan Ratib Al-Attas: teks Arab dicocokkan dari beberapa salinan, terjemahan ditulis untuk planner ini. Pustaka: Preact dan htm, Firebase JS SDK.
