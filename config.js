/* ==========================================================
   CONFIG: semua URL sistem, Google Sheets, Apps Script dan dokumen
   Kemas kini fail ini sahaja. Kosongkan ('') jika belum ada.
   Pautan kosong akan dipaparkan sebagai butang tidak aktif.
   ========================================================== */
const CONFIG = {
  namaSekolah: 'SMK Lunas',
  tajuk: 'PORTAL PBD SMK LUNAS',
  subtajuk: 'PENGURUSAN PENTAKSIRAN BILIK DARJAH 2026',
  tahun: '2026',

  // Logo rasmi sekolah: laluan fail (contoh 'assets/logo.png') atau URL.
  // Kosong = kotak 'LOGO' sementara.
  logoUrl: '',

  // Data dashboard sebenar: URL Google Apps Script (web app) yang pulangkan JSON.
  // Kosong = paparan DATA DEMO.
  dataApi: '',

  // Sistem pengisian PBD sedia ada (tidak dibina semula)
  pengisian: {
    bukaSistem: '',
  },

  // Buku Panduan Pelaksanaan PBD (Canva rasmi)
  bukuPanduan: 'https://smkl.my.canva.site/pbd-smkl/panduan-pelaksanaan-pbd',

  // Pautan menu Analisis PBD
  analisis: {
    keseluruhan: '',
    tingkatan: '',
    kelas: '',
    mataPelajaran: '',
    tahapPenguasaanTP: '',
    senaraiKelasBelumLengkap: '',
    laporanKeseluruhan: '',
  },

  // Menu Info PBD: 3 kategori, 10 dokumen.
  // lihat: URL Google Drive untuk butang LIHAT.
  // muatTurun: URL muat turun, atau null jika tidak berkenaan (butang disembunyikan).
  infoPBD: [
    {
      kategori: 'A. PENGURUSAN PBD',
      dokumen: [
        { no: '01', nama: 'Surat Lantikan', ikon: '📄', lihat: '', muatTurun: '' },
        { no: '02', nama: 'Carta Organisasi', ikon: '🗂️', lihat: '', muatTurun: '' },
        { no: '03', nama: 'Takwim PBD', ikon: '🗓️', lihat: '', muatTurun: '' },
      ],
    },
    {
      kategori: 'B. PENJAMINAN MUTU',
      dokumen: [
        { no: '04', nama: 'Instrumen Penjaminan Mutu', ikon: '🛡️', lihat: '', muatTurun: '' },
        { no: '05', nama: 'Pertimbangan Profesional 1', ikon: '⚖️', lihat: '', muatTurun: '' },
        { no: '06', nama: 'Pertimbangan Profesional 2', ikon: '⚖️', lihat: '', muatTurun: '' },
      ],
    },
    {
      kategori: 'C. PELAPORAN DAN REKOD',
      dokumen: [
        { no: '07', nama: 'Jadual Pelaporan dalam IDME', ikon: '📅', lihat: '', muatTurun: '' },
        { no: '08', nama: 'Kehadiran', ikon: '🧾', lihat: '', muatTurun: null },
        { no: '09', nama: 'Laporan', ikon: '📊', lihat: '', muatTurun: '' },
        { no: '10', nama: 'Panduan Pengurusan PBD', ikon: '📘', lihat: 'https://smkl.my.canva.site/pbd-smkl/panduan-pelaksanaan-pbd', muatTurun: null },
      ],
    },
  ],
};
