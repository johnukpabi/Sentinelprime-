# Prime Android v1.5 (versionCode 6): 📎 send pictures + files (John + Prime Chat) — WebView file picker (gallery / files / camera roll)
# + in-app downloads of chat files (DownloadManager with the app's login cookie, so members don't need to log in again in the browser).
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:80]); return s.replace(a, b)
m = open('AndroidManifest.xml', encoding='utf-8').read()
m = rep(m, 'android:versionCode="5"', 'android:versionCode="6"'); m = rep(m, 'android:versionName="1.4"', 'android:versionName="1.5"')
open('AndroidManifest.xml', 'w', encoding='utf-8').write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'import android.webkit.WebChromeClient;', 'import android.webkit.WebChromeClient;\nimport android.webkit.ValueCallback;\nimport android.webkit.CookieManager;\nimport android.webkit.URLUtil;\nimport android.app.DownloadManager;\nimport android.os.Environment;')
s = rep(s, '    private TextToSpeech tts;', '    private ValueCallback<Uri[]> fileCb; private static final int REQ_FILE = 7701;\n    private TextToSpeech tts;')
s = rep(s, '        web.setWebChromeClient(new WebChromeClient());', '''        web.setWebChromeClient(new WebChromeClient() {   // v1.5: 📎 <input type=file> opens the phone's picker
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams fp) {
                if (fileCb != null) { try { fileCb.onReceiveValue(null); } catch (Exception ignored) { } }
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE);
                    String[] acc = fp != null ? fp.getAcceptTypes() : null; String type = "*/*";
                    if (acc != null && acc.length == 1 && acc[0] != null && acc[0].startsWith("image/")) type = "image/*";
                    i.setType(type);
                    startActivityForResult(Intent.createChooser(i, "Send a picture or file"), REQ_FILE);
                } catch (Exception e) { fileCb = null; Toast.makeText(MainActivity.this, "No file picker on this phone", Toast.LENGTH_LONG).show(); return false; }
                return true;
            }
        });''')
s = rep(s, '''        web.setDownloadListener((url, ua, cd, mime, len) -> {   // any download (e.g. the app update) opens in the phone's browser
            try {''', '''        web.setDownloadListener((url, ua, cd, mime, len) -> {   // v1.5: chat files download inside the app (with the login cookie); others → browser
            try {
                Uri du = Uri.parse(url), hm = Uri.parse(Alerts.server(MainActivity.this));
                if (du.getHost() != null && du.getHost().equals(hm.getHost()) && du.getPath() != null && du.getPath().startsWith("/api/file/")) {
                    DownloadManager.Request rq = new DownloadManager.Request(du);
                    String ck = CookieManager.getInstance().getCookie(url); if (ck != null) rq.addRequestHeader("Cookie", ck);
                    rq.addRequestHeader("User-Agent", ua);
                    String fn = URLUtil.guessFileName(url, cd, mime); rq.setTitle(fn); rq.setMimeType(mime);
                    rq.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    rq.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fn);
                    ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(rq);
                    Toast.makeText(MainActivity.this, "⬇ Downloading " + fn + " — see your notifications", Toast.LENGTH_LONG).show();
                    return;
                }
            } catch (Exception e) { Toast.makeText(MainActivity.this, "Download failed — try again", Toast.LENGTH_LONG).show(); return; }
            try {''')
s = rep(s, '    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {', '''    @Override protected void onActivityResult(int req, int code, Intent data) {   // v1.5: the picked file goes back to the page
        if (req == REQ_FILE) {
            Uri[] r = null;
            if (code == RESULT_OK && data != null) {
                if (data.getClipData() != null) { int n = data.getClipData().getItemCount(); r = new Uri[n]; for (int k = 0; k < n; k++) r[k] = data.getClipData().getItemAt(k).getUri(); }
                else if (data.getData() != null) r = new Uri[]{data.getData()};
            }
            if (fileCb != null) fileCb.onReceiveValue(r); fileCb = null; return;
        }
        super.onActivityResult(req, code, data);
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {''')
s = rep(s, '        @JavascriptInterface public String appVersion() { return "1.4"; }', '        @JavascriptInterface public String appVersion() { return "1.5"; }\n        @JavascriptInterface public boolean canFiles() { return true; }')
s = rep(s, 'SentinelFXApp/1.4', 'SentinelFXApp/1.5')
open(p, 'w', encoding='utf-8').write(s)
print('v1.5 patch OK')
