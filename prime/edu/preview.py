import sys, json, re, subprocess
sys.path.insert(0, '.'); import render as R
from PIL import Image
def prep(n):
    L = next(x for x in json.load(open('lessons.json')) if x['n'] == n)
    out = subprocess.run([R.FF, '-i', f'l{n}.mp3'], capture_output=True, text=True).stderr
    hh, mm, ss = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out).groups(); dur = int(hh) * 3600 + int(mm) * 60 + float(ss)
    B = R.timing(L, dur); caps = []
    for k, s in enumerate(L['scenes']):
        sents = [x.strip() for x in re.findall(r'[^.!?]+[.!?]?', s['t']) if x.strip()]
        t0, t1 = B[k], B[k + 1]; tl = sum(len(x) for x in sents); acc = t0
        for x in sents: dd = (t1 - t0) * len(x) / tl; caps.append((acc, acc + dd, x)); acc += dd
    return L, B, caps
for n in map(int, sys.argv[1:]):
    L, B, caps = prep(n); print(n, [round(b, 1) for b in B])
    fr = [R.frame(L, B, caps, B[k] + 0.85 * (B[k + 1] - B[k]), B[-1], n) for k in range(len(L['scenes']))]
    w, h = 480, 270; sh = Image.new('RGB', (w * 2 + 30, (h + 10) * ((len(fr) + 1) // 2) + 10), (30, 30, 34))
    for i, f in enumerate(fr): sh.paste(f.resize((w, h)), (10 + (i % 2) * (w + 10), 10 + (i // 2) * (h + 10)))
    sh.save(f'out/prev{n}.jpg', quality=85)
