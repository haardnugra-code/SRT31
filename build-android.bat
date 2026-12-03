@echo off
title Build & Export ke Android Studio - Keasramaan SR31
echo ==============================================================
echo   SISTEM KEASRAMAAN SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG
echo   Sinkronisasi Web Assets & Buka Proyek Android Studio (APK)
echo ==============================================================
echo.

if not exist "node_modules\" (
    echo [1/4] Menginstal dependensi Node.js pertama kali...
    call npm install
) else (
    echo [1/4] Dependensi Node.js siap.
)

echo [2/4] Membuat ikon Android & splash screen Sekolah Rakyat...
call npm run android:icons

echo [3/4] Build produksi Vite & sinkronisasi ke folder android/...
call npm run android:sync
if %errorlevel% neq 0 (
    echo.
    echo [GAGAL] Terjadi kesalahan saat build atau sinkronisasi Capacitor.
    pause
    exit /b 1
)

echo [4/4] Membuka Android Studio (atau jalankan .\gradlew assembleDebug di folder android)...
call npx cap open android
if %errorlevel% neq 0 (
    echo.
    echo Android Studio tidak terbuka otomatis. Anda dapat membuka folder "android" secara manual melalui Android Studio -> Open.
    pause
)
