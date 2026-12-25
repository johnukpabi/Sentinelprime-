# Prime Android v1.7.1 (versionCode 9): Prime's own mic never fights background John (Infinix Android 16 "mic error 5" fix). Runs after v17_patch.py.
import shutil
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:90], s.count(a)); return s.replace(a, b)
shutil.copy('../JohnService.java', 'src/com/gbfx/sentinel/JohnService.java')
with open('AndroidManifest.xml', encoding='utf-8') as f: m = f.read()
m = rep(m, 'android:versionCode="8"', 'android:versionCode="9"'); m = rep(m, 'android:versionName="1.7"', 'android:versionName="1.7.1"')
with open('AndroidManifest.xml', 'w', encoding='utf-8') as f: f.write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'
with open(p, encoding='utf-8') as f: s = f.read()
s = rep(s, 'SentinelFXApp/1.7', 'SentinelFXApp/1.7.1')
s = rep(s, '@JavascriptInterface public String appVersion() { return "1.7"; }', '@JavascriptInterface public String appVersion() { return "1.7.1"; }')
s = rep(s, 'o.put("ver", "1.7");', 'o.put("ver", "1.7.1");')
# 1) background John running → ask him to let go of the mic, wait 0.6 s, then start Prime's mic
s = rep(s, '    void startListen(String lang) {',
        '''    boolean micWaited = false; int micRetry = 0;
    void startListen(String lang) {
        if (JohnService.running && !micWaited) { micWaited = true; micRetry = 0; bgSend(JohnService.A_PAUSE); web.postDelayed(() -> startListen(lang), 600); return; }
        if (!micWaited) micRetry = 0;
        micWaited = false; startListen0(lang);
    }
    void startListen0(String lang) {''')
# 2) "client / busy / server disconnected" → fresh speech engine + try again (twice) before telling the page
s = rep(s, '                    @Override public void onError(int e) { String n =',
        '                    @Override public void onError(int e) { if ((e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == 11) && micRetry < 2) { micRetry++; try { if (sr != null) sr.destroy(); } catch (Exception ignored) { } sr = null; web.postDelayed(() -> startListen0(micLang), 500); return; } String n =')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('v1.7.1 patch OK')
