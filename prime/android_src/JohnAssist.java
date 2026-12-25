package com.gbfx.sentinel;

// Prime v1.8 🎙 like Siri: set Sentinel FX Prime as the phone's "Digital assistant" → long-press power (or home) = John / Jane listens.
import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

public class JohnAssist extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        try {
            boolean mic = Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
            if (!mic) { startActivity(new Intent(this, MainActivity.class).putExtra("go", "john").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish(); return; }
            JohnService.prefs(this).edit().putBoolean("on", true).apply();
            Intent i = new Intent(this, JohnService.class).setAction(JohnService.running ? JohnService.A_TALK : JohnService.A_START).putExtra("talk", true);
            if (Build.VERSION.SDK_INT >= 26 && !JohnService.running) startForegroundService(i); else startService(i);
        } catch (Exception ignored) { }
        finish(); overridePendingTransition(0, 0);
    }
}
