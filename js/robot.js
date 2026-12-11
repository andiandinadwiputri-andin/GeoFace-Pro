/* Robot pengikut kursor (minimalis). Mengikuti kursor atau jari dengan sedikit tertinggal dan berayun,
   kembali ke tempat semula bila diam, menampilkan balon bicara saat tombol atau kartu disorot.
   Hidup/mati lewat tombol di header (tersimpan di perangkat). Bawaan: hidup di HP dan layar biasa;
   bila perangkat meminta pengurangan gerakan, bawaannya mati, dan jika dihidupkan robot hanya diam di tempat dengan balon bicara. */
(function () {
  const KUNCI = 'gf-robot', $ = id => document.getElementById(id);
  const kurang = window.matchMedia('(prefers-reduced-motion: reduce)');
  const simpan = v => { try { localStorage.setItem(KUNCI, v ? '1' : '0'); } catch (e) {} };
  let hidup = (() => { try { const v = localStorage.getItem(KUNCI); if (v !== null) return v === '1'; } catch (e) {} return !kurang.matches; })();

  const el = document.createElement('div');
  el.id = 'robot'; el.setAttribute('aria-hidden', 'true'); el.hidden = true;
  el.innerHTML = '<div class="rb-bub" hidden></div><div class="rb-tilt"><img class="rb-img" src="assets/robot-mini.png" alt="" width="240" height="249" draggable="false" decoding="async"></div>';
  document.body.appendChild(el);
  const bub = el.querySelector('.rb-bub'), tilt = el.querySelector('.rb-tilt');

  // teks balon: selektor -> kalimat. Atribut data-bot pada elemen mana pun menimpa daftar ini.
  const HINT = [
    ['#absen', 'Tekan untuk absen. Wajah dan lokasi dicek otomatis.'],
    ['#nav [data-v=absen]', 'Absen masuk dan pulang.'],
    ['#nav [data-v=lem]', 'Catat lembur, durasinya dihitung otomatis.'],
    ['#nav [data-v=aju]', 'Ajukan sakit, cuti, izin, atau perjalanan dinas.'],
    ['#nav [data-v=riw]', 'Lihat riwayat absen dan pengajuan Anda.'],
    ['#nav [data-v=acc]', 'Setujui atau tolak pengajuan pegawai.'],
    ['#nav [data-v=adm]', 'Kelola pegawai, titik kantor, dan wajah.'],
    ['#nav [data-v=lap]', 'Dashboard kehadiran dan unduh laporan.'],
    ['#daftarW', 'Daftarkan wajah sekali agar absen bisa dicocokkan.'],
    ['#cekJarak', 'Cek jarak Anda ke kantor sebelum absen.'],
    ['[data-tema]', 'Ganti tema tampilan.'],
    ['#profBtn', 'Menu akun: ganti sandi atau keluar.'],
    ['#botBtn', 'Hidupkan atau matikan robot.'],
    ['#nip', 'Isi NIP dari admin.'],
    ['#f button', 'Masuk dengan NIP dan sandi Anda.'],
    ['.kpi', 'Ringkasan kehadiran pada periode ini.'],
    ['.stat', 'Ringkasan absensi Anda hari ini.'],
    ['.ring', 'Perbandingan status kehadiran.'],
    ['.tren', 'Jumlah hadir per hari.'],
    ['.box', 'Satu kotak satu pegawai. Klik untuk melihat rinciannya.'],
    ['.card .btn', 'Klik untuk melanjutkan.'],
  ];
  const cari = t => { const b = t.closest && t.closest('[data-bot]'); if (b) return b.dataset.bot; for (const [s, k] of HINT) if (t.closest && t.closest(s)) return k; return ''; };

  const S = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, rot: 0, rumah: { x: 0, y: 0 }, aktifGerak: false, terakhir: 0, jalan: false, kejar: false, tPointer: 0, ukuran: 64 };
  const batas = (v, a, b) => Math.max(a, Math.min(b, v));

  function hitungRumah() {
    S.ukuran = window.innerWidth < 600 ? 56 : 68;
    el.style.setProperty('--rb', S.ukuran + 'px');
    const nav = $('nav'), r = nav && !nav.hidden ? nav.getBoundingClientRect() : null;
    const bawah = r && r.top > window.innerHeight / 2 ? window.innerHeight - r.top + 10 : 22;
    S.rumah = { x: 14 + S.ukuran / 2, y: window.innerHeight - bawah - S.ukuran / 2 };
    if (!S.kejar) { S.tx = S.rumah.x; S.ty = S.rumah.y; }
  }
  function pasang() { el.style.transform = 'translate3d(' + (S.x - S.ukuran / 2).toFixed(1) + 'px,' + (S.y - S.ukuran / 2).toFixed(1) + 'px,0)'; tilt.style.transform = 'rotate(' + S.rot.toFixed(1) + 'deg)'; }

  function putaran(t) {
    const dt = Math.min(48, t - S.terakhir || 16); S.terakhir = t;
    if (S.kejar && t - S.tPointer > 4000) { S.kejar = false; S.tx = S.rumah.x; S.ty = S.rumah.y; }   // diam 4 detik: pulang
    const k = 1 - Math.pow(1 - 0.085, dt / 16.7);                // sedikit tertinggal
    const px = S.x;
    S.x += (S.tx - S.x) * k; S.y += (S.ty - S.y) * k;
    const v = (S.x - px) / dt * 16.7;                               // kecepatan horizontal, piksel per frame
    S.vx += (v - S.vx) * 0.2;
    S.rot += (batas(S.vx * 1.6, -16, 16) - S.rot) * 0.18;           // berayun mengikuti arah gerak
    pasang();
    const sisa = Math.abs(S.tx - S.x) + Math.abs(S.ty - S.y);
    if (sisa < 0.4 && Math.abs(S.rot) < 0.2 && !S.kejar) { S.jalan = false; S.rot = 0; pasang(); return; }
    requestAnimationFrame(putaran);
  }
  function mulaiJalan() { if (S.jalan || kurang.matches) return; S.jalan = true; S.terakhir = performance.now(); requestAnimationFrame(putaran); }

  function arah(x, y) {
    if (!hidup || kurang.matches) return;
    S.kejar = true; S.tPointer = performance.now();
    S.tx = batas(x + S.ukuran * 0.6, S.ukuran / 2, window.innerWidth - S.ukuran / 2);       // sedikit di kanan-bawah kursor agar kursor tetap terlihat
    S.ty = batas(y + S.ukuran * 0.6, S.ukuran / 2, window.innerHeight - S.ukuran / 2);
    mulaiJalan();
  }
  addEventListener('pointermove', e => arah(e.clientX, e.clientY), { passive: true });
  addEventListener('pointerdown', e => arah(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) arah(t.clientX, t.clientY); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { if (S.kejar) S.tPointer = performance.now() - 3000; });

  // balon bicara
  let wBalon = 0, wTutup = 0, terakhirTeks = '';
  function tutupBalon() { clearTimeout(wBalon); clearTimeout(wTutup); bub.hidden = true; terakhirTeks = ''; }
  function tampilBalon(teks) {
    bub.textContent = teks; bub.hidden = false; terakhirTeks = teks;
    const bawah = S.ty + S.ukuran / 2 + 74 < window.innerHeight;   // balon di bawah robot bila muat, agar tidak menutupi tombol yang disorot
    const kiri = S.tx > window.innerWidth - 190;
    bub.className = 'rb-bub' + (bawah ? ' bawah' : '') + (kiri ? ' kiri' : '');
    clearTimeout(wTutup); wTutup = setTimeout(tutupBalon, 3200);
  }
  addEventListener('pointerover', e => {
    if (!hidup) return;
    const teks = cari(e.target); clearTimeout(wBalon);
    if (!teks) return;
    wBalon = setTimeout(() => { tampilBalon(teks); if (S.jalan === false && hidup && !kurang.matches) { /* robot ikut mendekat ke elemen yang disorot */ const r = e.target.getBoundingClientRect(); arah(r.left + r.width / 2, r.top + r.height / 2); } }, 250);
  }, { passive: true });
  addEventListener('pointerout', e => { if (!e.relatedTarget || !e.target.closest || cari(e.target) !== cari(e.relatedTarget)) { clearTimeout(wBalon); if (terakhirTeks) { clearTimeout(wTutup); wTutup = setTimeout(tutupBalon, 500); } } }, { passive: true });

  function terapkan() {
    el.hidden = !hidup;
    const b = $('botBtn'); if (b) b.setAttribute('aria-pressed', String(hidup));
    el.classList.toggle('diam', kurang.matches);
    if (hidup) { hitungRumah(); if (!S.sudahAwal) { S.x = S.rumah.x; S.y = S.rumah.y; S.sudahAwal = true; } S.tx = S.kejar ? S.tx : S.rumah.x; S.ty = S.kejar ? S.ty : S.rumah.y; if (kurang.matches) { S.x = S.rumah.x; S.y = S.rumah.y; S.kejar = false; } pasang(); mulaiJalan(); }
    else tutupBalon();
  }
  function sapaAwal() {
    try { if (sessionStorage.getItem('gf-sapa')) return; sessionStorage.setItem('gf-sapa', '1'); } catch (e) {}
    setTimeout(() => { if (hidup && bub.hidden) tampilBalon('Halo! Arahkan kursor ke tombol, saya jelaskan.'); }, 1200);
  }
  function pasangTombol() {
    const b = $('botBtn'); if (!b) return;
    b.onclick = () => { hidup = !hidup; simpan(hidup); terapkan(); if (hidup) tampilBalon('Halo! Saya siap membantu.'); };
  }
  addEventListener('resize', () => { if (hidup) { hitungRumah(); if (!S.kejar) mulaiJalan(); } });
  kurang.addEventListener && kurang.addEventListener('change', () => { let ada = false; try { ada = localStorage.getItem(KUNCI) !== null; } catch (e) {} if (!ada) hidup = !kurang.matches; terapkan(); });
  // tata letak bisa berubah saat masuk/keluar (navigasi bawah muncul): hitung ulang rumah secara berkala saat diam
  setInterval(() => { if (hidup && !S.kejar) { const a = S.rumah.y; hitungRumah(); if (a !== S.rumah.y) mulaiJalan(); } }, 1500);

  pasangTombol(); terapkan(); sapaAwal();
  window.Robot = { hidupkan: v => { hidup = !!v; simpan(hidup); terapkan(); }, status: () => ({ hidup: hidup, kejar: S.kejar, x: S.x, y: S.y, rumah: S.rumah }) };
})();
