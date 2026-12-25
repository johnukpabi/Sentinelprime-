package com.gbfx.sentinel;

// Prime v1.8 👆 John / Jane PHONE CONTROL (like Siri): reads the screen, taps, types, scrolls, back / home / recents,
// notifications, screenshot, lock. Turned on by the user in Settings → Accessibility → Sentinel FX Prime.
// Nothing is sent anywhere except the list of buttons/texts on the screen while John is doing a task the user asked for.

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.Context;
import android.content.Intent;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class JohnAccess extends AccessibilityService {
    static volatile JohnAccess me;
    final List<AccessibilityNodeInfo> nodes = new ArrayList<>();
    String lastPkg = "";

    @Override protected void onServiceConnected() { me = this; try { JohnService.logOnce(this, "phone control ON (accessibility connected)"); } catch (Exception ignored) { } }
    @Override public void onAccessibilityEvent(AccessibilityEvent e) { try { if (e != null && e.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && e.getPackageName() != null) lastPkg = e.getPackageName().toString(); } catch (Exception ignored) { } }
    @Override public void onInterrupt() { }
    @Override public boolean onUnbind(Intent i) { me = null; return super.onUnbind(i); }
    @Override public void onDestroy() { me = null; super.onDestroy(); }

    static boolean on() { return me != null; }
    static boolean enabledInSettings(Context c) {
        try { String s = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES); return s != null && s.toLowerCase(Locale.ROOT).contains(c.getPackageName().toLowerCase(Locale.ROOT) + "/"); } catch (Exception e) { return false; }
    }

    // ── the app window under our floating button (never our own bubble)
    AccessibilityNodeInfo root() {
        AccessibilityNodeInfo r = null;
        try { r = getRootInActiveWindow(); } catch (Exception ignored) { }
        if (r != null && !getPackageName().contentEquals(r.getPackageName() == null ? "" : r.getPackageName())) return r;
        try {
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                AccessibilityNodeInfo x = w.getRoot(); if (x == null) continue;
                if (x.getPackageName() != null && getPackageName().contentEquals(x.getPackageName()) && r != null) continue;
                return x;
            }
        } catch (Exception ignored) { }
        return r;
    }
    String pkg() { AccessibilityNodeInfo r = root(); return r != null && r.getPackageName() != null ? r.getPackageName().toString() : lastPkg; }

    static String txt(AccessibilityNodeInfo n) {
        String t = n.getText() != null ? n.getText().toString() : "";
        String d = n.getContentDescription() != null ? n.getContentDescription().toString() : "";
        String h = ""; if (Build.VERSION.SDK_INT >= 26 && n.getHintText() != null) h = n.getHintText().toString();
        String s = t.length() > 0 ? t : d.length() > 0 ? d : h;
        if (t.length() > 0 && d.length() > 0 && !d.equals(t)) s = t + " / " + d;
        return s.replace('\n', ' ').trim();
    }
    static String kind(AccessibilityNodeInfo n) {
        String c = n.getClassName() == null ? "" : n.getClassName().toString(); c = c.substring(c.lastIndexOf('.') + 1);
        if (n.isEditable()) return "TextBox"; if (c.contains("Switch") || c.contains("Toggle")) return "Switch"; if (c.contains("CheckBox")) return "CheckBox";
        if (c.contains("Button")) return "Button"; if (c.contains("Image")) return n.isClickable() ? "IconButton" : "Image";
        return n.isClickable() ? "Item" : "Text";
    }

    // numbered list of what is on the screen (for John's brain): [3] Button "Send" (clickable)
    String snapshot() {
        nodes.clear(); StringBuilder sb = new StringBuilder();
        AccessibilityNodeInfo r = root(); if (r == null) return "SCREEN: (cannot read this screen)";
        sb.append("APP: ").append(r.getPackageName()).append('\n');
        walk(r, sb, 0);
        if (nodes.isEmpty()) sb.append("(nothing readable on this screen)\n");
        String s = sb.toString(); return s.length() > 7000 ? s.substring(0, 7000) + "\n…" : s;
    }
    void walk(AccessibilityNodeInfo n, StringBuilder sb, int depth) {
        if (n == null || depth > 40 || nodes.size() >= 160) return;
        try { if (!n.isVisibleToUser()) return; } catch (Exception ignored) { }
        String t = txt(n); boolean act = n.isClickable() || n.isEditable() || n.isCheckable() || n.isLongClickable();
        if (t.length() > 0 || n.isEditable() || (act && n.getChildCount() == 0)) {
            int i = nodes.size(); nodes.add(n);
            Rect b = new Rect(); n.getBoundsInScreen(b);
            sb.append('[').append(i).append("] ").append(kind(n)).append(' ');
            if (t.length() > 0) sb.append('"').append(t.length() > 90 ? t.substring(0, 90) + "…" : t).append('"');
            if (n.isEditable()) sb.append(" (type here").append(n.isFocused() ? ", focused" : "").append(")");
            if (n.isCheckable()) sb.append(n.isChecked() ? " (ON)" : " (OFF)");
            if (n.isSelected()) sb.append(" (selected)");
            if (!act && clickParent(n) == null) sb.append(" (text)");
            sb.append(" @").append(b.centerX()).append(',').append(b.centerY()).append('\n');
        }
        for (int k = 0; k < n.getChildCount(); k++) { AccessibilityNodeInfo c = null; try { c = n.getChild(k); } catch (Exception ignored) { } if (c != null) walk(c, sb, depth + 1); }
    }
    static AccessibilityNodeInfo clickParent(AccessibilityNodeInfo n) { for (int d = 0; n != null && d < 8; d++, n = n.getParent()) if (n.isClickable()) return n; return null; }

    boolean click(AccessibilityNodeInfo n) {
        if (n == null) return false;
        AccessibilityNodeInfo c = clickParent(n);
        if (c != null && c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
        Rect b = new Rect(); n.getBoundsInScreen(b); return tapXY(b.centerX(), b.centerY());
    }
    boolean tapIndex(int i) { return i >= 0 && i < nodes.size() && click(nodes.get(i)); }
    boolean longIndex(int i) {
        if (i < 0 || i >= nodes.size()) return false; AccessibilityNodeInfo n = nodes.get(i);
        for (AccessibilityNodeInfo p = n; p != null; p = p.getParent()) if (p.isLongClickable() && p.performAction(AccessibilityNodeInfo.ACTION_LONG_CLICK)) return true;
        Rect b = new Rect(); n.getBoundsInScreen(b); return gesture(b.centerX(), b.centerY(), b.centerX(), b.centerY(), 800);
    }
    // "tap Send" → best match by words on the screen
    String tapText(String want) {
        snapshot(); String w = want.toLowerCase(Locale.ROOT).trim(); if (w.length() == 0) return null;
        AccessibilityNodeInfo best = null; int bs = 0;
        for (AccessibilityNodeInfo n : nodes) {
            String t = txt(n).toLowerCase(Locale.ROOT); if (t.length() == 0) continue;
            int s = t.equals(w) ? 100 : t.startsWith(w) ? 70 : t.matches(".*\\b" + java.util.regex.Pattern.quote(w) + "\\b.*") ? 55 : t.contains(w) ? 35 : 0;
            if (s > 0 && clickParent(n) != null) s += 10; if (s > 0 && t.length() > w.length() + 40) s -= 20;
            if (s > bs) { bs = s; best = n; }
        }
        if (best == null || bs < 30) return null;
        return click(best) ? txt(best) : null;
    }
    boolean typeText(int i, String text) {
        AccessibilityNodeInfo n = i >= 0 && i < nodes.size() ? nodes.get(i) : null;
        if (n == null || !n.isEditable()) { AccessibilityNodeInfo r = root(); n = r == null ? null : r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT); }
        if (n == null || !n.isEditable()) { snapshot(); for (AccessibilityNodeInfo x : nodes) if (x.isEditable()) { n = x; break; } }
        if (n == null) return false;
        n.performAction(AccessibilityNodeInfo.ACTION_FOCUS); n.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        Bundle a = new Bundle(); a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        return n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a);
    }
    boolean enter() {
        AccessibilityNodeInfo r = root(); AccessibilityNodeInfo n = r == null ? null : r.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (n != null && Build.VERSION.SDK_INT >= 30) { try { return n.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId()); } catch (Exception ignored) { } }
        return false;
    }
    boolean scroll(boolean down) {
        AccessibilityNodeInfo best = null; long area = 0; snapshotScrollables(root());
        for (AccessibilityNodeInfo n : scrollables) { Rect b = new Rect(); n.getBoundsInScreen(b); long a = (long) b.width() * b.height(); if (a > area) { area = a; best = n; } }
        if (best != null && best.performAction(down ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)) return true;
        int w = getResources().getDisplayMetrics().widthPixels, h = getResources().getDisplayMetrics().heightPixels;
        return down ? gesture(w / 2, h * 0.72f, w / 2, h * 0.28f, 350) : gesture(w / 2, h * 0.3f, w / 2, h * 0.74f, 350);
    }
    final List<AccessibilityNodeInfo> scrollables = new ArrayList<>();
    void snapshotScrollables(AccessibilityNodeInfo r) { scrollables.clear(); collect(r, 0); }
    void collect(AccessibilityNodeInfo n, int d) { if (n == null || d > 40) return; if (n.isScrollable()) scrollables.add(n); for (int k = 0; k < n.getChildCount(); k++) { try { collect(n.getChild(k), d + 1); } catch (Exception ignored) { } } }
    boolean swipe(String dir) {
        int w = getResources().getDisplayMetrics().widthPixels, h = getResources().getDisplayMetrics().heightPixels;
        switch (dir) { case "left": return gesture(w * 0.85f, h / 2f, w * 0.15f, h / 2f, 300); case "right": return gesture(w * 0.15f, h / 2f, w * 0.85f, h / 2f, 300);
            case "up": return gesture(w / 2f, h * 0.8f, w / 2f, h * 0.25f, 300); default: return gesture(w / 2f, h * 0.25f, w / 2f, h * 0.8f, 300); }
    }
    boolean tapXY(float x, float y) { return gesture(x, y, x, y, 60); }
    boolean gesture(float x1, float y1, float x2, float y2, long ms) {
        if (Build.VERSION.SDK_INT < 24) return false;
        try { Path p = new Path(); p.moveTo(x1, y1); p.lineTo(x2, y2);
            GestureDescription g = new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p, 0, ms)).build();
            return dispatchGesture(g, null, null); } catch (Exception e) { return false; }
    }
    boolean global(String a) {
        int id;
        switch (a) {
            case "back": id = GLOBAL_ACTION_BACK; break; case "home": id = GLOBAL_ACTION_HOME; break; case "recents": id = GLOBAL_ACTION_RECENTS; break;
            case "notifications": id = GLOBAL_ACTION_NOTIFICATIONS; break; case "quick": id = GLOBAL_ACTION_QUICK_SETTINGS; break;
            case "power": id = GLOBAL_ACTION_POWER_DIALOG; break;
            case "screenshot": if (Build.VERSION.SDK_INT < 28) return false; id = GLOBAL_ACTION_TAKE_SCREENSHOT; break;
            case "lock": if (Build.VERSION.SDK_INT < 28) return false; id = GLOBAL_ACTION_LOCK_SCREEN; break;
            default: return false;
        }
        return performGlobalAction(id);
    }
    // "read my screen": the words on the screen, top to bottom
    String screenWords(int max) {
        snapshot(); StringBuilder sb = new StringBuilder(); java.util.HashSet<String> seen = new java.util.HashSet<>();
        for (AccessibilityNodeInfo n : nodes) { String t = txt(n); if (t.length() < 2 || !seen.add(t)) continue; sb.append(t).append(". "); if (sb.length() > max) break; }
        return sb.toString().trim();
    }
}
