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

interface SR31NativeBridge {
  saveAndOpenFile?: (base64Data: string, fileName: string, mimeType: string) => void;
  printHtml?: (htmlContent: string, jobName: string) => void;
  printCurrentPage?: (jobName: string) => void;
}

function getNativeBridge(): SR31NativeBridge | null {
  if (!isAndroidNative() || typeof window === 'undefined') return null;
  const bridge = (window as any).SR31Native as SR31NativeBridge | undefined;
  return bridge ?? null;
}

function inferMimeTypeFromName(fileName: string, fallback = 'application/octet-stream'): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.doc')) return 'application/msword';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.xls')) return 'application/vnd.ms-excel';
  if (lower.endsWith('.csv')) return 'text/csv;charset=utf-8';
  if (lower.endsWith('.json')) return 'application/json;charset=utf-8';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return fallback || 'application/octet-stream';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca data dokumen.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca blob dokumen.'));
    reader.readAsDataURL(blob);
  });
}

function sendBlobToAndroidNative(blob: Blob, fileName: string): Promise<boolean> {
  const bridge = getNativeBridge();
  if (!bridge?.saveAndOpenFile) return Promise.resolve(false);
  const safeName = fileName && fileName.trim() ? fileName.trim() : 'Dokumen_SR31.pdf';
  const mimeType = inferMimeTypeFromName(safeName, blob.type);
  return blobToDataUrl(blob).then((dataUrl) => {
    bridge.saveAndOpenFile!(dataUrl, safeName, mimeType);
    return true;
  });
}

/**
 * Prints raw HTML via Android PrintManager when running in the Android APK.
 * Returns `true` if handled natively, or `false` to fall back to browser iframe print.
 */
export function printHtmlCompat(htmlContent: string, jobName: string): boolean {
  const bridge = getNativeBridge();
  if (!bridge?.printHtml) return false;
  try {
    bridge.printHtml(htmlContent, jobName || 'Dokumen Keasramaan SR31');
    return true;
  } catch (err) {
    console.warn('Native printHtml failed, falling back:', err);
    return false;
  }
}

/**
 * Safe file download helper compatible with both desktop browsers and Android WebView APK.
 * On Android APK, sends the file directly to the native bridge (saves to Downloads/KeasramaanSR31
 * and opens the Android viewer/print/share chooser).
 */
