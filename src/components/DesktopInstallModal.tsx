import React, { useState } from 'react';
import {
  Monitor,
  Download,
  CheckCircle2,
  Laptop,
  Layers,
  Sparkles,
  Command,
  Maximize2,
  Printer,
  Save,
  Search,
  X,
  ShieldCheck,
  HardDrive,
  Smartphone,
  Copy,
  Check,
  Camera
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ANDROID_EXPORT_SPECS, getRuntimePlatformLabel } from '../utils/androidBridge';

interface DesktopInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const DesktopInstallModal: React.FC<DesktopInstallModalProps> = ({
  isOpen,
  onClose,
  onShowToast
}) => {
  const { isInstalled, install, osName } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'pwa' | 'android' | 'electron' | 'shortcuts'>('pwa');
  const [installing, setInstalling] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const runtimeLabel = getRuntimePlatformLabel();

  if (!isOpen) return null;

  const handleCopyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    onShowToast?.('Perintah Disalin', `"${cmd}" disalin ke clipboard.`, 'success');
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const handleTriggerInstall = async () => {
    setInstalling(true);
    const success = await install();
    setInstalling(false);
    if (success) {
      onShowToast?.(
        'Aplikasi Terpasang',
        'Sistem Keasramaan berhasil dipasang ke desktop komputer Anda!',
        'success'
      );
      onClose();
    } else {
      onShowToast?.(
        'Petunjuk Instalasi',
        'Silakan klik ikon komputer / instal di bilah alamat browser (URL bar) sebelah kanan.',
        'info'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#172e50] via-[#1e3a8a] to-slate-900 text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 p-1.5 shadow-lg shrink-0 flex items-center justify-center">
              <Monitor className="w-7 h-7 text-sky-300" />
            </div>
            <div className="min-w-0 pr-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200 font-semibold">
                <span>Mode Multi-Platform</span>
                <span aria-hidden="true">·</span>
                <span>{runtimeLabel}</span>
                {isInstalled && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Terinstal
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-white mt-0.5">
                Aplikasi Desktop &amp; Export APK Android Studio
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Pasang langsung di komputer, jalankan mode Electron, atau kompilasi menjadi file .APK lewat Android Studio.
              </p>
            </div>
          </div>

          {/* Segmented Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-950/50 p-1 rounded-xl mt-5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('pwa')}
              className={`py-2 px-2 rounded-lg transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'pwa'
                  ? 'bg-white text-slate-900 font-bold shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>PWA Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`py-2 px-2 rounded-lg transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'android'
                  ? 'bg-white text-slate-900 font-bold shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Export APK</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('electron')}
              className={`py-2 px-2 rounded-lg transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'electron'
                  ? 'bg-white text-slate-900 font-bold shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Laptop className="w-3.5 h-3.5 shrink-0" />
              <span>Paket .EXE</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shortcuts')}
              className={`py-2 px-2 rounded-lg transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'shortcuts'
                  ? 'bg-white text-slate-900 font-bold shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Command className="w-3.5 h-3.5 shrink-0" />
              <span>Pintasan</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[68vh] overflow-y-auto space-y-5 text-slate-700 text-sm">
          {activeTab === 'pwa' && (
            <div className="space-y-5">
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3.5">
                <div className="p-2 bg-blue-700 text-white rounded-xl shrink-0 mt-0.5">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Cara Termudah &amp; Paling Direkomendasikan
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Aplikasi mendukung Progressive Web App (PWA). Cukup 1 klik, ikon aplikasi langsung muncul di Desktop komputer maupun Layar Utama HP Android tanpa perlu unduh file installer besar.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center space-y-3">
                {isInstalled ? (
                  <div className="py-2 space-y-2">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h5 className="font-bold text-slate-900 text-base">Aplikasi Sudah Terpasang</h5>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Aplikasi saat ini sudah berjalan dalam mode mandiri atau terpasang di perangkat Anda.
                    </p>
                  </div>
                ) : (
                  <>
                    <h5 className="font-bold text-slate-900 text-base">Pasang Sekarang ke Perangkat Anda</h5>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Tambahkan ikon resmi Sistem Keasramaan Sekolah Rakyat ke Desktop/Start Menu atau Home Screen.
                    </p>
                    <button
                      type="button"
                      onClick={handleTriggerInstall}
                      disabled={installing}
                      className="px-6 py-3 bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white font-bold rounded-xl shadow-md active:scale-95 transition inline-flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      {installing ? 'Memproses...' : 'Pasang Aplikasi Sekarang'}
                    </button>
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <HardDrive className="w-4 h-4 mx-auto text-blue-700 mb-1" />
                  <div className="font-bold text-xs text-slate-800">Bekerja Offline</div>
                  <div className="text-[11px] text-slate-500">Cache lokal otomatis</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <Layers className="w-4 h-4 mx-auto text-blue-700 mb-1" />
                  <div className="font-bold text-xs text-slate-800">Layar Fokus</div>
                  <div className="text-[11px] text-slate-500">Tanpa tab browser</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <ShieldCheck className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
                  <div className="font-bold text-xs text-slate-800">Auto-Update</div>
                  <div className="text-[11px] text-slate-500">Pembaruan langsung</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sky-300 text-sm">
                    <Smartphone className="w-4 h-4" />
                    Proyek Android Studio (Capacitor Native) Siap Build
                  </div>
                  <span className="text-[11px] font-mono text-emerald-300">
                    {ANDROID_EXPORT_SPECS.appId}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Folder native <code className="text-sky-300">/android</code>, <code className="text-sky-300">capacitor.config.ts</code>, izin kamera <code className="text-sky-300">AndroidManifest.xml</code>, ikon Sekolah Rakyat, serta jembatan <code className="text-sky-300">MainActivity.java</code> sudah disiapkan agar tinggal dibuka di Android Studio dan dibuild menjadi <strong>.APK</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-blue-700" />
                    Kompatibel Kamera &amp; AI Face Scan
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Menggunakan skema <code className="font-mono text-blue-800">https://localhost</code> dan izin runtime Android agar Scan Wajah AI &amp; QR aktif di seluruh kamera HP.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Navigasi Back &amp; Share File APK
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Tombol kembali HP otomatis menutup modal/kembali ke Beranda, dan file ekspor PDF/DOC mendukung Android Share Sheet.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <h5 className="font-bold text-slate-800">Langkah Build APK di Android Studio:</h5>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-800">
                    1. Jalankan Peluncur Otomatis (Windows / Mac)
                  </div>
                  <p className="text-slate-600">
                    Setelah mengunduh/ekstrak proyek ini ke komputer Anda, klik ganda file <strong>build-android.bat</strong> (Windows) atau jalankan <code className="font-mono">./build-android.sh</code> (Mac/Linux).
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">2. Atau Jalankan Perintah Terminal</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCommand('npm run android:sync && npm run android:open')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {copiedCmd === 'npm run android:sync && npm run android:open' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      Salin
                    </button>
                  </div>
                  <code className="block bg-slate-900 text-emerald-400 p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto">
                    npm run android:sync &amp;&amp; npm run android:open
                  </code>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-800">
                    3. Buat File .APK di Android Studio
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Di Android Studio (folder <code className="font-mono">/android</code>), tunggu Gradle Sync selesai lalu klik <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong> untuk mendapatkan <code className="font-mono">app-debug.apk</code> siap instal di HP.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'electron' && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-200 rounded-2xl p-4 text-xs space-y-2 border border-slate-800">
                <div className="flex items-center gap-2 font-bold text-amber-400">
                  <Laptop className="w-4 h-4" />
                  Paket Desktop Mandiri (Electron Engine)
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Bagi pengelola laboratorium komputer atau server lokal asrama yang ingin menjalankan aplikasi sebagai software desktop native, seluruh konfigurasi Electron sudah tersedia di folder proyek ini.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-800 mb-1">1. Klik Ganda Peluncur Windows</div>
                  <code className="block bg-slate-900 text-amber-300 p-2 rounded-lg font-mono text-[11px]">
                    run-desktop.bat
                  </code>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Pengguna Mac/Linux dapat menjalankan <code>./run-desktop.sh</code>.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-800 mb-1">2. Atau Jalankan Lewat Terminal</div>
                  <code className="block bg-slate-900 text-emerald-400 p-2 rounded-lg font-mono text-[11px]">
                    npm run desktop
                  </code>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Pintasan keyboard cepat untuk mempercepat alur kerja pembina dan wali asrama di komputer:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { icon: Maximize2, label: 'Layar Penuh (Fullscreen)', key: 'F11' },
                  { icon: Printer, label: 'Cetak Dokumen / Rapor', key: 'Ctrl + P' },
                  { icon: Save, label: 'Sinkronisasi / Simpan', key: 'Ctrl + S' },
                  { icon: Search, label: 'Cari Modul Cepat', key: 'Ctrl + K' },
                  { icon: X, label: 'Tutup Dialog / Modal', key: 'Esc' },
                  { icon: Monitor, label: 'Muat Ulang Aplikasi', key: 'Ctrl + R' }
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-slate-400" />
                        <span className="font-semibold text-slate-800">{item.label}</span>
                      </div>
                      <kbd className="px-2 py-1 rounded-md bg-slate-100 border border-slate-300 font-mono font-bold text-slate-700 text-[11px]">
                        {item.key}
                      </kbd>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500">
            Sistem Terdeteksi: <strong className="text-slate-800 capitalize">{osName}</strong>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Mode: <strong className="text-slate-800">{runtimeLabel}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold transition cursor-pointer"
            >
              Tutup
            </button>
            {!isInstalled && activeTab === 'pwa' && (
              <button
                type="button"
                onClick={handleTriggerInstall}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-300" />
                Instal Sekarang
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
