// =====================================================================
// SISTEM SURAT LANTIKAN & AKUAN TERIMA PBD 2027 - SMK LUNAS
// Pasang dalam editor Apps Script yang dibuka dari sheet "SURAT LANTIKAN 2027".
// Deploy: Deploy > New deployment (Web app), Execute as: Me, Who has access: Anyone.
// =====================================================================

const CONFIG = {
  FOLDER_ID: '1kCC5ZyGBUTf5-5UWjYtkH0qqaRgeYiTi',
  FOLDER_SURAT: '13ygyOCQ7oniVG_B61it7fMnS8DO9krEk',   // folder LANTIKAN
  FOLDER_AKUAN: '1AnHrANhOtfB_T5eOGL8iJCZXZqUd35Iu',   // folder AKUAN
  SHEET_NAME: 'DATA',
  // ID Google Doc templat 4 halaman: hal 1-2 Pentaksir (surat + akuan), hal 3-4 Ketua Pentaksir (surat + akuan)
  TEMPLAT_ID: '1wX5VWzpDZua7FSCMMOlVcP1wU5yQYVlOv0UGsokSsa0',   // TEMPLAT SURAT LANTIKAN PBD 2027
  UJI_TEMPLAT: {   // diagnostik sementara: semak templat mana boleh dibuka DocumentApp
    V1: '16wGS6pS6UI2-aydoGi-saeogRIJFrwLWAdilTQlehrA', V2: '1fsFYSN5DPfa_lXAUHi8pEJllsDLtWrIOINN9OgZ7jss',
    V3: '1IRqabXoN3ymUwlXF55g3OP0eRXIA75LMoQbbUnV0ce4', V4: '13vrLSU6RUKu5H0k_UG3ZW_MI2_oS3g4GuihrkU7H03Y',
    V5: '1WZmsMY35gOBgE4RLym-yFKfrgMcF7mLkzQ09gAwpd5Q', BARU: '1wX5VWzpDZua7FSCMMOlVcP1wU5yQYVlOv0UGsokSsa0'
  },
  TEMPLAT_SENARAI: [
    '1wX5VWzpDZua7FSCMMOlVcP1wU5yQYVlOv0UGsokSsa0',   // TEMPLAT SURAT LANTIKAN PBD 2027 (format baharu, milik supbd)
    '1YkkruQfaZa1Jz0LHLsfmE2rfObLWl7n-94chyyCdpLA'    // 2027 Nama Sahaja s.u (sandaran)
  ],
  TAHUN: '2027',
  RUJ: '[RUJ SURAT]',
  TARIKH: '22 Januari 2027',
  PERTENGAHAN: '29 Jun hingga 30 Julai 2027',
  AKHIR_SESI: '12 Oktober hingga 6 November 2027',
  AKHIR_REKOD: '12 Oktober hingga 20 November 2027'
};

// Susunan lajur dalam sheet
const HEADERS = [
  'ID', 'Masa', 'Jenis Lantikan', 'Nama', 'Mata Pelajaran',
  'Status', 'Status Penerimaan', 'Status Akuan Terima', 'Tarikh Pengesahan',
  'Fail Surat (PDF)', 'Fail Akuan (PDF)'
];
const LAJUR = { ID: 1, MASA: 2, JENIS: 3, NAMA: 4, MP: 5, STATUS: 6, PENERIMAAN: 7, AKUAN: 8, PENGESAHAN: 9, FAIL_SURAT: 10, FAIL_AKUAN: 11 };

// Status yang dibenarkan
const ST = {
  BELUM_DIJANA: 'BELUM DIJANA',
  BELUM_JAWAB: 'BELUM MENJAWAB',
  TIDAK_TERIMA: 'TIDAK TERIMA',
  MENUNGGU: 'MENUNGGU AKUAN',
  SETUJU: 'SUDAH TERIMA'
};

// Tukar nama status lama (rekod sebelum tukaran) kepada nama baharu
function normStatus(t) {
  const peta = {
    'SURAT LANTIKAN DIJANA': ST.BELUM_JAWAB,
    'BELUM MEMBERI JAWAPAN': ST.BELUM_JAWAB,
    'MENUNGGU AKUAN TERIMA': ST.MENUNGGU,
    'SETUJU / DISAHKAN': ST.SETUJU
  };
  return peta[t] || t;
}

