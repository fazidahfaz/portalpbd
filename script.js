(function () {
  'use strict';

  /* ----------------------------------------------------------
     DATA DEMO: untuk paparan UI sahaja, bukan data sebenar.
     Format yang sama mesti dipulangkan oleh CONFIG.dataApi.
     ---------------------------------------------------------- */
  const DATA_DEMO = {
    jumlahMurid: 540,
    jumlahKelas: 18,
    jumlahGuru: 42,
    kelasLengkap: 12,
    kelasBelumLengkap: 6,
    tp: { TP1: 62, TP2: 88, TP3: 105, TP4: 120, TP5: 95, TP6: 70 },
    tingkatan: { 'Tingkatan 1': 78, 'Tingkatan 2': 85, 'Tingkatan 3': 80, 'Tingkatan 4': 90, 'Tingkatan 5': 72 },
    mataPelajaran: { 'Sains': 84, 'Matematik': 76, 'Bahasa Melayu': 88, 'Bahasa Inggeris': 70, 'Sejarah': 81 },
    senaraiBelumLengkap: [
      { kelas: 'Contoh Kelas A', guru: 'Contoh Guru 1', belum: 'TP3, TP4' },
      { kelas: 'Contoh Kelas B', guru: 'Contoh Guru 2', belum: 'TP5' },
    ],
  };

  const WAJIB_DARI_API = [
    'jumlahMurid', 'jumlahKelas', 'jumlahGuru', 'kelasLengkap',
    'kelasBelumLengkap', 'tp', 'tingkatan', 'mataPelajaran',
  ];

  const WARNA_TP = ['#94a3b8', '#60a5fa', '#38bdf8', '#22c3e6', '#0ea5a4', '#16a34a'];

  const ANALISIS = [
    { kunci: 'keseluruhan', tajuk: 'Analisis Keseluruhan Sekolah', ikon: '🏫' },
    { kunci: 'tingkatan', tajuk: 'Analisis Mengikut Tingkatan', ikon: '🧭' },
    { kunci: 'kelas', tajuk: 'Analisis Mengikut Kelas', ikon: '🏷️' },
    { kunci: 'mataPelajaran', tajuk: 'Analisis Mengikut Mata Pelajaran', ikon: '📚' },
    { kunci: 'tahapPenguasaanTP', tajuk: 'Analisis Tahap Penguasaan TP1 hingga TP6', ikon: '🎯' },
    { kunci: 'senaraiKelasBelumLengkap', tajuk: 'Senarai Kelas Belum Lengkap', ikon: '⚠️' },
    { kunci: 'laporanKeseluruhan', tajuk: 'Laporan Keseluruhan PBD', ikon: '📑' },
  ];

  const $ = (id) => document.getElementById(id);
  let carta = [];

  /* ---------- Utiliti ---------- */

  function toast(mesej) {
    const t = $('toast');
    t.textContent = mesej;
    t.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // Tetapkan pautan. Jika URL kosong, butang jadi tidak aktif.
  function setPautan(el, url, tajuk) {
    el.classList.remove('disabled');
    if (url) {
      el.href = url;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
      el.title = tajuk;
      el.removeAttribute('aria-disabled');
    } else {
      el.removeAttribute('href');
      el.removeAttribute('target');
      el.classList.add('disabled');
      el.setAttribute('aria-disabled', 'true');
      el.title = 'Pautan belum dimasukkan dalam config.js';
    }
  }

  /* ---------- Header & footer ---------- */

  function renderHeader() {
    document.title = CONFIG.tajuk + ' ' + CONFIG.tahun;
    $('tajuk').textContent = CONFIG.tajuk;
    $('subtajuk').textContent = CONFIG.subtajuk;
    $('footer-text').textContent = CONFIG.namaSekolah.toUpperCase() + ' | PORTAL PBD ' + CONFIG.tahun;

    if (CONFIG.logoUrl) {
      const logo = $('logo');
      const img = new Image();
      img.alt = 'Logo ' + CONFIG.namaSekolah;
      img.src = CONFIG.logoUrl;
      logo.textContent = '';
      logo.appendChild(img);
    }
  }

  /* ---------- Pengisian PBD ---------- */

  // Carta organisasi: jawatan sahaja, dibina daripada config.js.
  function renderCarta() {
    const { tajuk, baris } = CONFIG.cartaOrganisasi;
    $('carta-tajuk').textContent = tajuk;
    const wrap = $('carta-org');
    wrap.innerHTML = '';

    baris.forEach((kumpulan) => {
      const row = document.createElement('div');
      row.className = 'org-row';
      kumpulan.forEach((kotak) => {
        const box = document.createElement('div');
        box.className = 'org-box' + (kotak.utama ? ' org-utama' : '');
        const label = document.createElement('span');
        label.className = 'org-label';
        label.textContent = kotak.label;
        // Susunan: jawatan jawatankuasa → nama → jawatan di sekolah
        box.appendChild(label);
        if (kotak.nama) {
          const nm = document.createElement('strong');
          nm.className = 'org-nama';
          nm.textContent = kotak.nama;
          box.appendChild(nm);
        }
        if (kotak.jawatan) {
          const jw = document.createElement('span');
          jw.className = 'org-jawatan';
          jw.textContent = kotak.jawatan;
          box.appendChild(jw);
        }
        row.appendChild(box);
      });
      wrap.appendChild(row);
    });
  }

  function renderPengisian() {
    setPautan($('btn-sistem'), CONFIG.pengisian.bukaSistem, 'Buka Sistem Pengisian PBD');
    setPautan($('btn-buku-panduan'), CONFIG.bukuPanduan, 'Buka Buku Panduan PBD');
    setPautan($('btn-buku-panduan-utama'), CONFIG.bukuPanduan, 'Buka Buku Panduan PBD');
  }

  /* ---------- Info PBD ---------- */

  function renderInfo() {
    const wrap = $('info-kategori');
    wrap.innerHTML = '';

    CONFIG.infoPBD.forEach((kat) => {
      const card = document.createElement('div');
      card.className = 'card';

      const h = document.createElement('h3');
      h.textContent = kat.kategori;
      card.appendChild(h);

      kat.dokumen.forEach((doc) => {
        const row = document.createElement('div');
        row.className = 'doc doc-row' + (doc.sub ? ' doc-sub' : '');
        row.dataset.kat = kat.kategori.charAt(0);
        row.dataset.cari = (doc.no + ' ' + doc.nama + ' ' + kat.kategori).toLowerCase();

        const ikon = document.createElement('span');
        ikon.className = 'doc-ikon';
        ikon.textContent = doc.ikon;

        const info = document.createElement('div');
        info.className = 'doc-info';
        const no = document.createElement('span');
        no.className = 'doc-no';
        no.textContent = doc.no;
        const nama = document.createElement('span');
        nama.className = 'doc-nama';
        nama.textContent = doc.nama;
        info.append(no, nama);

        const butang = document.createElement('div');
        butang.className = 'doc-btn';

        const lihat = document.createElement('a');
        lihat.className = 'btn btn-ghost';
        lihat.textContent = 'LIHAT';
        setPautan(lihat, doc.lihat, 'Lihat: ' + doc.nama);
        butang.appendChild(lihat);

        if (doc.muatTurun !== null) {
          const muat = document.createElement('a');
          muat.className = 'btn btn-aksen';
          muat.textContent = 'MUAT TURUN';
          setPautan(muat, doc.muatTurun, 'Muat turun: ' + doc.nama);
          butang.appendChild(muat);
        }

        row.append(ikon, info, butang);
        card.appendChild(row);
      });

      card.dataset.kat = kat.kategori.charAt(0);
      wrap.appendChild(card);
    });

    renderInfoRingkasan();
    setupInfoTapis();
  }

  // Ringkasan kiraan dokumen, dikira daripada config.js (bukan nombor tetap).
  function renderInfoRingkasan() {
    const kiraan = { A: 0, B: 0, C: 0 };
    CONFIG.infoPBD.forEach((kat) => {
      kiraan[kat.kategori.charAt(0)] = kat.dokumen.length;
    });
    $('info-jumlah').textContent = kiraan.A + kiraan.B + kiraan.C;
    $('info-a').textContent = kiraan.A;
    $('info-b').textContent = kiraan.B;
    $('info-c').textContent = kiraan.C;
  }

  // Carian teks dan tapisan kategori bekerja bersama.
  function setupInfoTapis() {
    let kategoriAktif = 'ALL';
    const input = $('info-carian');

    function tapis() {
      const q = input.value.trim().toLowerCase();
      let kelihatan = 0;

      document.querySelectorAll('.doc-row').forEach((row) => {
        const padan = (kategoriAktif === 'ALL' || row.dataset.kat === kategoriAktif)
          && (q === '' || row.dataset.cari.includes(q));
        row.hidden = !padan;
        if (padan) kelihatan++;
      });

      // Sembunyikan kad kategori yang tiada dokumen kelihatan.
      document.querySelectorAll('#info-kategori > .card').forEach((card) => {
        card.hidden = card.querySelectorAll('.doc-row:not([hidden])').length === 0;
      });

      $('info-kosong').hidden = kelihatan > 0;
    }

    input.addEventListener('input', tapis);

    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        kategoriAktif = btn.dataset.kat;
        document.querySelectorAll('.filter-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        tapis();
      });
    });
  }

  /* ---------- Analisis PBD ---------- */

  function renderAnalisisPautan() {
    const grid = $('analisis-pautan');
    grid.innerHTML = '';

    ANALISIS.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'link-item';

      const label = document.createElement('span');
      label.textContent = item.ikon + ' ' + item.tajuk;

      const btn = document.createElement('a');
      btn.className = 'btn btn-aksen';
      btn.textContent = 'BUKA';
      setPautan(btn, CONFIG.analisis[item.kunci], item.tajuk);

      div.append(label, btn);
      grid.appendChild(div);
    });
  }

  function renderSenarai(senarai) {
    const tbody = $('senarai-belum').querySelector('tbody');
    tbody.innerHTML = '';

    if (!senarai.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 3;
      td.textContent = 'Tiada kelas yang belum lengkap.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    senarai.forEach((r) => {
      const tr = document.createElement('tr');
      [r.kelas, r.guru, r.belum].forEach((v) => {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  /* ---------- Dashboard ---------- */

  function buatCarta(id, jenis, labels, nilai, tajuk, warna, opsyen) {
    const el = $(id);
    if (!el || typeof Chart === 'undefined') return;
    const o = opsyen || {};

    const skala = jenis === 'bar'
      ? {
          x: { beginAtZero: true, grid: { display: o.mendatar !== true }, ...(o.maks ? { max: o.maks } : {}) },
          y: { beginAtZero: true, grid: { display: o.mendatar === true } },
        }
      : undefined;

    carta.push(new Chart(el, {
      type: jenis,
      data: {
        labels: labels,
        datasets: [{
          label: tajuk,
          data: nilai,
          backgroundColor: warna,
          borderRadius: jenis === 'bar' ? 6 : 0,
          borderWidth: jenis === 'doughnut' ? 2 : 0,
          borderColor: '#ffffff',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: o.mendatar ? 'y' : 'x',
        cutout: jenis === 'doughnut' ? '62%' : undefined,
        plugins: {
          legend: { display: jenis === 'doughnut', position: 'bottom', labels: { boxWidth: 12, padding: 14 } },
        },
        scales: skala,
      },
    }));
  }

  function renderDashboard(d) {
    carta.forEach((c) => c.destroy());
    carta = [];

    const jumlahKelas = d.kelasLengkap + d.kelasBelumLengkap;
    const peratus = jumlahKelas ? Math.round((d.kelasLengkap / jumlahKelas) * 1000) / 10 : 0;

    $('st-murid').textContent = d.jumlahMurid.toLocaleString('ms-MY');
    $('st-kelas').textContent = d.jumlahKelas;
    $('st-guru').textContent = d.jumlahGuru;
    $('st-peratus').textContent = peratus + '%';
    $('st-lengkap').textContent = d.kelasLengkap;
    $('st-belum').textContent = d.kelasBelumLengkap;

    buatCarta('chart-tp', 'doughnut',
      Object.keys(d.tp), Object.values(d.tp),
      'Bilangan murid', WARNA_TP);

    buatCarta('chart-tingkatan', 'bar',
      Object.keys(d.tingkatan), Object.values(d.tingkatan),
      'Peratus pengisian (%)', '#2563eb', { maks: 100 });

    buatCarta('chart-mata', 'bar',
      Object.keys(d.mataPelajaran), Object.values(d.mataPelajaran),
      'Peratus pengisian (%)', '#0e9fc4', { maks: 100, mendatar: true });

    renderSenarai(d.senaraiBelumLengkap || []);
  }

  function tetapStatus(mod, teks, pesan) {
    const label = document.querySelector('.status-label');
    label.classList.remove('is-demo', 'is-gagal');
    if (mod) label.classList.add(mod);
    $('sumber-data').textContent = teks;
    $('pesan-status').textContent = pesan;
  }

  async function muatData() {
    if (CONFIG.dataApi) {
      try {
        const res = await fetch(CONFIG.dataApi, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const tiadaMedan = WAJIB_DARI_API.filter((k) => json[k] === undefined);
        if (tiadaMedan.length) throw new Error('Medan tiada: ' + tiadaMedan.join(', '));

        $('pill-demo').hidden = true;
        tetapStatus('', 'Data sebenar', 'Statistik diambil daripada sumber data sekolah.');
        return json;
      } catch (err) {
        console.error('Gagal memuat data sebenar:', err);
        $('pill-demo').hidden = false;
        tetapStatus('is-gagal', 'Gagal memuat data', 'Data sebenar tidak dapat dimuat. Paparan ialah DATA DEMO.');
        return DATA_DEMO;
      }
    }

    $('pill-demo').hidden = false;
    tetapStatus('is-demo', 'Sedia digunakan',
      'Statistik di bawah ialah ilustrasi sebelum sambungan Google Sheets/Apps Script dihubungkan.');
    return DATA_DEMO;
  }

  /* ---------- Permulaan ---------- */

  // Butang yang tidak aktif memberi maklum balas, bukan membuka pautan kosong.
  document.addEventListener('click', (e) => {
    if (e.target.closest('a.disabled')) {
      e.preventDefault();
      toast('Pautan belum dimasukkan. Kemas kini config.js.');
    }
  });

  async function init() {
    renderHeader();
    renderPengisian();
    renderInfo();
    renderAnalisisPautan();
    renderCarta();
    tunjukHalaman();
  }

  // Setiap tab ialah halaman berasingan. Paparkan satu halaman sahaja mengikut hash URL.
  const HALAMAN = ['utama', 'pengisian', 'info', 'analisis'];

  function tunjukHalaman() {
    let halaman = location.hash.replace('#', '') || 'utama';
    if (!HALAMAN.includes(halaman)) halaman = 'utama';

    document.querySelectorAll('[data-page]').forEach((el) => {
      const tunjuk = el.dataset.page === halaman;
      el.classList.toggle('page-hidden', !tunjuk);
      // Kesan selak halaman setiap kali tab ditukar
      el.classList.remove('selak');
      if (tunjuk) { void el.offsetWidth; el.classList.add('selak'); }
    });
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.getAttribute('href') === '#' + halaman);
    });

    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', tunjukHalaman);

  document.addEventListener('DOMContentLoaded', init);
})();
