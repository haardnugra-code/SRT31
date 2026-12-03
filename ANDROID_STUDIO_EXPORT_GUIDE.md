# Panduan Export ke Android Studio & Build File APK
**Sistem Informasi Manajemen Keasramaan Terpadu — Sekolah Rakyat Terintegrasi 31 Palembang (Kemensos RI)**

Seluruh proyek ini telah dilengkapi konfigurasi **Capacitor Native Android** di folder `/android` dan `/capacitor.config.ts` sehingga Anda dapat langsung mengompilasinya menjadi file **`.apk`** melalui **Android Studio**.

---

## 1. Spesifikasi Proyek Android Yang Sudah Siap
- **Application ID / Package**: `id.go.kemensos.sekolahrakyat.sr31`
- **Nama Aplikasi di HP**: `Keasramaan SR31`
- **Skema WebView Aman**: `https://localhost` (wajib agar Scan Wajah AI, Scan QR, LocalStorage, & fetch model offline berjalan normal di seluruh kamera HP Android)
- **Izin Bawaan (`AndroidManifest.xml`)**:
  - `CAMERA` (Scan Wajah Biometrik & Scan QR Code)
  - `INTERNET` & `ACCESS_NETWORK_STATE` (Sinkronisasi Google Sheets & Backup Google Drive JSON)
  - `RECORD_AUDIO` & `MODIFY_AUDIO_SETTINGS` (Narasi suara & video panduan)
  - `READ_MEDIA_IMAGES` / `STORAGE` (Upload foto siswa & ekspor dokumen PDF/DOC/XLSX)
- **Komponen Native Tambahan**:
  - `MainActivity.java`: sudah dikonfigurasi *Media Playback Auto-Grant*, *DOM Storage*, *Third-Party Cookies* (untuk login Google Drive JSON), dan *DownloadListener*.
  - `src/utils/androidBridge.ts`: sudah menangani tombol **Back** fisik/gestur Android agar menutup modal atau kembali ke Dashboard terlebih dahulu sebelum keluar aplikasi, serta pembagian file ekspor via **Android Share Sheet**.

---

## 2. Langkah Mudah Export Menjadi File `.APK` di Komputer Anda

### Cara Cepat (1 Klik di Windows / Mac)
1. Pastikan di komputer Anda sudah terinstal **Node.js (v20/v22)** dan **Android Studio**.
2. Ekstrak seluruh folder proyek ini di komputer Anda.
3. Jalankan skrip peluncur sesuai sistem operasi:
   - **Windows**: Klik ganda file `build-android.bat`
   - **Mac / Linux**: Jalankan `./build-android.sh` di terminal
4. Skrip otomatis menjalankan:
   - `npm run android:icons` (memasang logo Sekolah Rakyat ke ikon aplikasi Android)
   - `npm run android:sync` (`npm run build` + menyalin ke `android/app/src/main/assets/public`)
   - `npx cap open android` (membuka proyek langsung di Android Studio)

### Cara Manual Lewat Android Studio
1. Jalankan di terminal folder proyek:
   ```bash
   npm install
   npm run android:icons
   npm run android:sync
   ```
2. Buka **Android Studio** -> pilih **Open** -> pilih folder **`android`** di dalam proyek ini.
3. Tunggu proses **Gradle Sync** selesai (pastikan koneksi internet aktif pada sinkronisasi pertama).
4. Untuk membuat file **APK Uji Coba / Langsung Instal ke HP**:
   - Pilih menu **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
   - Setelah selesai, klik **locate** untuk mengambil file `app-debug.apk` di `android/app/build/outputs/apk/debug/app-debug.apk`.
5. Untuk membuat **APK Rilis / Google Play (Signed Release)**:
   - Pilih menu **Build** -> **Generate Signed Bundle / APK...** -> pilih **APK** -> buat/pilih Keystore -> pilih varian **release**.

---

## 3. Catatan Penting Saat Menguji di HP Android
- Saat pertama kali membuka menu **Scan Absen (Wajah / QR)** di APK, Android akan menampilkan dialog *"Izinkan Keasramaan SR31 mengambil gambar dan merekam video?"* — pilih **Saat aplikasi digunakan**.
- Setelah mengubah kode React (`src/...`), selalu jalankan `npm run android:sync` sebelum menekan tombol **Run / Build APK** kembali di Android Studio agar perubahan terbaru masuk ke dalam APK.
