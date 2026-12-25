# Prime Android v1.8.1 (versionCode 11) — runs inside proj/ after v18_patch.py.
# Fixes from his phone log (Infinix X6887, Android 16, Nov 12 14:51-15:03):
#  1) "mic error 5" on every tap outside Prime: talk() reused a cancelled recogniser 150 ms later.
#     Now: a brand-new recogniser for every talk, 350 ms settle, and ONE quiet retry on error 5/8.
#  2) "start mic FAILED ... media-only(fallback)": when Android restarts John from the background he
#     gets no mic rights and stays deaf. Now he upgrades to a mic service as soon as Prime is opened,
#     or when you tap 🎤 Talk in the notification / the power-button assistant (both allowed by Android).
import re
def rep(s, a, b, n=1):
    c = s.count(a); assert c == n, (a[:70], c); return s.replace(a, b)

p = 'AndroidManifest.xml'; m = open(p, encoding='utf-8').read()
m = rep(m, 'android:versionCode="10"', 'android:versionCode="11"'); m = rep(m, 'android:versionName="1.8"', 'android:versionName="1.8.1"')
open(p, 'w', encoding='utf-8').write(m)

p = 'src/com/gbfx/sentinel/MainActivity.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'SentinelFXApp/1.8"', 'SentinelFXApp/1.8.1"') if s.count('SentinelFXApp/1.8"') == 1 else rep(s, 'SentinelFXApp/1.8', 'SentinelFXApp/1.8.1')
s = rep(s, 'public String appVersion() { return "1.8"; }', 'public String appVersion() { return "1.8.1"; }')
s = rep(s, 'o.put("ver", "1.8");', 'o.put("ver", "1.8.1");')
open(p, 'w', encoding='utf-8').write(s)

p = 'src/com/gbfx/sentinel/JohnService.java'; s = open(p, encoding='utf-8').read()
s = rep(s, 'SentinelFXApp/1.8 JohnOutside', 'SentinelFXApp/1.8.1 JohnOutside')
s = rep(s, '· app 1.8"); postTo', '· app 1.8.1"); postTo')
s = rep(s, '    boolean fg = false, appFg = false;', '    boolean fg = false, appFg = false, micFg = false; int talkTry = 0;   // v1.8.1 micFg = the service holds mic rights')
# remember whether the mic type was granted
s = rep(s, '''                else startForeground(NID, note(idleText()));
                fg = true;''', '''                else startForeground(NID, note(idleText()));
                fg = true; micFg = Build.VERSION.SDK_INT < 30 || micOk();''')
# helper: upgrade to a mic service when Android allows it
s = rep(s, '    boolean notifOk() {', '''    // v1.8.1: started in the background → no mic rights. Ask again when Prime is on screen / you tap Talk / power button.
    void micUp(String why) {
        if (!fg || micFg || Build.VERSION.SDK_INT < 30 || !micOk()) return;
        try { startForeground(NID, note(lastNote.length() > 0 ? lastNote : idleText()), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE | ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); micFg = true; rlog("mic rights ON (" + why + ")"); }
        catch (Exception e) { rlog("mic rights still blocked (" + why + ")"); }
    }
    boolean notifOk() {''')
s = rep(s, '''            rlog("START ok " + how + " · phone control="''', '''            rlog("START ok " + how + " · micFg=" + micFg + " · phone control="''')
# when: any intent while Prime is on screen, Talk from the notification, power-button assistant
s = rep(s, '''        if (!micOk()) { status("🎤 " + nm() + " needs the microphone''', '''        if (appFg || A_TALK.equals(a) || (i != null && i.getBooleanExtra("talk", false))) micUp(a);
        if (!micOk()) { status("🎤 " + nm() + " needs the microphone''')
s = rep(s, '            case A_FG: appFg = true; gen++;', '            case A_FG: appFg = true; micUp("Prime opened"); gen++;')
# bubble tap: try too (allowed on some phones), harmless if refused
s = rep(s, 'else { followUp = true; talk(); }\n                            return true;', 'else { micUp("bubble"); followUp = true; talk(); }\n                            return true;')
# fresh recogniser for every talk + settle time
s = rep(s, '''        stopSpeak(); cancelRec(); unmuteMusic(); st = 1; partial = ""; paint(); status("🎤 Listening… speak now"); gen++; muteMusic();
        h.postDelayed(() -> { try { ensureRec(); sr.startListening(recIntent(false)); } catch (Exception e) { freshRec(); st = 0; paint(); toast("Mic busy — try again"); } }, 150);''',
'''        stopSpeak(); cancelRec(); freshRec(); unmuteMusic(); st = 1; partial = ""; talkTry = 0; paint(); status("🎤 Listening… speak now"); final int g = ++gen; muteMusic();
        h.postDelayed(() -> { if (g != gen || st != 1) return; startTalkRec(); }, 350);
    }
    void startTalkRec() {   // v1.8.1
        try { ensureRec(); sr.startListening(recIntent(false)); } catch (Exception e) { freshRec(); st = 0; paint(); toast("Mic busy — try again"); }''')
# one quiet retry on error 5 (client) / 8 (busy) before giving up
s = rep(s, '''        if (st == 1) {
            if (partial.length() > 1) { String q = partial; partial = ""; ask(q); return; }''', '''        if (st == 1) {
            if (partial.length() > 1) { String q = partial; partial = ""; ask(q); return; }
            if ((e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) && talkTry < 2) {   // v1.8.1 retry quietly
                talkTry++; freshRec(); micUp("retry"); final int g = gen; h.postDelayed(() -> { if (g == gen && st == 1) startTalkRec(); }, 500L * talkTry + 300); return;
            }
            if ((e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) && !micFg) rlog("mic blocked: John was restarted in the background — open Prime once");''')
s = rep(s, '''            else if (e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == SpeechRecognizer.ERROR_CLIENT) { freshRec(); status(idleText()); }''',
'''            else if (e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == SpeechRecognizer.ERROR_CLIENT) { freshRec(); status(micFg ? "🎤 The mic is busy (another app may be using it) — tap again." : "🎤 Open Prime once, then " + nm() + " can hear you outside again."); }''')
# "Hey John" loop: fresh recogniser for every round after any error (stops the error-5 chain)
s = rep(s, 'wakeErr = hard || net ? Math.min(wakeErr + 1, 6) : 0; if (hard) freshRec();', 'wakeErr = hard || net ? Math.min(wakeErr + 1, 6) : 0; if (hard) freshRec();\n            if (hard && !micFg && wakeErr >= 3) { st = 0; unmuteMusic(); paint(); status("👂 Open Prime once so Hey " + nm() + " can hear you again."); rlog("wake paused: no mic rights"); return; }')
s = rep(s, 'case A_RESUME: paused = false; afterChange(); break;', 'case A_RESUME: paused = false; wakeErr = 0; afterChange(); break;')
open(p, 'w', encoding='utf-8').write(s)
print('v1.8.1 patch OK')
