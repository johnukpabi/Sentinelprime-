p='JohnService.java'
with open(p,encoding='utf-8') as fh: s=fh.read()
def rep(a,b,n=1):
    global s; assert s.count(a)==n,(a[:90],s.count(a)); s=s.replace(a,b)
rep('import android.content.Context;','import android.content.BroadcastReceiver;\nimport android.content.Context;\nimport android.content.IntentFilter;')
# screen off → Hey John sleeps (no tones in your pocket, saves battery); screen on → back
rep('''        tts = new TextToSpeech(this, s -> { ttsOk = s == TextToSpeech.SUCCESS; });
    }''','''        tts = new TextToSpeech(this, s -> { ttsOk = s == TextToSpeech.SUCCESS; });
        try { IntentFilter f = new IntentFilter(Intent.ACTION_SCREEN_OFF); f.addAction(Intent.ACTION_SCREEN_ON); registerReceiver(scr, f); } catch (Exception ignored) { }
    }
    boolean screenOff = false, emptyRounds0 = false; int emptyRounds = 0;
    final BroadcastReceiver scr = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) {
        screenOff = Intent.ACTION_SCREEN_OFF.equals(i.getAction());
        if (screenOff) { if (st == 4) { gen++; cancelRec(); st = 0; unmuteMusic(); paint(); } }
        else h.postDelayed(() -> { if (!screenOff) afterChange(); }, 800);
    } };
    // v1.7 👑 who is using this phone (from Prime's login): the owner is "Boss", members by their own name
    boolean isOwner() { return sp.getBoolean("owner", false); }
    String boss() { if (isOwner()) return "Boss"; String f = sp.getString("fn", ""); return f.length() > 0 ? f : "my friend"; }''')
rep('''            toast("✅ " + nm() + " is ON outside Prime''','''            if (!appFg) toast("✅ " + nm() + " is ON outside Prime''')
# Prime on the screen → background John SLEEPS completely (no mic, no voice) so the two never clash
rep('''            case A_TALK: if (st == 1) { stopListen(); } else { followUp = true; talk(); } break;''','''            case A_TALK: if (appFg) { toast("You're inside Prime — use the " + nm() + " button here"); break; } if (st == 1) { stopListen(); } else { followUp = true; talk(); } break;''')
rep('''            case A_FG: appFg = true; unmuteMusic(); afterChange(); break;
            case A_BGD: appFg = false; paused = false; afterChange(); break;''','''            case A_FG: appFg = true; gen++; stopSpeak(); cancelRec(); st = 0; followUp = false; unmuteMusic(); afterChange(); break;
            case A_BGD: appFg = false; paused = false; h.removeCallbacks(backR); h.postDelayed(backR, 1500); break;   // give Prime's own voice a moment to stop first''')
rep('''say("Hello Boss, " + nm() + " here.''','''say("Hello " + boss() + ", " + nm() + " here.''')
rep('''    void afterChange() {
        sp.edit().putBoolean("on", true).apply();''','''    final Runnable backR = () -> { if (!appFg) afterChange(); };
    void afterChange() {
        sp.edit().putBoolean("on", true).apply();
        if (appFg) { hideBubble(); if (st == 4) { gen++; cancelRec(); st = 0; } status(nm() + " is inside Prime now — outside " + nm() + " waits until you leave the app."); paint(); return; }''')
rep('''if (sp.getBoolean("wake", false) && !paused) wakeListen();''','''if (sp.getBoolean("wake", false) && !paused && !screenOff) wakeListen();''')
rep('''        if (paused || !sp.getBoolean("wake", false)) return;''','''        if (paused || appFg || screenOff || !sp.getBoolean("wake", false)) return;''')
# fewer restarts = fewer tones: after a quiet minute, Hey John restarts slower
rep('''            wakeErr = hard || net ? Math.min(wakeErr + 1, 6) : 0; if (hard) freshRec();
            final int g = gen; h.postDelayed(() -> { if (g == gen && st == 4) wakeListen(); }, net ? 4000L * wakeErr : hard ? 1200 : 200);''','''            wakeErr = hard || net ? Math.min(wakeErr + 1, 6) : 0; if (hard) freshRec();
            emptyRounds = Math.min(emptyRounds + 1, 100);
            final int g = gen; h.postDelayed(() -> { if (g == gen && st == 4) wakeListen(); }, net ? 4000L * wakeErr : hard ? 1200 : emptyRounds > 12 ? 1500 : 300);''')
rep('''if (m.find()) { wakeErr = 0; unmuteMusic();''','''if (m.find()) { wakeErr = 0; emptyRounds = 0; unmuteMusic();''')
rep('''speakPhone("Yes Boss?", () -> talk());''','''speakPhone("Yes " + boss() + "?", () -> talk());''')
# silent mic start: hide the beep on every start (Hey John AND tap-to-talk); calls/ringtone are never touched
rep('''        stopSpeak(); cancelRec(); unmuteMusic(); st = 1; partial = ""; paint(); status("🎤 Listening… speak now"); gen++;''','''        stopSpeak(); cancelRec(); unmuteMusic(); st = 1; partial = ""; paint(); status("🎤 Listening… speak now"); gen++; muteMusic();''')
i=s.index('    void muteMusic() {'); j=s.index('\n',s.index('    void unmuteMusic() {'))
s=s[:i]+'''    // 🔕 the "tone": Android beeps every time the mic starts. Mute the beep streams for that moment only (never the ringtone/calls;
    // music you are playing keeps its sound).
    boolean musicWasMuted = false;
    void muteMusic() {
        if (musicMuted || am == null || !sp.getBoolean("quiet", true) || Build.VERSION.SDK_INT < 23) return;
        try {
            musicWasMuted = !am.isMusicActive();
            if (musicWasMuted) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, 0);
            am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_MUTE, 0);
            try { am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_MUTE, 0); } catch (Exception ignored) { }
            musicMuted = true; h.removeCallbacks(unmuteR); h.postDelayed(unmuteR, 1500);
        } catch (Exception ignored) { }
    }
    final Runnable unmuteR = this::unmuteMusic;
    void unmuteMusic() {
        if (!musicMuted || am == null) return; musicMuted = false;
        try {
            if (musicWasMuted) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0);
            am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_UNMUTE, 0);
            try { am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_UNMUTE, 0); } catch (Exception ignored) { }
        } catch (Exception ignored) { }
    }'''+s[j:]
rep('try { logOnce(this, "John stopped (onDestroy)"); } catch (Exception ignored) { }','try { logOnce(this, "John stopped (onDestroy)"); } catch (Exception ignored) { } try { unregisterReceiver(scr); } catch (Exception ignored) { } unmuteMusic();')
rep('SentinelFXApp/1.6.1 JohnOutside','SentinelFXApp/1.7 JohnOutside'); rep(') · app 1.6.1"',') · app 1.7"')
rep('"🎤 " + nm() + " needs the microphone — open Prime → John → 🌐 → 🩺 Setup."','"🎤 " + nm() + " needs the microphone — open Prime and allow it."')
rep('"🎤 " + nm() + " can\'t use the microphone — open Prime → John → 🌐 → 🩺 Setup."','"🎤 " + nm() + " can\'t use the microphone — open Prime and allow it."')
with open(p,'w',encoding='utf-8') as fh: fh.write(s)
print('ok')
