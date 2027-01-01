const { html, render, Component } = htmPreact;

const CENTANG = html`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.500 4.500L19 7.500" /></svg>`;
const Ikon = ({ d, u }) => html`<svg class="ikon" aria-hidden="true" width=${u || 21} height=${u || 21} viewBox="0 0 24 24"><path d=${d} /></svg>`;
const I = {
  awan: 'M10.500 19H7a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 9.500a4.800 4.800 0 0 1-.5 9.500H15M9 15l2.500 2.500L16 13',
  ubah: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  bintang: 'M12 2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.6 5.9 20.9l1.2-6.9-5-4.8 6.900-.9z'
};
const NAV = [['home', 'Hari ini', 'Hari ini'], ['tugas', 'Tugas harian', 'Tugas'], ['ibadah', 'Ibadah', 'Ibadah'], ['jurnal', 'Jurnal', 'Jurnal'], ['plan', 'Master plan', 'Rencana'], ['uang', 'Keuangan', 'Uang']];
const SUASANA = ['otomatis', 'pagi', 'siang', 'sore', 'malam'];
const BIDANG = ['Ibadah', 'Keuangan', 'Karier', 'Kesehatan', 'Keluarga', 'Belajar', 'Lainnya'];
const SARAN = ['Shalat Dhuha', 'Shalat Tahajud', 'Dzikir pagi dan petang', 'Sedekah', 'Puasa sunnah'];
const HATI = ['Lapang', 'Bersyukur', 'Biasa', 'Lelah', 'Berat'];
const ISIAN = [['syukur', 'Yang saya syukuri', 'Hal kecil juga boleh', 2], ['cerita', 'Cerita hari ini', 'Apa yang terjadi, dan apa yang saya rasakan?', 5], ['belajar', 'Pelajaran yang saya petik', 'Apa yang akan saya lakukan berbeda?', 2], ['doa', 'Doa untuk besok', 'Ya Allah, …', 2]];
const besar = (s) => s[0].toUpperCase() + s.slice(1);
// Bacaan dzikir dan ratib. Teksnya di dzikir.json, dengan kunci yang sama.
const WIRID = [['pagi', 'Dzikir pagi', 'Setelah Subuh sampai matahari terbit'], ['petang', 'Dzikir petang', 'Setelah Ashar sampai Maghrib'], ['haddad', 'Ratib Al-Haddad', 'Disusun Habib Abdullah bin Alawi Al-Haddad'], ['attas', 'Ratib Al-Attas', 'Disusun Habib Umar bin Abdurrahman Al-Attas']];
const tglPendek = (k) => { const [y, m, d] = k.split('-'); return +d + ' ' + BLN[m - 1].slice(0, 3) + ' ' + y; };
// Uang yang sudah dibayar = 'bayar' (sebelum ada riwayat) + setiap pembayaran bertanggal di 'cicil'.
const cicilan = (u) => Object.entries(u.cicil || {}).filter(([, c]) => !c.hapus).sort(([, a], [, b]) => (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : a.buat - b.buat));
const dibayar = (u) => cicilan(u).reduce((n, [, c]) => n + (c.pinjam ? 0 : c.v), u.bayar || 0);
// Cicilan keberapa, dihitung dari uang yang sudah masuk, supaya cocok dengan sisa bulannya.
// Tanpa cicilan per bulan, nominalnya bebas, jadi yang dihitung urutan pembayarannya.
const cicilanKe = (u, sebelum, v, urut) => {
  if (!u.bulan) return 'Pembayaran ke-' + urut + (sebelum + v >= u.jumlah ? ', lunas' : '');
  const b = u.bulan, semua = Math.ceil(u.jumlah / b), akhir = sebelum + v, lunas = akhir >= u.jumlah;
  const z = lunas ? semua : Math.min(semua, Math.max(Math.round(akhir / b), Math.floor(sebelum / b) + 1)), a = Math.min(z, Math.round(sebelum / b) + 1);
  return 'Cicilan ke-' + (a < z ? a + ' sampai ' + z : z) + ' dari ' + semua + (!lunas && akhir / b < z - 0.1 ? ', sebagian' : '');
};
const persen = (a, b) => Math.max(0, Math.min(100, b ? a / b * 100 : 0)) + '%';
const lokal = { baca(k, a) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? a : v; } catch (e) { return a; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } } };
const Jalur = ({ v }) => html`<div class="jalur"><div style=${{ width: v }}></div></div>`;
const Kosong = ({ children }) => html`<p class="kosong">${children}</p>`;

// Daftar kutipan: empat ayat lalu satu hadis, berganti setiap hari.
const KUTIPAN = (() => {
  const o = []; let h = 0;
  AYAT.forEach((a, i) => { o.push({ ar: a[2], id: a[3], src: 'QS. ' + SURAH[a[0] - 1] + ': ' + a[1] }); if (i % 4 === 3 && h < HADIS.length) { const x = HADIS[h++]; o.push({ ar: x[0], id: x[1], src: x[2] }); } });
  return o;
})();
const nomorHari = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

// ---------- Baris centang dengan tombol ubah ----------
const Baris = ({ t, d, ket, klik, ubah, mati }) => html`<div class=${'baris' + (d ? ' selesai' : '')}>
  <button class="cek" onClick=${klik} aria-pressed=${!!d} disabled=${mati}><span class="kotak">${CENTANG}</span><span class="teks">${t}</span>${ket ? html`<span class="ket">${ket}</span>` : null}</button>
  ${ubah ? html`<button class="pensil" onClick=${ubah} aria-label=${'Ubah ' + t}><${Ikon} d=${I.ubah} u=${18} /></button>` : null}
</div>`;

// ---------- Lembar isian (dialog) ----------
class Lembar extends Component {
  constructor(p) { super(p); this.state = { ...p.isi.nilai, salah: '' }; }
  componentDidMount() { this.el.showModal(); const f = this.el.querySelector('input,textarea,select'); if (f) f.focus(); }
  simpan(e) {
    e.preventDefault();
    const { isi, tutup } = this.props, salah = isi.simpan(this.state);
    if (salah) this.setState({ salah }); else tutup();
  }
  render() {
    const { isi, tutup } = this.props, s = this.state;
    return html`<dialog ref=${(el) => { this.el = el; }} onCancel=${(e) => { e.preventDefault(); tutup(); }} onClick=${(e) => { if (e.target === this.el) tutup(); }} aria-labelledby="lbJudul">
      <form onSubmit=${(e) => this.simpan(e)}>
        <h2 id="lbJudul">${isi.judul}</h2>
        ${isi.kolom.filter((k) => !k.bila || k.bila(s)).map((k) => {
          const id = 'lb-' + k.k, set = (e) => this.setState({ [k.k]: k.jenis === 'uang' ? ribuan(e.target.value) : e.target.value, salah: '' });
          return html`<div key=${k.k}><label for=${id}>${typeof k.l === 'function' ? k.l(s) : k.l}</label>${
            k.jenis === 'pilih' ? html`<select id=${id} value=${s[k.k]} onChange=${set}>${k.isi.map((o) => Array.isArray(o) ? html`<option value=${o[0]}>${o[1]}</option>` : html`<option value=${o}>${o}</option>`)}</select>`
            : k.jenis === 'panjang' ? html`<textarea id=${id} rows="3" value=${s[k.k]} onInput=${set} placeholder=${k.p || ''}></textarea>`
            : html`<input id=${id} type=${k.jenis === 'uang' ? 'text' : k.jenis || 'text'} inputmode=${k.jenis === 'uang' ? 'numeric' : undefined} value=${s[k.k]} onInput=${set} placeholder=${k.p || ''} autocomplete="off" />`
          }</div>`;
        })}
        ${isi.info && isi.info(s) ? html`<p class="info" aria-live="polite">${isi.info(s)}</p>` : null}
        ${s.salah ? html`<p class="salah" role="alert">${s.salah}</p>` : null}
        <div class="aksi">${isi.hapus ? html`<button type="button" class="garis" onClick=${() => { isi.hapus(); tutup(); }}>Hapus</button>` : null}<span class="isi"></span><button type="button" class="garis" onClick=${tutup}>Batal</button><button class="utama">Simpan</button></div>
      </form>
    </dialog>`;
  }
}

// ---------- Form satu baris ----------
// Ketikan yang belum ditambahkan, supaya tidak hilang saat pindah layar atau planner diperbarui.
let DRAF = {};
class Cepat extends Component {
  constructor(p) { super(p); this.state = DRAF[p.id] || { t: '', jam: '' }; }
  componentDidUpdate() { DRAF[this.props.id] = this.state; }
  kirim(e) {
    e.preventDefault();
    const t = this.state.t.trim();
    if (!t) { this.el.focus(); return; }
    this.props.simpan(t, this.state.jam); this.setState({ t: '', jam: '' }); this.el.focus();
  }
  render({ id, label, p, tombol, jam }) {
    return html`<form class="cepat" onSubmit=${(e) => this.kirim(e)}>
      ${jam ? html`<input id=${id + 'Jam'} class="jam" type="time" aria-label="Jam, boleh dikosongkan" value=${this.state.jam} onInput=${(e) => this.setState({ jam: e.target.value })} />` : null}
      <input id=${id} ref=${(el) => { this.el = el; }} aria-label=${label} placeholder=${p} value=${this.state.t} onInput=${(e) => this.setState({ t: e.target.value })} autocomplete="off" />
      <button class="utama">${tombol}</button></form>`;
  }
}

