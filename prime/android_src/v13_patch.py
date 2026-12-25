# Prime Android v1.3 (versionCode 4): 🎤 talk to John inside the app (Android SpeechRecognizer bridge) + v1.2 no-old-splash
import re
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:80]); return s.replace(a, b)
m = open('AndroidManifest.xml', encoding='utf-8').read()
m = rep(m, 'android:versionCode="2"', 'android:versionCode="4"'); m = rep(m, 'android:versionName="1.1"', 'android:versionName="1.3"')
m = rep(m, '    <uses-permission android:name="android.permission.INTERNET" />', '    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>')
open('AndroidManifest.xml', 'w', encoding='utf-8').write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'import android.webkit.JavascriptInterface;', 'import android.webkit.JavascriptInterface;\nimport android.speech.RecognitionListener;\nimport android.speech.RecognizerIntent;\nimport android.speech.SpeechRecognizer;\nimport org.json.JSONObject;\nimport java.util.ArrayList;')
# v1.2: no old native splash → black + small gold spinner after 1.5 s (+ wake-up text after 8 s)
a = s.index('    private View buildSplash() {'); b = s.index('    private void load(Intent i) {')
s = s[:a] + '''    private View buildSplash() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(Color.BLACK);
        final ProgressBar pb = new ProgressBar(this);
        try { pb.getIndeterminateDrawable().setColorFilter(Color.rgb(212, 175, 55), android.graphics.PorterDuff.Mode.SRC_IN); } catch (Exception ignored) { }
        int px = (int) (34 * getResources().getDisplayMetrics().density);
        pb.setVisibility(View.INVISIBLE); l.addView(pb, new LinearLayout.LayoutParams(px, px));
        l.postDelayed(() -> pb.setVisibility(View.VISIBLE), 1500);
        splashMsg = new TextView(this); splashMsg.setText(""); splashMsg.setTextColor(Color.rgb(150, 150, 150)); splashMsg.setGravity(Gravity.CENTER); splashMsg.setPadding(0, 30, 0, 0);
        l.addView(splashMsg);
        return l;
    }

''' + s[b:]
s = rep(s, 'private static final int REQ_NOTIF = 7;', '''private static final int REQ_NOTIF = 7, REQ_MIC = 8;
    private SpeechRecognizer sr; private String micLang = ""; private long lastRms = 0;''')
s = rep(s, '''        if (code == REQ_NOTIF) {''', '''        if (code == REQ_MIC) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) startListen(micLang); else js("err", "denied");
            return;
        }
        if (code == REQ_NOTIF) {''')
s = rep(s, '''    /** Functions the web page can call as window.SentinelApp.* */''', '''    // 🎤 John voice: Android's own speech recogniser → results go to the page (window.JOHN_NATIVE.on(type, text))
    void js(String type, String text) {
        final String c = "window.JOHN_NATIVE&&JOHN_NATIVE.on(" + JSONObject.quote(type) + "," + JSONObject.quote(text == null ? "" : text) + ")";
        runOnUiThread(() -> { try { web.evaluateJavascript(c, null); } catch (Exception ignored) { } });
    }
    void startListen(String lang) {
        micLang = lang == null ? "" : lang;
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC); return; }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { js("err", "unavailable"); return; }
        try {
            if (sr == null) {
                sr = SpeechRecognizer.createSpeechRecognizer(this);
                sr.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle p) { js("ready", ""); }
                    @Override public void onBeginningOfSpeech() { js("begin", ""); }
                    @Override public void onRmsChanged(float v) { long t = System.currentTimeMillis(); if (t - lastRms > 90) { lastRms = t; js("level", String.valueOf(v)); } }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { js("endspeech", ""); }
                    @Override public void onError(int e) { String n = e == SpeechRecognizer.ERROR_NO_MATCH ? "no-match" : e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "no-speech" : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "denied" : e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "network" : e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? "busy" : e == SpeechRecognizer.ERROR_CLIENT ? "client" : "error-" + e; js("err", n); }
                    @Override public void onResults(Bundle r) { ArrayList<String> a = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); js("final", a != null && a.size() > 0 ? a.get(0) : ""); }
                    @Override public void onPartialResults(Bundle r) { ArrayList<String> a = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (a != null && a.size() > 0) js("partial", a.get(0)); }
                    @Override public void onEvent(int t, Bundle p) { }
                });
            }
            Intent it = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            it.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            it.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            it.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            if (micLang.length() > 0) { it.putExtra(RecognizerIntent.EXTRA_LANGUAGE, micLang); it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, micLang); }
            sr.startListening(it);
        } catch (Exception e) { js("err", "start"); }
    }
    void stopListen(boolean cancel) { try { if (sr != null) { if (cancel) sr.cancel(); else sr.stopListening(); } } catch (Exception ignored) { } }
    @Override protected void onDestroy() { try { if (sr != null) sr.destroy(); } catch (Exception ignored) { } super.onDestroy(); }

    /** Functions the web page can call as window.SentinelApp.* */''')
s = rep(s, '''        @JavascriptInterface public void enableAlerts()''', '''        @JavascriptInterface public boolean canListen() { return true; }
        @JavascriptInterface public void listen(String lang) { runOnUiThread(() -> startListen(lang)); }
        @JavascriptInterface public void stopListen() { runOnUiThread(() -> MainActivity.this.stopListen(false)); }
        @JavascriptInterface public void cancelListen() { runOnUiThread(() -> MainActivity.this.stopListen(true)); }
        @JavascriptInterface public String appVersion() { return "1.3"; }
        @JavascriptInterface public void enableAlerts()''')
s = rep(s, 'SentinelFXApp/1.0', 'SentinelFXApp/1.3')
s = rep(s, '    @Override protected void onPause() { web.onPause(); super.onPause(); }', '    @Override protected void onPause() { stopListen(true); web.onPause(); super.onPause(); }')
open(p, 'w', encoding='utf-8').write(s)
print('v1.3 patch OK')
