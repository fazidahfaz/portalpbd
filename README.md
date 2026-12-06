# PORTAL PBD SMK LUNAS 2026

Versi pertama (UI dan navigasi). Fail statik, tiada pemasangan.

## Struktur fail

| Fail | Fungsi |
|---|---|
| `index.html` | Struktur halaman: header, dashboard, menu, Pengisian PBD, Info PBD, Analisis PBD, footer |
| `style.css` | Reka bentuk (Navy Blue, Cyan, putih) dan responsif |
| `script.js` | Logik paparan, carta, dan pemuatan data |
| `config.js` | Semua URL (sistem, Google Sheets, Apps Script, dokumen) di satu tempat |

## Kemas kini pautan

Buka `config.js` dan isi medan yang berkaitan:

- `logoUrl`: laluan logo rasmi (contoh `assets/logo.png`).
- `dataApi`: URL Apps Script web app untuk data dashboard.
- `pengisian.bukaSistem`: pautan sistem pengisian PBD sedia ada.
- `analisis.*`: pautan halaman analisis.
- `infoPBD[].dokumen[]`: `lihat` (Google Drive) dan `muatTurun`. Tetapkan `muatTurun: null` jika tidak berkenaan.

Pautan kosong dipaparkan sebagai butang tidak aktif.

## Format JSON untuk `dataApi`

Apps Script perlu pulangkan JSON dengan medan berikut:

```json
{
  "jumlahMurid": 540,
  "jumlahKelas": 18,
  "jumlahGuru": 42,
  "kelasLengkap": 12,
  "kelasBelumLengkap": 6,
  "tp": { "TP1": 62, "TP2": 88, "TP3": 105, "TP4": 120, "TP5": 95, "TP6": 70 },
  "tingkatan": { "Tingkatan 1": 78, "Tingkatan 2": 85 },
  "mataPelajaran": { "Sains": 84, "Matematik": 76 },
  "senaraiBelumLengkap": [ { "kelas": "1 Arif", "guru": "Nama Guru", "belum": "TP3, TP4" } ]
}
```

Jika `dataApi` kosong atau gagal dimuat, dashboard memaparkan **DATA DEMO** dengan amaran jelas. Nombor demo tidak disimpan ke mana-mana.

## Ujian sebelum terbit

1. Buka `index.html` dalam pelayar. Semak setiap menu dan butang.
2. Semak paparan pada telefon (lebar 375px) dan tablet.
3. Pastikan setiap pautan dalam `config.js` berfungsi.

## Terbit ke Netlify

Seret folder `portal-pbd-smk-lunas-2026` ke Netlify Drop atau sambungkan repositori Git ke Netlify. Tiada langkah build diperlukan.

## Belum dibina (versi seterusnya)

- Log masuk untuk SU PBD dan GURU. Ini memerlukan pengesahan sebenar, bukan login palsu.
