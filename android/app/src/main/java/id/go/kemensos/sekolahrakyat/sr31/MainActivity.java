package id.go.kemensos.sekolahrakyat.sr31;

import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.URLUtil;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import com.getcapacitor.BridgeActivity;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private WebView activePrintWebView;
    private boolean nativeBridgeAttached = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Set Royal Navy institutional status bar tint matching Sekolah Rakyat shell
        Window window = getWindow();
        if (window != null) {
            window.setStatusBarColor(Color.parseColor("#172E50"));
            window.setNavigationBarColor(Color.parseColor("#0F172A"));
        }
    }

    @Override
    public void onStart() {
        super.onStart();

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();

            // Enable smooth camera playback, DOM storage, and local offline assets
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setAllowFileAccess(true);
            settings.setAllowContentAccess(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

            // Allow OAuth / Google Drive / Google Picker popups cleanly
            settings.setJavaScriptCanOpenWindowsAutomatically(true);
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

            // Expose native document save/open/print bridge to Capacitor WebView
            if (!nativeBridgeAttached) {
                webView.addJavascriptInterface(new NativeDocumentBridge(), "SR31Native");
                nativeBridgeAttached = true;
            }

            // Support HTTP/HTTPS, data:, and blob: file downloads from WebView
            webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
                if (url == null) {
                    return;
                }
                if (url.startsWith("data:")) {
                    handleDataUrlDownload(url, contentDisposition, mimeType);
                    return;
                }
                if (url.startsWith("blob:")) {
                    String guessedName = sanitizeFileName(URLUtil.guessFileName(url, contentDisposition, mimeType));
                    String safeMime = resolveMimeType(guessedName, mimeType);
                    String js = "(async function() {"
                            + "try {"
                            + "  const res = await fetch(" + quoteJs(url) + ");"
                            + "  const blob = await res.blob();"
                            + "  const reader = new FileReader();"
                            + "  reader.onloadend = function() {"
                            + "    const result = typeof reader.result === 'string' ? reader.result : '';"
                            + "    if (result && window.SR31Native && window.SR31Native.saveAndOpenFile) {"
                            + "      window.SR31Native.saveAndOpenFile(result, " + quoteJs(guessedName) + ", blob.type || " + quoteJs(safeMime) + ");"
                            + "    }"
                            + "  };"
                            + "  reader.readAsDataURL(blob);"
                            + "} catch (e) { console.error('blob download failed', e); }"
                            + "})();";
                    webView.evaluateJavascript(js, null);
                    return;
                }
                try {
                    DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                    request.setMimeType(mimeType);
                    request.addRequestHeader("User-Agent", userAgent);
                    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                    request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
                    DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(request);
                        Toast.makeText(this, "Mengunduh " + fileName + "...", Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception e) {
                    Toast.makeText(this, "Gagal memulai unduhan: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    @Override
    public void onDestroy() {
        if (activePrintWebView != null) {
            activePrintWebView.destroy();
            activePrintWebView = null;
        }
        super.onDestroy();
    }

    private void handleDataUrlDownload(String dataUrl, String contentDisposition, String fallbackMime) {
        try {
            int commaIdx = dataUrl.indexOf(',');
            if (commaIdx <= 0) {
                return;
            }
            String header = dataUrl.substring(5, commaIdx);
            String payload = dataUrl.substring(commaIdx + 1);
            String mimeType = fallbackMime;
            if (header.contains(";")) {
                mimeType = header.substring(0, header.indexOf(';'));
            } else if (!header.isEmpty()) {
                mimeType = header;
            }
            String guessedName = sanitizeFileName(URLUtil.guessFileName("document", contentDisposition, mimeType));
            saveAndOpenBase64File(payload, guessedName, mimeType);
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Gagal menyimpan dokumen: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    private void saveAndOpenBase64File(String base64Input, String rawFileName, String rawMimeType) {
        if (base64Input == null || base64Input.isEmpty()) {
            runOnUiThread(() -> Toast.makeText(this, "Data dokumen kosong.", Toast.LENGTH_SHORT).show());
            return;
        }

        String base64Data = base64Input;
        int commaIdx = base64Data.indexOf(',');
        if (base64Data.startsWith("data:") && commaIdx >= 0) {
            base64Data = base64Data.substring(commaIdx + 1);
        }

        final String fileName = sanitizeFileName(rawFileName);
        final String mimeType = resolveMimeType(fileName, rawMimeType);
        final byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);

        // 1. Save a shareable copy in app cache (covered by FileProvider <cache-path>)
        File exportDir = new File(getCacheDir(), "exports");
        if (!exportDir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            exportDir.mkdirs();
        }
        File cacheFile = new File(exportDir, fileName);
        try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
            fos.write(bytes);
            fos.flush();
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Gagal membuat file sementara: " + e.getMessage(), Toast.LENGTH_LONG).show());
            return;
        }

        // 2. Also save a persistent copy in public Downloads/KeasramaanSR31
        boolean savedToDownloads = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/KeasramaanSR31");
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                Uri itemUri = resolver.insert(collection, values);
                if (itemUri != null) {
                    try (OutputStream os = resolver.openOutputStream(itemUri)) {
                        if (os != null) {
                            os.write(bytes);
                            os.flush();
                        }
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(itemUri, values, null, null);
                    savedToDownloads = true;
                }
            } else {
                File downloadsRoot = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                File targetDir = new File(downloadsRoot, "KeasramaanSR31");
                if (!targetDir.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetDir.mkdirs();
                }
                File outFile = new File(targetDir, fileName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                    savedToDownloads = true;
                }
            }
        } catch (Exception ignored) {
            // Even if public Downloads write fails on restricted devices, cacheFile + FileProvider still works
        }

        final boolean didSaveToDownloads = savedToDownloads;
        runOnUiThread(() -> {
            String toastMsg = didSaveToDownloads
                    ? "Tersimpan di Downloads/KeasramaanSR31/" + fileName
                    : "Dokumen siap dibuka: " + fileName;
            Toast.makeText(MainActivity.this, toastMsg, Toast.LENGTH_LONG).show();

            Uri contentUri = FileProvider.getUriForFile(
                    MainActivity.this,
                    getPackageName() + ".fileprovider",
                    cacheFile
            );

            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
            viewIntent.setDataAndType(contentUri, mimeType);
            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

            try {
                Intent chooser = Intent.createChooser(viewIntent, "Buka atau Cetak " + fileName);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(chooser);
            } catch (ActivityNotFoundException e) {
                openShareSheet(contentUri, mimeType, fileName);
            } catch (Exception e) {
                openShareSheet(contentUri, mimeType, fileName);
            }
        });
    }

    private void openShareSheet(Uri contentUri, String mimeType, String fileName) {
        try {
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, fileName);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(shareIntent, "Bagikan / Buka " + fileName);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(chooser);
        } catch (Exception err) {
            Toast.makeText(MainActivity.this, "Tidak ada aplikasi untuk membuka " + fileName, Toast.LENGTH_LONG).show();
        }
    }

    private void startPrintJob(WebView targetWebView, String jobName) {
        PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
        if (printManager == null) {
            Toast.makeText(this, "Layanan cetak Android tidak tersedia di perangkat ini.", Toast.LENGTH_LONG).show();
            return;
        }
        String safeJob = (jobName == null || jobName.trim().isEmpty()) ? "Dokumen Keasramaan SR31" : jobName.trim();
        PrintDocumentAdapter adapter = targetWebView.createPrintDocumentAdapter(safeJob);
        PrintAttributes attributes = new PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                .build();
        printManager.print(safeJob, adapter, attributes);
    }

    private static String sanitizeFileName(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            return "Dokumen_SR31.pdf";
        }
        String cleaned = rawName.trim().replaceAll("[\\\\/:*?\"<>|\\r\\n]+", "_");
        if (cleaned.equals(".") || cleaned.equals("..") || cleaned.isEmpty()) {
            return "Dokumen_SR31.pdf";
        }
        return cleaned;
    }

    private static String resolveMimeType(String fileName, String providedMime) {
        String lowerName = fileName.toLowerCase(Locale.ROOT);
        if (lowerName.endsWith(".pdf")) return "application/pdf";
        if (lowerName.endsWith(".doc")) return "application/msword";
        if (lowerName.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (lowerName.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        if (lowerName.endsWith(".xls")) return "application/vnd.ms-excel";
        if (lowerName.endsWith(".csv")) return "text/csv";
        if (lowerName.endsWith(".json")) return "application/json";
        if (lowerName.endsWith(".png")) return "image/png";
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) return "image/jpeg";

        if (providedMime != null && !providedMime.trim().isEmpty() && !providedMime.equals("application/octet-stream")) {
            int semi = providedMime.indexOf(';');
            return semi > 0 ? providedMime.substring(0, semi).trim() : providedMime.trim();
        }

        String ext = MimeTypeMap.getFileExtensionFromUrl(fileName);
        if (ext != null && !ext.isEmpty()) {
            String mapped = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext.toLowerCase(Locale.ROOT));
            if (mapped != null) return mapped;
        }
        return "application/octet-stream";
    }

    private static String quoteJs(String value) {
        if (value == null) return "\"\"";
        return "\"" + value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r") + "\"";
    }

    public class NativeDocumentBridge {

        @JavascriptInterface
        public void saveAndOpenFile(String base64Data, String fileName, String mimeType) {
            new Thread(() -> {
                try {
                    saveAndOpenBase64File(base64Data, fileName, mimeType);
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(
                            MainActivity.this,
                            "Gagal menyimpan dokumen: " + e.getMessage(),
                            Toast.LENGTH_LONG
                    ).show());
                }
            }).start();
        }

        @JavascriptInterface
        public void printHtml(String htmlContent, String jobName) {
            runOnUiThread(() -> {
                try {
                    if (activePrintWebView != null) {
                        activePrintWebView.destroy();
                        activePrintWebView = null;
                    }
                    WebView printView = new WebView(MainActivity.this);
                    WebSettings ws = printView.getSettings();
                    ws.setJavaScriptEnabled(false);
                    ws.setAllowFileAccess(true);
                    ws.setAllowContentAccess(true);
                    ws.setLoadWithOverviewMode(true);
                    ws.setUseWideViewPort(true);

                    final boolean[] printed = {false};
                    printView.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            if (printed[0]) return;
                            printed[0] = true;
                            view.postDelayed(() -> {
                                try {
                                    startPrintJob(view, jobName);
                                } catch (Exception e) {
                                    Toast.makeText(MainActivity.this, "Gagal mencetak dokumen: " + e.getMessage(), Toast.LENGTH_LONG).show();
                                }
                            }, 200);
                        }
                    });

                    activePrintWebView = printView;
                    String safeHtml = htmlContent == null ? "" : htmlContent;
                    printView.loadDataWithBaseURL("https://localhost/", safeHtml, "text/html", "UTF-8", null);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Gagal menyiapkan cetak: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void printCurrentPage(String jobName) {
            runOnUiThread(() -> {
                try {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        startPrintJob(getBridge().getWebView(), jobName);
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Gagal mencetak halaman: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }
    }
}
