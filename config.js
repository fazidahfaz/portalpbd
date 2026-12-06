/* ==========================================================
   CONFIG: semua URL sistem, Google Sheets, Apps Script dan dokumen
   Kemas kini fail ini sahaja. Kosongkan ('') jika belum ada.
   Pautan kosong akan dipaparkan sebagai butang tidak aktif.
   ========================================================== */
const CONFIG = {
  namaSekolah: 'SMK Lunas',
  tajuk: 'PORTAL PBD SMK LUNAS',
  subtajuk: 'PENGURUSAN PENTAKSIRAN BILIK DARJAH 2027',
  tahun: '2027',

  // Logo rasmi sekolah: laluan fail (contoh 'assets/logo.png') atau URL.
  // Kosong = kotak 'LOGO' sementara.
  logoUrl: 'assets/logo-smkl.gif',

  // Data dashboard sebenar: URL Google Apps Script (web app) yang pulangkan JSON.
  // Kosong = paparan DATA DEMO.
  dataApi: '',

  // Sistem pengisian PBD sedia ada (tidak dibina semula)
  pengisian: {
    bukaSistem: '',
  },

  // Carta Organisasi Jawatankuasa PBD 2027 (jawatan sahaja, tiada nama)
  cartaOrganisasi: {
    tajuk: 'CARTA ORGANISASI JAWATANKUASA PENTAKSIRAN BILIK DARJAH (PBD) 2027',
    baris: [
      [{ label: 'PENGERUSI', jawatan: 'Pengetua', nama: 'Halifah binti Kasim', utama: true }],
      [{ label: 'TIMBALAN PENGERUSI', jawatan: 'Penolong Kanan Pentadbiran', nama: 'Azmi bin Razak' }],
      [
        { label: 'NAIB PENGERUSI I', jawatan: 'Penolong Kanan Hal Ehwal Murid', nama: 'Zahrah binti Mat' },
        { label: 'NAIB PENGERUSI II', jawatan: 'Penolong Kanan Kokurikulum', nama: 'EMELLIA BINTI MD DAZALI' },
        { label: 'NAIB PENGERUSI III', jawatan: 'Penolong Kanan Petang', nama: 'AHMAD ZAMRI BIN OMAR' },
        { label: 'NAIB PENGERUSI IV', jawatan: 'Penolong Kanan Pendidikan Khas', nama: 'Siti Khajar binti Lasimin' },
      ],
      [
        { label: 'JAMINAN KUALITI', jawatan: 'Guru Kanan Bahasa (Pemantauan)', nama: 'NOREHAN BINTI CHE HAMID' },
        { label: 'JAMINAN KUALITI', jawatan: 'Guru Kanan Kemanusiaan (Penyelarasan)', nama: 'RASHIDAH BINTI OTHMAN' },
        { label: 'JAMINAN KUALITI', jawatan: 'Guru Kanan Sains dan Matematik (Pementoran)', nama: 'LATIFAH BINTI AHMAD' },
        { label: 'JAMINAN KUALITI', jawatan: 'Guru Kanan Teknik Vokasional (Pengesanan)', nama: 'NOR ZANARIYAH BINTI AHMAD' },
      ],
      [
        { label: 'SETIAUSAHA', jawatan: 'Setiausaha I', nama: 'UMMI UMAIROH BINTI OTHMAN' },
        { label: 'PENOLONG', jawatan: 'Penolong Setiausaha I', nama: 'NUR HIDAYAH BINTI ABD RAHMAN' },
      ],
      [
        { label: 'SETIAUSAHA', jawatan: 'Setiausaha II', nama: 'NOOR SHAMILA BINTI ABD KHADIR' },
        { label: 'PENOLONG', jawatan: 'Penolong Setiausaha II', nama: 'SITI NURSHAFIQAH BINTI AMINUDDIN' },
      ],
    ],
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
