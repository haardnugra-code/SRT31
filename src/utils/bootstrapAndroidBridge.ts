import { installAndroidDocumentBridge } from './androidBridge';

// Must run before App/jsPDF/XLSX modules evaluate so window.saveAs, anchor clicks,
// and window.print are hooked immediately inside the Android APK WebView.
installAndroidDocumentBridge();