function doPost(e) {
  try {
    const p = e.parameter || {};
    const tindakan = p.tindakan || 'hantar';
    if (tindakan === 'hantar') return hantar(p);
    if (tindakan === 'jawab') return jawab(p);
    if (tindakan === 'sahkan') return sahkan(p);
    if (tindakan === 'semak') return semak(p);
    if (tindakan === 'senarai') return senarai();
    return respon({ ok: false, mesej: 'Tindakan tidak dikenali.' });
  } catch (err) {
    return respon({ ok: false, mesej: 'Ralat pelayan: ' + err.message });
  }
}

// ---------- Tindakan ----------

// 1. Jana surat lantikan: simpan rekod + jana PDF surat
function hantar(p) {
  const nama = (p.nama || '').trim();
  const jenis = p.jenis === 'Ketua Pentaksir' ? 'Ketua Pentaksir' : 'Pentaksir';
  const mapel = parseMapel(p.mapel);
  if (!nama || mapel.length === 0) {
    return respon({ ok: false, mesej: 'Sila lengkapkan nama dan sekurang-kurangnya satu mata pelajaran.' });
  }
  const sh = getSheet();
  const id = sh.getLastRow();                       // ID = nombor baris rekod
  const masa = new Date();
  sh.appendRow([id, masa, jenis, nama, mapel.join(', '), ST.BELUM_JAWAB, ST.BELUM_JAWAB, 'BELUM DIJANA', '', '', '']);
  const barisId = sh.getLastRow();
  sh.getRange(barisId, LAJUR.ID).setValue(barisId);

  const urlSurat = janaFail('SURAT LANTIKAN - ' + nama + ' - ' + jenis + ' - 2027', jenis, 'surat', nama, null, mapel);
  sh.getRange(barisId, LAJUR.FAIL_SURAT).setValue(urlSurat);
  // Akuan dijana selepas guru menekan YA (lihat jawab)
  return respon({ ok: true, id: barisId, status: ST.BELUM_JAWAB, penerimaan: ST.BELUM_JAWAB, fail: urlSurat, failAkuan: '', mesej: 'Surat lantikan telah dijana.' });
}

// 2. Jawapan guru: YA atau TIDAK
function jawab(p) {
  const rekod = cariRekod(p.id);
  if (!rekod) return respon({ ok: false, mesej: 'Rekod tidak dijumpai.' });
  const jawapan = (p.jawapan || '').toUpperCase();

  if (jawapan === 'TIDAK') {
    rekod.sh.getRange(rekod.baris, LAJUR.STATUS).setValue(ST.TIDAK_TERIMA);
    rekod.sh.getRange(rekod.baris, LAJUR.PENERIMAAN).setValue(ST.TIDAK_TERIMA);
    rekod.sh.getRange(rekod.baris, LAJUR.AKUAN).setValue('TIDAK TERIMA');
    return respon({ ok: true, status: ST.TIDAK_TERIMA, penerimaan: ST.TIDAK_TERIMA, mesej: 'Status dicatat: tidak menerima pelantikan.' });
  }
  if (jawapan === 'YA') {
    // Jana akuan terima hanya sekali, selepas YA (elak fail berganda)
    let urlAkuan = rekod.sh.getRange(rekod.baris, LAJUR.FAIL_AKUAN).getValue();
    if (!urlAkuan) {
      const nama = rekod.sh.getRange(rekod.baris, LAJUR.NAMA).getValue();
      const jenis = rekod.sh.getRange(rekod.baris, LAJUR.JENIS).getValue();
      urlAkuan = janaFail('AKUAN TERIMA - ' + nama + ' - ' + jenis + ' - 2027', jenis, 'akuan', nama, null, rekod.sh.getRange(rekod.baris, LAJUR.MP).getValue());
      rekod.sh.getRange(rekod.baris, LAJUR.FAIL_AKUAN).setValue(urlAkuan);
    }
    rekod.sh.getRange(rekod.baris, LAJUR.STATUS).setValue(ST.MENUNGGU);
    rekod.sh.getRange(rekod.baris, LAJUR.PENERIMAAN).setValue('YA, SAYA TERIMA');
    rekod.sh.getRange(rekod.baris, LAJUR.AKUAN).setValue(ST.MENUNGGU);
    return respon({ ok: true, status: ST.MENUNGGU, penerimaan: 'YA, SAYA TERIMA', akuan: ST.MENUNGGU, fail: urlAkuan, mesej: 'Akuan terima dijana untuk semakan.' });
  }
  return respon({ ok: false, mesej: 'Jawapan tidak sah.' });
}

