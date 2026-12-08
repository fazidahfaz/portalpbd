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
  TEMPLAT_ID: '1YkkruQfaZa1Jz0LHLsfmE2rfObLWl7n-94chyyCdpLA',   // 2027 Nama Sahaja s.u
  TEMPLAT_SENARAI: [
    '1YkkruQfaZa1Jz0LHLsfmE2rfObLWl7n-94chyyCdpLA'    // 2027 Nama Sahaja s.u (dibina semula oleh binaTemplat)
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
  // Elak rekod berganda: jika nama + jawatan yang sama dihantar dalam 15 minit lepas, pulangkan rekod itu.
  const akhir = sh.getLastRow();
  if (akhir > 1) {
    const mula = Math.max(2, akhir - 30);
    const data = sh.getRange(mula, 1, akhir - mula + 1, sh.getLastColumn()).getValues();
    for (let i = data.length - 1; i >= 0; i--) {
      const v = data[i];
      const baru = v[LAJUR.MASA - 1] instanceof Date && (Date.now() - v[LAJUR.MASA - 1].getTime()) < 15 * 60 * 1000;
      if (baru && String(v[LAJUR.NAMA - 1]).trim().toLowerCase() === nama.toLowerCase() && v[LAJUR.JENIS - 1] === jenis && v[LAJUR.FAIL_SURAT - 1]) {
        const b = mula + i;
        return respon({ ok: true, id: b, status: normStatus(v[LAJUR.STATUS - 1]), penerimaan: normStatus(v[LAJUR.PENERIMAAN - 1]),
          fail: v[LAJUR.FAIL_SURAT - 1], failAkuan: v[LAJUR.FAIL_AKUAN - 1] || '', mesej: 'Surat lantikan anda sudah dijana sebelum ini.' });
      }
    }
  }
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
  const uji = '';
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


// ============================================================================
// BINA TEMPLAT (jalankan SEKALI dari editor: pilih "binaTemplat" → Run)
// Menulis semula isi templat s.u dalam format satu halaman A4:
// margin 1.4 cm, Arial 10, kop sebaris logo, jadual di tengah, makluman digital di footer.
// Satu salinan sandaran templat asal dibuat dahulu dalam folder yang sama.
// ============================================================================
function binaTemplat() {
  const fail = DriveApp.getFileById(CONFIG.TEMPLAT_ID);
  const induk = fail.getParents().hasNext() ? fail.getParents().next() : DriveApp.getRootFolder();
  fail.makeCopy(fail.getName() + ' (SANDARAN ' + Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyyMMdd HHmm') + ')', induk);

  const doc = DocumentApp.openById(CONFIG.TEMPLAT_ID);
  const body = doc.getBody();
  const CM = 28.3465, M = 1.4 * CM;
  body.setPageWidth(595.28).setPageHeight(841.89)
      .setMarginTop(M).setMarginBottom(M).setMarginLeft(M).setMarginRight(M);

  const FON = 'Arial', SZ = 10, G = 8;
  const J = DocumentApp.HorizontalAlignment;
  const gaya = (p, o) => {
    o = o || {};
    p.setSpacingBefore(o.sebelum || 0.1).setSpacingAfter(0.1).setLineSpacing(1)
     .setIndentStart(o.indent || 0).setIndentFirstLine(o.indentPertama === undefined ? (o.indent || 0) : o.indentPertama).setIndentEnd(0)
     .setAlignment(o.jajar || J.JUSTIFY);
    const A = DocumentApp.Attribute, at = {};
    at[A.FONT_FAMILY] = FON; at[A.FONT_SIZE] = o.saiz || SZ; at[A.BOLD] = !!o.tebal; at[A.ITALIC] = false;
    at[A.UNDERLINE] = false; at[A.FOREGROUND_COLOR] = '#000000';
    at[A.SPACING_BEFORE] = o.sebelum || 0.1; at[A.SPACING_AFTER] = 0.1; at[A.LINE_SPACING] = 1;
    p.setAttributes(at);
    const t = p.editAsText();
    if (t.getText().length) t.setFontFamily(0, t.getText().length - 1, FON).setFontSize(0, t.getText().length - 1, o.saiz || SZ).setBold(0, t.getText().length - 1, !!o.tebal);
    return p;
  };
  const para = (teks, o) => gaya(body.appendParagraph(teks), o);
  const tebalSebahagian = (p, teks) => {   // tebalkan sebahagian teks dalam perenggan
    const t = p.editAsText(), i = t.getText().indexOf(teks);
    if (i >= 0) t.setBold(i, i + teks.length - 1, true);
  };
  const bernombor = (n, teks) => para(n + '\t' + teks, { sebelum: G, indent: 0, indentPertama: 0 });

  const rujTarikh = () => { para('Ruj. Kami : SMKL 600-4/2/4 (     )', { jajar: J.RIGHT }); para('Tarikh : 22 Januari 2027', { jajar: J.RIGHT }); };
  const penerima = () => {
    para('{{NAMA}}', { sebelum: G, jajar: J.LEFT, tebal: true });
    tebalSebahagian(para('Mata Pelajaran : {{MATA_PELAJARAN}}', { jajar: J.LEFT }), '{{MATA_PELAJARAN}}');
    para('Sekolah Menengah Kebangsaan Lunas,', { jajar: J.LEFT });
    para('09600 Lunas, Kedah.', { jajar: J.LEFT });
  };
  const alamatPengetua = () => {
    para('Pengetua,', { sebelum: G, jajar: J.LEFT });
    para('Sekolah Menengah Kebangsaan Lunas,', { jajar: J.LEFT });
    para('09600 Lunas, Kedah.', { jajar: J.LEFT });
  };
  const penutup = (pengetua, namaAkuan) => {
    para('Sekian, terima kasih.', { sebelum: G });
    para('"MALAYSIA MADANI"', { sebelum: G, tebal: true, jajar: J.LEFT });
    para('"BERKHIDMAT UNTUK NEGARA"', { tebal: true, jajar: J.LEFT });
    para('"PENDIDIKAN CEMERLANG KEDAH GEMILANG"', { tebal: true, jajar: J.LEFT });
    para('Saya yang menjalankan amanah,', { sebelum: G, jajar: J.LEFT });
    if (pengetua) {
      para('HALIFAH BINTI KASIM', { sebelum: 28, tebal: true, jajar: J.LEFT });
      para('Pengetua', { jajar: J.LEFT });
      para('Sekolah Menengah Kebangsaan Lunas', { jajar: J.LEFT });
      para('Kedah Darul Aman', { jajar: J.LEFT });
    }
    if (namaAkuan) {
      para('.......................................................', { sebelum: 28, jajar: J.LEFT });
      para('({{NAMA}})', { tebal: true, jajar: J.LEFT });
    }
  };
  const jadual = () => {
    const data = [
      ['Perkara', 'Tarikh Pelaksanaan'],
      ['Pelaksanaan PBD – Membina instrumen dan mentaksir murid berdasarkan Tahap Penguasaan dalam DSKP', 'Sepanjang tahun'],
      ['Perekodan dan pelaporan PBD dalam Modul SPPB bagi pertengahan tahun 2027', '29 Jun hingga 30 Julai 2027'],
      ['Pelaksanaan Pentaksiran Akhir Sesi Akademik 2027', '12 Oktober hingga 6 November 2027'],
      ['Perekodan dan pelaporan PBD dalam Modul SPPB bagi akhir 2027', '12 Oktober hingga 20 November 2027']
    ];
    para('', { sebelum: 0 });
    const t = body.appendTable(data);
    t.setBorderWidth(1).setBorderColor('#000000');
    t.setColumnWidth(0, 330).setColumnWidth(1, 150);
    for (let r = 0; r < t.getNumRows(); r++) {
      for (let c = 0; c < 2; c++) {
        const sel = t.getCell(r, c);
        sel.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(4).setPaddingRight(4)
           .setVerticalAlignment(DocumentApp.VerticalAlignment.CENTER);
        for (let k = 0; k < sel.getNumChildren(); k++) {
          const p = sel.getChild(k).asParagraph();
          gaya(p, { jajar: (r === 0 || c === 1) ? J.CENTER : J.LEFT, tebal: r === 0 });
        }
      }
    }
  };

  // Kosongkan badan templat
  body.appendParagraph('');
  while (body.getNumChildren() > 1) body.removeChild(body.getChild(0));
  const pertama = body.getChild(0).asParagraph();

  // 1. Surat Pentaksir
  rujTarikh(); penerima();
  para('Tuan/Puan,', { sebelum: G, jajar: J.LEFT });
  para('PELANTIKAN SEBAGAI PENTAKSIR PENTAKSIRAN BILIK DARJAH (PBD) BAGI TAHUN 2027', { sebelum: G, tebal: true, jajar: J.LEFT });
  para('Perkara di atas adalah dirujuk.', { sebelum: G });
  bernombor('2.', 'Sukacitanya dimaklumkan bahawa tuan/puan telah dilantik sebagai PENTAKSIR SEKOLAH untuk melaksanakan Pentaksiran Bilik Darjah (PBD) SMK Lunas bagi tahun 2027.');
  bernombor('3.', 'Pelaksanaan, perekodan dan pelaporan PBD ini hendaklah dilaksanakan melalui Sistem Pengurusan Pentaksiran Bersepadu (SPPB) Kementerian Pendidikan Malaysia seperti ketetapan berikut:');
  jadual();
  bernombor('4.', 'Diharapkan dengan pelantikan ini, tuan/puan dapat melaksanakan tugas tersebut sebaiknya dan penuh dedikasi mengikut panduan yang telah ditetapkan.');
  penutup(true, false);
  body.appendPageBreak();

  // 2. Akuan Pentaksir
  rujTarikh(); alamatPengetua();
  para('Tuan / Puan,', { sebelum: G, jajar: J.LEFT });
  para('AKUAN TERIMA PELANTIKAN SEBAGAI PENTAKSIR PENTAKSIRAN BILIK DARJAH (PBD) BAGI TAHUN 2027', { sebelum: G, tebal: true, jajar: J.LEFT });
  const a1 = para('Saya, {{NAMA}}, Mata Pelajaran : {{MATA_PELAJARAN}}', { sebelum: G });
  tebalSebahagian(a1, '{{NAMA}}'); tebalSebahagian(a1, '{{MATA_PELAJARAN}}');
  para('Dengan sukacitanya menerima perlantikan jawatan di atas bagi tahun 2027 melalui surat bilangan: SMKL 600-4/2/4 (     ) bertarikh 22 Januari 2027.');
  penutup(false, true);
  body.appendPageBreak();

  // 3. Surat Ketua Pentaksir
  rujTarikh(); penerima();
  para('Tuan / Puan,', { sebelum: G, jajar: J.LEFT });
  para('PELANTIKAN SEBAGAI KETUA PENTAKSIR PENTAKSIRAN BILIK DARJAH (PBD)', { sebelum: G, tebal: true, jajar: J.LEFT });
  para('Dengan hormatnya perkara di atas dirujuk.', { sebelum: G });
  bernombor('2.', 'Sukacitanya dimaklumkan bahawa tuan/puan telah dilantik sebagai KETUA PENTAKSIR SEKOLAH untuk melaksanakan Pentaksiran Bilik Darjah (PBD) SMK Lunas bagi tahun 2027.');
  bernombor('3.', 'Dengan perlantikan ini bermakna tuan/puan secara rasminya bertanggungjawab atas perjalanan dan kegiatan unit tersebut dan berkuasa merancang, melaksana dan menilai setiap aktiviti bagi mencapai tujuan dan matlamat unit.');
  bernombor('4.', 'Semoga dengan perlantikan ini, tuan/puan dapat melaksanakan amanah dan tanggungjawab yang diberikan ini secara profesional dengan penuh komitmen, cekap dan berkesan dan seterusnya dapat meningkatkan prestasi unit Jawatankuasa Induk Pentaksiran Berasaskan Sekolah (PBS).');
  penutup(true, false);
  body.appendPageBreak();

  // 4. Akuan Ketua Pentaksir
  rujTarikh(); alamatPengetua();
  para('Tuan / Puan,', { sebelum: G, jajar: J.LEFT });
  para('AKUAN TERIMA PELANTIKAN SEBAGAI KETUA PENTAKSIR PENTAKSIRAN BILIK DARJAH (PBD) BAGI TAHUN 2027', { sebelum: G, tebal: true, jajar: J.LEFT });
  const a2 = para('Saya, {{NAMA}}, Mata Pelajaran : {{MATA_PELAJARAN}}', { sebelum: G });
  tebalSebahagian(a2, '{{NAMA}}'); tebalSebahagian(a2, '{{MATA_PELAJARAN}}');
  para('Dengan sukacitanya menerima perlantikan jawatan di atas bagi tahun 2027 melalui surat bilangan: SMKL 600-4/2/4 (     ) bertarikh 22 Januari 2027.');
  penutup(false, true);

  try { body.removeChild(pertama); } catch (e) {}

  // Kepala surat: Arial 10 seragam; Telefon sebaris KEDAH; Email di bawah, rapat kanan.
  const kepala = doc.getHeader();
  if (kepala) {
    for (let i = kepala.getNumChildren() - 1; i >= 0; i--) {
      const el = kepala.getChild(i);
      if (el.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
      const p = el.asParagraph();
      const teks = p.getText().replace(/\s+/g, ' ').trim();
      const t = p.editAsText();
      p.setSpacingBefore(0.1).setSpacingAfter(0.1).setLineSpacing(1);
      if (/KEDAH DARUL AMAN/.test(teks)) {
        t.setText('KEDAH DARUL AMAN.' + ' '.repeat(72) + 'Telefon : 04 – 4848773');
        p.setIndentStart(72).setIndentFirstLine(72);
      } else if (/Email Rasmi/.test(teks)) {
        p.setAlignment(J.RIGHT).setIndentStart(0).setIndentFirstLine(0);
        t.setText('Email Rasmi : KEA5069@moe.edu.my');
        t.setLinkUrl(14, 31, 'mailto:KEA5069@moe.edu.my');
      } else if (teks.length) {
        // Jangan guna setText di sini: perenggan ini mungkin memegang logo. Buang ruang di depan sahaja.
        const m = t.getText().match(/^[\s\u200B]+/);
        if (m && m[0].length < t.getText().length) t.deleteText(0, m[0].length - 1);
        p.setIndentStart(72).setIndentFirstLine(72);
      }
      if (t.getText().length) {
        t.setFontFamily(FON).setFontSize(SZ).setBold(/KEMENTERIAN/.test(teks));
        if (/Email Rasmi/.test(teks)) t.setForegroundColor(14, 31, '#1155CC').setUnderline(14, 31, true);
      }
    }
  }

  // Kaki surat: makluman pelantikan digital (7 pt)
  let kaki = doc.getFooter();
  if (!kaki) kaki = doc.addFooter();
  kaki.clear();
  const kp = (teks, tebal) => {
    const p = kaki.appendParagraph(teks);
    p.setSpacingBefore(0.1).setSpacingAfter(0.1).setLineSpacing(1).setAlignment(J.JUSTIFY);
    p.editAsText().setFontFamily(FON).setFontSize(7).setBold(!!tebal);
  };
  kp('MAKLUMAN PELANTIKAN DIGITAL', true);
  kp('Surat pelantikan ini dikeluarkan secara digital. Penerima dikehendaki menyemak maklumat pelantikan dan membuat pengesahan penerimaan melalui Sistem Pengurusan Surat Lantikan PBD SMK Lunas.');
  kp('Pengesahan penerimaan yang dibuat melalui sistem akan direkodkan sebagai bukti penerimaan pelantikan.');
  try { if (kaki.getNumChildren() > 3 && kaki.getChild(0).asParagraph().getText() === '') kaki.removeChild(kaki.getChild(0)); } catch (e) {}

  // Paksa Arial pada seluruh badan, kepala dan kaki surat
  [body, doc.getHeader(), doc.getFooter()].forEach(sek => {
    if (!sek) return;
    const tx = sek.editAsText();
    const n = tx.getText().length;
    if (n) { tx.setFontFamily(0, n - 1, FON); }
    const at = {}; at[DocumentApp.Attribute.FONT_FAMILY] = FON;
    try { sek.setAttributes(at); } catch (e) {}
  });
  doc.saveAndClose();
  return 'Templat siap dibina semula.';
}
