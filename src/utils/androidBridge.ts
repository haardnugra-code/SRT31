import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export function isCapacitorNative(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isAndroidNative(): boolean {
  try {
    return isCapacitorNative() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function getRuntimePlatformLabel(): 'Android APK' | 'Desktop App' | 'Web / PWA' {
  if (isAndroidNative()) return 'Android APK';
  if (typeof window !== 'undefined' && (window as any).electronAPI) return 'Desktop App';
  return 'Web / PWA';
}

export interface AndroidLifecycleOptions {
  onHardwareBack?: () => boolean;
}

/**
 * Registers native Android hardware/gesture back button listener when running
 * inside a Capacitor Android APK build.
 * Return `true` from `onHardwareBack` if the app handled the back press (e.g., closed a modal or went back to dashboard).
 */
export function initAndroidLifecycle(options: AndroidLifecycleOptions): () => void {
  if (!isCapacitorNative()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    if (options.onHardwareBack && options.onHardwareBack()) {
      return;
    }
    if (canGoBack && window.history.length > 1) {
      window.history.back();
      return;
    }
    CapacitorApp.minimizeApp().catch(() => {
      // Fallback: ignore if minimize not supported on older Android API
    });
  })
    .then((handle) => {
      if (removed) {
        handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Non-native fallback
    });

  return () => {
    removed = true;
    listenerHandle?.remove();
  };
}

/**
 * Safe file download helper compatible with both desktop browsers and Android WebView APK.
 * On Android WebView, standard blob URLs can be shared via Web Share API when supported,
 * or handed to our custom MainActivity DownloadListener bridge.
 */
export async function saveBlobCompat(blob: Blob, fileName: string): Promise<void> {
  // Prefer Web Share file export on Android APK if supported and user-initiated
  if (isAndroidNative() && typeof navigator !== 'undefined' && 'canShare' in navigator) {
    try {
      const file = new File([blob], fileName, { type: blob.type || 'application/octet-stream' });
      if ((navigator as any).canShare({ files: [file] })) {
        await (navigator as any).share({
          files: [file],
          title: fileName,
        });
        return;
      }
    } catch {
      // Fall through to standard anchor / bridge download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

/**
 * Android Studio export readiness summary for admins & developers.
 */
export const ANDROID_EXPORT_SPECS = {
  appId: 'id.go.kemensos.sekolahrakyat.sr31',
  appName: 'Keasramaan SR31',
  minSdkVersion: 24,
  targetSdkVersion: 35,
  compileSdkVersion: 35,
  scheme: 'https://localhost',
  permissions: [
    'android.permission.CAMERA (Scan Wajah AI & Scan QR Absen)',
    'android.permission.INTERNET (Sinkronisasi Google Sheets & Drive JSON)',
    'android.permission.ACCESS_NETWORK_STATE (Deteksi status online/offline)',
    'android.permission.RECORD_AUDIO (Perekaman narasi video panduan)',
    'android.permission.READ_MEDIA_IMAGES / STORAGE (Unggah foto siswa & ekspor dokumen)',
  ],
};