// 3. Pengesahan akhir: SETUJU
function sahkan(p) {
  const rekod = cariRekod(p.id);
  if (!rekod) return respon({ ok: false, mesej: 'Rekod tidak dijumpai.' });
  if (normStatus(rekod.sh.getRange(rekod.baris, LAJUR.STATUS).getValue()) === ST.SETUJU) {
    return respon({ ok: true, status: ST.SETUJU, penerimaan: 'SETUJU', akuan: 'AKUAN TERIMA DISAHKAN',
      pengesahan: rekod.sh.getRange(rekod.baris, LAJUR.PENGESAHAN).getDisplayValue(),
      fail: rekod.sh.getRange(rekod.baris, LAJUR.FAIL_AKUAN).getValue(), mesej: 'Penerimaan telah disahkan sebelum ini.' });
  }
  const sekarang = new Date();
  const cap = Utilities.formatDate(sekarang, 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm:ss');
  rekod.sh.getRange(rekod.baris, LAJUR.PENERIMAAN).setValue('SETUJU');
  rekod.sh.getRange(rekod.baris, LAJUR.AKUAN).setValue('AKUAN TERIMA DISAHKAN');
  rekod.sh.getRange(rekod.baris, LAJUR.STATUS).setValue(ST.SETUJU);
  rekod.sh.getRange(rekod.baris, LAJUR.PENGESAHAN).setValue(cap);
  // Jana semula akuan terima bersama perakuan dan rekod pengesahan digital
  const nama = rekod.sh.getRange(rekod.baris, LAJUR.NAMA).getValue();
  const jenis = rekod.sh.getRange(rekod.baris, LAJUR.JENIS).getValue();
  const mapel = rekod.sh.getRange(rekod.baris, LAJUR.MP).getValue();
  let urlAkuan = rekod.sh.getRange(rekod.baris, LAJUR.FAIL_AKUAN).getValue();
  try {
    urlAkuan = janaFail('AKUAN TERIMA - ' + nama + ' - ' + jenis + ' - 2027', jenis, 'akuan', nama, { mapel: senaraiMapel(mapel), masa: cap, id: rekod.baris }, mapel);
    rekod.sh.getRange(rekod.baris, LAJUR.FAIL_AKUAN).setValue(urlAkuan);
  } catch (e) { /* kekalkan akuan sedia ada jika gagal */ }
  return respon({ ok: true, fail: urlAkuan, status: ST.SETUJU, penerimaan: 'SETUJU', akuan: 'AKUAN TERIMA DISAHKAN', pengesahan: cap, mesej: 'Penerimaan disahkan.' });
}

// 4. Semak status rekod (untuk muat semula halaman)
function semak(p) {
  const rekod = cariRekod(p.id);
  if (!rekod) return respon({ ok: false, mesej: 'Rekod tidak dijumpai.' });
  const v = rekod.sh.getRange(rekod.baris, 1, 1, HEADERS.length).getValues()[0];
  return respon({
    ok: true,
    nama: v[LAJUR.NAMA - 1], jenis: v[LAJUR.JENIS - 1], mapel: v[LAJUR.MP - 1],
    status: normStatus(v[LAJUR.STATUS - 1]), penerimaan: normStatus(v[LAJUR.PENERIMAAN - 1]),
    akuan: v[LAJUR.AKUAN - 1], pengesahan: v[LAJUR.PENGESAHAN - 1],
    failSurat: v[LAJUR.FAIL_SURAT - 1], failAkuan: v[LAJUR.FAIL_AKUAN - 1]
  });
}

// 5. Senarai semua rekod (untuk dashboard, rekod, laporan)
function senarai() {
  const sh = getSheet();
  const last = sh.getLastRow();
  if (last < 2) return respon({ ok: true, rekod: [] });
  const data = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const rekod = data.map((v) => ({
    id: v[LAJUR.ID - 1], jenis: v[LAJUR.JENIS - 1], nama: v[LAJUR.NAMA - 1], mapel: v[LAJUR.MP - 1],
    status: normStatus(v[LAJUR.STATUS - 1]), penerimaan: normStatus(v[LAJUR.PENERIMAAN - 1]), akuan: v[LAJUR.AKUAN - 1],
    pengesahan: v[LAJUR.PENGESAHAN - 1], failSurat: v[LAJUR.FAIL_SURAT - 1], failAkuan: v[LAJUR.FAIL_AKUAN - 1]
  }));
  return respon({ ok: true, rekod: rekod });
}

// ---------- Sheet ----------

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0b1f4b').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function cariRekod(id) {
  const n = parseInt(id, 10);
  if (!n || n < 2) return null;
  const sh = getSheet();
  if (n > sh.getLastRow()) return null;
  const v = sh.getRange(n, 1, 1, HEADERS.length).getValues()[0];
  return { sh: sh, baris: n, jenis: v[LAJUR.JENIS - 1], nama: v[LAJUR.NAMA - 1], mapel: v[LAJUR.MP - 1] };
}

