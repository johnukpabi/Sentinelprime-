# Prime Android v1.6 (versionCode 7): 🎤 John / Jane OUTSIDE the app (runs after v13 → v14 → v15 patches, inside proj/)
#  • JohnService: floating John button over other apps + notification 🎤 Talk + optional "Hey John" always-listening
#  • Voice commands: "open the app", "open Money Flow", "open WhatsApp", "read me the latest signals" (then keeps talking)
#  • Bridge for the Prime page: bgCan, bgState, bgOn, wakeOn, bubbleOn, overlayPerm, bgCfg, bgHold, openApp
import shutil
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:90], s.count(a)); return s.replace(a, b)

shutil.copy('../JohnService.java', 'src/com/gbfx/sentinel/JohnService.java')

# ── manifest
m = open('AndroidManifest.xml', encoding='utf-8').read()
m = rep(m, 'android:versionCode="6"', 'android:versionCode="7"'); m = rep(m, 'android:versionName="1.5"', 'android:versionName="1.6"')
m = rep(m, '<intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>',
        '<intent><action android:name="android.intent.action.TTS_SERVICE" /></intent><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent></queries>')
m = rep(m, '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />',
        '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />\n'
        '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />\n'
        '    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />')
m = rep(m, '''        <receiver android:name=".BootReceiver"''',
        '''        <service
            android:name=".JohnService"
            android:foregroundServiceType="microphone|mediaPlayback"
            android:exported="false" />

        <receiver android:name=".BootReceiver"''')
open('AndroidManifest.xml', 'w', encoding='utf-8').write(m)

# ── boot: one "tap to wake John" notification (Android doesn't allow a mic service to start at boot)
p = 'src/com/gbfx/sentinel/BootReceiver.java'; s = open(p, encoding='utf-8').read()
s = rep(s, '    @Override public void onReceive(Context c, Intent i) { if (Alerts.enabled(c)) Alerts.apply(c); }',
        '    @Override public void onReceive(Context c, Intent i) { if (Alerts.enabled(c)) Alerts.apply(c); if (!JohnService.running) JohnService.bootNote(c); }')
open(p, 'w', encoding='utf-8').write(s)

# ── MainActivity
p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = rep(s, '    private static final int REQ_NOTIF = 7, REQ_MIC = 8;', '    private static final int REQ_NOTIF = 7, REQ_MIC = 8, REQ_BG = 9;')
s = rep(s, 'SentinelFXApp/1.5', 'SentinelFXApp/1.6')
s = rep(s, '        @JavascriptInterface public String appVersion() { return "1.5"; }', '''        @JavascriptInterface public String appVersion() { return "1.6"; }
        // v1.6 📱 John / Jane outside the app
        @JavascriptInterface public boolean bgCan() { return true; }
        @JavascriptInterface public String bgState() { return bgStateJson(); }
        @JavascriptInterface public void bgOn(boolean on) { runOnUiThread(() -> bgSet(on)); }
        @JavascriptInterface public void wakeOn(boolean on) { JohnService.prefs(MainActivity.this).edit().putBoolean("wake", on).apply(); bgSend(JohnService.A_CFG); }
        @JavascriptInterface public void bubbleOn(boolean on) { JohnService.prefs(MainActivity.this).edit().putBoolean("bubble", on).apply(); bgSend(JohnService.A_CFG); }
        @JavascriptInterface public void overlayPerm() { runOnUiThread(MainActivity.this::askOverlay); }
        @JavascriptInterface public void bgCfg(String json) { bgConfig(json); }
        @JavascriptInterface public void bgHold(boolean hold) { bgSend(hold ? JohnService.A_PAUSE : JohnService.A_RESUME); }
        @JavascriptInterface public String openApp(String name) { return JohnService.openAppByName(MainActivity.this, name == null ? "" : name); }''')

# opened by John's voice ("open Money Flow") → go to that page
s = rep(s, '''        if (d != null && d.getQueryParameter("sym") != null) url += "&sym=" + Uri.encode(d.getQueryParameter("sym"));''',
        '''        if (d != null && d.getQueryParameter("sym") != null) url += "&sym=" + Uri.encode(d.getQueryParameter("sym"));
        String go = i != null ? i.getStringExtra("go") : null, gs = i != null ? i.getStringExtra("sym") : null;
        if (go != null && go.length() > 0) url += "&go=" + Uri.encode(go);
        if (gs != null && gs.length() > 0 && (d == null || d.getQueryParameter("sym") == null)) url += "&sym=" + Uri.encode(gs);''')
s = rep(s, '    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (i.getData() != null) load(i); }',
        '''    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i); setIntent(i);
        String go = i.getStringExtra("go"), gs = i.getStringExtra("sym");
        if (go != null && go.length() > 0) {   // v1.6: John opened a page by voice
            if (!loadedOnce) { load(i); return; }
            final String c = "window.PRIME_GO&&PRIME_GO(" + JSONObject.quote(go) + ",{sym:" + (gs == null ? "null" : JSONObject.quote(gs)) + ",voice:1})";
            web.evaluateJavascript(c, null); return;
        }
        if (i.getData() != null) load(i);
    }''')
