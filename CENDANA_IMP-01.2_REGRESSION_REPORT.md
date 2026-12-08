# CENDANA — IMP-01.2: Brand Regression Correction Report

**Tanggal Eksekusi**: 6 Desember 2026  
**Status Eksekusi**: **SUCCESS (All Acceptance Criteria Met)**  
**Perubahan Dilakukan**: Penyesuaian ekspektasi 3 unit test regression branding KasBon -> CENDANA  
**Production Code Impact**: **0 Perubahan pada Kode Produksi** (Hanya 2 file unit test yang disesuaikan)  

---

## 1. Ringkasan Diagnostik & Verifikasi Penyebab

Sesuai hasil audit IMP-01.1, ditemukan 3 kegagalan unit test dari 84 kasus uji. Pemeriksaan mendalam mengonfirmasi bahwa:
1. Kegagalan **100% murni disebabkan oleh perbedaan string nama brand** pada assertion nama file PDF buku panduan (`KasBon` vs `CENDANA`).
2. Kode fungsi produksi (`src/utils/developerGuideData.ts:992`) telah menghasilkan nama file yang benar sesuai spesifikasi branding resmi:  
   `Panduan-Penggunaan-CENDANA-${versionLabel}.pdf`.
3. Tidak ditemukan bug logika finansial, regresi fungsional, atau error runtime pada aplikasi.

---

## 2. Berkas yang Dimodifikasi dan Rincian Perubahan

### Berkas 1: `src/utils/pdfExport.test.ts`
* **Target Baris 200**:
  * *Sebelum*: `assert.equal(fileName, 'Panduan-Penggunaan-KasBon-v2.4.0.pdf');`
  * *Sesudah*: `assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.4.0.pdf');`
* **Target Baris 225**:
  * *Sebelum*: `assert.equal(fileName, 'Panduan-Penggunaan-KasBon-v2.6.1.pdf');`
  * *Sesudah*: `assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.6.1.pdf');`

### Berkas 2: `src/utils/developerGuideData.test.ts`
* **Target Baris 91**:
  * *Sebelum*: `assert.equal(fileName, 'Panduan-Penggunaan-KasBon-v2.0.1.pdf');`
  * *Sesudah*: `assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.0.1.pdf');`

---

## 3. Hasil Eksekusi Perintah Aktual

### A. Eksekusi Seluruh Unit Tests
* **Command**: `npx tsx --test src/utils/*.test.ts`
* **Working Directory**: `/app/applet`
* **Exit Code**: `0`
* **Output Ringkasan**:
```text
# Subtest: buildKasBonUserGuidePdfDoc produces clean wrapped A4 PDF with zero line overflow
ok 51 - buildKasBonUserGuidePdfDoc produces clean wrapped A4 PDF with zero line overflow
  ---
  duration_ms: 58.705522
  type: 'test'
  ...
# Subtest: buildKasBonUserGuidePdfDoc embeds multi-photo capture attachments cleanly into A4 PDF
ok 52 - buildKasBonUserGuidePdfDoc embeds multi-photo capture attachments cleanly into A4 PDF
  ---
  duration_ms: 2248.27654
  type: 'test'
  ...
# Subtest: buildKasBonUserGuidePdfDoc renders cleanly with custom GOD MODE latestRelease and expected filename
ok 5 - buildKasBonUserGuidePdfDoc renders cleanly with custom GOD MODE latestRelease and expected filename
  ---
  duration_ms: 90.393561
  type: 'test'
  ...
1..80
# tests 84
# suites 1
# pass 84
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4118.470869
```

### B. Pemeriksaan TypeScript (Lint)
* **Command**: `npm run lint` (`tsc --noEmit`)
* **Working Directory**: `/app/applet`
* **Exit Code**: `0`
* **Output**:
```text
> react-example@2.6.1 lint
> tsc --noEmit
```

### C. Kompilasi & Build Produksi
* **Command**: `npm run build` (`vite build`)
* **Working Directory**: `/app/applet`
* **Exit Code**: `0`
* **Output**:
```text
> react-example@2.6.1 build
> vite build

vite v8.3.8 building client environment for production...
transforming...
✓ 3007 modules transformed.
rendering chunks...
computing gzip size...
dist/manifest.webmanifest                                                  0.59 kB
dist/index.html                                                            2.52 kB │ gzip:   1.04 kB
dist/assets/index-CMIm0YFK.css                                           230.81 kB │ gzip:  34.80 kB
dist/assets/index-BWh1vY-f.js                                          3,781.38 kB │ gzip: 972.34 kB
✓ built in 2.97s
PWA v2.0.0
mode      generateSW
precache  77 entries (8811.65 KiB)
files generated  dist/sw.js  dist/workbox-9e3a6d2a.js
```

---

## 4. Evaluasi Acceptance Criteria

| Kriteria Penerimaan | Target | Hasil Aktual | Status |
| :--- | :---: | :---: | :---: |
| **Unit Tests Passed** | `84/84` | `84/84 Passed (0 Failures)` | **PASSED** |
| **TypeScript Errors** | `0` | `0 Errors (Exit Code 0)` | **PASSED** |
| **Production Build Errors** | `0` | `0 Errors (Exit Code 0)` | **PASSED** |
| **Unrelated Changes** | `0` | Hanya 2 file test yang dimodifikasi | **PASSED** |
| **Production Code Intact** | Utuh | 0 baris kode produksi diubah | **PASSED** |

---

*Laporan selesai dibuat dan tersimpan pada `CENDANA_IMP-01.2_REGRESSION_REPORT.md`. Seluruh pengujian dan build berhasil 100%. Sistem berhenti dan menunggu persetujuan Founder.*