function parseMapel(raw) {
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean);
  try {
    const arr = JSON.parse(raw || '[]');
    return arr.map((s) => String(s).trim()).filter(Boolean);
  } catch (err) {
    return String(raw || '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  }
}

// ---------- PDF ----------

// Simpan elemen [dari, hingga) dalam dokumen. Apps Script tidak benarkan buang perenggan terakhir.
function potong(body, dari, hingga) {
  const n = body.getNumChildren();
  if (hingga < n) {
    for (let i = n - 2; i >= hingga; i--) body.removeChild(body.getChild(i));
    const akhir = body.getChild(body.getNumChildren() - 1);
    if (akhir.getType() === DocumentApp.ElementType.PARAGRAPH) akhir.asParagraph().clear();
  }
  for (let i = dari - 1; i >= 0; i--) body.removeChild(body.getChild(i));
}

function cariPerenggan(body, fungsi) {
  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    if (el.getType() === DocumentApp.ElementType.PARAGRAPH && fungsi(el.asParagraph().getText().trim())) return i;
  }
  return -1;
}

// Salin templat, gantikan placeholder, pilih bahagian (Pentaksir/Ketua, surat/akuan), eksport PDF.
function janaFail(namaFail, jenis, bahagian, nama, rekodDigital, mapel) {
  const ralat = [];
  for (const idTemplat of CONFIG.TEMPLAT_SENARAI) {
    const st = { langkah: 'mula', salinan: null, ralatSebelum: ralat.slice() };
    try {
      return janaDariTemplat(idTemplat, st, namaFail, jenis, bahagian, nama, rekodDigital, mapel);
    } catch (e) {
      ralat.push(idTemplat.slice(0, 6) + ' @' + st.langkah + ': ' + (e && e.message ? e.message : e));
      if (st.salinan) { try { st.salinan.setTrashed(true); } catch (x) {} }
    }
  }
  throw new Error(ralat.join(' || '));
}

function ujiTemplat(folder) {
  const hasil = [];
  Object.keys(CONFIG.UJI_TEMPLAT || {}).forEach(k => {
    let s = null;
    try {
      s = DriveApp.getFileById(CONFIG.UJI_TEMPLAT[k]).makeCopy('UJI ' + k + ' (sementara)', folder);
      try { DocumentApp.openById(s.getId()); hasil.push(k + ':OK'); }
      catch (e) { hasil.push(k + ':GAGAL buka'); }
    } catch (e) { hasil.push(k + ':GAGAL salin'); }
    if (s) { try { s.setTrashed(true); } catch (e) {} }
  });
  return hasil.join(' ');
}