// ---------- Taman di kepala halaman ----------
function Taman({ f, home, sempit, w, mekar }) {
  const mw = sempit ? w : w - 212, HH = home ? (sempit ? 494 : 506) : (sempit ? 268 : 226), D = home ? 1 : 0.5, few = sempit ? 0.7 : 1;
  const gy = home ? HH - (sempit ? 176 : 146) : HH - 6, malam = f === 'malam';
  const bukit = (y, a, k) => `M0 ${y + a * k}C${mw * 0.18} ${y - a} ${mw * 0.34} ${y - a * 0.8} ${mw * 0.5} ${y}S${mw * 0.82} ${y + a} ${mw} ${y - a * k}V${HH + 400}H0z`;
  const at = (x, y, k) => `translate(${x} ${y}) scale(${k || 1})`;
  const s = { pagi: sempit ? [56, gy - 88 * D] : [mw * 0.56, home ? gy - 104 : 120], siang: sempit ? [mw - 62, home ? 172 : 148] : [mw * 0.67, home ? 104 : 70], sore: sempit ? [mw - 58, gy - 92 * D] : [mw - 150, home ? gy - 112 : 110], malam: sempit ? [mw - 66, home ? 178 : 146] : [mw * 0.67, home ? 110 : 78] }[f];
  const surya = at(s[0], s[1], sempit ? (home ? 0.75 : 0.6) : home ? 1 : 0.7);
  return html`<svg class="langit" aria-hidden="true" viewBox=${'0 0 ' + mw + ' ' + HH} preserveAspectRatio="xMinYMin slice">
    ${malam ? html`<g>
      <g fill="#fff">${Array.from({ length: 60 }, (_, i) => ({ x: (i * 211 + 37) % mw, y: (i * 47 + 11) % (gy - 90 * D), r: 1 + (i % 3) * 0.5, o: 0.4 + (i % 4) * 0.15 })).filter((q) => q.y > 156 || (!sempit && q.x > 560)).map((q) => html`<circle cx=${q.x} cy=${q.y} r=${q.r} opacity=${q.o} />`)}</g>
      <g transform=${surya}><circle r="62" fill="#fff" opacity=".07" /><path d="M8 -38a38 38 0 1 0 30 54a32 32 0 1 1 -30 -54z" fill="#FBF3D3" /></g></g>`
    : html`<g>
      <g transform=${surya}><circle r="72" class="surya" opacity=".35" /><circle r="46" class="surya" /></g>
      ${sempit ? null : html`<g transform=${at(mw - (home ? 190 : 290), home ? 92 : 56, home ? 1 : 0.55) + ' rotate(18)'}><g class="layang"><path d="M0 -44L30 0L0 52L-30 0z" fill="#F3B9C0" /><path d="M0 -44L30 0H0z" fill="#F9D9A8" /><path d="M0 52L-30 0H0z" fill="#A9CFD6" /><path d="M0 -44V52M-30 0H30" stroke="#fff" stroke-width="2" /><path d="M0 52C18 74 -16 88 4 112C18 128 4 138 10 150" fill="none" stroke="#E3A0AA" stroke-width="2.500" /><path d="M4 76l-10 -5v11zM4 76l10 -5v11zM2 110l-10 -5v11zM2 110l10 -5v11z" fill="#F9D9A8" /></g></g>`}
      <g fill="#fff" opacity=".75" transform=${sempit ? at(mw * 0.34, home ? 172 : 158, 0.5) : at(mw * (home ? 0.74 : 0.86), home ? 60 : 30, home ? 0.8 : 0.65)}><path d="M0 40c4-20 32-26 44-9 14-19 48-11 48 9 20-1 20 20 6 22H-16c-16-2-10-24 16-22z" /></g></g>`}
    <path d=${bukit(gy - 78 * D * few, 24 * D, 0.6)} style="fill:var(--h1)" /><path d=${bukit(gy - 44 * D * few, 18 * D, -0.5)} style="fill:var(--h2)" />
    ${(sempit ? [0.06, 0.3, 0.93] : [0.05, 0.09, 0.4, 0.71, 0.745, 0.95]).map((x, i) => html`<g transform=${at(mw * x, gy - 34 * D * few + (i % 2) * 5, (0.8 + (i % 3) * 0.18) * (home ? 1 : 0.6))}><path d="M-2 0V-22H2V0z" style="fill:var(--trunk)" /><ellipse cy="-34" rx="15" ry="19" style="fill:var(--tree)" /></g>`)}
    <path d=${bukit(gy - 16 * D, 8 * D, 0.7)} style="fill:var(--h3)" />
    ${malam ? html`<g fill="#FBE9A6">${[0.14, 0.31, 0.47, 0.66, 0.83, 0.94].map((x, i) => { const y = gy - (20 + (i * 37) % 70) * (home ? 1 : 0.7); return html`<g class="kunang" style=${{ animationDelay: -i * 0.7 + 's' }}><circle cx=${mw * x} cy=${y} r="7" opacity=".2" /><circle cx=${mw * x} cy=${y} r="2.500" /></g>`; })}</g>` : null}
  </svg>
  <div class="bunga">${BUNGA.map((b, i) => html`<svg key=${i + (mekar[i] ? 'm' : 'k')} class=${mekar[i] ? 'mekar' : ''} aria-hidden="true" viewBox="0 0 80 150" preserveAspectRatio="xMidYMax meet" dangerouslySetInnerHTML=${{ __html: b[0] + '<g class="kelopak">' + (mekar[i] ? b[1] : b[2]) + '</g>' }}></svg>`)}</div>`;
}

// ---------- Layar masuk ----------
// Keluar otomatis setelah 5 menit tanpa sentuhan, ketikan, atau geseran. Waktunya dicatat di
// perangkat, jadi tetap berlaku walaupun planner ditutup, dan sama untuk semua tab.
const BATAS_DIAM = 5 * 60000, KUNCI_AKTIF = 'planner2027.aktif';
const catatAktif = () => lokal.tulis(KUNCI_AKTIF, Date.now());
const sisaDiam = () => { const t = lokal.baca(KUNCI_AKTIF, null); return t ? BATAS_DIAM - Math.max(0, Date.now() - t) : BATAS_DIAM; };

class Masuk extends Component {
  constructor() { super(); this.state = { cara: 'masuk', nama: '', salah: '', kabar: lokal.baca('planner2027.habis', false) ? 'Anda keluar otomatis karena 5 menit tidak ada aktivitas. Silakan masuk lagi.' : '', sibuk: false }; lokal.tulis('planner2027.habis', null); }
  // Meminta browser menawarkan penyimpanan kata sandi. Planner sendiri tidak pernah menyimpannya.
  // Safari belum punya perintah ini, tetapi menawarkannya sendiri dari isian formulir.
  tawarkanSimpan(id, password) {
    try { if (window.PasswordCredential) navigator.credentials.store(new PasswordCredential({ id, password })).catch(() => {}); } catch (x) { /* tidak didukung */ }
  }
  async kirim(e) {
    e.preventDefault();
    // Dibaca langsung dari isian, karena kata sandi yang diisikan browser tidak selalu dikabarkan ke halaman.
    const { cara, nama } = this.state, isi = (n) => { const x = e.currentTarget.elements[n]; return x ? x.value : ''; }, email = isi('username'), sandi = isi('password');
    if (!email.trim()) return this.setState({ salah: 'Email belum diisi.' });
    if (cara !== 'lupa' && !sandi) return this.setState({ salah: 'Kata sandi belum diisi.' });
    this.setState({ sibuk: true, salah: '', kabar: '' }); catatAktif();
    try {
      if (cara === 'lupa') { await Pintu.lupa(email.trim()); this.setState({ kabar: 'Kalau email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek juga folder spam.', sibuk: false }); }
      else if (cara === 'daftar') { if (nama.trim()) lokal.tulis('planner2027.namaBaru', nama.trim()); await Pintu.daftar(email.trim(), sandi); }
      else await Pintu.masuk(email.trim(), sandi);
      if (cara !== 'lupa') this.tawarkanSimpan(email.trim(), sandi);
    } catch (x) { lokal.tulis('planner2027.namaBaru', null); this.setState({ salah: Pintu.pesan(x), sibuk: false }); }
  }
  render(_, s) {
    const set = (k) => (e) => this.setState({ [k]: e.target.value, salah: '' }), bersih = () => { if (s.salah) this.setState({ salah: '' }); }, ke = (cara) => () => this.setState({ cara, salah: '', kabar: '' });
    return html`<main class="gerbang"><form method="post" onSubmit=${(e) => this.kirim(e)}>
      <h1>Planner 2027</h1>
      <p>${{ masuk: 'Masuk untuk membuka planner Anda.', daftar: 'Buat akun sekali saja, lalu pakai di HP dan laptop.', lupa: 'Tulis email Anda. Kami kirim tautan untuk membuat kata sandi baru.' }[s.cara]}</p>
      ${Pintu.tersambung ? null : html`<p class="salah" role="alert">Planner belum disambungkan ke penyimpanan. Isi config.js mengikuti petunjuk di README.</p>`}
      ${s.cara === 'daftar' ? html`<label for="mNama">Nama panggilan</label><input id="mNama" value=${s.nama} onInput=${set('nama')} autocomplete="nickname" />` : null}
      <label for="mEmail">Email</label><input id="mEmail" name="username" type="email" onInput=${bersih} autocomplete="username" autocapitalize="none" spellcheck=${false} />
      ${s.cara === 'lupa' ? null : html`<label for="mSandi">Kata sandi</label><input id="mSandi" name="password" type="password" onInput=${bersih} autocomplete=${s.cara === 'daftar' ? 'new-password' : 'current-password'} />`}
      ${s.salah ? html`<p class="salah" role="alert">${s.salah}</p>` : null}${s.kabar ? html`<p role="status">${s.kabar}</p>` : null}
      <button class="utama lebar" disabled=${s.sibuk || !Pintu.tersambung}>${s.sibuk ? 'Sebentar…' : { masuk: 'Masuk', daftar: 'Buat akun', lupa: 'Kirim tautan' }[s.cara]}</button>
      <div class="antara">${s.cara === 'masuk' ? html`<button type="button" class="tautan" onClick=${ke('daftar')}>Buat akun baru</button><button type="button" class="tautan" onClick=${ke('lupa')}>Lupa kata sandi</button>` : html`<button type="button" class="tautan" onClick=${ke('masuk')}>Kembali ke Masuk</button>`}</div>
    </form></main>`;
  }
}

// ---------- Sapaan setiap kali planner dibuka ----------
const SAPA = { pagi: 'Selamat pagi. Semoga Allah mudahkan semua urusan hari ini.', siang: 'Selamat siang. Semoga sisa harinya ringan dan berkah.', sore: 'Selamat sore. Pelan-pelan saja, hari ini hampir selesai.', malam: 'Selamat malam. Yuk, tutup hari ini dengan syukur.' };
class Sapaan extends Component {
  componentDidMount() { this.el.focus(); this.jam = setTimeout(this.props.tutup, 6000); }
  componentWillUnmount() { clearTimeout(this.jam); }
  render({ nama, f, ringkas, tutup }) {
    return html`<div class="sapaan" role="dialog" aria-modal="true" aria-labelledby="sapaJudul" onClick=${tutup} onKeyDown=${(e) => { if (e.key === 'Escape') tutup(); }}>
      <div class="bunga">${BUNGA.slice(0, 3).map((b) => html`<svg class="mekar" aria-hidden="true" viewBox="0 0 80 150" dangerouslySetInnerHTML=${{ __html: b[0] + '<g class="kelopak">' + b[1] + '</g>' }}></svg>`)}</div>
      <h1 id="sapaJudul">Assalamu'alaikum${nama ? ', ' + nama : ''}</h1><p>${SAPA[f]}</p><p class="ringkas">${ringkas}</p>
      <button class="utama" ref=${(el) => { this.el = el; }} onClick=${tutup}>Buka planner</button></div>`;
  }
}

