import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.go.kemensos.sekolahrakyat.sr31',
  appName: 'Keasramaan SR31',
  webDir: 'dist',
  server: {
    // Wajib HTTPS agar navigator.mediaDevices.getUserMedia (Scan Wajah & QR),
    // Face-API model local fetch (/models), dan LocalStorage berjalan normal di WebView Android.
    androidScheme: 'https',
    allowNavigation: [
      'script.google.com',
      'script.googleusercontent.com',
      'accounts.google.com',
      'www.googleapis.com',
      'content.googleapis.com',
      'cdn.jsdelivr.net',
      'fonts.googleapis.com',
      'fonts.gstatic.com',
    ],
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: true,
    backgroundColor: '#172e50',
  },
};

export default config;