function janaDariTemplat(idTemplat, st, namaFail, jenis, bahagian, nama, rekodDigital, mapel) {
  st.langkah = 'folder';
  const folder = DriveApp.getFolderById(bahagian === 'akuan' ? CONFIG.FOLDER_AKUAN : CONFIG.FOLDER_SURAT);
  st.langkah = 'salin';
  const salinan = DriveApp.getFileById(idTemplat).makeCopy(namaFail + ' (sementara)', folder);
  st.salinan = salinan;
  st.langkah = 'buka';
  let doc = null, e0 = null;
  for (let cubaan = 0; cubaan < 3 && !doc; cubaan++) {
    try { doc = DocumentApp.openById(salinan.getId()); }
    catch (e) { e0 = e; Utilities.sleep(1200 * (cubaan + 1)); }
  }
  if (!doc) throw e0;
  const templatDipakai = idTemplat;
  st.langkah = 'isi';
  const body = doc.getBody();

  const ganti = { NAMA: nama, MATA_PELAJARAN: senaraiMapel(mapel), RUJ: CONFIG.RUJ, TARIKH: CONFIG.TARIKH, TAHUN: CONFIG.TAHUN,
                  PERTENGAHAN: CONFIG.PERTENGAHAN, AKHIR_SESI: CONFIG.AKHIR_SESI, AKHIR_REKOD: CONFIG.AKHIR_REKOD };
  samakanFonMapel(body);
  // Baris nama penerima sentiasa rata kiri (elak perkataan terpisah jauh bila templat guna justify)
  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    if (el.getType() === DocumentApp.ElementType.PARAGRAPH && el.asParagraph().getText().replace(/[\u200B\s]+/g, ' ').trim() === String(nama).trim()) {
      el.asParagraph().setAlignment(DocumentApp.HorizontalAlignment.LEFT);
    }
  }
  Object.keys(ganti).forEach(k => body.replaceText('\\{\\{' + k + '\\}\\}', ganti[k]));

  // 1. Pisahkan blok Pentaksir (hal 1-2) dan Ketua (hal 3-4) pada "Ruj. Kami" sebelum "PELANTIKAN SEBAGAI KETUA".
  const kIdx = cariPerenggan(body, t => t.indexOf('PELANTIKAN SEBAGAI KETUA') === 0);
  if (kIdx < 0) throw new Error('Templat tidak sah: tajuk Ketua Pentaksir tidak dijumpai.');
  let rIdx = -1;
  for (let i = kIdx - 1; i >= 0; i--) {
    const el = body.getChild(i);
    if (el.getType() === DocumentApp.ElementType.PARAGRAPH && el.asParagraph().getText().indexOf('Ruj. Kami') >= 0) { rIdx = i; break; }
  }
  if (rIdx < 0) throw new Error('Templat tidak sah: penanda blok Ketua tidak dijumpai.');
  const n = body.getNumChildren();
  if (jenis === 'Ketua Pentaksir') potong(body, rIdx, n);
  else potong(body, 0, rIdx);

  // 2. Dalam blok terpilih, pisahkan surat (atas) dan akuan (bawah) pada "Pengetua,".
  const pIdx = cariPerenggan(body, t => t === 'Pengetua,');
  if (pIdx < 0) throw new Error('Templat tidak sah: penanda akuan tidak dijumpai.');
  // Ruj & Tarikh di hujung surat (sebelum "Pengetua,") ialah milik halaman akuan.
  let rfIdx = -1;
  for (let i = pIdx - 1; i >= 0; i--) {
    const el = body.getChild(i);
    if (el.getType() === DocumentApp.ElementType.PARAGRAPH && el.asParagraph().getText().indexOf('Ruj. Kami') >= 0) { rfIdx = i; break; }
  }
  if (rfIdx < 0) throw new Error('Templat tidak sah: penanda ruj akuan tidak dijumpai.');
  if (bahagian === 'surat') {
    // Buang baris kosong berlebihan supaya surat muat satu halaman A4.
    let L = rfIdx - 1;
    while (L > 0) {
      const el = body.getChild(L);
      if (el.getType() === DocumentApp.ElementType.PARAGRAPH && el.asParagraph().getText().trim() === '') L--;
      else break;
    }
    potong(body, 0, L + 1);
  } else {
    potong(body, rfIdx, body.getNumChildren());
  }
  satuHalaman(body);
  // Footer templat = makluman pelantikan digital. Untuk akuan, tukar kepada teks pengesahan digital.
  if (bahagian === 'akuan') {
    const kaki = doc.getFooter();
    if (kaki) {
      const teks = ['PENGESAHAN PENERIMAAN SECARA DIGITAL',
        'Akuan penerimaan ini dibuat secara elektronik melalui Sistem Pengurusan Surat Lantikan PBD SMK Lunas.',
        'Pengesahan ini direkodkan bersama nama penerima serta tarikh dan masa pengesahan sebagai rekod rasmi penerimaan pelantikan.'];
      if (rekodDigital) teks.push('Rekod Pengesahan Digital — Nama: ' + nama + ' | Jawatan: ' + jenis + ' | Mata Pelajaran: ' + rekodDigital.mapel
        + ' | Status: SETUJU MENERIMA | Tarikh dan Masa: ' + rekodDigital.masa + ' | ID Rekod: ' + rekodDigital.id);
      const pp = [];
      for (let i = 0; i < kaki.getNumChildren(); i++) if (kaki.getChild(i).getType() === DocumentApp.ElementType.PARAGRAPH) pp.push(kaki.getChild(i).asParagraph());
      teks.forEach((t, k) => {
        let p = pp[k];
        if (!p) { p = kaki.appendParagraph(''); pp.push(p); }
        p.editAsText().setText(t);
        p.editAsText().setFontFamily('Arial').setFontSize(7).setBold(k === 0);
      });
    }
  }

  st.langkah = 'simpan';
  doc.saveAndClose();
  st.langkah = 'eksport PDF';
  const pdf = DriveApp.getFileById(doc.getId()).getAs(MimeType.PDF).setName(namaFail + '.pdf');
  st.langkah = 'cipta PDF';
  const fail = folder.createFile(pdf);
  let uji = '';
  if (bahagian === 'surat') { try { uji = ' | UJI: ' + ujiTemplat(folder); } catch (e) { uji = ' | UJI ralat: ' + e; } }
  try { fail.setDescription('Templat: ' + templatDipakai + (st.ralatSebelum.length ? ' | Gagal: ' + st.ralatSebelum.join(' || ') : '') + uji); } catch (e) {}
  // PDF boleh dilihat oleh sesiapa yang ada pautan (diperlukan untuk pratonton di borang)
  st.langkah = 'kongsi PDF';
  try { fail.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.log('Kongsi gagal: ' + e); }
  st.langkah = 'buang salinan';
  try { DriveApp.getFileById(doc.getId()).setTrashed(true); } catch (e) { console.log('Buang salinan gagal: ' + e); }
  return fail.getUrl();
}

