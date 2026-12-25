# Prime Android v1.7 (versionCode 8): John outside the app — no clash, no tones, knows the owner (runs after v16_patch.py, inside proj/)
#  • Prime on the screen → background John sleeps completely; leaving Prime → the in-app voice/mic stop, then background John takes over
#  • Mic beep muted (Hey John + tap-to-talk); Hey John sleeps when the screen is off
#  • 👑 owner's phone = "Boss"; members are called by their own name
#  • 🩺 what happens on the phone is reported to the server (owner's phone only) so problems can be fixed
import shutil
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:90], s.count(a)); return s.replace(a, b)
shutil.copy('../JohnService.java', 'src/com/gbfx/sentinel/JohnService.java')
with open('AndroidManifest.xml', encoding='utf-8') as f: m = f.read()
m = rep(m, 'android:versionCode="7"', 'android:versionCode="8"'); m = rep(m, 'android:versionName="1.6"', 'android:versionName="1.7"')
with open('AndroidManifest.xml', 'w', encoding='utf-8') as f: f.write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'
with open(p, encoding='utf-8') as f: s = f.read()
s = rep(s, 'SentinelFXApp/1.6', 'SentinelFXApp/1.7')
s = rep(s, '@JavascriptInterface public String appVersion() { return "1.6"; }', '@JavascriptInterface public String appVersion() { return "1.7"; }')
s = rep(s, 'o.put("ver", "1.6");', 'o.put("ver", "1.7");')
# leaving Prime → stop Prime's own voice + mic first, so only ONE John is ever talking
s = rep(s, '    @Override protected void onPause() { bgSend(JohnService.A_BGD);',
        '    @Override protected void onPause() { if (JohnService.running) { try { if (tts != null) tts.stop(); } catch (Exception ignored) { } stopListen(true); try { web.evaluateJavascript("window.JOHN_LEAVE&&JOHN_LEAVE()", null); } catch (Exception ignored) { } } bgSend(JohnService.A_BGD);')
# started from Prime on the screen → the service knows it is "inside" right away
s = rep(s, '            Intent i = new Intent(this, JohnService.class).setAction(JohnService.A_START);',
        '            Intent i = new Intent(this, JohnService.class).setAction(JohnService.A_START).putExtra("appFg", true);')
# 👑 owner / member name from Prime's login
s = rep(s, '            for (String k : new String[]{"sex", "lang", "code", "style", "nvoice", "mem"}) if (j.has(k)) e.putString(k, j.optString(k, ""));',
        '            for (String k : new String[]{"sex", "lang", "code", "style", "nvoice", "mem", "fn"}) if (j.has(k)) e.putString(k, j.optString(k, ""));\n            if (j.has("owner")) e.putBoolean("owner", j.optBoolean("owner", false));')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('v1.7 patch OK')