# Prime on screen → John's floating button hides (Prime has its own); the in-app mic pauses "Hey John" so they never clash
s = rep(s, '    @Override protected void onResume() { super.onResume(); web.onResume(); }',
        '    @Override protected void onResume() { super.onResume(); web.onResume(); bgSend(JohnService.A_FG); try { web.evaluateJavascript("window.BG_UI&&BG_UI()", null); } catch (Exception ignored) { } }')
s = rep(s, '    @Override protected void onPause() {', '    @Override protected void onPause() { bgSend(JohnService.A_BGD);')
s = rep(s, '''        micLang = lang == null ? "" : lang;''', '''        micLang = lang == null ? "" : lang; bgSend(JohnService.A_PAUSE);''')
s = rep(s, '''        if (Alerts.enabled(this)) Alerts.apply(this);
    }''', '''        if (Alerts.enabled(this)) Alerts.apply(this);
        root.postDelayed(() -> { if (JohnService.prefs(this).getBoolean("on", false) && !JohnService.running && micOk()) bgStart(); }, 2500);   // v1.6: John outside the app comes back on
    }''')
s = rep(s, '''    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {''', '''    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_BG) {
            if (micOk()) bgStart();
            else { Toast.makeText(this, "John needs the microphone to hear you. Allow it in Settings → Apps → Sentinel FX Prime → Permissions.", Toast.LENGTH_LONG).show(); bgUi(); }
            return;
        }''')
s = rep(s, '''    /** Functions the web page can call as window.SentinelApp.* */''', '''    // ───────── v1.6 📱 John / Jane outside the app (JohnService)
    boolean micOk() { return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }
    boolean overlayOk() { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this); }
    void bgUi() { runOnUiThread(() -> { try { web.evaluateJavascript("window.BG_UI&&BG_UI()", null); } catch (Exception ignored) { } }); }
    void bgSend(String action) {   // only talks to John when he is already running (never starts him from here)
        if (!JohnService.running) return;
        try { startService(new Intent(this, JohnService.class).setAction(action)); } catch (Exception ignored) { }
    }
    void bgStart() {
        JohnService.prefs(this).edit().putBoolean("on", true).apply();
        try {
            Intent i = new Intent(this, JohnService.class).setAction(JohnService.A_START);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        } catch (Exception e) { Toast.makeText(this, "Couldn't start John outside the app: " + e.getClass().getSimpleName(), Toast.LENGTH_LONG).show(); }
        root().postDelayed(this::bgUi, 900);
    }
    View root() { return web; }
    void bgSet(boolean on) {
        if (!on) {
            JohnService.prefs(this).edit().putBoolean("on", false).apply();
            try { stopService(new Intent(this, JohnService.class)); } catch (Exception ignored) { }
            root().postDelayed(this::bgUi, 400); return;
        }
        java.util.List<String> need = new java.util.ArrayList<>();
        if (!micOk()) need.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.POST_NOTIFICATIONS);
        if (!need.isEmpty()) { requestPermissions(need.toArray(new String[0]), REQ_BG); return; }
        bgStart();
    }
    void askOverlay() {
        try { Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())); startActivity(i);
            Toast.makeText(this, "Find Sentinel FX Prime and switch ON “Allow display over other apps”, then come back.", Toast.LENGTH_LONG).show(); }
        catch (Exception e) { try { Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS); i.setData(Uri.parse("package:" + getPackageName())); startActivity(i); } catch (Exception ignored) { } }
    }
    String bgStateJson() {
        android.content.SharedPreferences p = JohnService.prefs(this); JSONObject o = new JSONObject();
        try { o.put("on", p.getBoolean("on", false)); o.put("run", JohnService.running); o.put("wake", p.getBoolean("wake", false)); o.put("bubble", p.getBoolean("bubble", true));
            o.put("overlay", overlayOk()); o.put("mic", micOk()); o.put("ver", "1.6"); } catch (Exception ignored) { }
        return o.toString();
    }
    void bgConfig(String json) {   // the voice/language he picked in Prime → John outside the app uses the same
        try { JSONObject j = new JSONObject(json); android.content.SharedPreferences.Editor e = JohnService.prefs(this).edit();
            for (String k : new String[]{"sex", "lang", "code", "style", "nvoice", "mem"}) if (j.has(k)) e.putString(k, j.optString(k, ""));
            if (j.has("ng")) e.putBoolean("ng", j.optBoolean("ng", true));
            if (j.has("quiet")) e.putBoolean("quiet", j.optBoolean("quiet", true));
            e.apply(); } catch (Exception ignored) { }
        bgSend(JohnService.A_CFG);
    }

    /** Functions the web page can call as window.SentinelApp.* */''')
open(p, 'w', encoding='utf-8').write(s)
print('v1.6 patch OK')