// Pastikan setiap PDF satu halaman: buang page break dan baris kosong di hujung.
function satuHalaman(body) {
  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    const p = el.asParagraph();
    for (let j = p.getNumChildren() - 1; j >= 0; j--) {
      if (p.getChild(j).getType() === DocumentApp.ElementType.PAGE_BREAK) p.removeChild(p.getChild(j));
    }
  }
  while (body.getNumChildren() > 1) {
    const akhir = body.getChild(body.getNumChildren() - 1);
    if (akhir.getType() !== DocumentApp.ElementType.PARAGRAPH || akhir.asParagraph().getText().trim() !== '') break;
    try { body.removeChild(akhir); } catch (e) { break; }
  }
  // Perenggan terakhir yang tidak boleh dibuang dikecilkan supaya tidak menolak ke halaman kedua.
  const akhir = body.getChild(body.getNumChildren() - 1);
  if (akhir.getType() === DocumentApp.ElementType.PARAGRAPH && akhir.asParagraph().getText().trim() === '') {
    const p = akhir.asParagraph();
    p.clear();
    p.setSpacingBefore(0).setSpacingAfter(0).setLineSpacing(0.5);
    p.editAsText().setFontSize(1);
  }
  body.setMarginBottom(Math.min(body.getMarginBottom(), 36));
}

// Tambah blok teks kecil di hujung dokumen (makluman / perakuan digital).
function tambahBlok(body, tajuk, perenggan) {
  const t = body.appendParagraph(tajuk);
  t.editAsText().setFontSize(8).setBold(true);
  t.setSpacingBefore(6).setSpacingAfter(1).setLineSpacing(1);
  perenggan.forEach((teks) => {
    const p = body.appendParagraph(teks);
    p.editAsText().setFontSize(7.5).setBold(false);
    p.setSpacingBefore(0).setSpacingAfter(1).setLineSpacing(1).setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
  });
}

// Senarai MP dengan koma, dan "dan" sebelum yang terakhir: "Sains, Matematik dan Sejarah"
function senaraiMapel(mp) {
  const a = (Array.isArray(mp) ? mp : String(mp || '').split(','))
    .map((x) => String(x).trim()).filter(Boolean);
  if (a.length <= 1) return a.join('');
  return a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1];
}

