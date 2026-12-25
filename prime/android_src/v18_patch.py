# Prime Android v1.8 (versionCode 10): 👆 PHONE CONTROL like Siri (Accessibility: read screen, tap, type, scroll, back/home…),
# step-by-step jobs with John's brain, calls by name, long-press power = John (Digital assistant). Runs after v171_patch.py.
import shutil, os
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:90], s.count(a)); return s.replace(a, b)
for f in ('JohnService', 'JohnAccess', 'JohnAssist'): shutil.copy('../%s.java' % f, 'src/com/gbfx/sentinel/%s.java' % f)
os.makedirs('res/xml', exist_ok=True)
with open('res/xml/john_access.xml', 'w', encoding='utf-8') as f: f.write('''<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagRetrieveInteractiveWindows|flagReportViewIds|flagIncludeNotImportantViews"
    android:canRetrieveWindowContent="true"
    android:canPerformGestures="true"
    android:notificationTimeout="200"
    android:description="@string/acc_desc" />
''')
with open('res/values/strings.xml', encoding='utf-8') as f: st = f.read()
st = rep(st, '</resources>', '    <string name="acc_label">John / Jane phone control (Sentinel FX Prime)</string>\n    <string name="acc_desc">Lets John / Jane do what you ask by voice, like Siri: read the screen, tap, type, scroll, go back or home, send messages and make calls for you. John only looks at the screen while doing a job you asked for, and asks you before sending, calling, paying, trading or deleting anything.</string>\n</resources>')
with open('res/values/strings.xml', 'w', encoding='utf-8') as f: f.write(st)
with open('AndroidManifest.xml', encoding='utf-8') as f: m = f.read()
m = rep(m, 'android:versionCode="9"', 'android:versionCode="10"'); m = rep(m, 'android:versionName="1.7.1"', 'android:versionName="1.8"')
m = rep(m, '    <uses-permission android:name="android.permission.INTERNET" />', '    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.READ_CONTACTS" />\n    <uses-permission android:name="android.permission.CALL_PHONE" />')
m = rep(m, '''        <service
            android:name=".JohnService"''', '''        <service
            android:name=".JohnAccess"
            android:label="@string/acc_label"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:exported="true">
            <intent-filter><action android:name="android.accessibilityservice.AccessibilityService" /></intent-filter>
            <meta-data android:name="android.accessibilityservice" android:resource="@xml/john_access" />
        </service>
        <activity
            android:name=".JohnAssist"
            android:exported="true"
            android:excludeFromRecents="true"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@android:style/Theme.Translucent.NoTitleBar">
            <intent-filter><action android:name="android.intent.action.ASSIST" /><category android:name="android.intent.category.DEFAULT" /></intent-filter>
            <intent-filter><action android:name="android.intent.action.VOICE_COMMAND" /><category android:name="android.intent.category.DEFAULT" /></intent-filter>
        </activity>
        <service
            android:name=".JohnService"''')
with open('AndroidManifest.xml', 'w', encoding='utf-8') as f: f.write(m)
p = 'src/com/gbfx/sentinel/MainActivity.java'
with open(p, encoding='utf-8') as f: s = f.read()
s = rep(s, 'SentinelFXApp/1.7.1', 'SentinelFXApp/1.8')
s = rep(s, '@JavascriptInterface public String appVersion() { return "1.7.1"; }', '''@JavascriptInterface public String appVersion() { return "1.8"; }
        // v1.8 👆 phone control
        @JavascriptInterface public void accOpen() { runOnUiThread(MainActivity.this::openAcc); }
        @JavascriptInterface public void appInfo() { runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); Toast.makeText(MainActivity.this, "Tap ⋮ (top right) → “Allow restricted settings”, then come back.", Toast.LENGTH_LONG).show(); } catch (Exception ignored) { } }); }
        @JavascriptInterface public void assistOpen() { runOnUiThread(MainActivity.this::openAssist); }
        @JavascriptInterface public void battOpen() { runOnUiThread(MainActivity.this::openBatt); }
        @JavascriptInterface public void phonePerms() { runOnUiThread(() -> { if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.READ_CONTACTS, Manifest.permission.CALL_PHONE}, REQ_PH); }); }
        @JavascriptInterface public void phoneDo(String goal) { runOnUiThread(() -> doPhone(goal)); }''')
s = rep(s, 'REQ_BG = 9;', 'REQ_BG = 9, REQ_PH = 10;')
s = rep(s, '''            o.put("overlay", overlayOk()); o.put("mic", micOk()); o.put("ver", "1.7.1"); } catch (Exception ignored) { }''',
        '''            o.put("overlay", overlayOk()); o.put("mic", micOk()); o.put("ver", "1.8");
            o.put("acc", JohnAccess.me != null); o.put("accSet", JohnAccess.enabledInSettings(this)); o.put("assist", isAssist());
            o.put("contacts", Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED);
            o.put("call", Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED);
            try { o.put("batt", Build.VERSION.SDK_INT < 23 || ((PowerManager) getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName())); } catch (Exception ignored) { }
            o.put("sexSvc", p.getString("sex", "")); o.put("sexSvcAt", p.getLong("sexSvcAt", 0)); } catch (Exception ignored) { }''')
s = rep(s, '''    String bgStateJson() {''', '''    void openAcc() {
        try { startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            Toast.makeText(this, "Find “John / Jane phone control” (maybe under Downloaded / Installed apps) → switch it ON. Greyed out? Go back and do step ① first.", Toast.LENGTH_LONG).show(); }
        catch (Exception e) { Toast.makeText(this, "Open Settings → Accessibility yourself and switch on John / Jane phone control.", Toast.LENGTH_LONG).show(); }
    }
    void openAssist() {
        String[] acts = {Settings.ACTION_VOICE_INPUT_SETTINGS, "android.settings.MANAGE_DEFAULT_APPS_SETTINGS", Settings.ACTION_SETTINGS};
        for (String a : acts) { try { startActivity(new Intent(a)); Toast.makeText(this, "Choose “Digital assistant app” → Sentinel FX Prime. Then hold the power button to talk to John.", Toast.LENGTH_LONG).show(); return; } catch (Exception ignored) { } }
    }
    void openBatt() {
        try { Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())); startActivity(i); }
        catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) { } }
    }
    boolean isAssist() { try { String a = Settings.Secure.getString(getContentResolver(), "assistant"); return a != null && a.startsWith(getPackageName() + "/"); } catch (Exception e) { return false; } }
    void doPhone(String goal) {
        if (goal == null || goal.trim().length() == 0) return;
        final Intent i = new Intent(this, JohnService.class).setAction(JohnService.A_DO).putExtra("goal", goal);
        if (JohnService.running) { try { startService(i); } catch (Exception ignored) { } return; }
        if (!micOk()) { Toast.makeText(this, "Turn ON John outside Prime first (🌐).", Toast.LENGTH_LONG).show(); return; }
        bgStart(); web.postDelayed(() -> { try { startService(i); } catch (Exception ignored) { } }, 1500);
    }
    String bgStateJson() {''')
s = rep(s, '''        if (code == REQ_BG) {''', '''        if (code == REQ_PH) { bgUi(); return; }
        if (code == REQ_BG) {''')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('v1.8 patch OK')
