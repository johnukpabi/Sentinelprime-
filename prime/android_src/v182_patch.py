# Prime Android v1.8.2 (versionCode 12) — runs inside proj/ after v181_patch.py.
# "There is still a tone on the background": the "Hey John" loop restarts Google's online recogniser
# every few seconds and every start plays Google's beep. Now:
#  1) Hey John listens with the phone's ON-DEVICE recogniser (Android 12+, no online beep on most phones),
#     falls back to the old one only if the phone has no offline English (logged, retried after 6 h).
#  2) after mic errors the loop waits longer (1.5 s × errors, up to 9 s) instead of restarting every 1.2 s.
#  3) tap-to-talk retries once (not twice) and the sound stays muted a bit longer around the start.
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:70], c); return s.replace(a, b)

p = 'AndroidManifest.xml'; m = open(p, encoding='utf-8').read()
m = rep(m, 'android:versionCode="11"', 'android:versionCode="12"'); m = rep(m, 'android:versionName="1.8.1"', 'android:versionName="1.8.2"')
with open(p, 'w', encoding='utf-8') as f: f.write(m)

p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = s.replace('SentinelFXApp/1.8.1', 'SentinelFXApp/1.8.2')
s = rep(s, 'public String appVersion() { return "1.8.1"; }', 'public String appVersion() { return "1.8.2"; }')
s = rep(s, 'o.put("ver", "1.8.1");', 'o.put("ver", "1.8.2");')
with open(p, 'w', encoding='utf-8') as f: f.write(s)

p = 'src/com/gbfx/sentinel/JohnService.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'SentinelFXApp/1.8.1 JohnOutside', 'SentinelFXApp/1.8.2 JohnOutside')
s = rep(s, '· app 1.8.1"); postTo', '· app 1.8.2"); postTo')
s = rep(s, 'micFg = false; int talkTry = 0;', 'micFg = false, srOd = false; int talkTry = 0, odErr = 0; long odBadAt = 0; String odLogged = "";')
s = rep(s, '''    void ensureRec() {
        if (sr != null) return;
        sr = SpeechRecognizer.createSpeechRecognizer(this);''', '''    // v1.8.2: Hey John uses the on-device recogniser (no online beep). Tap-to-talk keeps the online one (best accuracy).
    boolean odOk() { try { return Build.VERSION.SDK_INT >= 31 && System.currentTimeMillis() - odBadAt > 6 * 3600e3 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this); } catch (Exception e) { return false; } }
    Intent odIntent() {
        Intent it = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM); it.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        it.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3); it.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US"); it.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        return it;
    }
    void ensureRec() { ensureRec(false); }
    void ensureRec(boolean wake) {
        boolean od = wake && odOk();
        if (sr != null && srOd == od) return;
        freshRec(); srOd = od;
        String kind = od ? "on-device (quiet)" : "online";
        if (wake && !kind.equals(odLogged)) { odLogged = kind; rlog("Hey John engine: " + kind); }
        sr = od ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);''')
s = rep(s, 'h.postDelayed(JohnService.this::unmuteMusic, 250); }', 'h.postDelayed(JohnService.this::unmuteMusic, st == 4 ? 900 : 600); }')
s = rep(s, 'try { ensureRec(); sr.startListening(recIntent(true)); } catch (Exception e) { freshRec(); h.postDelayed(this::wakeListen, 3000); }',
        'try { ensureRec(true); sr.startListening(srOd ? odIntent() : recIntent(true)); } catch (Exception e) { if (srOd) { odBadAt = System.currentTimeMillis(); rlog("on-device start failed → online"); } freshRec(); h.postDelayed(this::wakeListen, 3000); }')
s = rep(s, '''        if (st == 4) {   // "Hey John" loop: keep going quietly
''', '''        if (st == 4 && srOd) {   // v1.8.2: on-device recogniser trouble → fall back to online (retry quiet mode after 6 h)
            boolean noLang = e == 12 || e == 13 || e == 14;
            odErr = e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_SERVER || e == 11 ? odErr + 1 : noLang ? 99 : 0;
            if (odErr >= 4) { odBadAt = System.currentTimeMillis(); odErr = 0; rlog("on-device recogniser not working here (" + e + ") → online"); freshRec(); }
        }
        if (st == 4) {   // "Hey John" loop: keep going quietly
''')
s = rep(s, 'net ? 4000L * wakeErr : hard ? 1200 : emptyRounds > 12 ? 1500 : 300);', 'net ? 4000L * wakeErr : hard ? 1500L * Math.max(1, wakeErr) : emptyRounds > 12 ? 1500 : 300);')
s = rep(s, '&& talkTry < 2) {   // v1.8.1 retry quietly', '&& talkTry < 1) {   // v1.8.1 retry quietly (v1.8.2: once)')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('v1.8.2 patch OK')

# v1.8.2b: the grey Android accessibility button (shown once phone control is on) = John's button too,
# instead of switching phone control OFF when tapped. Lets him hide the round floating button.
p = 'res/xml/john_access.xml'; s = open(p, encoding='utf-8').read()
s = rep(s, 'flagIncludeNotImportantViews"', 'flagIncludeNotImportantViews|flagRequestAccessibilityButton"')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
p = 'src/com/gbfx/sentinel/JohnAccess.java'; s = open(p, encoding='utf-8').read()
s = rep(s, '''    @Override protected void onServiceConnected() { me = this; try { JohnService.logOnce(this, "phone control ON (accessibility connected)"); } catch (Exception ignored) { } }''',
'''    @Override protected void onServiceConnected() { me = this; try { JohnService.logOnce(this, "phone control ON (accessibility connected)"); } catch (Exception ignored) { }
        if (Build.VERSION.SDK_INT >= 26) try {   // v1.8.2: Android's accessibility button → John listens
            getAccessibilityButtonController().registerAccessibilityButtonCallback(new android.accessibilityservice.AccessibilityButtonController.AccessibilityButtonCallback() {
                @Override public void onClicked(android.accessibilityservice.AccessibilityButtonController c) { talkNow(); }
            });
        } catch (Exception ignored) { }
    }
    void talkNow() {
        Intent it = new Intent(this, JohnService.class).setAction(JohnService.A_TALK);
        try { startService(it); } catch (Exception e) { try { if (Build.VERSION.SDK_INT >= 26) startForegroundService(it.putExtra("talk", true).setAction(JohnService.A_START)); } catch (Exception ignored) { } }
    }''')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('v1.8.2b accessibility button OK')
