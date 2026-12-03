#!/usr/bin/env bash
set -e

echo "=============================================================="
echo "  SISTEM KEASRAMAAN SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG"
echo "  Sinkronisasi Web Assets & Buka Android Studio (Export APK)"
echo "=============================================================="

if [ ! -d "node_modules" ]; then
  echo "[1/4] Menginstal dependensi..."
  npm install
else
  echo "[1/4] Dependensi siap."
fi

echo "[2/4] Menghasilkan ikon Android & splash screen..."
npm run android:icons

echo "[3/4] Build Vite produksi & sinkronisasi Capacitor ke /android..."
npm run android:sync

echo "[4/4] Membuka Android Studio..."
npx cap open android || echo "Silakan buka folder ./android secara manual di Android Studio."
