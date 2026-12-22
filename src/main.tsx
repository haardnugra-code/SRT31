import './utils/bootstrapAndroidBridge';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { isCapacitorNative } from './utils/androidBridge';

// Register PWA Service Worker only on Web/Desktop browser;
// Inside Android APK (Capacitor), assets are already bundled offline locally.
if (!isCapacitorNative()) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
