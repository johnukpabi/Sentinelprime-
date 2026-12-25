p = 'JohnService.java'
with open(p, encoding='utf-8') as f: s = f.read()
with open('v18_phone.java', encoding='utf-8') as f: ph = f.read()
def rep(a, b, n=1):
    global s; assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
rep('    // ── helpers\n', ph + '\n    // ── helpers\n')
rep('''        if (command(q)) return;   // v1.6''', '''        if (phone(q)) return;     // v1.8 👆 phone control / calls / "switch to Jane"
        if (command(q)) return;   // v1.6''')
rep('A_FG = "fg", A_BGD = "bgd", A_TEST = "test";', 'A_FG = "fg", A_BGD = "bgd", A_TEST = "test", A_DO = "do";')
rep('''            case A_TEST:''', '''            case A_DO: { String goal = i == null ? null : i.getStringExtra("goal"); if (goal != null && goal.trim().length() > 0) { rlog("from Prime: " + goal); followUp = false; ask(goal.trim()); } break; }   // v1.8: Prime's in-app John hands phone jobs to me
            case A_TEST:''')
rep('say("Okay Boss. I\'m here when you need me.");', 'say("Okay " + boss() + ". I\'m here when you need me.");')
s = s.replace('say(ok ? "Opening Prime, Boss." :', 'say(ok ? "Opening Prime, " + boss() + "." :')
rep('SentinelFXApp/1.7.1 JohnOutside', 'SentinelFXApp/1.8 JohnOutside'); rep(') · app 1.7.1"', ') · app 1.8"')
rep('''            rlog("START ok " + how''', '''            rlog("START ok " + how + " · phone control=" + (JohnAccess.me != null)''')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('service 1.8 ok')