class App extends Component {
  constructor() {
    super();
    const h = this.dariHash();
    this.state = { ...h, w: window.innerWidth, kini: new Date(), pilih: kunci(new Date()), bulan: null, mundur: 0, suasana: lokal.baca('planner2027.suasana', 'otomatis'), qi: 0, terjemah: lokal.baca('planner2027.terjemah', true), huruf: lokal.baca('planner2027.huruf', 30), juz: {}, juzGalat: 0, lembar: null, kabar: null, target: null, jurnalN: 8, pasang: 'unavailable', akses: Pintu.pakaiLogin ? (Pintu.tersambung ? 'cek' : 'masuk') : 'buka', sapa: true, email: '' };
    this.app = {};
  }
  dariHash() {
    const [l, p] = location.hash.slice(1).split('-');
    const layar = NAV.some((n) => n[0] === l) || l === 'baca' || l === 'akun' || (l === 'wirid' && WIRID.some((x) => x[0] === p)) ? l : 'home';
    return layar === 'wirid' ? { layar, wirid: p } : layar === 'baca' ? { layar, hal: Math.max(1, Math.min(604, +p || 1)) } : { layar };
  }
  componentDidMount() {
    Simpan.dengar(() => this.forceUpdate());
    if (!Pintu.pakaiLogin) Simpan.mulai(Pintu.gudang);
    else if (Pintu.tersambung) Pintu.pantau((u) => {
      if (!u) { this.usai = this.pernah; if (this.pernah) location.reload(); else this.setState({ akses: 'masuk' }); return; }
      if (this.pernah) return;
      if (sisaDiam() <= 0) { this.habis(); return; }
      this.jagaDiam();
      this.pernah = true; this.setState({ akses: 'buka', email: u.email || '' });
      Simpan.mulai(Pintu.gudang).then(() => {
        const n = lokal.baca('planner2027.namaBaru', null);
        if (n) { Simpan.ubah('atur', 'umum', { nama: n }); lokal.tulis('planner2027.namaBaru', null); }
      });
    });
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.ajak = e; this.setState({ pasang: 'web' }); });
    addEventListener('appinstalled', () => this.setState({ pasang: 'installed' }));
    addEventListener('hashchange', () => { this.setState(this.dariHash(), () => { if (this.state.layar === 'baca') this.muat(this.juzDari(this.state.hal)); if (this.state.layar === 'wirid') this.muatDzikir(); }); scrollTo(0, 0); });
    addEventListener('resize', () => this.setState({ w: window.innerWidth }));
    // Ganti hari dan suasana saat halaman dibiarkan terbuka.
    setInterval(() => { const n = new Date(), lama = kunci(this.state.kini); this.setState((s) => ({ kini: n, pilih: s.pilih === lama ? kunci(n) : s.pilih })); }, 30000);
    if (this.state.layar === 'baca') this.muat(this.juzDari(this.state.hal)); if (this.state.layar === 'wirid') this.muatDzikir();
    this.desktop();
  }
  async desktop() {
    const d = window.claude && window.claude.use ? await window.claude.use('desktop') : null;
    if (!d) return;
    this.dsk = d;
    if (d.app && d.app.dock) d.app.dock.setIcon(gambarIkon()).catch(() => {});
    if (d.install) this.setState({ pasang: await d.install.state().catch(() => 'unavailable') });
  }
  pergi(l) { location.hash = l; }
  juzDari(p) { let j = 30; while (j > 1 && JP[j - 1] > p) j--; return j; }
  async muat(j) {
    if (this.state.juz[j]) return;
    this.setState({ juzGalat: 0 });
    try {
      const x = await fetch('juz/juz-' + j + '.json');
      if (!x.ok) throw new Error('gagal');
      const d = await x.json();
      this.setState((s) => ({ juz: { ...s.juz, [j]: d } }));
    } catch (e) { this.setState({ juzGalat: j }); }
  }
  async muatDzikir() {
    if (this.state.dz) return;
    this.setState({ dzGalat: false });
    try { const x = await fetch('dzikir.json'); if (!x.ok) throw new Error('gagal'); const dz = await x.json(); this.setState({ dz }); } catch (e) { this.setState({ dzGalat: true }); }
  }
  kabari(t, urung) { clearTimeout(this.tk); this.setState({ kabar: { t, urung } }); this.tk = setTimeout(() => this.setState({ kabar: null }), 7000); }
  hapus(k, id, nama) {
    const lama = this.D[k][id];
    Simpan.hapus(k, id);
    this.kabari('“' + nama + '” dihapus.', () => { Simpan.pulihkan(k, id, lama); this.setState({ kabar: null }); });
  }
  buka(isi) { this.setState({ lembar: { ...isi, id: Date.now() } }); }
  hari(k) { return this.D.hari[k] || {}; }

  // ---------- Perubahan ----------
  shalat(k, i) { Simpan.ubah('hari', k, { shalat: { ['s' + i]: !(this.hari(k).shalat || {})['s' + i] } }); }
  halaman(n) {
    if (!Simpan.siap()) return;
    const A = this.A, baru = Math.max(0, Math.min(604, n)), d = baru - A.halaman, k = kunci(this.state.kini);
    if (!d) return;
    Simpan.ubah('atur', 'umum', { halaman: baru });
    Simpan.ubah('hari', k, { baca: Math.max(0, (this.hari(k).baca || 0) + d) });
  }
  lbrTugas(id) {
    const t = this.D.tugas[id];
    this.buka({ judul: 'Ubah tugas', nilai: { t: t.t, tgl: t.tgl, jam: t.jam || '' }, kolom: [{ k: 't', l: 'Tugas' }, { k: 'tgl', l: 'Tanggal', jenis: 'date' }, { k: 'jam', l: 'Jam, boleh dikosongkan', jenis: 'time' }],
      simpan: (v) => { if (!v.t.trim()) return 'Tugas belum diisi.'; if (!v.tgl) return 'Tanggal belum dipilih.'; Simpan.ubah('tugas', id, { t: v.t.trim(), tgl: v.tgl, jam: v.jam }); }, hapus: () => this.hapus('tugas', id, t.t) });
  }
  lbrTeks(k, id, judul, label) {
    const t = this.D[k][id];
    this.buka({ judul, nilai: { t: t.t }, kolom: [{ k: 't', l: label }], simpan: (v) => { if (!v.t.trim()) return label + ' belum diisi.'; Simpan.ubah(k, id, { t: v.t.trim() }); }, hapus: () => this.hapus(k, id, t.t) });
  }
  lbrTarget(id) {
    const g = id ? this.D.target[id] : { t: '', bidang: 'Ibadah', a: 0, b: 11, alasan: '', langkah: [] }, bln = BLN.map((b, i) => [String(i), b]);
    this.buka({ judul: id ? 'Ubah target' : 'Target baru', nilai: { t: g.t, bidang: g.bidang, a: String(g.a), b: String(g.b), alasan: g.alasan },
      kolom: [{ k: 't', l: 'Apa yang ingin saya capai?', p: 'Contoh: hafal Juz 30' }, { k: 'bidang', l: 'Bidang', jenis: 'pilih', isi: BIDANG }, { k: 'a', l: 'Mulai', jenis: 'pilih', isi: bln }, { k: 'b', l: 'Selesai', jenis: 'pilih', isi: bln }, { k: 'alasan', l: 'Mengapa ini penting bagi saya?', jenis: 'panjang', p: 'Boleh dikosongkan' }],
      simpan: (v) => {
        if (!v.t.trim()) return 'Targetnya belum diisi.';
        if (+v.b < +v.a) return 'Bulan selesai harus sama dengan atau setelah bulan mulai.';
        const x = { t: v.t.trim(), bidang: v.bidang, a: +v.a, b: +v.b, alasan: v.alasan.trim() };
        if (id) Simpan.ubah('target', id, x); else this.setState({ target: Simpan.tambah('target', { ...x, langkah: [], buat: Date.now() }) });
      }, hapus: id ? () => this.hapus('target', id, g.t) : null });
  }
  langkah(id, f) { Simpan.ubah('target', id, { langkah: f((this.D.target[id].langkah || []).map((x) => ({ ...x }))) }); }
  lbrLangkah(id, i) {
    const x = this.D.target[id].langkah[i];
    this.buka({ judul: 'Ubah langkah', nilai: { t: x.t }, kolom: [{ k: 't', l: 'Langkah' }], simpan: (v) => { if (!v.t.trim()) return 'Langkah belum diisi.'; this.langkah(id, (l) => { if (l[i]) l[i].t = v.t.trim(); return l; }); },
      hapus: () => { const lama = this.D.target[id].langkah; this.langkah(id, (l) => l.filter((_, k) => k !== i)); this.kabari('Langkah dihapus.', () => { Simpan.ubah('target', id, { langkah: lama }); this.setState({ kabar: null }); }); } });
  }
  lbrUang(jenis, id) {
    const u = id ? this.D.uang[id] : {};
    const J = (x) => (v) => v.jenis === x, pinjaman = (v) => v.jenis === 'utang' || v.jenis === 'piutang';
    this.buka({ judul: id ? 'Ubah catatan' : 'Catatan keuangan baru', nilai: { jenis, n: u.n || '', jumlah: ribuan(u.jumlah), bulan: ribuan(u.bulan), bayar: ribuan(u.bayar), tuju: ribuan(u.tuju), tgl: id ? u.tgl || '' : jenis === 'piutang' ? kunci(new Date()) : '', akhir: u.akhir || '', ket: u.ket || '' },
      kolom: [...(id ? [] : [{ k: 'jenis', l: 'Jenis', jenis: 'pilih', isi: [['utang', 'Utang'], ['piutang', 'Piutang (uang saya yang dipinjam orang)'], ['tabungan', 'Tabungan'], ['aset', 'Aset']] }]),
        { k: 'n', l: (v) => v.jenis === 'piutang' ? 'Siapa yang meminjam?' : 'Nama', p: jenis === 'piutang' ? 'Nama peminjam' : 'Contoh: Dana darurat' },
        { k: 'jumlah', l: (v) => ({ utang: 'Jumlah utang seluruhnya (Rp)', piutang: 'Jumlah yang dipinjam (Rp)', tabungan: 'Saldo sekarang (Rp)', aset: 'Perkiraan nilai (Rp)' }[v.jenis]), jenis: 'uang' },
        { k: 'bayar', l: 'Sudah dibayar sebelum dicatat di sini (Rp)', jenis: 'uang', p: '0', bila: J('utang') }, { k: 'bulan', l: 'Cicilan per bulan (Rp), boleh dikosongkan', jenis: 'uang', p: 'Kosongkan kalau nominalnya bebas', bila: J('utang') },
        { k: 'bayar', l: 'Sudah dikembalikan sebelum dicatat di sini (Rp)', jenis: 'uang', p: '0', bila: J('piutang') },
        { k: 'tgl', l: 'Tanggal peminjaman', jenis: 'date', bila: pinjaman }, { k: 'akhir', l: 'Berakhir tanggal, boleh dikosongkan', jenis: 'date', bila: pinjaman }, { k: 'ket', l: 'Catatan, boleh dikosongkan', p: 'Contoh: untuk biaya sekolah', bila: pinjaman },
        { k: 'tuju', l: 'Target tabungan (Rp), boleh dikosongkan', jenis: 'uang', bila: J('tabungan') }],
      simpan: (v) => {
        if (!v.n.trim()) return v.jenis === 'piutang' ? 'Nama peminjam belum diisi.' : 'Nama belum diisi.';
        const x = { jenis: v.jenis, n: v.n.trim(), jumlah: angka(v.jumlah) };
        if (v.jenis !== 'tabungan' && !x.jumlah) return 'Jumlahnya belum diisi.';
        if (pinjaman(v)) {
          x.bayar = angka(v.bayar); x.tgl = v.tgl; x.akhir = v.akhir; x.ket = v.ket.trim();
          if (v.jenis === 'utang') x.bulan = angka(v.bulan);
          const masuk = dibayar({ ...x, cicil: id ? this.D.uang[id].cicil : {} });
          if (masuk > x.jumlah) return 'Yang sudah dibayar, ' + rupiah(masuk) + ', lebih besar dari jumlah pinjamannya.';
          if (x.tgl && x.akhir && x.akhir < x.tgl) return 'Tanggal berakhir harus setelah tanggal peminjaman.';
        }
        if (v.jenis === 'tabungan') x.tuju = angka(v.tuju);
        if (id) Simpan.ubah('uang', id, x); else Simpan.tambah('uang', { ...x, buat: Date.now() });
      }, hapus: id ? () => this.hapus('uang', id, u.n) : null });
  }
  lbrTabung(id) {
    const u = this.D.uang[id];
    this.buka({ judul: 'Isi atau ambil ' + u.n, nilai: { arah: 'isi', v: '' },
      kolom: [{ k: 'arah', l: 'Jenis', jenis: 'pilih', isi: [['isi', 'Menabung'], ['ambil', 'Mengambil']] }, { k: 'v', l: 'Jumlah (Rp)', jenis: 'uang' }],
      simpan: (v) => {
        const n = angka(v.v), kini = this.D.uang[id];
        if (!n) return 'Jumlahnya belum diisi.';
        if (v.arah === 'ambil' && n > kini.jumlah) return 'Lebih besar dari saldo, ' + rupiah(kini.jumlah) + '.';
        Simpan.ubah('uang', id, { jumlah: kini.jumlah + (v.arah === 'ambil' ? -n : n) });
      } });
  }
  // Mencatat atau mengubah (cid) satu pembayaran utang, pengembalian piutang, atau pinjaman tambahan.
  lbrCicil(id, cid) {
    const u = this.D.uang[id], utang = u.jenis === 'utang', c = cid ? u.cicil[cid] : null, sisa = u.jumlah - dibayar(u);
    const pinjam = (v) => !utang && v.arah === 'tambah', urung = (x) => () => { Simpan.ubah('uang', id, x); this.setState({ kabar: null }); };
    // Yang sudah dibayar sampai tanggal itu, tanpa pembayaran yang sedang diisi.
    const terdahulu = (k, tgl) => cicilan(k).filter(([i, x]) => !(i === cid || x.pinjam || x.tgl > tgl || (c && x.tgl === tgl && x.buat > c.buat)));
    const ke = (k, tgl, n) => { const L = terdahulu(k, tgl); return cicilanKe(k, L.reduce((t, [, x]) => t + x.v, k.bayar || 0), n, L.length + 1); };
    this.buka({ judul: (c ? 'Ubah catatan ' : utang ? 'Bayar ' : 'Pinjaman ') + u.n,
      nilai: { arah: c ? (c.pinjam ? 'tambah' : 'kembali') : sisa ? 'kembali' : 'tambah', v: ribuan(c ? c.v : utang ? (u.bulan ? Math.min(sisa, u.bulan) : '') : sisa || ''), tgl: c ? c.tgl : kunci(new Date()) },
      kolom: [...(utang || c ? [] : [{ k: 'arah', l: 'Jenis', jenis: 'pilih', isi: [['kembali', 'Mengembalikan uang saya'], ['tambah', 'Meminjam lagi']] }]),
        { k: 'v', l: 'Jumlah (Rp)', jenis: 'uang' }, { k: 'tgl', l: (v) => pinjam(v) ? 'Tanggal peminjaman' : 'Tanggal pembayaran', jenis: 'date' }],
      info: (v) => utang && angka(v.v) && v.tgl ? ke(u, v.tgl, angka(v.v)) : '',
      simpan: (v) => {
        const n = angka(v.v), kini = this.D.uang[id], lama = c ? c.v : 0;
        if (!n) return 'Jumlahnya belum diisi.';
        if (!v.tgl) return 'Tanggalnya belum dipilih.';
        const total = dibayar(kini), i = cid || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        const isi = { v: n, tgl: v.tgl, buat: c ? c.buat : Date.now(), hapus: false };
        if (pinjam(v)) {
          const j = kini.jumlah - lama + n;
          if (total > j) return 'Terlalu kecil, karena yang sudah dikembalikan ' + rupiah(total) + '.';
          Simpan.ubah('uang', id, { jumlah: j, cicil: { [i]: { ...isi, pinjam: true } } });
          if (!c) this.kabari('Pinjaman ' + rupiah(n) + ' dicatat.', urung({ jumlah: kini.jumlah, cicil: { [i]: { hapus: true } } }));
          return;
        }
        const batas = kini.jumlah - total + lama;
        if (n > batas) return 'Lebih besar dari sisa ' + (utang ? 'utang' : 'pinjaman') + ', ' + rupiah(batas) + '.';
        Simpan.ubah('uang', id, { cicil: { [i]: isi } });
        if (!c) this.kabari((utang ? ke(kini, v.tgl, n) + ', ' : 'Pengembalian ') + rupiah(n) + ' dicatat.', urung({ cicil: { [i]: { hapus: true } } }));
      },
      hapus: c ? () => {
        const kini = this.D.uang[id], j = kini.jumlah - c.v;
        if (c.pinjam && dibayar(kini) > j) return this.kabari('Belum bisa dihapus, karena pinjaman ini sudah dikembalikan sebagian.');
        Simpan.ubah('uang', id, { ...(c.pinjam ? { jumlah: j } : {}), cicil: { [cid]: { hapus: true } } });
        this.kabari('Catatan ' + rupiah(c.v) + ' dihapus.', urung({ ...(c.pinjam ? { jumlah: kini.jumlah } : {}), cicil: { [cid]: { hapus: false } } }));
      } : null });
  }
  // Riwayat pembayaran di kartu: terbaru di atas, yang lama dilipat.
  riwayat(id, u) {
    let masuk = u.bayar || 0, urut = 0;
    const L = cicilan(u).map(([i, c]) => {
      const t = c.pinjam ? 'Meminjam lagi' : u.jenis === 'utang' ? cicilanKe(u, masuk, c.v, ++urut) : 'Dikembalikan';
      if (!c.pinjam) masuk += c.v;
      return html`<div class="cicil" key=${i}><div><strong>${t}</strong><span>${tglPendek(c.tgl)}</span></div><b>${rupiah(c.v)}</b><button class="pensil" disabled=${!Simpan.siap()} onClick=${() => this.lbrCicil(id, i)} aria-label=${'Ubah ' + t + ', ' + tglPendek(c.tgl)}><${Ikon} d=${I.ubah} u=${16} /></button></div>`;
    }).reverse();
    const awal = u.bayar ? html`<div class="cicil"><div><strong>${u.jenis === 'utang' ? 'Dibayar' : 'Dikembalikan'} sebelumnya</strong><span>Tanpa tanggal</span></div><b>${rupiah(u.bayar)}</b><span class="kosongP"></span></div>` : null;
    if (awal) L.push(awal);
    return L.length ? html`<div class="riwayat"><h3>Riwayat pembayaran</h3>${L.slice(0, 3)}${L.length > 3 ? html`<details><summary>Lihat ${L.length - 3} catatan sebelumnya</summary>${L.slice(3)}</details>` : null}</div>` : null;
  }
  masaPinjam(u) { return html`${u.tgl ? html`<div class="data"><span>Tanggal pinjam</span><strong>${tglPendek(u.tgl)}</strong></div>` : null}${u.akhir ? html`<div class="data"><span>Berakhir</span><strong>${tglPendek(u.akhir)}</strong></div>` : null}`; }

  // ---------- Bagian yang dipakai ulang ----------
  tugasPada(k) { return Object.entries(this.D.tugas).filter(([, t]) => t.tgl === k).sort(([, a], [, b]) => (a.jam || '99') < (b.jam || '99') ? -1 : (a.jam || '99') > (b.jam || '99') ? 1 : a.buat - b.buat); }
  capaiPada(k) { return Object.entries(this.D.capai).filter(([, t]) => t.tgl === k).sort(([, a], [, b]) => a.buat - b.buat); }
  barisTugas(k) { return this.tugasPada(k).map(([id, t]) => html`<${Baris} key=${id} t=${t.t} d=${t.d} ket=${(t.jam || '').replace(':', '.')} klik=${() => Simpan.ubah('tugas', id, { d: !t.d })} ubah=${() => this.lbrTugas(id)} />`); }
  tambahTugas(k) { return (t, jam) => Simpan.tambah('tugas', { t, jam: jam || '', tgl: k, d: false, buat: Date.now() }); }
  jurnal(k, f, v) { Simpan.ubah('hari', k, { jurnal: { [f]: v } }); }
  pilihSuasana() { return html`<div class="pilihan" role="group" aria-label="Suasana tampilan">${SUASANA.map((m) => html`<button class="kecil" aria-pressed=${this.state.suasana === m} onClick=${() => { lokal.tulis('planner2027.suasana', m); this.setState({ suasana: m }); }}>${besar(m)}</button>`)}</div>`; }
  hutang(u) { const sisa = Math.max(0, u.jumlah - dibayar(u)), n = u.bulan ? Math.ceil(sisa / u.bulan) : 0; return { sisa, n, semua: u.bulan ? Math.ceil(u.jumlah / u.bulan) : 0 }; }
  uang(j) { return Object.entries(this.D.uang).filter(([, u]) => u.jenis === j).sort(([, a], [, b]) => a.buat - b.buat); }

  statusSimpan() {
    const n = Simpan.menunggu(), s = Simpan.status();
    if (Simpan.galat()) return ['Perlu dicek', Simpan.galat()];
    if (s === 'memuat') return ['Membuka catatan…', 'Mengambil data terbaru'];
    if (s === 'tidakada') return ['Belum tersambung', 'Tersimpan di perangkat ini saja'];
    if (s === 'terputus' || navigator.onLine === false) return ['Tanpa koneksi', n ? n + ' catatan menunggu dikirim' : 'Menunggu tersambung'];
    return n ? ['Menyimpan…', n + ' catatan'] : ['Tersimpan online', 'Sama di HP dan laptop'];
  }

  ringkas(hk) {
    const T = this.tugasPada(hk), sisa = T.filter(([, t]) => !t.d).length, A = this.A;
    return (T.length ? (sisa ? sisa + ' tugas menunggu hari ini. ' : 'Semua tugas hari ini sudah selesai. ') : 'Belum ada tugas untuk hari ini. ') + (A.halaman && A.halaman < 604 ? "Bacaan Al-Qur'an lanjut di halaman " + (A.halaman + 1) + '.' : '');
  }
  jagaDiam() {
    catatAktif(); let tulis = Date.now();
    const cek = () => { const sisa = sisaDiam(); if (sisa <= 0) this.habis(); else { const d = sisa <= 60000 ? Math.ceil(sisa / 1000) : 0; if (d !== this.state.diam) this.setState({ diam: d }); } return sisa > 0; };
    // Diperiksa dulu, supaya sentuhan pertama setelah lama ditinggal tidak memperpanjang waktunya.
    const gerak = () => { if (this.usai || !cek()) return; if (this.state.diam || Date.now() - tulis > 3000) { catatAktif(); tulis = Date.now(); if (this.state.diam) this.setState({ diam: 0 }); } };
    ['pointerdown', 'pointermove', 'keydown', 'input', 'wheel', 'touchmove', 'scroll'].forEach((e) => addEventListener(e, gerak, { capture: true, passive: true }));
    setInterval(() => { if (!this.usai) cek(); }, 1000);
    ['visibilitychange', 'pageshow', 'focus'].forEach((e) => addEventListener(e, () => { if (!this.usai && !document.hidden) cek(); }, true));
  }
  // Catatan yang belum terkirim tetap di perangkat dan dikirim setelah akun yang sama masuk lagi.
  habis() {
    if (this.usai) return;
    this.usai = true; lokal.tulis('planner2027.habis', true); this.setState({ akses: 'cek', lembar: null, sapa: false, diam: 0 });
    Pintu.keluar().catch(() => location.reload());
  }
  async keluar() {
    if (Simpan.menunggu()) { this.kabari('Masih ada catatan yang belum terkirim. Sambungkan internet dulu, lalu keluar.'); return; }
    await Pintu.keluar();
  }

  // ---------- Layar ----------
  home() {
    const hk = kunci(this.state.kini), H = this.hari(hk), A = this.A, siap = Simpan.siap(), q = KUTIPAN[(nomorHari(this.state.kini) + this.state.qi) % KUTIPAN.length];
    const T = this.barisTugas(hk), U = this.uang('utang').map(([id, u]) => [id, u, this.hutang(u)]), aktif = U.filter((x) => x[2].sisa);
    return html`<section class="pita dua tengah">
      <div lang="ar" dir="rtl" class="arab">${q.ar}</div>
      <div><p class="arti">${q.id}</p><div class="antara"><strong class="sumber">${q.src}</strong><button class="garis" onClick=${() => this.setState((s) => ({ qi: s.qi + 1 }))}>Kutipan lain</button></div></div>
    </section>
    <section class="ruang dua">
      <div><div class="antara"><h2>Tugas hari ini</h2><button class="garis" onClick=${() => { this.setState({ pilih: hk, bulan: null }); this.pergi('tugas'); }}>Buka kalender</button></div>
        ${T.length ? T : html`<${Kosong}>Belum ada tugas untuk hari ini. Tulis yang pertama di bawah.<//>`}
        <${Cepat} id="hTugas" jam label="Tugas baru" p="Tugas baru" tombol="Tambah" simpan=${this.tambahTugas(hk)} /></div>
      <div><div class="antara"><h2>Al-Qur'an</h2><button class="garis" onClick=${() => this.pergi('ibadah')}>Lihat 30 juz</button></div>
        <div class="besar"><span>${H.baca || 0}/${A.target}</span> halaman hari ini</div>
        <${Jalur} v=${persen(H.baca || 0, A.target)} />
        <div class="deret"><button class="utama" onClick=${() => this.lanjut()}>Lanjut baca</button><button class="garis" disabled=${!siap || A.halaman >= 604} onClick=${() => this.halaman(A.halaman + 1)}>+1 halaman</button><button class="garis" disabled=${!siap || !A.halaman} onClick=${() => this.halaman(A.halaman - 1)} aria-label="Kurangi satu halaman">−1</button></div></div>
      <div><div class="antara"><h2>Jurnal hari ini</h2><button class="garis" onClick=${() => { this.setState({ pilih: hk }); this.pergi('jurnal'); }}>Tulis lengkap</button></div>
        <label for="hSyukur">Apa yang paling saya syukuri hari ini?</label>
        <textarea id="hSyukur" rows="3" value=${(H.jurnal || {}).syukur || ''} onInput=${(e) => this.jurnal(hk, 'syukur', e.target.value)} placeholder="Satu kalimat saja sudah cukup"></textarea></div>
      <div><div class="antara"><h2>Utang yang tersisa</h2><button class="garis" onClick=${() => this.pergi('uang')}>Buka keuangan</button></div>
        ${U.length ? html`<div class="jumlah">${rupiah(U.reduce((n, x) => n + x[2].sisa, 0))}</div>${aktif.length ? aktif.map(([id, u, h]) => html`<div class="data" key=${id}><span>${u.n}</span><strong>${u.bulan ? h.n + ' bulan lagi' : rupiah(h.sisa)}</strong></div>`) : html`<p>Semua utang sudah lunas, alhamdulillah.</p>`}` : html`<${Kosong}>Belum ada utang yang dicatat.<//>`}</div>
    </section>`;
  }

  tugas() {
    const { pilih, kini } = this.state, P = dariKunci(pilih), hk = kunci(kini), B = this.state.bulan || new Date(P.getFullYear(), P.getMonth(), 1), g = this.A.geserHijriah;
    const y = B.getFullYear(), m = B.getMonth(), nd = new Date(y, m + 1, 0).getDate(), kosong = (B.getDay() + 6) % 7;
    const a = hij(B, g), z = hij(new Date(y, m, nd), g), mh = a.month === z.month ? HIJ[a.month - 1] + ' ' + a.year + ' H' : HIJ[a.month - 1] + (a.year === z.year ? '' : ' ' + a.year) + ' – ' + HIJ[z.month - 1] + ' ' + z.year + ' H';
    const punya = new Set([...Object.values(this.D.tugas), ...Object.values(this.D.capai)].map((t) => t.tgl));
    const T = this.tugasPada(pilih), C = this.capaiPada(pilih), pindah = (n) => this.setState({ bulan: new Date(y, m + n, 1) });
    return html`<section class="ruang dua atas">
      <div><div class="antara"><h2>${BLN[m]} ${y}</h2><div class="deret rapat">${kunci(B).slice(0, 7) !== hk.slice(0, 7) || pilih !== hk ? html`<button class="garis" onClick=${() => this.setState({ pilih: hk, bulan: null })}>Hari ini</button>` : null}<button class="garis panah" onClick=${() => pindah(-1)} aria-label="Bulan sebelumnya">‹</button><button class="garis panah" onClick=${() => pindah(1)} aria-label="Bulan berikutnya">›</button></div></div>
        <div class="sub">${mh}</div>
        <div class="kalender">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => html`<div class="nama">${d}</div>`)}${Array.from({ length: kosong }, (_, i) => html`<span key=${'k' + i}></span>`)}
          ${Array.from({ length: nd }, (_, i) => { const D = new Date(y, m, i + 1), k = kunci(D); return html`<button key=${k} class=${'tgl' + (k === hk ? ' kini' : '')} aria-pressed=${k === pilih} aria-label=${masehi(D) + ', ' + hijriah(D, g) + (punya.has(k) ? ', ada catatan' : '')} onClick=${() => this.setState({ pilih: k, bulan: B })}>${i + 1}<small>${hij(D, g).day}</small><i class=${punya.has(k) ? 'ada' : ''}></i></button>`; })}</div>
        <p class="catat">Angka kecil adalah tanggal hijriah. Titik menandai hari yang punya tugas atau pencapaian.</p></div>
      <div><h2>${masehi(P)}</h2><div class="sub">${hijriah(P, g)}${T.length ? ' · ' + T.filter(([, t]) => t.d).length + ' dari ' + T.length + ' tugas selesai' : ''}</div>
        ${T.length ? this.barisTugas(pilih) : html`<${Kosong}>Belum ada tugas. Tambahkan yang pertama di bawah.<//>`}
        <${Cepat} id="tTugas" jam label="Tugas baru" p="Tugas baru" tombol="Tambah" simpan=${this.tambahTugas(pilih)} />
        <div class="panel"><h2>${pilih === hk ? 'Pencapaian hari ini' : 'Pencapaian'}</h2>
          ${C.map(([id, c]) => html`<div class="capai" key=${id}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d=${I.bintang} /></svg><span>${c.t}</span><button class="pensil" onClick=${() => this.lbrTeks('capai', id, 'Ubah pencapaian', 'Pencapaian')} aria-label=${'Ubah ' + c.t}><${Ikon} d=${I.ubah} u=${18} /></button></div>`)}
          <${Cepat} id="tCapai" label="Pencapaian baru" p="Apa yang berhasil saya capai?" tombol="Catat" simpan=${(t) => Simpan.tambah('capai', { t, tgl: pilih, buat: Date.now() })} /></div></div>
    </section>`;
  }

  lanjut() { this.pergi('baca-' + Math.min(604, this.A.halaman + 1)); }
  ibadah() {
    const { kini, mundur, w } = this.state, A = this.A, hk = kunci(kini), H = this.hari(hk), siap = Simpan.siap(), akhir = geser(kini, -7 * mundur), hr = Array.from({ length: 7 }, (_, i) => geser(akhir, i - 6)), jm = this.jam;
    const S = Object.entries(this.D.sunnah).sort(([, a], [, b]) => a.buat - b.buat), sudah = new Set(S.map(([, s]) => s.t));
    const kh = geser(kini, Math.ceil((604 - A.halaman) / A.target)), tambahS = (t) => Simpan.tambah('sunnah', { t, buat: Date.now() });
    return html`<section class="ruang dua atas">
      <div><div class="antara"><h2>Shalat 5 waktu</h2><div class="deret rapat"><button class="garis panah" onClick=${() => this.setState({ mundur: mundur + 1 })} aria-label="7 hari sebelumnya">‹</button><button class="garis panah" disabled=${!mundur} onClick=${() => this.setState({ mundur: mundur - 1 })} aria-label="7 hari berikutnya">›</button></div></div>
        <div class="sub">${mundur ? hr[0].getDate() + ' ' + BLN[hr[0].getMonth()] + ' – ' + hr[6].getDate() + ' ' + BLN[hr[6].getMonth()] : '7 hari terakhir'}</div>
        <div class="petak"><span></span>${hr.map((d) => html`<div class=${'nama' + (kunci(d) === hk ? ' kini' : '')}>${HARI[d.getDay()].slice(0, 3)}<br />${d.getDate()}</div>`)}
          ${SHALAT.map((n, i) => html`<div class="waktu" key=${n}>${n}<small>${jam(jm[i])}</small></div>${hr.map((d) => { const k = kunci(d), on = !!(this.hari(k).shalat || {})['s' + i]; return html`<button key=${n + k} class="cekKotak" aria-pressed=${on} aria-label=${n + ', ' + masehi(d)} onClick=${() => this.shalat(k, i)}>${CENTANG}</button>`; })}`)}</div>
        <p class="catat">Jam untuk ${A.kota}, hasil perhitungan, jadi bisa berbeda 1–3 menit dari jadwal setempat. <button class="tautan" onClick=${() => this.pergi('akun')}>Ganti kota</button></p></div>
      <div><h2>Amalan sunnah hari ini</h2>
        ${S.length ? html`<div class="daftar">${S.map(([id, s]) => { const on = !!(H.sunnah || {})[id]; return html`<${Baris} key=${id} t=${s.t} d=${on} klik=${() => Simpan.ubah('hari', hk, { sunnah: { [id]: !on } })} ubah=${() => this.lbrTeks('sunnah', id, 'Ubah amalan', 'Amalan')} />`; })}</div>` : html`<${Kosong}>Pilih amalan yang ingin dijaga setiap hari, atau tulis sendiri.<//>`}
        ${S.length < 3 ? html`<div class="pilihan">${SARAN.filter((s) => !sudah.has(s)).map((s) => html`<button class="kecil" onClick=${() => tambahS(s)}>+ ${s}</button>`)}</div>` : null}
        <${Cepat} id="iSunnah" label="Amalan baru" p="Amalan lain" tombol="Tambah" simpan=${tambahS} /></div>
    </section>
    <section class="ruang tanpa"><h2>Dzikir dan ratib</h2><div class="wirid">${WIRID.map(([k, n, ket]) => { const on = !!(H.wirid || {})[k]; return html`<button key=${k} class=${on ? 'penuh' : ''} onClick=${() => this.pergi('wirid-' + k)}><b>${n}</b>${ket}<span>${on ? 'Sudah dibaca hari ini' : 'Buka bacaan'}</span></button>`; })}</div></section>
    <section class="pita">
      <div class="dua bawah"><div><h2>Target baca Al-Qur'an</h2>
          <div class="besar"><span>${A.halaman}</span> dari 604 halaman</div><${Jalur} v=${persen(A.halaman, 604)} />
          <div>${A.halaman >= 604 ? html`Alhamdulillah, sudah khatam${A.khatam ? ' yang ke-' + (A.khatam + 1) : ''}.` : html`Dengan ${A.target} halaman per hari, khatam sekitar <strong>${kh.getDate()} ${BLN[kh.getMonth()]} ${kh.getFullYear()}</strong>.`}${A.khatam ? ' Khatam sebelumnya: ' + A.khatam + ' kali.' : ''}</div></div>
        <div class="deret ujung"><div><label for="iTarget">Target halaman per hari</label><select id="iTarget" value=${String(A.target)} onChange=${(e) => Simpan.ubah('atur', 'umum', { target: +e.target.value })}>${[1, 2, 4, 5, 10, 20, 40].map((n) => html`<option value=${String(n)}>${n} halaman${n === 20 ? ' (1 juz)' : n === 40 ? ' (2 juz)' : ''}</option>`)}</select></div>
          ${A.halaman >= 604 ? html`<button class="utama" disabled=${!siap} onClick=${() => { Simpan.ubah('atur', 'umum', { halaman: 0, khatam: (A.khatam || 0) + 1 }); this.kabari('Bacaan dimulai lagi dari awal.', () => { Simpan.ubah('atur', 'umum', { halaman: 604, khatam: A.khatam || 0 }); this.setState({ kabar: null }); }); }}>Mulai khatam berikutnya</button>` : html`<button class="utama" onClick=${() => this.lanjut()}>Lanjut baca, halaman ${A.halaman + 1}</button>`}
          <button class="garis" disabled=${!siap} onClick=${() => this.buka({ judul: 'Halaman terakhir dibaca', nilai: { h: String(A.halaman) }, kolom: [{ k: 'h', l: 'Nomor halaman mushaf, 0 sampai 604', jenis: 'number' }], simpan: (v) => { const n = Number(v.h); if (v.h === '' || !Number.isInteger(n) || n < 0 || n > 604) return 'Isi angka 0 sampai 604.'; Simpan.ubah('atur', 'umum', { halaman: n }); } })}>Atur halaman</button></div></div>
      <h2 class="jarak">Baca 30 juz</h2><p class="sub gelap">Ketuk satu juz untuk membacanya, lengkap dengan terjemahan.</p>
      <div class="juz">${JUZ.map((n, x) => { const i = x + 1, a = JP[x], b = i === 30 ? 604 : JP[i] - 1, len = b - a + 1, done = Math.max(0, Math.min(len, A.halaman - a + 1)); return html`<button key=${i} class=${done === len ? 'penuh' : done ? 'jalan' : ''} onClick=${() => this.pergi('baca-' + (done && done < len ? a + done : a))}><b>Juz ${i}</b>${n}<span class="tak">${done ? ', ' + done + ' dari ' + len + ' halaman dibaca' : ''}</span><i style=${{ width: persen(done, len) }}></i></button>`; })}</div>
    </section>`;
  }

  layarJurnal() {
    const { pilih, kini } = this.state, P = dariKunci(pilih), hk = kunci(kini), J = this.hari(pilih).jurnal || {}, g = this.A.geserHijriah;
    const L = Object.entries(this.D.hari).filter(([, h]) => h.jurnal && ['mood', ...ISIAN.map((f) => f[0])].some((f) => h.jurnal[f])).map(([k]) => k).sort().reverse();
    return html`<section class="ruang dua atas">
      <div><div class="antara"><div><h2>Jurnal ${masehi(P)}</h2><div class="sub">${hijriah(P, g)}</div></div><div><label class="tak" for="jTgl">Pilih tanggal jurnal</label><input id="jTgl" class="tanggal" type="date" value=${pilih} onChange=${(e) => { if (e.target.value) this.setState({ pilih: e.target.value, bulan: null }); }} /></div></div>
        <div class="label">${pilih === hk ? 'Bagaimana hati saya hari ini?' : 'Bagaimana hati saya hari itu?'}</div>
        <div class="pilihan bulat">${HATI.map((m) => html`<button aria-pressed=${J.mood === m} onClick=${() => this.jurnal(pilih, 'mood', J.mood === m ? '' : m)}>${m}</button>`)}</div>
        ${ISIAN.map(([k, l, p, r]) => html`<div key=${pilih + k}><label for=${'j-' + k}>${l}</label><textarea id=${'j-' + k} rows=${r} value=${J[k] || ''} onInput=${(e) => this.jurnal(pilih, k, e.target.value)} placeholder=${p}></textarea></div>`)}
        <p class="catat">Tersimpan sendiri selagi menulis.</p></div>
      <div><h2>Catatan sebelumnya</h2>
        <div class="kartu2">${L.slice(0, this.state.jurnalN).map((k) => { const x = this.hari(k).jurnal, D = dariKunci(k), t = x.cerita || x.syukur || x.belajar || x.doa || ''; return html`<button key=${k} aria-pressed=${k === pilih} onClick=${() => { this.setState({ pilih: k, bulan: null }); scrollTo(0, 0); }}><strong>${masehi(D)}</strong><small>${hijriah(D, g)}${x.mood ? ' · ' + x.mood : ''}</small>${t.length > 160 ? t.slice(0, 160) + '…' : t}</button>`; })}</div>
        ${L.length ? null : html`<${Kosong}>Jurnal yang sudah ditulis akan berkumpul di sini.<//>`}
        ${L.length > this.state.jurnalN ? html`<button class="garis" onClick=${() => this.setState((s) => ({ jurnalN: s.jurnalN + 10 }))}>Tampilkan lebih banyak</button>` : null}</div>
    </section>`;
  }

  plan() {
    const G = Object.entries(this.D.target).sort(([, a], [, b]) => a.a - b.a || a.buat - b.buat), id = this.D.target[this.state.target] ? this.state.target : G.length ? G[0][0] : null, g = id && this.D.target[id], sempit = this.state.w < 760;
    const n = (x) => (x.langkah || []).filter((l) => l.d).length, L = g ? g.langkah || [] : [];
    return html`<section class="ruang"><div class="antara"><div><h2>Master plan 2027</h2><p class="sub">${G.length ? 'Pilih satu target untuk membuka langkah-langkahnya.' : 'Apa yang ingin saya capai dalam satu tahun ini?'}</p></div><button class="utama" onClick=${() => this.lbrTarget()}>Tambah target</button></div>
      ${G.length ? html`<div class="bulan" aria-hidden="true">${BLN.map((b) => html`<span>${sempit ? b[0] : b.slice(0, 3)}</span>`)}</div>
      ${G.map(([k, x]) => html`<button key=${k} class="target" aria-pressed=${k === id} onClick=${() => this.setState({ target: k })}><span class="nama"><strong>${x.t}</strong><small>${x.bidang} · ${BLN[x.a]}${x.b === x.a ? '' : '–' + BLN[x.b]}</small></span><span class="rentang"><span style=${{ left: x.a / 12 * 100 + '%', width: (x.b - x.a + 1) / 12 * 100 + '%' }}><i style=${{ width: persen(n(x), (x.langkah || []).length) }}></i></span></span></button>`)}` : html`<div class="ajakan"><p>Mulai dari satu target yang paling penting, lalu pecah menjadi langkah kecil. Garis waktu dari Januari sampai Desember akan terisi di sini.</p></div>`}
    </section>
    ${g ? html`<section class="pita"><div class="sempitkan"><div class="antara"><h2>${g.t}</h2><button class="garis" onClick=${() => this.lbrTarget(id)}>Ubah target</button></div>
      <div class="sub gelap">${g.bidang} · ${BLN[g.a]}${g.b === g.a ? '' : '–' + BLN[g.b]} · ${L.length ? n(g) + ' dari ' + L.length + ' langkah selesai' : 'belum ada langkah'}</div>${g.alasan ? html`<p>${g.alasan}</p>` : null}
      ${L.map((x, i) => html`<${Baris} key=${i + x.t} t=${x.t} d=${x.d} klik=${() => this.langkah(id, (l) => { l[i].d = !l[i].d; return l; })} ubah=${() => this.lbrLangkah(id, i)} />`)}
      <${Cepat} key=${id} id="pLangkah" label="Langkah baru" p=${L.length ? 'Langkah berikutnya' : 'Langkah pertama'} tombol="Tambah" simpan=${(t) => this.langkah(id, (l) => [...l, { t, d: false }])} /></div></section>` : null}`;
  }

  layarUang() {
    const U = this.uang('utang').map(([id, u]) => [id, u, this.hutang(u)]), T = this.uang('tabungan'), A = this.uang('aset'), kini = this.state.kini;
    const sA = A.reduce((n, [, x]) => n + x.jumlah, 0), sT = T.reduce((n, [, x]) => n + x.jumlah, 0), sU = U.reduce((n, x) => n + x[2].sisa, 0);
    // Yang belum kembali di depan, yang sudah lunas di belakang.
    const P = this.uang('piutang').map(([id, u]) => [id, u, Math.max(0, u.jumlah - dibayar(u))]).sort((a, b) => !a[2] - !b[2]), sP = P.reduce((n, x) => n + x[2], 0), nP = P.filter((x) => x[2]).length, mx = Math.max(sA, sT, sP, sU, 1);
    const Pensil = (j, id, n) => html`<button class="pensil" onClick=${() => this.lbrUang(j, id)} aria-label=${'Ubah ' + n}><${Ikon} d=${I.ubah} u=${18} /></button>`;
    return html`<section class="pita dua tengah"><div><h2 class="kecilH">Kekayaan bersih</h2><div class="bersih">${rupiah(sA + sT + sP - sU)}</div><div>Aset, tabungan, dan piutang, dikurangi sisa utang</div></div>
      <div class="batang">${[['Aset', sA, 'acc'], ['Tabungan', sT, 'acc'], ['Piutang', sP, 'acc'], ['Sisa utang', sU, 'ink']].map(([n, v, c]) => html`<div><div class="data"><span>${n}</span><strong>${rupiah(v)}</strong></div><div class="satu" style=${{ width: v ? Math.max(1, v / mx * 100) + '%' : '3px', background: 'var(--' + c + ')' }}></div></div>`)}</div></section>
    <section class="ruang"><div class="antara"><h2>Utang yang harus dilunasi</h2><button class="garis" onClick=${() => this.lbrUang('utang')}>Tambah utang</button></div>
      ${U.length ? html`<div class="kisi">${U.map(([id, u, h]) => { const e = new Date(kini.getFullYear(), kini.getMonth() + h.n, 1); return html`<div class="kartu" key=${id}><div class="antara"><strong class="nm">${u.n}</strong>${Pensil('utang', id, u.n)}</div><div class="sub">Sisa utang</div><div class="sisa">${rupiah(h.sisa)}</div><${Jalur} v=${persen(u.jumlah - h.sisa, u.jumlah)} />
        <div class="data"><span>Jumlah utang</span><strong>${rupiah(u.jumlah)}</strong></div><div class="data"><span>Cicilan per bulan</span><strong>${u.bulan ? rupiah(u.bulan) : 'Nominal bebas'}</strong></div><div class="data"><span>Sudah dibayar</span><strong>${rupiah(u.jumlah - h.sisa)}</strong></div>${u.bulan ? html`<div class="data"><span>Sisa cicilan</span><strong>${h.n} dari ${h.semua} bulan</strong></div><div class="data"><span>Perkiraan lunas</span><strong>${h.n ? BLN[e.getMonth()] + ' ' + e.getFullYear() : 'Sudah lunas'}</strong></div>` : null}${this.masaPinjam(u)}${u.ket ? html`<p class="ketP">${u.ket}</p>` : null}
        <button class="utama lebar" disabled=${!h.sisa || !Simpan.siap()} onClick=${() => this.lbrCicil(id)}>${h.sisa ? 'Catat pembayaran' : 'Lunas, alhamdulillah'}</button>${this.riwayat(id, u)}</div>`; })}</div>` : html`<${Kosong}>Belum ada utang yang dicatat. Isi jumlahnya, sisa utang dihitung otomatis. Cicilan per bulan boleh dikosongkan.<//>`}</section>
    <section class="ruang tanpa"><div class="antara"><h2>Piutang, uang saya yang dipinjam</h2><button class="garis" onClick=${() => this.lbrUang('piutang')}>Tambah piutang</button></div>
      ${P.length ? html`<div class="jumlah">${rupiah(sP)}</div><div class="sub">${nP ? 'Belum kembali, dari ' + nP + ' orang' : 'Semua sudah kembali, alhamdulillah'}</div>
      <div class="kisi">${P.map(([id, u, sisa]) => html`<div class="kartu" key=${id}><div class="antara"><strong class="nm">${u.n}</strong>${Pensil('piutang', id, u.n)}</div><div class="sub">Belum dikembalikan</div><div class="sisa">${rupiah(sisa)}</div><${Jalur} v=${persen(u.jumlah - sisa, u.jumlah)} />
        <div class="data"><span>Dipinjam</span><strong>${rupiah(u.jumlah)}</strong></div><div class="data"><span>Sudah dikembalikan</span><strong>${rupiah(u.jumlah - sisa)}</strong></div>${this.masaPinjam(u)}${u.ket ? html`<p class="ketP">${u.ket}</p>` : null}
        <button class=${(sisa ? 'utama' : 'garis') + ' lebar'} disabled=${!Simpan.siap()} onClick=${() => this.lbrCicil(id)}>${sisa ? 'Catat pengembalian' : 'Sudah lunas. Pinjam lagi?'}</button>${this.riwayat(id, u)}</div>`)}</div>` : html`<${Kosong}>Belum ada yang meminjam uang Anda. Catat nama dan jumlahnya, sisa dan totalnya dihitung otomatis.<//>`}</section>
    <section class="ruang dua atas tanpa">
      <div><div class="antara"><h2>Tabungan</h2><button class="garis" onClick=${() => this.lbrUang('tabungan')}>Tambah tabungan</button></div>
        ${T.length ? T.map(([id, x]) => html`<div class="tabung" key=${id}><div class="antara"><div><strong>${x.n}</strong><div class="sub">${rupiah(x.jumlah)}${x.tuju ? ' dari ' + rupiah(x.tuju) : ''}</div></div><div class="deret rapat"><button class="garis" disabled=${!Simpan.siap()} onClick=${() => this.lbrTabung(id)} aria-label=${'Isi atau ambil ' + x.n}>Isi / ambil</button>${Pensil('tabungan', id, x.n)}</div></div>${x.tuju ? html`<${Jalur} v=${persen(x.jumlah, x.tuju)} />` : null}</div>`) : html`<${Kosong}>Belum ada tabungan. Bisa untuk dana darurat, umrah, atau kurban.<//>`}</div>
      <div><div class="antara"><h2>Aset</h2><button class="garis" onClick=${() => this.lbrUang('aset')}>Tambah aset</button></div>
        ${A.length ? A.map(([id, x]) => html`<div class="aset" key=${id}><span>${x.n}</span><strong>${rupiah(x.jumlah)}</strong>${Pensil('aset', id, x.n)}</div>`) : html`<${Kosong}>Belum ada aset. Contohnya emas, kendaraan, atau tanah.<//>`}</div>
    </section>`;
  }

  // Hitungan per bacaan disimpan di perangkat dan mulai dari nol setiap hari; tanda selesainya ikut tersimpan online.
  hitungWirid() { const x = lokal.baca('planner2027.wirid', null); return x && x.tgl === kunci(this.state.kini) ? x : { tgl: kunci(this.state.kini) }; }
  ketukWirid(k, i, L) {
    const x = this.hitungWirid(), c = { ...(x[k] || {}) }, hk = kunci(this.state.kini); c[i] = (c[i] || 0) >= L[i].n ? 0 : (c[i] || 0) + 1;
    lokal.tulis('planner2027.wirid', { ...x, [k]: c }); this.forceUpdate();
    if (c[i] === L[i].n && navigator.vibrate) navigator.vibrate(30);
    if (L.every((b, q) => (c[q] || 0) >= b.n) && !(this.hari(hk).wirid || {})[k]) { Simpan.ubah('hari', hk, { wirid: { [k]: true } }); this.kabari('Alhamdulillah, ' + WIRID.find((w) => w[0] === k)[1] + ' selesai.'); }
  }
  layarWirid() {
    const { wirid: k, dz, dzGalat, terjemah, huruf, kini } = this.state, W = WIRID.find((x) => x[0] === k), L = dz && dz[k], c = this.hitungWirid()[k] || {}, hk = kunci(kini), on = !!(this.hari(hk).wirid || {})[k];
    const ukur = (n) => { const f = Math.max(22, Math.min(54, huruf + n)); lokal.tulis('planner2027.huruf', f); this.setState({ huruf: f }); }, beres = L ? L.filter((b, i) => (c[i] || 0) >= b.n).length : 0;
    return html`<section class="pita alat"><button class="garis" onClick=${() => this.pergi('ibadah')}>Kembali</button>
      <div class="judul"><h1>${W[1]}</h1><div>${L ? beres + ' dari ' + L.length + ' bacaan' : W[2]}</div></div>
      <div class="deret"><button class="garis" aria-pressed=${terjemah} onClick=${() => { lokal.tulis('planner2027.terjemah', !terjemah); this.setState({ terjemah: !terjemah }); }}>Terjemahan</button><button class="garis" onClick=${() => ukur(-4)} aria-label="Perkecil huruf Arab">A−</button><button class="garis" onClick=${() => ukur(4)} aria-label="Perbesar huruf Arab">A+</button></div></section>
    <section class="ruang"><div class="mushaf">
      ${L ? L.map((b, i) => { const h = Math.min(b.n, c[i] || 0), sudah = h >= b.n; return html`<article class=${'bacaan' + (sudah ? ' sudah' : '')} key=${k + i}><div class="antara"><h2>${i + 1}. ${b.j}</h2><span class="kali">${b.n}x</span></div>
          <div lang="ar" dir="rtl" class="ar" style=${{ fontSize: huruf + 'px' }}>${b.ar}</div>${terjemah ? html`<p>${b.id}</p>` : null}${b.c || b.r ? html`<p class="catat">${[b.c, b.r].filter(Boolean).join(' ')}</p>` : null}
          <button class=${(sudah ? 'garis' : 'utama') + ' lebar'} onClick=${() => this.ketukWirid(k, i, L)} aria-label=${sudah ? b.j + ' selesai, ketuk untuk mengulang' : 'Hitung ' + b.j + ', ' + h + ' dari ' + b.n}>${sudah ? 'Selesai, ulangi?' : b.n === 1 ? 'Sudah dibaca' : html`Hitung <strong class="angka">${h} / ${b.n}</strong>`}</button></article>`; })
      : dzGalat ? html`<div class="tunggu"><p>Bacaan belum berhasil dibuka. Periksa koneksi internet.</p><button class="utama" onClick=${() => this.muatDzikir()}>Coba lagi</button></div>` : html`<p class="tunggu">Membuka bacaan…</p>`}
      ${L ? html`<div class="ujungHal"><button class="garis" onClick=${() => this.pergi('ibadah')}>Kembali ke Ibadah</button><button class="utama" aria-pressed=${on} onClick=${() => Simpan.ubah('hari', hk, { wirid: { [k]: !on } })}>${on ? 'Selesai hari ini. Batalkan?' : 'Tandai selesai hari ini'}</button></div>
      <p class="catat tengahkan">${k === 'pagi' || k === 'petang' ? 'Teks dan terjemahan: dua-dhikr oleh Fitrahive (lisensi MIT).' : 'Jumlah dan susunan bacaan bisa sedikit berbeda antar majelis. Ikuti guru atau kitab yang biasa Anda pakai.'} Ayat Al-Qur'an: The Noble Qur'an Encyclopedia, melalui quran-json (CC BY 4.0).</p>` : null}</div></section>`;
  }
  baca() {
    const { hal, terjemah, huruf, juzGalat } = this.state, j = this.juzDari(hal), B = this.state.juz[j], A = this.A, hs = JP[j - 1], he = j === 30 ? 604 : JP[j] - 1;
    // Beberapa halaman terbagi di dua juz, jadi bagian akhir juz sebelumnya ikut diambil.
    let v = (B && B[hal]) || [];
    const lalu = hal === hs && j > 1 && (hal === 121 || hal === 201);
    if (lalu) { const C = this.state.juz[j - 1]; if (C && C[hal]) v = [...C[hal], ...v]; else if (!juzGalat && !this.ambil) { this.ambil = true; Promise.resolve().then(() => this.muat(j - 1)).finally(() => { this.ambil = false; }); } }
    const blok = []; v.forEach((x) => { let k = blok[blok.length - 1]; if (!k || k.s !== x[0]) { k = { s: x[0], v: [] }; blok.push(k); } k.v.push(x); });
    const ke = (p) => this.pergi('baca-' + Math.max(1, Math.min(604, p))), ukur = (n) => { const f = Math.max(22, Math.min(54, huruf + n)); lokal.tulis('planner2027.huruf', f); this.setState({ huruf: f }); };
    const gaya = { fontSize: huruf + 'px' }, no = (n) => html` <span class="no">﴿${arNum(n)}﴾</span> `;
    return html`<section class="pita alat"><button class="garis" onClick=${() => this.pergi('ibadah')}>Kembali</button>
      <div class="judul"><h1>${blok.length ? blok.map((k) => SURAH[k.s - 1]).slice(0, 2).join(', ') + (blok.length > 2 ? ', …' : '') : "Al-Qur'an"}</h1><div>Juz ${j} · Halaman ${hal} dari 604</div></div>
      <div class="deret"><select id="bJuz" aria-label="Pilih juz" value=${String(j)} onChange=${(e) => ke(JP[+e.target.value - 1])}>${JP.map((_, i) => html`<option value=${String(i + 1)}>Juz ${i + 1}</option>`)}</select><select id="bHal" aria-label="Pilih halaman" value=${String(hal)} onChange=${(e) => ke(+e.target.value)}>${Array.from({ length: he - hs + 1 }, (_, i) => html`<option value=${String(hs + i)}>Hal. ${hs + i}</option>`)}</select><button class="garis" aria-pressed=${terjemah} onClick=${() => { lokal.tulis('planner2027.terjemah', !terjemah); this.setState({ terjemah: !terjemah }); }}>Terjemahan</button><button class="garis" onClick=${() => ukur(-4)} aria-label="Perkecil huruf Arab">A−</button><button class="garis" onClick=${() => ukur(4)} aria-label="Perbesar huruf Arab">A+</button></div></section>
    <section class="ruang"><div class="mushaf">
      ${B ? blok.map((k) => html`<div key=${k.s}>${k.v[0][1] === 1 ? html`<div class="surah"><div>Surah ${SURAH[k.s - 1]}</div>${k.s !== 1 && k.s !== 9 ? html`<div lang="ar" dir="rtl" class="bis">${BIS}</div>` : null}</div>` : null}
        ${terjemah ? k.v.map((x) => html`<div class="ayat" key=${x[1]}><div lang="ar" dir="rtl" class="ar" style=${gaya}>${x[2]}${no(x[1])}</div><p><strong>${x[1]}.</strong> ${x[3]}</p></div>`) : html`<div lang="ar" dir="rtl" class="ar rata" style=${gaya}>${k.v.map((x) => html`${x[2]}${no(x[1])}`)}</div>`}</div>`)
      : juzGalat === j ? html`<div class="tunggu"><p>Teks belum berhasil dibuka. Periksa koneksi internet.</p><button class="utama" onClick=${() => this.muat(j)}>Coba lagi</button></div>` : html`<p class="tunggu">Membuka Juz ${j}…</p>`}
      ${B ? html`<div class="ujungHal"><button class="garis" disabled=${hal === 1} onClick=${() => ke(hal - 1)}>Sebelumnya</button><button class="utama" disabled=${!Simpan.siap() && hal > A.halaman} onClick=${() => { if (hal > A.halaman) { if (hal === A.halaman + 1) this.halaman(hal); else { const lama = A.halaman; Simpan.ubah('atur', 'umum', { halaman: hal }); this.kabari('Bacaan ditandai sampai halaman ' + hal + '.', () => { Simpan.ubah('atur', 'umum', { halaman: lama }); this.setState({ kabar: null }); }); } } if (hal < 604) ke(hal + 1); else this.pergi('ibadah'); }}>${hal <= A.halaman ? (hal === 604 ? 'Kembali ke daftar juz' : 'Sudah dibaca, lanjut') : hal === A.halaman + 1 ? 'Selesai halaman ini' : 'Tandai sampai halaman ini'}</button><button class="garis" disabled=${hal === 604} onClick=${() => ke(hal + 1)}>Berikutnya</button></div>` : null}
      <p class="catat tengahkan">Teks dan terjemahan: The Noble Qur'an Encyclopedia, melalui quran-json (CC BY 4.0).</p></div></section>`;
  }

  akun() {
    const [a, b] = this.statusSimpan(), A = this.A, ps = this.state.pasang;
    return html`<section class="ruang dua atas">
      <div><h2>Data yang sama di HP dan laptop</h2><p>${Pintu.pakaiLogin ? 'Masuk dengan email yang sama di setiap perangkat.' : 'Buka planner ini dengan akun Claude yang sama di setiap perangkat.'} Yang dicatat di HP muncul di laptop, dan sebaliknya.</p>
        <div class="kartu status" role="status"><${Ikon} d=${I.awan} u=${34} /><div><strong>${a}</strong><div class="sub">${b}</div></div></div>
        <p>Kalau koneksi terputus saat planner terbuka, tetap isi seperti biasa. Catatan menunggu di perangkat ini, lalu terkirim begitu tersambung lagi.</p>
        <p>Isi planner pribadi untuk akun Anda. Orang lain tidak bisa membacanya, walaupun Anda membagikan halaman ini.</p>${Pintu.pakaiLogin ? html`<div class="antara"><span class="teks">Masuk sebagai ${this.state.email}</span><button class="garis" onClick=${() => this.keluar()}>Keluar</button></div>` : null}</div>
      <div class="panel rapi"><h2>Pengaturan</h2>
        <label for="aNama">Nama panggilan untuk sapaan</label><input id="aNama" value=${A.nama} onInput=${(e) => Simpan.ubah('atur', 'umum', { nama: e.target.value })} autocomplete="off" />
        <label for="aKota">Kota untuk jam shalat</label><select id="aKota" value=${A.kota} onChange=${(e) => Simpan.ubah('atur', 'umum', { kota: e.target.value })}>${KOTA.map((k) => html`<option value=${k[0]}>${k[0]}</option>`)}</select>
        <label for="aHij">Tanggal hijriah</label><select id="aHij" value=${String(A.geserHijriah)} onChange=${(e) => Simpan.ubah('atur', 'umum', { geserHijriah: +e.target.value })}><option value="-1">Mundur satu hari</option><option value="0">Sesuai perhitungan</option><option value="1">Maju satu hari</option></select><p class="catat">Hari ini ${hijriah(this.state.kini, A.geserHijriah)}. Geser kalau berbeda dengan ketetapan pemerintah.</p>
        <div class="label">Suasana tampilan</div>${this.pilihSuasana()}
        <h2 class="jarak">Pasang di perangkat</h2>
        ${ps === 'available' ? html`<button class="utama" onClick=${() => this.dsk.install.request().then((s) => { if (s === 'installed') this.setState({ pasang: 'installed' }); else if (s === 'failed') this.kabari('Pemasangan belum berhasil. Coba sekali lagi.'); }).catch(() => this.kabari('Pemasangan belum berhasil. Coba sekali lagi.'))}>Pasang sebagai aplikasi</button>`
          : ps === 'web' ? html`<button class="utama" onClick=${() => this.ajak.prompt()}>Pasang sebagai aplikasi</button>`
          : ps === 'installed' ? html`<p>Planner sudah terpasang di komputer ini.</p>`
          : Pintu.pakaiLogin ? html`<p><strong>Laptop:</strong> di Chrome atau Edge, klik ikon pasang di ujung kanan bilah alamat.</p><p><strong>HP Android:</strong> buka menu Chrome, lalu “Tambahkan ke layar utama”. <strong>iPhone:</strong> di Safari ketuk Bagikan, lalu “Tambah ke Layar Utama”.</p>`
          : html`<p><strong>Laptop:</strong> buka planner ini di aplikasi Claude untuk komputer, lalu pilih “Install as app” di menunya.</p><p><strong>HP:</strong> buka tautannya di browser, lalu pilih “Tambahkan ke layar utama”.</p>`}</div>
    </section>`;
  }

  render() {
    const s = this.state, L = s.layar, f = s.suasana === 'otomatis' ? fase() : s.suasana, sempit = s.w < 760, home = L === 'home', hk = kunci(s.kini);
    const akar = document.documentElement;
    if (this.f !== f) { this.f = f; for (const k in THEMES[f]) akar.style.setProperty('--' + k, THEMES[f][k]); akar.style.colorScheme = f === 'malam' ? 'dark' : 'light'; }
    if (s.akses === 'cek') return html`<main class="gerbang"><p role="status">Membuka planner…</p></main>`;
    if (s.akses === 'masuk') return html`<${Masuk} />`;
    this.D = Simpan.semua();
    const u = this.D.atur.umum || {};
    const A = this.A = { halaman: u.halaman || 0, target: u.target || 4, khatam: u.khatam || 0, kota: u.kota || kotaBawaan(), geserHijriah: u.geserHijriah || 0, nama: u.nama || '' };
    const kota = cariKota(A.kota), jm = this.jam = jamShalat(s.kini, kota), mk = menitKota(kota), ni = jm.findIndex((x) => x > mk), sh = this.hari(hk).shalat || {}, mekar = SHALAT.map((_, i) => !!sh['s' + i]);
    const [sa, sb] = this.statusSimpan(), masalah = Simpan.galat() || (Simpan.status() === 'tidakada' ? 'Planner belum tersambung ke penyimpanan online. Muat ulang halaman ini, dan pastikan Anda sudah masuk.' : '');
    const aktif = (k) => L === k || ((L === 'baca' || L === 'wirid') && k === 'ibadah') ? 'page' : undefined;
    return html`<div class="rangka">
      ${sempit ? null : html`<nav class="sisi" aria-label="Menu utama"><div class="merek">Planner 2027</div>${NAV.map((n) => html`<a href=${'#' + n[0]} aria-current=${aktif(n[0])}><${Ikon} d=${ICON[n[0]]} />${n[1]}</a>`)}
        <a class="awan" href="#akun" aria-current=${aktif('akun')}><${Ikon} d=${I.awan} u=${22} /><span>${sa}<small>${sb}</small></span></a>
        <div class="label">Suasana tampilan</div>${this.pilihSuasana()}</nav>`}
      <main>
        ${L === 'baca' || L === 'wirid' ? null : html`<header class=${home ? 'penuh' : ''}><${Taman} f=${f} home=${home} sempit=${sempit} w=${s.w} mekar=${mekar} />
          <div class="kepala"><div class="salam">Assalamu'alaikum${A.nama ? ' ' + A.nama : ''}, selamat ${f}</div><h1>${masehi(s.kini)}</h1><div class="hijriah">${hijriah(s.kini, A.geserHijriah)}</div></div>
          ${sempit ? html`<a class="awanKecil" href="#akun" aria-label=${sa + '. Buka akun dan pengaturan'}><${Ikon} d=${I.awan} u=${22} />${Simpan.menunggu() || masalah ? html`<i></i>` : null}</a>` : null}
          ${home ? html`<div class="shalat"><div class="antara"><strong>Berikutnya ${ni < 0 ? 'Subuh besok' : SHALAT[ni] + ' pukul ' + jam(jm[ni])}</strong><span class="sub">Satu shalat, satu bunga mekar · ${mekar.filter(Boolean).length} dari 5</span></div><div class="lima">${SHALAT.map((n, i) => html`<button aria-pressed=${mekar[i]} onClick=${() => this.shalat(hk, i)}>${n}<small>${jam(jm[i])}</small></button>`)}</div></div>` : null}
        </header>`}
        ${masalah ? html`<div class="peringatan" role="status">${masalah}</div>` : null}
        ${home ? this.home() : L === 'tugas' ? this.tugas() : L === 'ibadah' ? this.ibadah() : L === 'jurnal' ? this.layarJurnal() : L === 'plan' ? this.plan() : L === 'uang' ? this.layarUang() : L === 'wirid' ? this.layarWirid() : L === 'baca' ? this.baca() : this.akun()}
        ${sempit ? html`<nav class="bawah" aria-label="Menu utama">${NAV.map((n) => html`<a href=${'#' + n[0]} aria-current=${aktif(n[0])}><${Ikon} d=${ICON[n[0]]} u=${22} />${n[2]}</a>`)}</nav>` : null}
      </main>
      ${s.sapa && (this.D.atur.umum || Simpan.status() !== 'memuat') ? html`<${Sapaan} nama=${A.nama} f=${f} ringkas=${this.ringkas(hk)} tutup=${() => this.setState({ sapa: false })} />` : null}
      ${s.lembar ? html`<${Lembar} key=${s.lembar.id} isi=${s.lembar} tutup=${() => this.setState({ lembar: null })} />` : null}
      ${s.diam ? html`<div class="kabar atas" role="status" aria-live="off"><div><span>Keluar otomatis dalam ${s.diam} detik. <strong>Sentuh layar untuk tetap masuk.</strong></span></div></div>` : null}
      <div class="kabar" role="status">${s.kabar ? html`<div><span>${s.kabar.t}</span>${s.kabar.urung ? html`<button onClick=${s.kabar.urung}>Urungkan</button>` : null}</div>` : null}</div>
    </div>`;
  }
}

