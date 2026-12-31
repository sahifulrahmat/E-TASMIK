# Panduan Bina Fail `.apk` e-Tasmik Tahfiz Guna GitHub Actions (Percuma)

Anda **tidak perlu** memasang Java, Node.js, atau Android Studio di komputer. GitHub akan membina fail `.apk` secara automatik di pelayan mereka.

## Langkah 1: Cipta Repositori GitHub
1. Buka https://github.com dan log masuk.
2. Tekan **New repository** (butang hijau **`+`**).
3. Beri nama repositori, contohnya: `e-tasmik-tahfiz`.
4. Pilih **Public** (atau Private), kemudian tekan **Create repository**.

## Langkah 2: Muat Naik Fail Projek
1. Pada halaman repositori baharu itu, tekan **uploading an existing file**.
2. Seret masuk **semua fail** daripada folder:
   `C:\Users\sahif\.gemini\antigravity\scratch\rekod-tasmik-tahfiz`
   *(Pastikan fail `index.html`, `styles.css`, `app.js`, `presets.js`, `quran-data.js`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` dan folder `.github/workflows/build-apk.yml` dimuat naik sekali).*
   > **Tip:** Jika pelayar tidak memaparkan folder tersembunyi `.github` semasa seret-lepas, cipta fail baharu terus di GitHub: tekan **Add file → Create new file**, taip nama `.github/workflows/build-apk.yml`, kemudian salin-tampal isi fail `build-apk.yml`.
3. Tekan **Commit changes**.

## Langkah 3: Muat Turun Fail `.apk`
1. Pergi ke tab **Actions** di repositori GitHub anda.
2. Anda akan nampak proses **"Bina APK e-Tasmik Tahfiz"** sedang berjalan (anggaran 2–4 minit).
3. Bila sudah bertanda **hijau (✓)**, klik pada nama *run* tersebut.
4. Di bahagian bawah (**Artifacts**), tekan **`e-Tasmik-Tahfiz-APK`** untuk memuat turun zip yang mengandungi **`e-Tasmik-Tahfiz.apk`**.
5. Hantar **`e-Tasmik-Tahfiz.apk`** ke telefon Android anda dan tekan untuk **Install**.

*(Anda juga boleh menekan **Actions → Bina APK e-Tasmik Tahfiz → Run workflow** pada bila-bila masa jika mahu bina semula).*