export async function saveBlobCompat(blob: Blob, fileName: string): Promise<void> {
  if (isAndroidNative()) {
    try {
      const handled = await sendBlobToAndroidNative(blob, fileName);
      if (handled) return;
    } catch (err) {
      console.warn('Native saveAndOpenFile failed, trying Web Share fallback:', err);
    }

    if (typeof navigator !== 'undefined' && 'canShare' in navigator) {
      try {
        const mimeType = inferMimeTypeFromName(fileName, blob.type);
        const file = new File([blob], fileName, { type: mimeType });
        if ((navigator as any).canShare({ files: [file] })) {
          await (navigator as any).share({
            files: [file],
            title: fileName,
          });
          return;
        }
      } catch {
        // Fall through to standard anchor download
      }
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

let documentBridgeInstalled = false;

/**
 * Installs global interceptors inside the Android APK WebView so that all existing
 * PDF (jsPDF), Word (.doc), Excel (XLSX), CSV, JSON downloads and window.print() calls
 * automatically route through the native Android PrintManager / Downloads / FileProvider bridge.
 * No-op on Desktop (Electron) and standard web browsers.
 */
export function installAndroidDocumentBridge(): void {
  if (documentBridgeInstalled || typeof window === 'undefined' || !isAndroidNative()) {
    return;
  }
  const bridge = getNativeBridge();
  if (!bridge) {
    return;
  }
  documentBridgeInstalled = true;

  // 1. Register global saveAs so jsPDF.save() and XLSX.writeFile() pass the Blob directly
  if (bridge.saveAndOpenFile) {
    (window as any).saveAs = (blobOrData: Blob | string, fileName?: string) => {
      const resolvedName = fileName || 'Dokumen_SR31.pdf';
      if (blobOrData instanceof Blob) {
        void sendBlobToAndroidNative(blobOrData, resolvedName).catch((err) => {
          console.error('Android saveAs failed:', err);
        });
      } else if (typeof blobOrData === 'string') {
        if (blobOrData.startsWith('data:')) {
          bridge.saveAndOpenFile!(blobOrData, resolvedName, inferMimeTypeFromName(resolvedName));
        } else {
          const textBlob = new Blob([blobOrData], { type: inferMimeTypeFromName(resolvedName, 'text/plain;charset=utf-8') });
          void sendBlobToAndroidNative(textBlob, resolvedName).catch((err) => {
            console.error('Android saveAs string failed:', err);
          });
        }
      }
    };
  }

  // 2. Cache created blob URLs briefly so revoked-early URLs still resolve cleanly
  const blobRegistry = new Map<string, Blob>();
  const origCreateObjectURL = URL.createObjectURL.bind(URL);
  const origRevokeObjectURL = URL.revokeObjectURL.bind(URL);

  URL.createObjectURL = (obj: Blob | MediaSource): string => {
    const url = origCreateObjectURL(obj);
    if (obj instanceof Blob) {
      blobRegistry.set(url, obj);
      // Safety cap to avoid unbounded memory growth
      if (blobRegistry.size > 40) {
        const oldestKey = blobRegistry.keys().next().value;
        if (oldestKey) blobRegistry.delete(oldestKey);
      }
    }
    return url;
  };

  URL.revokeObjectURL = (url: string): void => {
    if (blobRegistry.has(url)) {
      setTimeout(() => {
        blobRegistry.delete(url);
        origRevokeObjectURL(url);
      }, 15000);
      return;
    }
    origRevokeObjectURL(url);
  };

  // Helper to intercept <a href="blob:|data:" download="..."> clicks & dispatched MouseEvents
  const handleAnchorDownload = (anchor: HTMLAnchorElement): boolean => {
    if (!bridge.saveAndOpenFile) return false;
    const rawHref = anchor.getAttribute('href') || anchor.href || '';
    if (!rawHref) return false;

    const isBlob = rawHref.startsWith('blob:');
    const isData = rawHref.startsWith('data:');
    if (!isBlob && !isData) return false;

    const fileName = anchor.getAttribute('download') || anchor.download || 'Dokumen_SR31.pdf';

    if (isData) {
      bridge.saveAndOpenFile(rawHref, fileName, inferMimeTypeFromName(fileName));
      return true;
    }

    const cachedBlob = blobRegistry.get(rawHref);
    if (cachedBlob) {
      void sendBlobToAndroidNative(cachedBlob, fileName).catch((err) => {
        console.error('Cached blob download failed:', err);
      });
      return true;
    }

    void fetch(rawHref)
      .then((res) => res.blob())
      .then((blob) => sendBlobToAndroidNative(blob, fileName))
      .catch((err) => {
        console.error('Fetched blob download failed:', err);
      });
    return true;
  };

  // 3. Intercept anchor.click() (used by XLSX, storage.ts, userAccounts.ts, SettingsTab, etc.)
  const origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement): void {
    if (handleAnchorDownload(this)) {
      return;
    }
    return origAnchorClick.call(this);
  };

  // 4. Intercept anchor.dispatchEvent(new MouseEvent('click')) (used by jsPDF FileSaver fallback)
  const origDispatchEvent = HTMLAnchorElement.prototype.dispatchEvent;
  HTMLAnchorElement.prototype.dispatchEvent = function (this: HTMLAnchorElement, event: Event): boolean {
    if (event && event.type === 'click' && handleAnchorDownload(this)) {
      return true;
    }
    return origDispatchEvent.call(this, event);
  };

  // 5. Route window.print() to Android PrintManager (supports Print & Save as PDF)
  if (bridge.printCurrentPage) {
    const origPrint = window.print ? window.print.bind(window) : undefined;
    window.print = () => {
      try {
        bridge.printCurrentPage!(document.title || 'Dokumen Keasramaan SR31');
      } catch (err) {
        console.warn('Native printCurrentPage failed:', err);
        origPrint?.();
      }
    };
  }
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