// Fon {{MATA_PELAJARAN}} disamakan dengan teks surat (templat guna fon kod).
function samakanFonMapel(body) {
  let fon = null;
  const rujuk = body.findText('Sekolah Menengah Kebangsaan Lunas');
  if (rujuk) fon = rujuk.getElement().asText().getFontFamily(rujuk.getStartOffset());
  if (!fon) return;
  let jumpa = body.findText('\\{\\{MATA_PELAJARAN\\}\\}');
  while (jumpa) {
    jumpa.getElement().asText().setFontFamily(jumpa.getStartOffset(), jumpa.getEndOffsetInclusive(), fon);
    jumpa = body.findText('\\{\\{MATA_PELAJARAN\\}\\}', jumpa);
  }
}

// Muatkan surat/akuan dalam satu halaman tanpa hilang susunan:
// jarak baris tunggal, tiada jarak tambahan selepas perenggan, dan baris kosong berganda dijadikan satu.
function padatkan(body) {
  let kosongSelepas = false;   // perenggan di bawah (sudah diproses) kosong?
  for (let i = body.getNumChildren() - 2; i >= 0; i--) {
    const el = body.getChild(i);
    if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) { kosongSelepas = false; continue; }
    const p = el.asParagraph();
    let adaImej = p.getPositionedImages().length > 0;
    for (let j = 0; j < p.getNumChildren() && !adaImej; j++) {
      const t = p.getChild(j).getType();
      if (t === DocumentApp.ElementType.INLINE_IMAGE || t === DocumentApp.ElementType.INLINE_DRAWING) adaImej = true;
    }
    const kosong = p.getText().trim() === '' && !adaImej;
    if (kosong && kosongSelepas) {
      try { body.removeChild(p); continue; } catch (e) {}
    }
    p.setLineSpacing(1).setSpacingBefore(0).setSpacingAfter(0);
    kosongSelepas = kosong;
  }
}

// Telefon, Email Rasmi, Ruj. Kami dan Tarikh dirapatkan ke kanan (buang ruang kosong di depan).
function rapatKanan(doc, body) {
  const kanan = DocumentApp.HorizontalAlignment.RIGHT;
  const bersih = (p) => {
    const t = p.editAsText();
    const teks = t.getText();
    const m = teks.match(/^\s+/);
    if (m) t.deleteText(0, m[0].length - 1);
    const akhir = t.getText().match(/\s+$/);
    if (akhir) { const n = t.getText().length; t.deleteText(n - akhir[0].length, n - 1); }
  };
  // Badan surat: Ruj. Kami dan Tarikh
  for (let i = 0; i < body.getNumChildren(); i++) {
    const el = body.getChild(i);
    if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    const p = el.asParagraph();
    const teks = p.getText().trim();
    if (/^Ruj\.?\s*Kami/i.test(teks) || /^Tarikh\s*:/i.test(teks)) { bersih(p); p.setAlignment(kanan); p.setIndentStart(0).setIndentFirstLine(0); }
  }
  // Kepala surat: Telefon dan Email Rasmi
  const kepala = doc.getHeader();
  if (!kepala) return;
  for (let i = kepala.getNumChildren() - 1; i >= 0; i--) {
    const el = kepala.getChild(i);
    if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    const p = el.asParagraph();
    const teks = p.getText();
    const iTel = teks.indexOf('Telefon');
    if (iTel > 0 && teks.slice(0, iTel).trim() !== '') {
      // Pisahkan "KEDAH DARUL AMAN." (kiri) dan "Telefon ..." (kanan)
      const salin = p.copy();
      kepala.insertParagraph(i + 1, salin);
      const t1 = p.editAsText(); t1.deleteText(iTel, t1.getText().length - 1);
      bersih(p);
      const t2 = salin.editAsText(); t2.deleteText(0, iTel - 1);
      bersih(salin); salin.setAlignment(kanan);
    } else if (/^\s*(Telefon|Email Rasmi)/.test(teks)) {
      bersih(p); p.setAlignment(kanan); p.setIndentStart(0).setIndentFirstLine(0);
    }
  }
}

function respon(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