// Ikon aplikasi di laptop: satu bunga dahlia di langit pagi.
function gambarIkon() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#FADFDF'); g.addColorStop(1, '#FEF3E8');
  x.fillStyle = g; x.beginPath(); x.roundRect(8, 8, 240, 240, 54); x.fill(); x.clip();
  x.fillStyle = '#C3D8C2'; x.beginPath(); x.ellipse(128, 262, 190, 62, 0, 0, 7); x.fill();
  x.strokeStyle = '#8DB596'; x.lineWidth = 12; x.beginPath(); x.moveTo(128, 236); x.lineTo(128, 120); x.stroke();
  const helai = (n, r, a, b, w, o) => { x.fillStyle = w; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI + o; x.beginPath(); x.ellipse(128 + Math.sin(t) * r, 108 - Math.cos(t) * r, a, b, t, 0, 7); x.fill(); } };
  helai(8, 44, 28, 38, '#F0A98A', 0); helai(8, 32, 15, 25, '#FBD0B6', 0.39);
  x.fillStyle = '#F3DC93'; x.beginPath(); x.arc(128, 108, 23, 0, 7); x.fill();
  return c.toDataURL('image/png');
}

const panas = window.claude && window.claude.hot;
const jalankan = (d) => { DRAF = (d && d.draf) || {}; render(html`<${App} />`, document.getElementById('akar')); };
if (panas && panas.snapshot) panas.snapshot(() => ({ draf: DRAF }));
if (panas && panas.ready) panas.ready(jalankan); else jalankan(panas && panas.data);
