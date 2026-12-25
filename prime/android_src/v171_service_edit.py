p = 'JohnService.java'
with open(p, encoding='utf-8') as f: s = f.read()
def rep(a, b, n=1):
    global s; assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
# Prime opened / Prime's mic starts → background John lets go of the speech engine completely (Android 16 allows only one)
rep('''            case A_PAUSE: paused = true; if (st == 4) { cancelRec(); st = 0; } unmuteMusic(); break;''',
    '''            case A_PAUSE: paused = true; if (st == 4 || st == 1) { cancelRec(); st = 0; } freshRec(); unmuteMusic(); paint(); break;''')
rep('''            case A_FG: appFg = true; gen++; stopSpeak(); cancelRec(); st = 0; followUp = false; unmuteMusic(); afterChange(); break;''',
    '''            case A_FG: appFg = true; gen++; stopSpeak(); cancelRec(); freshRec(); st = 0; followUp = false; unmuteMusic(); afterChange(); break;''')
# hold the floating button 2 s (not 0.7 s) to hide it — a slow drag no longer hides it by mistake
rep('''if (System.currentTimeMillis() - t0 > 700) { sp.edit().putBoolean("bubble", false).apply();''',
    '''if (System.currentTimeMillis() - t0 > 2000) { sp.edit().putBoolean("bubble", false).apply(); rlog("bubble hidden by a long hold");''')
rep('''            h.post(() -> { if (g != gen) return; answer(q, J, E); });''',
    '''            h.post(() -> { if (g != gen) { rlog("answer dropped (" + (appFg ? "Prime opened" : "new talk") + ")"); return; } answer(q, J, E); });''')
rep('SentinelFXApp/1.7 JohnOutside', 'SentinelFXApp/1.7.1 JohnOutside'); rep(') · app 1.7"', ') · app 1.7.1"')
with open(p, 'w', encoding='utf-8') as f: f.write(s)
print('service 1.7.1 ok')
