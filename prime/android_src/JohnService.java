package com.gbfx.sentinel;

// Prime app v1.6 — 🎤 John / Jane OUTSIDE the app.
//  • Tap to talk from anywhere: floating John bubble over other apps + "🎤 Talk" button in the notification.
//  • "Hey John" (optional): keeps listening in the background; say "Hey John, how is gold?".
//  • Answers out loud with the real Nigerian voice from the Prime server (John = man, Jane = woman);
//    if that fails → the phone's own voice, so John never goes silent.
//  • Voice commands: "open the app", "open Money Flow", "open WhatsApp", "read me the latest signals" — then keeps talking.
import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class JohnService extends Service {
    static final String CH2 = "john_open", A_FG = "fg", A_BGD = "bgd", A_TEST = "test", A_DO = "do";
    static final String CH = "john_outside", A_START = "start", A_TALK = "talk", A_STOP = "stop", A_WAKE = "wake", A_BUBBLE = "bubble", A_CFG = "cfg", A_PAUSE = "pause", A_RESUME = "resume";
    static final int NID = 4242;
    static volatile boolean running = false;
    static final Pattern WAKE = Pattern.compile("\\b(?:hey|hi|hello|okay|ok|oya|abeg)?\\s*,?\\s*(john|jon|joan|jean|jane|jayne|djohn)\\b[\\s,.!?]*(.*)$", Pattern.CASE_INSENSITIVE);

    SharedPreferences sp; Handler h; SpeechRecognizer sr; TextToSpeech tts; boolean ttsOk = false; MediaPlayer mp; AudioManager am;
    WindowManager wm; FrameLayout bubble; GradientDrawable ring; WindowManager.LayoutParams lp;
    final ExecutorService ex = Executors.newFixedThreadPool(3);
    // 0 off/idle · 1 listening for a command · 2 thinking · 3 speaking · 4 waiting for "Hey John"
    boolean fg = false, appFg = false;   // fg = foreground service started · appFg = Prime is on the screen (bubble hidden there: Prime has its own John button)
    int st = 0, gen = 0, wakeErr = 0; boolean paused = false, followUp = false, musicMuted = false; String partial = "";

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("john_bg", Context.MODE_PRIVATE); }
    String nm() { return "f".equals(sp.getString("sex", "m")) ? "Jane" : "John"; }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate(); sp = prefs(this); h = new Handler(Looper.getMainLooper()); am = (AudioManager) getSystemService(AUDIO_SERVICE); wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        running = true; channel();
        tts = new TextToSpeech(this, s -> { ttsOk = s == TextToSpeech.SUCCESS; });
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
    String boss() { if (isOwner()) return "Boss"; String f = sp.getString("fn", ""); return f.length() > 0 ? f : "my friend"; }

    void channel() {
        if (Build.VERSION.SDK_INT >= 26) { NotificationChannel c = new NotificationChannel(CH, "John outside the app", NotificationManager.IMPORTANCE_LOW); c.setShowBadge(false); c.setSound(null, null);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);
            NotificationChannel o = new NotificationChannel(CH2, "John: tap to open", NotificationManager.IMPORTANCE_HIGH); o.setShowBadge(false); o.setSound(null, null);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(o); }
    }

    PendingIntent pi(String action, int rc) { Intent i = new Intent(this, JohnService.class).setAction(action); return PendingIntent.getService(this, rc, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0)); }

    Notification note(String text) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent po = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        boolean wake = sp.getBoolean("wake", false);
        b.setSmallIcon(R.drawable.ic_stat).setContentTitle((wake ? "👂 Say \"Hey " + nm() + "\"" : "🎤 " + nm() + " is ready") + " · Prime")
         .setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setOngoing(true).setShowWhen(false).setContentIntent(po)
         .addAction(new Notification.Action.Builder(null, "🎤 Talk", pi(A_TALK, 11)).build())
         .addAction(new Notification.Action.Builder(null, wake ? "👂 Hey " + nm() + ": ON" : "👂 Hey " + nm() + ": OFF", pi(A_WAKE, 12)).build())
         .addAction(new Notification.Action.Builder(null, "✕ Stop", pi(A_STOP, 13)).build());
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }
    String lastNote = "";
    void status(String t) { lastNote = t; try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID, note(t)); } catch (Exception ignored) { } }
    String idleText() { return sp.getBoolean("wake", false) ? "Say \"Hey " + nm() + "\" and your question — or tap 🎤 Talk." : "Tap 🎤 Talk (or the floating " + nm() + " button) and speak."; }

    boolean notifOk() { try { return ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled(); } catch (Exception e) { return true; } }
    boolean micOk() { return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED; }

    @Override public int onStartCommand(Intent i, int flags, int startId) {
        String a = i == null || i.getAction() == null ? A_START : i.getAction();
        if (i != null && i.getBooleanExtra("appFg", false)) appFg = true;   // started from Prime on the screen
        if (!fg) {   // start the foreground service ONCE (Android 14+: a mic service may only start while Prime is on the screen)
            String how = "mic+media";
            try {
                if (Build.VERSION.SDK_INT >= 30 && micOk()) startForeground(NID, note(idleText()), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE | ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                else if (Build.VERSION.SDK_INT >= 30) { how = "media-only(no mic permission)"; startForeground(NID, note(idleText()), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); }
                else startForeground(NID, note(idleText()));
                fg = true;
            } catch (Exception e) {
                rlog("start mic FAILED " + e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage()).replaceAll("\\s+", " ").substring(0, Math.min(120, String.valueOf(e.getMessage()).length())));
                how = "media-only(fallback)";
                try { if (Build.VERSION.SDK_INT >= 30) { startForeground(NID, note(idleText()), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); fg = true; } } catch (Exception e2) { rlog("start media FAILED " + e2.getClass().getSimpleName()); }
                if (!fg) { bootNote(this); stopSelf(); return START_NOT_STICKY; }   // stays "on": the next time Prime opens, John starts again
            }
            rlog("START ok " + how + " · phone control=" + (JohnAccess.me != null) + " · action=" + a + " · overlay=" + canOverlay() + " notif=" + notifOk() + " rec=" + SpeechRecognizer.isRecognitionAvailable(this) + " wake=" + sp.getBoolean("wake", false) + " bubble=" + sp.getBoolean("bubble", true));
            if (!appFg) toast("✅ " + nm() + " is ON outside Prime — tap the floating " + nm() + " button or 🎤 Talk in your notifications");
        }
        if (!micOk()) { status("🎤 " + nm() + " needs the microphone — open Prime and allow it."); rlog("no mic permission"); return START_STICKY; }
        switch (a) {
            case A_STOP: sp.edit().putBoolean("on", false).apply(); stopAll(); stopForeground(true); stopSelf(); return START_NOT_STICKY;
            case A_TALK: if (appFg) { toast("You're inside Prime — use the " + nm() + " button here"); break; } if (st == 1) { stopListen(); } else { followUp = true; talk(); } break;
            case A_WAKE: sp.edit().putBoolean("wake", !sp.getBoolean("wake", false)).apply(); toast(sp.getBoolean("wake", false) ? "👂 Say \"Hey " + nm() + "\" any time" : "👂 Hey " + nm() + " is off"); afterChange(); break;
            case A_BUBBLE: case A_CFG: case A_START: afterChange(); if (i != null && i.getBooleanExtra("talk", false) && !appFg) { followUp = true; h.postDelayed(this::talk, 500); } break;
            case A_PAUSE: paused = true; if (st == 4 || st == 1) { cancelRec(); st = 0; } freshRec(); unmuteMusic(); paint(); break;
            case A_RESUME: paused = false; afterChange(); break;
            case A_FG: appFg = true; gen++; stopSpeak(); cancelRec(); freshRec(); st = 0; followUp = false; unmuteMusic(); afterChange(); break;
            case A_BGD: appFg = false; paused = false; h.removeCallbacks(backR); h.postDelayed(backR, 1500); break;   // give Prime's own voice a moment to stop first
            case A_DO: { String goal = i == null ? null : i.getStringExtra("goal"); if (goal != null && goal.trim().length() > 0) { rlog("from Prime: " + goal); followUp = false; quietAck = true; ask(goal.trim()); quietAck = false; } break; }   // v1.8: Prime's in-app John hands phone jobs to me
            case A_TEST: rlog("test"); followUp = false; stopSpeak(); say("Hello " + boss() + ", " + nm() + " here. I'm ready. Tap my button any time, or tap Talk in your notifications, and tell me what to do."); break;
        }
        return START_STICKY;
    }

    final Runnable backR = () -> { if (!appFg) afterChange(); };
    void afterChange() {
        sp.edit().putBoolean("on", true).apply();
        if (appFg) { hideBubble(); if (st == 4) { gen++; cancelRec(); st = 0; } status(nm() + " is inside Prime now — outside " + nm() + " waits until you leave the app."); paint(); return; }
        if (sp.getBoolean("bubble", true) && canOverlay() && !appFg) showBubble(); else hideBubble();
        status(idleText());
        if (st == 0 || st == 4) { if (sp.getBoolean("wake", false) && !paused && !screenOff) wakeListen(); else if (st == 4) { cancelRec(); st = 0; unmuteMusic(); } }
        paint();
    }

    boolean canOverlay() { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(this); }

    // ── floating bubble over other apps
    void showBubble() {
        if (bubble != null) return;
        try {
            float d = getResources().getDisplayMetrics().density; int size = (int) (58 * d);
            bubble = new FrameLayout(this); ring = new GradientDrawable(); ring.setShape(GradientDrawable.OVAL); ring.setColor(Color.rgb(10, 10, 14)); ring.setStroke((int) (3 * d), Color.rgb(212, 175, 55));
            bubble.setBackground(ring); bubble.setElevation(10 * d);
            ImageView iv = new ImageView(this); iv.setImageResource(R.mipmap.ic_launcher); int pad = (int) (7 * d); iv.setPadding(pad, pad, pad, pad);
            bubble.addView(iv, new FrameLayout.LayoutParams(size, size));
            lp = new WindowManager.LayoutParams(size, size, Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START; lp.x = sp.getInt("bx", (int) (getResources().getDisplayMetrics().widthPixels - size - 8 * d)); lp.y = sp.getInt("by", (int) (getResources().getDisplayMetrics().heightPixels * 0.45));
            bubble.setOnTouchListener(new View.OnTouchListener() {
                float sx, sy; int ox, oy; long t0; boolean moved;
                @Override public boolean onTouch(View v, MotionEvent e) {
                    switch (e.getAction()) {
                        case MotionEvent.ACTION_DOWN: sx = e.getRawX(); sy = e.getRawY(); ox = lp.x; oy = lp.y; t0 = System.currentTimeMillis(); moved = false; return true;
                        case MotionEvent.ACTION_MOVE: int dx = (int) (e.getRawX() - sx), dy = (int) (e.getRawY() - sy); if (Math.abs(dx) + Math.abs(dy) > 12) moved = true; if (moved) { lp.x = ox + dx; lp.y = oy + dy; try { wm.updateViewLayout(bubble, lp); } catch (Exception ignored) { } } return true;
                        case MotionEvent.ACTION_UP:
                            if (moved) { sp.edit().putInt("bx", lp.x).putInt("by", lp.y).apply(); return true; }
                            if (System.currentTimeMillis() - t0 > 2000) { sp.edit().putBoolean("bubble", false).apply(); rlog("bubble hidden by a long hold"); hideBubble(); toast("Bubble hidden — turn it on again in Prime → John → 🌐"); return true; }
                            if (st == 1) stopListen(); else if (st == 2 || st == 3) { stopSpeak(); st = 0; paint(); status(idleText()); if (sp.getBoolean("wake", false)) wakeListen(); } else { followUp = true; talk(); }
                            return true;
                    }
                    return false;
                }
            });
            wm.addView(bubble, lp); paint();
        } catch (Exception e) { bubble = null; }
    }
    void hideBubble() { if (bubble != null) { try { wm.removeView(bubble); } catch (Exception ignored) { } bubble = null; } }
    void paint() { h.post(() -> { if (ring == null || bubble == null) return; float d = getResources().getDisplayMetrics().density;
        int c = st == 1 ? Color.rgb(0, 200, 120) : st == 2 ? Color.rgb(59, 158, 255) : st == 3 ? Color.rgb(190, 90, 255) : Color.rgb(212, 175, 55);
        ring.setStroke((int) ((st == 1 || st == 3 ? 5 : 3) * d), c); bubble.setAlpha(st == 4 || st == 0 ? 0.92f : 1f); }); }

    void toast(String t) { h.post(() -> { try { Toast.makeText(JohnService.this, t, Toast.LENGTH_SHORT).show(); } catch (Exception ignored) { } }); }

    // ── listening
    Intent recIntent(boolean wake) {
        Intent it = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM); it.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        it.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, wake ? 3 : 1); it.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        String l = sp.getString("code", ""); if (l.length() > 0) { it.putExtra(RecognizerIntent.EXTRA_LANGUAGE, l); it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, l); }
        if (!wake) { it.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L); it.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L); }
        return it;
    }
    void cancelRec() { try { if (sr != null) sr.cancel(); } catch (Exception ignored) { } }
    void freshRec() { try { if (sr != null) sr.destroy(); } catch (Exception ignored) { } sr = null; }
    void ensureRec() {
        if (sr != null) return;
        sr = SpeechRecognizer.createSpeechRecognizer(this);
        sr.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle p) { if (st == 1) status("🎤 Listening… speak now"); h.postDelayed(JohnService.this::unmuteMusic, 250); }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float v) { }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onError(int e) { onRecError(e); }
            @Override public void onResults(Bundle r) { ArrayList<String> a = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); onRecResult(a == null ? new ArrayList<>() : a); }
            @Override public void onPartialResults(Bundle r) { ArrayList<String> a = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (a != null && a.size() > 0) partial = a.get(0); }
            @Override public void onEvent(int t, Bundle p) { }
        });
    }
    void talk() {
        rlog("talk");
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { rlog("NO speech recogniser"); toast("This phone has no speech recogniser — install or update the Google app"); speakPhone("Please install or update the Google app so I can hear you.", () -> { }); return; }
        stopSpeak(); cancelRec(); unmuteMusic(); st = 1; partial = ""; paint(); status("🎤 Listening… speak now"); gen++; muteMusic();
        h.postDelayed(() -> { try { ensureRec(); sr.startListening(recIntent(false)); } catch (Exception e) { freshRec(); st = 0; paint(); toast("Mic busy — try again"); } }, 150);
    }
    void stopListen() { try { if (sr != null) sr.stopListening(); } catch (Exception ignored) { } }
    void wakeListen() {
        if (paused || appFg || screenOff || !sp.getBoolean("wake", false)) return;
        if (!SpeechRecognizer.isRecognitionAvailable(this)) return;
        st = 4; partial = ""; paint(); muteMusic(); final int g = ++gen;
        h.postDelayed(() -> { if (g != gen || st != 4) return; try { ensureRec(); sr.startListening(recIntent(true)); } catch (Exception e) { freshRec(); h.postDelayed(this::wakeListen, 3000); } }, 250);
    }
    void onRecError(int e) {
        if (st != 4 || e != SpeechRecognizer.ERROR_NO_MATCH && e != SpeechRecognizer.ERROR_SPEECH_TIMEOUT) rlog("mic error " + e + " st=" + st);
        if (e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS && st == 1) { st = 0; paint(); status("🎤 " + nm() + " can't use the microphone — open Prime and allow it."); speakPhone("I can't use the microphone. Open Prime, then setup, and allow the microphone.", () -> { }); return; }
        if (st == 4) {   // "Hey John" loop: keep going quietly
            boolean hard = e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_SERVER || e == 11;
            boolean net = e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT;
            if (e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { sp.edit().putBoolean("wake", false).apply(); status("👂 Hey " + nm() + " needs the microphone — open Prime and allow it."); st = 0; unmuteMusic(); return; }
            wakeErr = hard || net ? Math.min(wakeErr + 1, 6) : 0; if (hard) freshRec();
            emptyRounds = Math.min(emptyRounds + 1, 100);
            final int g = gen; h.postDelayed(() -> { if (g == gen && st == 4) wakeListen(); }, net ? 4000L * wakeErr : hard ? 1200 : emptyRounds > 12 ? 1500 : 300);
            return;
        }
        if (st == 1) {
            if (partial.length() > 1) { String q = partial; partial = ""; ask(q); return; }
            st = 0; paint(); followUp = false;
            if (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) { status("No internet — " + nm() + " can't hear you right now."); }
            else if (e == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == SpeechRecognizer.ERROR_CLIENT) { freshRec(); status(idleText()); }
            else status(idleText());
            if (sp.getBoolean("wake", false)) wakeListen();
        }
    }
    void onRecResult(List<String> a) {
        if (st == 4) {
            for (String s : a) { Matcher m = WAKE.matcher(s == null ? "" : s.trim()); if (m.find()) { wakeErr = 0; emptyRounds = 0; unmuteMusic(); String rest = m.group(2) == null ? "" : m.group(2).trim();
                if (rest.replaceAll("[^\\p{L}\\p{N}]", "").length() >= 3) { ask(rest); } else { followUp = true; st = 3; paint(); speakPhone("Yes " + boss() + "?", () -> talk()); } return; } }
            wakeListen(); return;
        }
        if (st == 1) { String q = a.size() > 0 ? a.get(0) : partial; partial = ""; if (q == null || q.trim().length() < 2) { st = 0; paint(); followUp = false; status(idleText()); if (sp.getBoolean("wake", false)) wakeListen(); return; } ask(q.trim()); }
    }

    // ── ask Prime's AI on the server (same login as the app) and speak the answer
    void ask(String q) {
        rlog("heard: " + (q.length() > 60 ? q.substring(0, 60) : q) + " → " + plan(q)[0]);
        if (phone(q)) return;     // v1.8 👆 phone control / calls / "switch to Jane"
        if (command(q)) return;   // v1.6: "open the app / open Money Flow / open WhatsApp / read me the latest signals"
        st = 2; paint(); status("💭 You: \"" + q + "\" — " + nm() + " is thinking…"); final int g = ++gen;
        ex.submit(() -> {
            JSONObject j = null; String err = null;
            try {
                JSONObject b = new JSONObject(); b.put("q", q); b.put("lang", sp.getString("lang", "Auto")); b.put("mem", sp.getString("mem", "")); b.put("voice", true); b.put("sex", sp.getString("sex", "m"));
                b.put("ntts", true); b.put("ng", sp.getBoolean("ng", true)); b.put("style", sp.getString("style", "")); b.put("srcUI", false); b.put("bg", true);
                JSONArray hist = new JSONArray(sp.getString("hist", "[]")); b.put("hist", hist);
                j = post(b, 60000);
            } catch (Exception e) { err = e.getMessage(); }
            final JSONObject J = j; final String E = err;
            h.post(() -> { if (g != gen) { rlog("answer dropped (" + (appFg ? "Prime opened" : "new talk") + ")"); return; } answer(q, J, E); });
        });
    }
    void answer(String q, JSONObject j, String err) {
        String a = j == null ? null : j.optString("a", null);
        rlog("answer " + (a != null && a.length() > 0 ? "ok " + a.length() + " chars" + (j.has("ng1") ? " +ng1" : "") : "FAILED " + (j != null ? j.optString("error", "") : String.valueOf(err))));
        if (a == null || a.length() == 0) { String why = j != null ? j.optString("error", "") : ""; if (why.length() == 0) why = err != null && err.contains("401") ? "Open Prime and log in first." : "No connection — try again.";
            st = 0; paint(); status("⚠ " + why); speakPhone(why, this::afterSpeak); return; }
        try { if (j.has("mem")) sp.edit().putString("mem", j.optString("mem")).apply();
            JSONArray hist = new JSONArray(sp.getString("hist", "[]")); hist.put(new JSONObject().put("role", "user").put("content", q)); hist.put(new JSONObject().put("role", "assistant").put("content", a));
            JSONArray keep = new JSONArray(); for (int i = Math.max(0, hist.length() - 10); i < hist.length(); i++) keep.put(hist.get(i)); sp.edit().putString("hist", keep.toString()).apply(); } catch (Exception ignored) { }
        String show = clean(a); st = 3; paint(); status("💬 " + nm() + ": " + (show.length() > 400 ? show.substring(0, 400) + "…" : show));
        final int g = gen;
        String ng1 = j.optString("ng1", ""), rest = j.has("ngRest") ? j.optString("ngRest", "") : show;
        List<String> parts = new ArrayList<>(); if (ng1.length() == 0) rest = show; parts.addAll(split(rest));
        if (ng1.length() > 0 || sp.getBoolean("ng", true)) playChain(g, ng1, parts, 0); else speakPhone(show, this::afterSpeak);
    }
    void afterSpeak() {
        if (st == 0 && !followUp) return;
        if (followUp) { followUp = false; talk(); return; }   // one quick follow-up question without tapping again
        st = 0; paint(); if (sp.getBoolean("wake", false)) wakeListen();
    }

    // Nigerian voice chain: [first mp3 from the answer] + each next part fetched from the server (prefetch one ahead); any failure → phone voice
    final List<Future<String>> pre = new ArrayList<>();
    void playChain(final int g, String first, final List<String> parts, final int idx) {
        if (g != gen) return;
        pre.clear(); for (int i = 0; i < parts.size(); i++) pre.add(null); if (parts.size() > 0) pre.set(0, fetchNg(parts.get(0))); if (parts.size() > 1) pre.set(1, fetchNg(parts.get(1)));
        if (first != null && first.length() > 0) { playMp3(g, first, ok -> { if (!ok) { speakPhone(join(parts, 0), this::afterSpeak); return; } chainAt(g, parts, 0); }); return; }
        chainAt(g, parts, 0);
    }
    void chainAt(final int g, final List<String> parts, final int idx) {
        if (g != gen) return;
        if (idx >= parts.size()) { if (g == gen) { st = 0; afterSpeak(); } return; }
        if (idx + 1 < parts.size() && pre.get(idx + 1) == null) pre.set(idx + 1, fetchNg(parts.get(idx + 1)));
        final Future<String> f = pre.get(idx) != null ? pre.get(idx) : fetchNg(parts.get(idx));
        ex.submit(() -> { String b64 = null; try { b64 = f.get(); } catch (Exception ignored) { } final String B = b64;
            h.post(() -> { if (g != gen) return; if (B == null) { speakPhone(join(parts, idx), this::afterSpeak); return; }
                playMp3(g, B, ok -> { if (!ok) { speakPhone(join(parts, idx + 1), this::afterSpeak); return; } chainAt(g, parts, idx + 1); }); }); });
    }
    Future<String> fetchNg(String text) { return ex.submit(() -> { try { JSONObject b = new JSONObject(); b.put("op", "ng"); b.put("text", text); b.put("sex", sp.getString("sex", "m")); b.put("style", sp.getString("style", ""));
        JSONObject r = post(b, 25000); String m = r.optString("mp3", ""); return m.length() > 0 ? m : null; } catch (Exception e) { return null; } }); }
    interface Done { void run(boolean ok); }
    void playMp3(int g, String b64, Done done0) {
        final Done done = ok -> { if (!ok) rlog("nigerian voice play failed → phone voice"); done0.run(ok); };
        try { stopMp(); File f = new File(getCacheDir(), "john_" + (g % 4) + "_" + System.nanoTime() % 1000 + ".mp3"); try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
            mp = new MediaPlayer(); mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            mp.setDataSource(f.getAbsolutePath()); mp.setOnCompletionListener(x -> { f.delete(); if (g == gen) done.run(true); }); mp.setOnErrorListener((x, w, e) -> { f.delete(); if (g == gen) done.run(false); return true; });
            mp.prepare(); mp.start();
        } catch (Exception e) { done.run(false); }
    }
    void stopMp() { try { if (mp != null) { mp.stop(); mp.release(); } } catch (Exception ignored) { } mp = null; }
    void stopSpeak() { gen++; stopMp(); try { if (tts != null) tts.stop(); } catch (Exception ignored) { } }
    void stopAll() { stopSpeak(); cancelRec(); freshRec(); hideBubble(); unmuteMusic(); st = 0; }

    // phone voice (backup) — the voice he chose in the app, style → pitch/speed
    void speakPhone(String text, Runnable after) {
        if (!ttsOk || tts == null) { h.postDelayed(() -> { if (ttsOk) speakPhone(text, after); else after.run(); }, 600); return; }
        try {
            String vn = sp.getString("nvoice", ""); Voice pick = null; String code = sp.getString("code", "en-NG");
            if (tts.getVoices() != null) for (Voice v : tts.getVoices()) { if (vn.length() > 0 && v.getName().equals(vn)) { pick = v; break; } }
            if (pick != null) tts.setVoice(pick); else tts.setLanguage(Locale.forLanguageTag(code.length() > 0 ? code : "en-NG"));
            float[] ps = style(); tts.setPitch(ps[0]); tts.setSpeechRate(ps[1]);
            final String id = "j" + System.nanoTime(); final int g = gen;
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String u) { }
                @Override public void onDone(String u) { if (id.equals(u)) h.post(() -> { if (g == gen) after.run(); }); }
                @Override public void onError(String u) { if (id.equals(u)) h.post(() -> { if (g == gen) after.run(); }); }
            });
            Bundle b = new Bundle(); tts.speak(clean(text), TextToSpeech.QUEUE_FLUSH, b, id);
        } catch (Exception e) { after.run(); }
    }
    float[] style() { String s = sp.getString("style", ""); boolean f = "f".equals(sp.getString("sex", "m"));
        switch (s) { case "nat": return new float[]{1f, 1f}; case "xdeep": return new float[]{0.72f, 0.9f}; case "calm": return new float[]{0.95f, 0.82f}; case "fast": return new float[]{1f, 1.2f}; case "bright": return new float[]{1.2f, 1.04f}; case "deep": return new float[]{0.85f, 0.95f}; default: return f ? new float[]{1f, 1f} : new float[]{0.85f, 0.95f}; } }

    // ═════ v1.6 VOICE COMMANDS — "open the app", "open Money Flow", "open WhatsApp", "read me the latest signals"
    static final Pattern OPEN = Pattern.compile("^(?:(?:hey |hi |ok |okay )?(?:john|jane)[, ]+)?(?:(?:please|abeg|kindly|oya|now|can you|could you|will you|i want you to|help me|make you|you fit)\\s+)*(open|launch|start up|show me|take me to|go to|bring up|carry me go|carry me to|switch to|run)\\s+(?:up\\s+)?(.+)$", Pattern.CASE_INSENSITIVE);
    static final Pattern READ = Pattern.compile("\\b(read|tell me|tell us|what are|what's|whats|what is|any new|any|latest|newest|last|recent|current|give me)\\b", Pattern.CASE_INSENSITIVE);
    static final Pattern SIG = Pattern.compile("\\b(signals?|setups?)\\b", Pattern.CASE_INSENSITIVE);
    static final Pattern STOPW = Pattern.compile("^(?:(?:ok|okay|alright|thank you|thanks)[ ,]*)?(?:stop|cancel|bye|bye bye|goodbye|that's all|thats all|that is all|nothing|never mind|nevermind|shut up|keep quiet|be quiet|no|no thanks|i'm fine|im fine|thank you|thanks)(?:,? john|,? jane)?$", Pattern.CASE_INSENSITIVE);
    static final Pattern WAKEOFF = Pattern.compile("\\b(?:turn|switch|put)\\s+off\\s+(?:the\\s+)?(?:hey\\s+)?(?:john|jane|wake word|listening)|\\bstop listening\\b", Pattern.CASE_INSENSITIVE);
    // spoken page name → Prime page (and what John says)
    static final String[][] PAGES = {
        {"money flow|moneyflow|money|flow", "flow", "Money Flow"},
        {"signals?|setups?|latest signals?|new signals?|last signals?|newest signals?|recent signals?", "signal", "Signals"},
        {"forming|forming setups?|forming plans?|forming signals?", "forming", "Forming"},
        {"reversals?|reversal signals?", "reversal", "Reversal"},
        {"charts?|trading chart", "chart", "the chart"},
        {"news|ai news|calendar|news calendar|red news|economic calendar", "news", "News"},
        {"guides?|lessons?|education|tutorials?|video lessons?", "guides", "Guides"},
        {"stats|performance|results|statistics|win rate", "stats", "Performance"},
        {"analysis|market analysis", "analysis", "Analysis"},
        {"screener|market screener|watchlist|watch list", "screener", "Screener"},
        {"home|home page|homepage|dashboard", "home", "Home"},
        {"menu|more|main menu", "more", "the menu"},
        {"group chat|chat|group|community|chat room|chatroom", "chat", "the group chat"},
        {"auto trade|auto trading|autotrade|c ?trader page|prime c ?trader", "myct", "My cTrader"},
        {"owner|owner panel|admin|admin panel", "owner", "the owner panel"},
        {"john|jane|assistant|chat bot|chatbot|ai", "john", "my chat"}
    };
    static final String[][] MKT = {{"gold|xau ?usd", "XAUUSD"}, {"silver|xag ?usd", "XAGUSD"}, {"bitcoin|btc ?usd|btc", "BTCUSD"}, {"ethereum|eth ?usd|eth", "ETHUSD"}};

    /** Pure parser (unit-tested off the phone): {kind, target, sym, read}. kind = stop · wakeoff · read · prime · chart · page · app · none */
    static String[] plan(String q0) {
        String q = q0.trim().replace('\u2019', '\'').replaceAll("[.!?]+$", "").trim(), ql = q.toLowerCase(Locale.ROOT);
        if (STOPW.matcher(ql).matches()) return new String[]{"stop", "", "", ""};
        if (WAKEOFF.matcher(ql).find()) return new String[]{"wakeoff", "", "", ""};
        String symQ = null; for (String[] k : MKT) if (ql.matches(".*\\b(" + k[0] + ")\\b.*")) { symQ = k[1]; break; }
        Matcher m = OPEN.matcher(ql);
        if (!m.find()) return symQ == null && SIG.matcher(ql).find() && READ.matcher(ql).find() ? new String[]{"read", "", "", "1"} : new String[]{"none", "", "", ""};
        boolean strict = m.group(1).matches("open|launch|start up|run"); String raw = m.group(2).trim(); boolean read = READ.matcher(raw).find() || raw.matches(".*\\b(and|then)\\b.*\\b(read|tell)\\b.*");
        String t = raw.replaceAll("\\b(and|then)\\b.*$", "").replaceAll("\\b(the|my|our|prime'?s|please|for me|now|right now|abeg|page|tab|screen|section|application|in prime|on prime|inside prime|on my phone|on this phone|for us)\\b", " ").replaceAll("\\bapp\\b", " ").replaceAll("\\s+", " ").trim();
        boolean phone = ql.contains("on my phone") || ql.contains("on this phone");
        if (t.length() == 0 || t.matches("(it|am|prime|sentinel|sentinel prime|sentinel fx|sentinel fx prime|fx prime|gbfx|desk)")) return new String[]{"prime", "", "", ""};
        if (!phone) {
            String sym = null; for (String[] k : MKT) if (t.matches(".*\\b(" + k[0] + ")\\b.*")) { sym = k[1]; break; }
            String t2 = sym != null ? t.replaceAll("\\b(" + mktRe(sym) + ")\\b", " ").replaceAll("\\s+", " ").trim() : t;
            if (sym != null && (t2.length() == 0 || t2.matches("charts?|chart page|price"))) return new String[]{"chart", "chart", sym, ""};
            for (String[] pg : PAGES) if (t2.matches("(" + pg[0] + ")")) return new String[]{"page", pg[1], sym == null ? "" : sym, read ? "1" : "", pg[2]};
        }
        return new String[]{"app", t, "", "", strict && t.split(" ").length <= 3 ? "1" : ""};   // "show me how to…" / long sentences → John's brain if no app has that name
    }
    static String pageName(String go) { for (String[] pg : PAGES) if (pg[1].equals(go)) return pg[2]; return go; }

    boolean command(String q0) {
        String[] p = plan(q0); String k = p[0]; final boolean fu0 = followUp;
        switch (k) {
            case "none": return false;   // a normal question → John's brain answers
            case "stop": followUp = false; st = 3; paint(); say("Okay " + boss() + ". I'm here when you need me."); return true;
            case "wakeoff": sp.edit().putBoolean("wake", false).apply(); followUp = false; st = 3; paint(); say("Okay, Hey " + nm() + " is off. Tap my button when you need me."); return true;
            case "read": followUp = true; readSignals(false, ""); return true;
        }
        followUp = true;   // keep talking after opening
        if (k.equals("prime")) { boolean ok = openPrime("", null, "Prime"); say(ok ? "Opening Prime, " + boss() + "." : "Tap the notification to open Prime."); return true; }
        if (k.equals("chart")) { String n = spoken(p[2]); boolean ok = openPrime("chart", p[2], "the " + n + " chart"); say(ok ? "Opening the " + n + " chart." : "Tap the notification to open the " + n + " chart."); return true; }
        if (k.equals("page")) {
            String n = pageName(p[1]); boolean ok = openPrime(p[1], p[2].length() > 0 ? p[2] : null, n);
            if (p[1].equals("signal")) { readSignals(p[3].length() == 0, ok ? "Opening Signals. " : "Tap the notification to see Signals. "); return true; }
            say(ok ? "Opening " + n + "." : "Tap the notification to open " + n + ". To open things straight away, allow Display over other apps for Prime."); return true;
        }
        String t = p[1];
        // any app on the phone: WhatsApp, cTrader, YouTube, Telegram…
        ResolveInfo ri = appMatch(this, t);
        if (ri != null) {
            String label = String.valueOf(ri.loadLabel(getPackageManager()));
            if (ri.activityInfo.packageName.equals(getPackageName())) { boolean ok = openPrime("", null, "Prime"); say(ok ? "Opening Prime, " + boss() + "." : "Tap the notification to open Prime."); return true; }
            Intent li = getPackageManager().getLaunchIntentForPackage(ri.activityInfo.packageName);
            if (li == null) li = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(ri.activityInfo.packageName, ri.activityInfo.name);
            li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
            boolean ok = launch(li, label);
            say(ok ? "Opening " + label + "." : "Tap the notification to open " + label + ". To open apps straight away, allow Display over other apps for Prime.");
            return true;
        }
        if (p.length < 5 || p[4].length() == 0) { followUp = fu0; return false; }   // not an app name → a normal question for John's brain
        if (t.matches("c ?trader|ctrader|c-trader|see trader")) { boolean ok = openPrime("myct", null, "My cTrader"); say(ok ? "The cTrader app is not on this phone, so I opened My cTrader in Prime." : "Tap the notification to open My cTrader."); return true; }
        say("I couldn't find " + t + " on your phone. Say the app's name again.");
        return true;
    }
    static String mktRe(String sym) { for (String[] k : MKT) if (k[1].equals(sym)) return k[0]; return sym.toLowerCase(Locale.ROOT); }
    static String spoken(String sym) { switch (sym) { case "XAUUSD": return "gold"; case "XAGUSD": return "silver"; case "BTCUSD": return "Bitcoin"; case "ETHUSD": return "Ethereum"; default: return sym; } }

    /** Bring Prime up on a page (go = Prime page name, "" = as it is). true = opened straight away. */
    boolean openPrime(String go, String sym, String label) {
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (go != null && go.length() > 0) i.putExtra("go", go);
        if (sym != null) i.putExtra("sym", sym);
        i.putExtra("byVoice", true);
        return launch(i, label);
    }
    /** Android 10+ only lets an app open screens from the background when "Display over other apps" is allowed → otherwise a tap-to-open notification. */
    boolean launch(Intent i, String label) {
        if (Build.VERSION.SDK_INT < 29 || canOverlay() || appFg) { try { startActivity(i); rlog("open " + label + " ok"); return true; } catch (Exception e) { rlog("open " + label + " FAILED " + e.getClass().getSimpleName()); } }
        rlog("open " + label + " → tap notification (overlay=" + canOverlay() + ")");
        try {
            PendingIntent p = PendingIntent.getActivity(this, 77, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH2) : new Notification.Builder(this);
            b.setSmallIcon(R.drawable.ic_stat).setContentTitle("👆 Tap to open " + label).setContentText(nm() + " is ready — tap here").setAutoCancel(true).setContentIntent(p);
            if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID + 1, b.build());
        } catch (Exception ignored) { }
        return false;
    }

    // ── find an app on the phone by its spoken name
    static final String[][] ALIAS = {
        {"whats app|whatsapp|what's app|what app|whatapp|watsapp|whatsup|what's up|watch app|whatsapp business", "whatsapp"},
        {"c trader|see trader|ctrader|city trader|sea trader|c-trader|ct trader|c trade", "ctrader"},
        {"you tube|youtube|u tube", "youtube"}, {"tik tok|tick tock|tiktok|tic toc", "tiktok"},
        {"face book|facebook|fb", "facebook"}, {"insta|instagram|ig", "instagram"}, {"twitter|x app|x", "x"},
        {"meta trader 5|metatrader 5|meta trader five|metatrader five|mt5|mt 5", "metatrader 5"}, {"meta trader 4|metatrader 4|meta trader four|mt4|mt 4", "metatrader 4"},
        {"trading view|tradingview", "tradingview"}, {"play store|google play|playstore", "play store"},
        {"browser|google chrome|chrome", "chrome"}, {"email|mail|gmail", "gmail"}, {"map|maps|google maps", "maps"},
        {"gallery|photos|pictures", "gallery"}, {"dialer|phone|call|calls", "phone"}, {"sms|text messages|messages", "messages"},
        {"alarm|clock", "clock"}, {"calculator|calc", "calculator"}, {"snapchat|snap chat|snap", "snapchat"},
        {"o pay|opay", "opay"}, {"palm pay|palmpay", "palmpay"}, {"monie point|moniepoint|money point", "moniepoint"}, {"boom play|boomplay", "boomplay"}
    };
    static List<ResolveInfo> appsCache; static long appsAt = 0;
    static String norm(String s) { return s.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]", ""); }
    static int lev(String a, String b) { int[] p = new int[b.length() + 1], c = new int[b.length() + 1]; for (int j = 0; j <= b.length(); j++) p[j] = j;
        for (int i = 1; i <= a.length(); i++) { c[0] = i; for (int j = 1; j <= b.length(); j++) c[j] = Math.min(Math.min(c[j - 1] + 1, p[j] + 1), p[j - 1] + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1)); int[] t = p; p = c; c = t; } return p[b.length()]; }
    static int score(String q, String L, String P) {
        if (L.length() == 0) return 0;
        if (L.equals(q)) return 100;
        if (q.length() >= 2 && L.startsWith(q)) return 80;
        if (q.length() >= 3 && L.contains(q)) return 65;
        if (L.length() >= 3 && q.startsWith(L)) return 55;
        if (q.length() >= 4 && P.contains(q)) return 50;
        if (q.length() >= 4 && lev(q, L) <= (q.length() >= 7 ? 2 : 1)) return 45;
        return 0;
    }
    static ResolveInfo appMatch(Context c, String spokenName) {
        try {
            String w = spokenName.toLowerCase(Locale.ROOT).trim(); if (w.length() == 0) return null;
            for (String[] a : ALIAS) if (w.matches("(" + a[0] + ")")) { w = a[1]; break; }
            String q = norm(w); if (q.length() == 0) return null;
            PackageManager pm = c.getPackageManager();
            if (appsCache == null || System.currentTimeMillis() - appsAt > 120000) { appsCache = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0); appsAt = System.currentTimeMillis(); }
            ResolveInfo best = null; int bs = 0, bl = 999;
            for (ResolveInfo r : appsCache) {
                String L = norm(String.valueOf(r.loadLabel(pm))), P = r.activityInfo.packageName.toLowerCase(Locale.ROOT);
                int sc = score(q, L, P);
                if (sc > bs || (sc == bs && sc > 0 && L.length() < bl)) { bs = sc; best = r; bl = L.length(); }
            }
            return bs > 0 ? best : null;
        } catch (Exception e) { return null; }
    }
    /** Used by the Prime page too (SentinelApp.openApp): opens an app by name, returns its name or "" if not found. */
    static String openAppByName(Context c, String name) {
        ResolveInfo r = appMatch(c, name); if (r == null) return "";
        try { Intent li = c.getPackageManager().getLaunchIntentForPackage(r.activityInfo.packageName); if (li == null) return "";
            li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(li); return String.valueOf(r.loadLabel(c.getPackageManager())); } catch (Exception e) { return ""; }
    }

    // ── "read me the latest signals" → the Prime server writes a short spoken list (only what this login may see)
    void readSignals(boolean newestOnly, String before) {
        st = 2; paint(); status("📡 Getting the latest signals…"); final int g = ++gen;
        ex.submit(() -> { String text;
            try { JSONObject b = new JSONObject(); b.put("op", "sig"); b.put("short", newestOnly); JSONObject j = post(b, 25000); text = j.optString("text", ""); if (text.length() == 0) text = j.optString("error", "I couldn't get the signals right now."); }
            catch (Exception e) { text = "No connection — I couldn't get the signals."; }
            final String T = before + text; h.post(() -> { if (g != gen) return; say(T); }); });
    }

    /** Say a short line (Nigerian voice → phone voice backup), then carry on (follow-up listening when followUp is set). */
    void say(String text) {
        st = 3; paint(); status("💬 " + nm() + ": " + text); final int g = gen; List<String> parts = split(text);
        if (parts.isEmpty()) { afterSpeak(); return; }
        if (sp.getBoolean("ng", true)) playChain(g, null, parts, 0); else speakPhone(text, this::afterSpeak);
    }

    /** After a phone restart (or if Android stopped John): one notification — tap it and John listens again. */
    static void bootNote(Context c) {
        try { if (!prefs(c).getBoolean("on", false)) return;
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) { NotificationChannel o = new NotificationChannel(CH2, "John: tap to open", NotificationManager.IMPORTANCE_HIGH); o.setSound(null, null); nm.createNotificationChannel(o); }
            Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent p = PendingIntent.getActivity(c, 78, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
            String n = "f".equals(prefs(c).getString("sex", "m")) ? "Jane" : "John";
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH2) : new Notification.Builder(c);
            b.setSmallIcon(R.drawable.ic_stat).setContentTitle("🎤 Tap to wake " + n).setContentText("Open Prime once so " + n + " can listen outside the app again.").setAutoCancel(true).setContentIntent(p);
            nm.notify(NID + 2, b.build());
        } catch (Exception ignored) { }
    }

    // ───────── v1.8 👆 PHONE CONTROL (like Siri): quick commands here, bigger jobs step by step with John's brain
    static final String PRE = "^(?:(?:hey |hi |ok |okay )?(?:john|jane)[, ]+)?(?:(?:please|abeg|kindly|oya|now|can you|could you|will you|i want you to|help me|make you|you fit|go and|quickly)\\s+)*";
    static final Pattern P_BACK = Pattern.compile(PRE + "(?:go |press |tap )?back(?: button)?(?: please)?$");
    static final Pattern P_HOME = Pattern.compile(PRE + "(?:go |take me |press |tap )?(?:to )?(?:the |my )?home(?: screen| button| page)?$");
    static final Pattern P_RECENT = Pattern.compile(PRE + "(?:show |open )?(?:my |the )?(?:recent apps|recents|recent|app switcher|all open apps)$");
    static final Pattern P_NOTIF = Pattern.compile(PRE + "(?:open|show|pull down|check)(?: me)? (?:my |the )?notifications?$");
    static final Pattern P_QUICK = Pattern.compile(PRE + "(?:open|show|pull down)? ?(?:the )?quick settings$");
    static final Pattern P_SHOT = Pattern.compile(PRE + "(?:take|capture|grab|snap)? ?(?:a |the )?screen ?shot(?: of (?:the |my |this )?screen)?(?: now)?$");
    static final Pattern P_LOCK = Pattern.compile(PRE + "lock (?:the |my |this )?(?:phone|screen|device)(?: now)?$");
    static final Pattern P_SCROLL = Pattern.compile(PRE + "(scroll|swipe|go) ?(down|up|left|right)(?: a bit| more| again)?$");
    static final Pattern P_READ = Pattern.compile(PRE + "(?:read|tell me) (?:what(?:'s| is) on )?(?:the |my |this )screen(?: for me)?$|^what(?:'s| is) on (?:the |my |this )screen$");
    static final Pattern P_TAP = Pattern.compile(PRE + "(?:tap|click|press|select|touch|hit|choose)(?: on)? (?:the )?(.{1,40}?)(?: button| icon| option| tab)?$");
    static final Pattern P_TYPE = Pattern.compile(PRE + "(?:type|write|enter|input|put)(?: in)? (.+)$", Pattern.CASE_INSENSITIVE);
    static final Pattern P_SWITCH = Pattern.compile(PRE + "(?:switch|change|swap|turn|go)(?: it)?(?: over| back)? to (john|jane|a man|a woman|man|woman|male|female|the man|the woman)(?:'s)?(?: voice)?$|" + PRE.substring(1) + "(?:i want|let me (?:talk|speak) (?:to|with)|give me|bring|call) (john|jane)(?: back)?$");
    static final Pattern P_CALL = Pattern.compile(PRE + "(?:call|dial|ring|phone) (.{1,40}?)(?: for me| now| please| on (?:the )?phone)?$");
    static final Pattern P_TASK = Pattern.compile(PRE + "(?:send|text|message|whatsapp|reply|answer|call|dial|type|write|tap|click|press|scroll|post|share|play|pause|turn|switch|enable|disable|set|change|delete|remove|clear|like|follow|subscribe|book|order|buy|pay|download|install|update|go to|navigate|open .+ (?:and|then) .+|check my|read my (?:messages|whatsapp|sms|texts|emails?|notifications))\\b.*");
    static final Pattern P_QUESTION = Pattern.compile("^(?:what|how|why|when|who|whom|whose|which|where|is|are|was|were|do|does|did|can i|could i|should|would|will it|explain|tell me about|define|meaning of)\\b.*");
    static final Pattern P_YES = Pattern.compile("^(?:yes|yeah|yea|yep|yup|ok|okay|sure|go ahead|do it|send it|send|proceed|continue|confirm|confirmed|correct|right|abeg do am|do am|oya|na so|e don do|carry go)\\b.*", Pattern.CASE_INSENSITIVE);
    static final Pattern P_NO = Pattern.compile("^(?:no|nope|don't|do not|stop|cancel|wait|leave it|never mind|nevermind|abeg no|no no)\\b.*", Pattern.CASE_INSENSITIVE);

    boolean quietAck = false; JSONArray agHist = new JSONArray(); String agGoal = ""; int agStep = 0; boolean agWaitYes = false; String callNum = null, callWho = null;

    static String phoneKind(String ql) {   // which quick command (for tests): back/home/…/tap/type/call/task/none
        if (P_BACK.matcher(ql).matches()) return "back"; if (P_HOME.matcher(ql).matches()) return "home"; if (P_RECENT.matcher(ql).matches()) return "recents";
        if (P_NOTIF.matcher(ql).matches()) return "notifications"; if (P_QUICK.matcher(ql).matches()) return "quick"; if (P_SHOT.matcher(ql).matches()) return "screenshot";
        if (P_LOCK.matcher(ql).matches()) return "lock"; if (P_SCROLL.matcher(ql).matches()) return "scroll"; if (P_READ.matcher(ql).find()) return "read";
        if (P_CALL.matcher(ql).matches() && !ql.matches(".*\\b(and|then|saying|say|tell)\\b.*")) return "call";
        if (P_TAP.matcher(ql).matches() && !ql.matches(".*\\b(and|then)\\b.*")) return "tap";
        if (P_TYPE.matcher(ql).matches() && !ql.matches(".*\\b(and send|then send|and press|and tap)\\b.*")) return "type";
        if (P_QUESTION.matcher(ql).matches()) return "none";
        if (P_TASK.matcher(ql).matches()) return "task";
        return "none";
    }

    /** true = handled (quick phone command, call, or a step-by-step job) */
    boolean phone(String q0) {
        String q = q0.trim().replace('\u2019', '\'').replaceAll("[.!?]+$", "").trim(), ql = q.toLowerCase(Locale.ROOT);
        // waiting for "yes" before sending / calling / paying …
        if (callNum != null) { String n = callNum, w = callWho; callNum = null; callWho = null;
            if (P_YES.matcher(ql).matches()) { doCall(n, w); return true; }
            if (P_NO.matcher(ql).matches()) { say("Okay, I won't call."); return true; } }
        if (agWaitYes) { agWaitYes = false;
            if (P_YES.matcher(ql).matches()) { agHist.put("USER SAID YES — do the step you asked about now."); rlog("agent: user said yes"); final int g = ++gen; st = 2; paint(); agentStep(g); return true; }
            if (P_NO.matcher(ql).matches()) { rlog("agent: user said no"); followUp = false; say("Okay, I stopped. Nothing was sent."); return true; }
            agHist.put("USER CHANGED THE INSTRUCTION: " + q); final int g = ++gen; st = 2; paint(); agentStep(g); return true; }
        Matcher sw = P_SWITCH.matcher(ql);
        if (sw.matches()) {   // "switch over to John" / "change to a woman's voice"
            String w = sw.group(1) != null ? sw.group(1) : sw.group(2); String sx = w.matches(".*(jane|woman|female).*") ? "f" : "m";
            sp.edit().putString("sex", sx).putLong("sexSvcAt", System.currentTimeMillis()).apply(); rlog("voice switched to " + sx);
            followUp = true; say(sx.equals("f") ? "Hi, it's Jane now. How can I help?" : "John here now. What do you need, " + boss() + "?"); return true;
        }
        String k = phoneKind(ql);
        if (k.equals("none")) return false;
        String[] pl = plan(q); boolean simpleOpen = (pl[0].equals("app") || pl[0].equals("page") || pl[0].equals("prime") || pl[0].equals("chart")) && !ql.matches(".*\\b(and|then)\\b.*");
        if (simpleOpen) return false;   // "open WhatsApp" → the normal opener
        JohnAccess a = JohnAccess.me;
        if (k.equals("call")) { Matcher m = P_CALL.matcher(ql); m.matches(); return callName(m.group(1).trim()); }
        if (a == null) {
            if (k.equals("task")) return false;   // might be a normal question → John's brain
            followUp = false; say("To do that, turn on phone control first. Open Prime, tap " + nm() + ", then the globe, then Phone control."); return true;
        }
        final boolean fu = followUp;
        switch (k) {
            case "back": case "home": case "recents": case "notifications": case "quick": case "lock": {
                boolean ok = a.global(k); rlog("phone " + k + (ok ? "" : " FAILED")); followUp = fu && !k.equals("lock"); if (!ok) say("I couldn't do that on this phone."); else { st = 0; paint(); afterSpeak(); } return true; }
            case "screenshot": { hideBubble(); h.postDelayed(() -> { boolean ok = a.global("screenshot"); rlog("phone screenshot" + (ok ? "" : " FAILED")); h.postDelayed(this::afterChange, 1500); if (!ok) say("This phone doesn't let me take screenshots."); }, 350); return true; }
            case "scroll": { Matcher m = P_SCROLL.matcher(ql); m.matches(); String d = m.group(2); boolean ok = d.equals("down") || d.equals("up") ? a.scroll(d.equals("down")) : a.swipe(d); rlog("phone scroll " + d + (ok ? "" : " FAILED")); followUp = true; st = 0; paint(); afterSpeak(); return true; }
            case "read": { String w = a.screenWords(900); rlog("phone read screen " + w.length()); followUp = true; say(w.length() > 0 ? w : "I can't read anything on this screen."); return true; }
            case "tap": { Matcher m = P_TAP.matcher(ql); m.matches(); String t = m.group(1).trim(); String hit = a.tapText(t); rlog("phone tap '" + t + "' → " + (hit == null ? "not found → brain" : hit));
                if (hit != null) { followUp = true; st = 0; paint(); afterSpeak(); return true; } agent(q); return true; }
            case "type": { Matcher m = P_TYPE.matcher(q); if (!m.find()) { m = P_TYPE.matcher(ql); m.matches(); } String t = m.group(1).trim(); a.snapshot(); boolean ok = a.typeText(-1, t); rlog("phone type " + t.length() + " chars" + (ok ? "" : " FAILED"));
                followUp = true; if (ok) { st = 0; paint(); afterSpeak(); } else say("I can't find a box to type in. Tap the box first, then tell me what to type."); return true; }
            default: agent(q); return true;   // "send a WhatsApp message to Mum saying I'm coming"
        }
    }

    boolean callName(String who) {
        if (who.matches("[0-9 +()-]{5,}")) { askCall(who.replaceAll("[^0-9+]", ""), who); return true; }
        String[] c = contact(who);
        if (c == null) {
            if (checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) { if (JohnAccess.me != null) { agent("call " + who); return true; } followUp = false; say("To call people by name, allow Contacts for Prime: open Prime, " + nm() + ", globe, Phone control, Allow calls."); return true; }
            followUp = true; say("I can't find " + who + " in your contacts. Say the name again, or the number."); return true;
        }
        askCall(c[1], c[0]); return true;
    }
    void askCall(String num, String who) { callNum = num; callWho = who; followUp = true; st = 3; paint(); rlog("call? " + who); speakPhone("Should I call " + who + "?", () -> talk()); }
    void doCall(String num, String who) {
        boolean direct = checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
        Intent i = new Intent(direct ? Intent.ACTION_CALL : Intent.ACTION_DIAL, android.net.Uri.parse("tel:" + num)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        followUp = false; st = 0; paint();
        try { startActivity(i); rlog("calling " + who + (direct ? "" : " (dialer)")); status("📞 Calling " + who); if (!direct) h.postDelayed(() -> { JohnAccess a = JohnAccess.me; if (a != null) a.tapText("call"); }, 1800); }
        catch (Exception e) { rlog("call FAILED " + e.getClass().getSimpleName()); say("I couldn't start the call."); }
    }
    String[] contact(String who) {
        if (checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null;
        String w = who.replaceAll("^(my |the )", "").trim(); if (w.length() == 0) return null;
        try (android.database.Cursor c = getContentResolver().query(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER},
                android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " LIKE ?", new String[]{"%" + w + "%"}, null)) {
            String[] best = null; int bs = -1;
            while (c != null && c.moveToNext()) { String n = c.getString(0), num = c.getString(1); if (n == null || num == null) continue; String nl = n.toLowerCase(Locale.ROOT);
                int s = nl.equals(w) ? 3 : nl.startsWith(w) ? 2 : 1; if (s > bs) { bs = s; best = new String[]{n, num}; } }
            return best;
        } catch (Exception e) { return null; }
    }

    // ── step by step: look at the screen → John's brain picks ONE action → do it → look again (max 20 steps)
    void agent(String goal) {
        if (JohnAccess.me == null) { followUp = false; say("Turn on phone control first: open Prime, " + nm() + ", globe, Phone control."); return; }
        agGoal = goal; agHist = new JSONArray(); agStep = 0; agWaitYes = false; final int g = ++gen;
        st = 2; paint(); status("🤖 " + nm() + " is doing: " + goal + " (tap " + nm() + " to stop)"); rlog("agent START: " + (goal.length() > 80 ? goal.substring(0, 80) : goal));
        if (!quietAck) speakPhone(isOwner() ? "On it, Boss." : "On it.", () -> { }); h.postDelayed(() -> agentStep(g), 700);
    }
    void agentStep(final int g) {
        if (g != gen) { rlog("agent stopped by user"); return; }
        final JohnAccess a = JohnAccess.me; if (a == null) { say("Phone control was switched off."); return; }
        if (agStep >= 20) { rlog("agent gave up (20 steps)"); followUp = false; say("I couldn't finish that. Please do the last part yourself."); return; }
        final String scr = a.snapshot();
        ex.submit(() -> {
            JSONObject j = null; String err = null;
            try { JSONObject b = new JSONObject(); b.put("op", "act"); b.put("goal", agGoal); b.put("screen", scr); b.put("hist", agHist); b.put("step", agStep); b.put("lang", sp.getString("lang", "Auto")); b.put("sex", sp.getString("sex", "m")); j = post(b, 45000); }
            catch (Exception e) { err = e.getMessage(); }
            final JSONObject J = j; final String E = err;
            h.post(() -> { if (g != gen) { rlog("agent stopped by user"); return; } agentDo(g, J, E); });
        });
    }
    void agentDo(final int g, JSONObject j, String err) {
        final JohnAccess a = JohnAccess.me; if (a == null) { say("Phone control was switched off."); return; }
        if (j == null || j.has("error")) { String why = j != null ? j.optString("error", "") : ""; rlog("agent brain FAILED " + why + " " + err); followUp = false; say(why.length() > 0 ? why : "No connection, so I stopped."); return; }
        String act = j.optString("a", "fail"), sayT = j.optString("say", "").trim(); int i = j.optInt("i", -1); agStep++;
        String label = i >= 0 && i < a.nodes.size() ? JohnAccess.txt(a.nodes.get(i)) : ""; if (label.length() > 40) label = label.substring(0, 40);
        boolean ok = true; String note = act + (i >= 0 ? " [" + i + "] " + label : ""); long wait = 1300;
        switch (act) {
            case "tap": ok = a.tapIndex(i); break;
            case "long": ok = a.longIndex(i); break;
            case "type": { String t = j.optString("text", ""); ok = a.typeText(i, t); note += " \"" + (t.length() > 40 ? t.substring(0, 40) : t) + "\""; wait = 800; break; }
            case "enter": ok = a.enter(); break;
            case "scroll": ok = a.scroll(!"up".equals(j.optString("dir", "down"))); note += " " + j.optString("dir", "down"); break;
            case "swipe": ok = a.swipe(j.optString("dir", "left")); note += " " + j.optString("dir", "left"); break;
            case "open": { String app = j.optString("app", ""); String lb = openAppByName(this, app); ok = lb.length() > 0; note += " " + app; wait = 2400; break; }
            case "back": case "home": case "recents": case "notifications": case "quick": ok = a.global(act); wait = 1100; break;
            case "wait": wait = 1800; break;
            case "ask": { agWaitYes = true; rlog("agent ASK: " + sayT); followUp = true; st = 3; paint(); speakPhone(sayT.length() > 0 ? sayT : "Should I go ahead?", () -> talk()); return; }
            case "done": { rlog("agent DONE (" + agStep + " steps): " + sayT); followUp = false; say(sayT.length() > 0 ? sayT : "Done."); return; }
            default: { rlog("agent FAIL: " + sayT); followUp = false; say(sayT.length() > 0 ? sayT : "I couldn't do that."); return; }
        }
        agHist.put(agStep + ". " + note + (ok ? " → done" : " → DID NOT WORK"));
        rlog("agent " + note + (ok ? "" : " FAILED"));
        if (sayT.length() > 0 && agStep == 1) status("🤖 " + sayT);
        h.postDelayed(() -> agentStep(g), wait);
    }

    // ── helpers
    JSONObject post(JSONObject body, int timeout) throws Exception { return postTo(this, body, timeout); }
    static JSONObject postTo(Context ctx, JSONObject body, int timeout) throws Exception {
        String server = Alerts.server(ctx); URL u = new URL(server + "/api/ai"); try { CookieManager.getInstance().flush(); } catch (Exception ignored) { } HttpURLConnection c = (HttpURLConnection) u.openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(timeout); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) SentinelFXApp/1.8 JohnOutside");
        String ck = null; try { ck = CookieManager.getInstance().getCookie(server); } catch (Exception ignored) { } if (ck != null) c.setRequestProperty("Cookie", ck);
        try (OutputStream o = c.getOutputStream()) { o.write(body.toString().getBytes("UTF-8")); }
        int code = c.getResponseCode(); InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream(); ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
        if (in != null) { while ((n = in.read(buf)) > 0) bo.write(buf, 0, n); in.close(); }
        String s = bo.toString("UTF-8"); JSONObject j; try { j = new JSONObject(s); } catch (Exception e) { j = new JSONObject(); }
        if (code >= 400 && !j.has("error")) j.put("error", "HTTP " + code);
        if (code == 401 || code == 403) { if (!j.has("error") || j.optString("error").length() == 0) j.put("error", "Open Prime and log in first."); }
        return j;
    }
    static String clean(String t) {
        return t.replaceAll("\\[\\[[^\\]]*\\]\\]", "").replaceAll("\\[([^\\]]+)\\]\\([^)]+\\)", "$1").replaceAll("https?://\\S+", "").replaceAll("\\*\\*|__|[*_#`>]", "")
                .replaceAll("[\\x{1F300}-\\x{1FAFF}\\x{2600}-\\x{27BF}\\x{FE0F}\\x{200D}]", "").replaceAll("\\s*\\n\\s*[-•]\\s*", ". ").replaceAll("\\s+", " ").trim();
    }
    static List<String> split(String t) {
        List<String> out = new ArrayList<>(); StringBuilder cur = new StringBuilder();
        for (String x : clean(t).split("(?<=[.!?…])\\s+")) { int lim = out.isEmpty() ? 170 : 420; if (cur.length() > 0 && cur.length() + 1 + x.length() > lim) { out.add(cur.toString()); cur = new StringBuilder(x); } else { if (cur.length() > 0) cur.append(' '); cur.append(x); } }
        if (cur.length() > 0) out.add(cur.toString());
        List<String> fin = new ArrayList<>(); for (String c : out) { while (c.length() > 900) { int k = c.lastIndexOf(' ', 900); if (k < 200) k = 900; fin.add(c.substring(0, k)); c = c.substring(k).trim(); } if (c.length() > 0) fin.add(c); }
        return fin;
    }
    static String join(List<String> p, int from) { StringBuilder b = new StringBuilder(); for (int i = Math.max(0, from); i < p.size(); i++) { if (b.length() > 0) b.append(' '); b.append(p.get(i)); } return b.toString(); }

    // quiet "Hey John" loop: some phones beep each time listening restarts → mute music/system sounds while only waiting for the wake word (never while you play music)
    // 🔕 the "tone": Android beeps every time the mic starts. Mute the beep streams for that moment only (never the ringtone/calls;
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
    }

    // 🩺 what happened on the phone → Prime server (kept only for the OWNER's phone; helps fix problems)
    final List<String> logQ = new ArrayList<>();
    void rlog(String ev) {
        synchronized (logQ) { logQ.add(new java.text.SimpleDateFormat("HH:mm:ss", Locale.ROOT).format(new java.util.Date()) + " " + ev); if (logQ.size() > 60) logQ.remove(0); }
        try { h.removeCallbacks(flushR); h.postDelayed(flushR, 3000); } catch (Exception ignored) { }
    }
    final Runnable flushR = () -> {
        final JSONArray a = new JSONArray(); synchronized (logQ) { for (String x : logQ) a.put(x); logQ.clear(); } if (a.length() == 0) return;
        try { ex.submit(() -> sendLog(this, a)); } catch (Exception ignored) { }
    };
    static void sendLog(Context c, JSONArray a) { try { JSONObject b = new JSONObject(); b.put("op", "bglog"); b.put("ev", a); b.put("dev", Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE + " (" + Build.VERSION.SDK_INT + ") · app 1.8"); postTo(c, b, 15000); } catch (Exception ignored) { } }
    static void logOnce(Context c, String ev) { final JSONArray a = new JSONArray(); a.put(new java.text.SimpleDateFormat("HH:mm:ss", Locale.ROOT).format(new java.util.Date()) + " " + ev); new Thread(() -> sendLog(c, a)).start(); }

    // swiped Prime away (Tecno/Infinix/itel often kill everything then) → come back by ourselves
    @Override public void onTaskRemoved(Intent root) {
        rlog("Prime swiped away → restart John in 2s");
        try { flushR.run(); } catch (Exception ignored) { }
        if (sp.getBoolean("on", false) && Build.VERSION.SDK_INT >= 26) {
            try { Intent r = new Intent(this, JohnService.class).setAction(A_START);
                PendingIntent p = PendingIntent.getForegroundService(this, 91, r, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                ((AlarmManager) getSystemService(ALARM_SERVICE)).set(AlarmManager.ELAPSED_REALTIME_WAKEUP, android.os.SystemClock.elapsedRealtime() + 2000, p); } catch (Exception ignored) { }
        }
        super.onTaskRemoved(root);
    }

    @Override public void onDestroy() { running = false; try { logOnce(this, "John stopped (onDestroy)"); } catch (Exception ignored) { } try { unregisterReceiver(scr); } catch (Exception ignored) { } unmuteMusic(); stopAll(); try { if (tts != null) tts.shutdown(); } catch (Exception ignored) { } ex.shutdownNow(); super.onDestroy(); }
}
