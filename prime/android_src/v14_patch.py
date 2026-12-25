# Prime Android v1.4 (versionCode 5): John speaks with the PHONE's own voice engine (unlimited, instant, offline) — SentinelApp.speak()
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:80]); return s.replace(a, b)
m = open('AndroidManifest.xml', encoding='utf-8').read()
m = rep(m, 'android:versionCode="4"', 'android:versionCode="5"'); m = rep(m, 'android:versionName="1.3"', 'android:versionName="1.4"')
m = rep(m, '<queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>', '<queries><intent><action android:name="android.speech.RecognitionService" /></intent><intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>')
open('AndroidManifest.xml', 'w', encoding='utf-8').write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'import org.json.JSONObject;', 'import org.json.JSONObject;\nimport org.json.JSONArray;\nimport android.speech.tts.TextToSpeech;\nimport android.speech.tts.UtteranceProgressListener;\nimport android.speech.tts.Voice;\nimport java.util.Locale;')
s = rep(s, '    private SpeechRecognizer sr; private String micLang = ""; private long lastRms = 0;', '''    private SpeechRecognizer sr; private String micLang = ""; private long lastRms = 0;
    private TextToSpeech tts; private boolean ttsOk = false; private String pendText = null, pendVoice, pendLang, pendId; private float pendRate = 1f, pendPitch = 1f;
    // Google voice IDs that are men (Android "Speech Services by Google")
    private static final String[] MALE = {"iom", "iol", "tpd", "gbb", "gbd", "rjs", "aub", "aud", "end", "sfh", "ahp-m", "tfm", "male"};''')
s = rep(s, '    void stopListen(boolean cancel) {', '''    // 🔊 John voice: the phone's own TextToSpeech → events go to window.JOHN_TTS.on(type, id)
    void jsT(String type, String id) {
        final String c = "window.JOHN_TTS&&JOHN_TTS.on(" + JSONObject.quote(type) + "," + JSONObject.quote(id == null ? "" : id) + ")";
        runOnUiThread(() -> { try { web.evaluateJavascript(c, null); } catch (Exception ignored) { } });
    }
    static boolean isMale(Voice v) { String n = v.getName().toLowerCase(Locale.ROOT); for (String k : MALE) if (n.contains("-x-" + k) || n.contains(k + "-") || n.endsWith(k)) return true; return n.contains("male") && !n.contains("female"); }
    void ttsInit() {
        if (tts != null) return;
        tts = new TextToSpeech(this, st -> {
            ttsOk = st == TextToSpeech.SUCCESS;
            if (ttsOk) {
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { jsT("start", id); }
                    @Override public void onDone(String id) { jsT("done", id); }
                    @Override public void onError(String id) { jsT("error", id); }
                    @Override public void onError(String id, int code) { jsT("error", id); }
                });
                jsT("ready", "");
                if (pendText != null) { String t = pendText; pendText = null; doSpeak(t, pendVoice, pendLang, pendRate, pendPitch, pendId); }
            } else jsT("error", pendId == null ? "" : pendId);
        });
    }
    Voice pickVoice(String name, String lang) {
        try {
            java.util.Set<Voice> all = tts.getVoices(); if (all == null) return null;
            if (name != null && name.length() > 0) for (Voice v : all) if (v.getName().equals(name)) return v;
            String L = lang == null ? "" : lang.replace('_', '-').toLowerCase(Locale.ROOT), base = L.contains("-") ? L.substring(0, L.indexOf('-')) : L;
            String[] order = base.equals("en") || base.length() == 0 || base.equals("pcm") || base.equals("ha") || base.equals("yo") || base.equals("ig") ? new String[]{L, "en-ng", "en-gb", "en-us", "en-au", "en-in", "en"} : new String[]{L, base};
            for (String want : order) { if (want.length() == 0) continue; Voice best = null; int score = -1;
                for (Voice v : all) { String vl = v.getLocale().toLanguageTag().toLowerCase(Locale.ROOT); if (!(vl.equals(want) || (want.length() == 2 && vl.startsWith(want + "-")))) continue;
                    if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                    int sc = (isMale(v) ? 100 : 0) + (v.isNetworkConnectionRequired() ? 0 : 10) + v.getQuality() / 100; if (sc > score) { score = sc; best = v; } }
                if (best != null) return best; }
        } catch (Exception ignored) { }
        return null;
    }
    void doSpeak(String text, String voice, String lang, float rate, float pitch, String id) {
        if (!ttsOk) { pendText = text; pendVoice = voice; pendLang = lang; pendRate = rate; pendPitch = pitch; pendId = id; ttsInit(); return; }
        try {
            Voice v = pickVoice(voice, lang);
            if (v != null) tts.setVoice(v); else if (lang != null && lang.length() > 0) tts.setLanguage(Locale.forLanguageTag(lang));
            boolean male = v != null && isMale(v);
            tts.setSpeechRate(rate > 0 ? rate : 1f); tts.setPitch(pitch > 0 ? (male ? pitch : Math.max(0.6f, pitch - 0.2f)) : 1f);   // no man's voice installed → read deeper
            Bundle b = new Bundle(); b.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, id);
            int max = TextToSpeech.getMaxSpeechInputLength(); if (text.length() > max) text = text.substring(0, max - 1);
            if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, id) != TextToSpeech.SUCCESS) jsT("error", id);
        } catch (Exception e) { jsT("error", id); }
    }
    String voicesJson() {
        JSONArray a = new JSONArray();
        try { if (!ttsOk) { ttsInit(); return "[]"; } for (Voice v : tts.getVoices()) { if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue; JSONObject o = new JSONObject(); o.put("n", v.getName()); o.put("l", v.getLocale().toLanguageTag()); o.put("m", isMale(v)); o.put("net", v.isNetworkConnectionRequired()); o.put("q", v.getQuality()); a.put(o); } } catch (Exception ignored) { }
        return a.toString();
    }

    void stopListen(boolean cancel) {''')
s = rep(s, '    @Override protected void onDestroy() { try { if (sr != null) sr.destroy(); } catch (Exception ignored) { } super.onDestroy(); }',
           '    @Override protected void onDestroy() { try { if (sr != null) sr.destroy(); } catch (Exception ignored) { } try { if (tts != null) tts.shutdown(); } catch (Exception ignored) { } super.onDestroy(); }')
s = rep(s, '        @JavascriptInterface public String appVersion() { return "1.3"; }', '''        @JavascriptInterface public String appVersion() { return "1.4"; }
        @JavascriptInterface public boolean canSpeak() { runOnUiThread(MainActivity.this::ttsInit); return true; }
        @JavascriptInterface public void speak(String text, String voice, String lang, float rate, float pitch, String id) { final String t = text; runOnUiThread(() -> doSpeak(t, voice, lang, rate, pitch, id)); }
        @JavascriptInterface public void stopSpeak() { runOnUiThread(() -> { try { if (tts != null) tts.stop(); } catch (Exception ignored) { } }); }
        @JavascriptInterface public String ttsVoices() { return voicesJson(); }
        @JavascriptInterface public void ttsSettings() { runOnUiThread(() -> { try { Intent i = new Intent("com.android.settings.TTS_SETTINGS"); i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); } catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_SETTINGS)); } catch (Exception ignored) { } } }); }''')
s = rep(s, 'SentinelFXApp/1.3', 'SentinelFXApp/1.4')
s = rep(s, '        load(getIntent());\n', '        load(getIntent());\n        root.postDelayed(this::ttsInit, 1500);   // warm up the voice engine\n')
open(p, 'w', encoding='utf-8').write(s)
print('v1.4 patch OK')
