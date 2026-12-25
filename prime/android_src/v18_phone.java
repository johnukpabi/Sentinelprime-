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

    JSONArray agHist = new JSONArray(); String agGoal = ""; int agStep = 0; boolean agWaitYes = false; String callNum = null, callWho = null;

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
        speakPhone(isOwner() ? "On it, Boss." : "On it.", () -> { }); h.postDelayed(() -> agentStep(g), 700);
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
