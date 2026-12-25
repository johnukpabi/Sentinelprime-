#!/usr/bin/env python3
# GB_FX Prime — Education video lessons (owner Nov 11: "the education should be a video education").
# Renders animated gold/dark lesson videos from lessons.json + narration l{n}.mp3 → out/edu{n}.mp4 (960x540, H.264 + AAC).
import json, math, random, re, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
D = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 960, 540, 24
GOLD, GOLD2, BG, LINE = (246, 204, 76), (201, 165, 74), (5, 6, 8), (38, 38, 43)
TXT, MUT, GRN, RED, BLU = (244, 244, 245), (142, 142, 150), (43, 245, 160), (255, 77, 79), (59, 158, 255)
FONTS = '/home/user/prime/traxa/fonts/'
def orb(sz, w=800):
    f = ImageFont.truetype(FONTS + 'orbitron.woff2', sz)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    f._orb = True; return f
def inter(sz, w=500):
    f = ImageFont.truetype(FONTS + 'inter.woff2', sz)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
F_TOP, F_H, F_BIG, F_SUB, F_CAP, F_LBL, F_LBLB, F_MONO = orb(15, 700), orb(28, 800), orb(46, 900), inter(22, 500), inter(23, 600), inter(16, 700), orb(15, 800), inter(19, 700)

def ease(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def mix(c1, c2, a): return tuple(int(c1[i] + (c2[i] - c1[i]) * a) for i in range(3))
def fade(c, a): return mix(BG, c, clamp(a))

# ───────── background (blue grid like the app) cached
BGIMG = Image.new('RGB', (W, H), BG)
_g = ImageDraw.Draw(BGIMG)
for x in range(0, W, 24): _g.line([(x, 0), (x, H)], fill=(10, 14, 22))
for y in range(0, H, 24): _g.line([(0, y), (W, y)], fill=(10, 14, 22))
for r in range(260, 0, -4):   # soft gold glow top-right
    a = (260 - r) / 260 * 0.10
    _g.ellipse([W - 120 - r, -140 - r, W - 120 + r, -140 + r], fill=mix(BG, (60, 48, 14), a))
for x in range(0, W, 24): _g.line([(x, 0), (x, H)], fill=(12, 16, 25))
for y in range(0, H, 24): _g.line([(0, y), (W, y)], fill=(12, 16, 25))

# ───────── chart helpers. Chart box:
CX0, CY0, CX1, CY1 = 70, 118, 890, 408
def path(wp, n, seed=1, noise=0.012):
    rnd = random.Random(seed); out = []
    seg = len(wp) - 1
    for i in range(n):
        u = i / (n - 1) * seg; k = min(int(u), seg - 1); f = u - k
        f = f * f * (3 - 2 * f)
        out.append(wp[k] + (wp[k + 1] - wp[k]) * f + rnd.uniform(-noise, noise))
    return out
def candles(cl, seed=2, wick=0.018):
    rnd = random.Random(seed); out = []; prev = cl[0] - 0.01
    for c in cl:
        o = prev; hi = max(o, c) + rnd.uniform(0.002, wick); lo = min(o, c) - rnd.uniform(0.002, wick)
        out.append((o, hi, lo, c)); prev = c
    return out
def ymap(v, lo=0.0, hi=1.0): return CY1 - (v - lo) / (hi - lo) * (CY1 - CY0)
def xmap(i, n, x0=CX0 + 10, x1=CX1 - 10): return x0 + (i + 0.5) * (x1 - x0) / n
def draw_candles(d, cs, reveal, n=None, x0=CX0 + 10, x1=CX1 - 10, lo=0.0, hi=1.0, colors=None, wmul=0.62):
    n = n or len(cs); show = reveal * len(cs); bw = (x1 - x0) / n * wmul
    for i, (o, h, l, c) in enumerate(cs):
        if i >= show: break
        a = clamp(show - i)
        col = colors[i] if colors and colors[i] else (GRN if c >= o else RED)
        col = fade(col, a); x = xmap(i, n, x0, x1)
        d.line([(x, ymap(h, lo, hi)), (x, ymap(l, lo, hi))], fill=col, width=2)
        y0, y1 = sorted([ymap(o, lo, hi), ymap(c, lo, hi)])
        d.rectangle([x - bw / 2, y0, x + bw / 2, max(y1, y0 + 2)], fill=col)
def dashed(d, p0, p1, col, w=2, dash=10, gap=7):
    (x0, y0), (x1, y1) = p0, p1; L = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / L, (y1 - y0) / L; s = 0
    while s < L:
        e = min(L, s + dash); d.line([(x0 + ux * s, y0 + uy * s), (x0 + ux * e, y0 + uy * e)], fill=col, width=w); s = e + gap
def fx(text, font): return text.replace(' · ', ' - ').replace('·', '-') if getattr(font, '_orb', False) else text
def tag(d, x, y, text, col, a=1.0, fg=(0, 0, 0), font=None, anchor='mm'):
    if a <= 0: return
    font = font or F_LBLB; text = fx(text, font); bb = d.textbbox((0, 0), text, font=font); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    if anchor == 'mm': x0, y0 = x - tw / 2 - 9, y - th / 2 - 7
    elif anchor == 'lm': x0, y0 = x, y - th / 2 - 7
    else: x0, y0 = x - tw - 18, y - th / 2 - 7
    x0 = max(12, min(x0, W - 12 - tw - 18))
    d.rounded_rectangle([x0, y0, x0 + tw + 18, y0 + th + 14], radius=9, fill=fade(col, a))
    d.text((x0 + 9, y0 + 7 - bb[1]), text, font=font, fill=fade(fg, a) if fg != (0, 0, 0) else mix(fade(col, a), (0, 0, 0), clamp(a)))
def label(d, x, y, text, col, a=1.0, font=None, anchor='mm'):
    if a > 0: font = font or F_LBL; d.text((x, y), fx(text, font), font=font, fill=fade(col, a), anchor=anchor)
def zone(img, y0, y1, col, a, x0=CX0, x1=CX1, alpha=0.18):
    if a <= 0: return
    bx = (int(x0), int(min(y0, y1)), int(x1), int(max(y0, y1)) + 1)
    reg = img.crop(bx); ov = Image.new('RGB', reg.size, col)
    img.paste(Image.blend(reg, ov, alpha * clamp(a)), bx[:2])
    d = ImageDraw.Draw(img); d.line([(x0, y0), (x1, y0)], fill=fade(col, a * 0.8), width=2); d.line([(x0, y1), (x1, y1)], fill=fade(col, a * 0.8), width=2)
def arrow(d, p0, p1, col, a=1.0, w=4):
    if a <= 0: return
    c = fade(col, a); d.line([p0, p1], fill=c, width=w)
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0]); L = 16
    d.polygon([p1, (p1[0] - L * math.cos(ang - 0.45), p1[1] - L * math.sin(ang - 0.45)), (p1[0] - L * math.cos(ang + 0.45), p1[1] - L * math.sin(ang + 0.45))], fill=c)
def pivots(cl):
    out = []
    for i in range(2, len(cl) - 2):
        if cl[i] == max(cl[i - 2:i + 3]): out.append((i, 'H'))
        if cl[i] == min(cl[i - 2:i + 3]): out.append((i, 'L'))
    return out
def ema(v, n):
    k = 2 / (n + 1); e = v[0]; o = []
    for x in v: e = x * k + e * (1 - k); o.append(e)
    return o
def lockicon(d, x, y, col, s=1.0):
    d.rounded_rectangle([x - 11 * s, y - 2 * s, x + 11 * s, y + 16 * s], radius=4, fill=col)
    d.arc([x - 8 * s, y - 16 * s, x + 8 * s, y + 4 * s], 180, 360, fill=col, width=int(4 * s))
def crown(d, cx, cy, s, col):
    pts = [(-1, .55), (-1, -.35), (-.5, .1), (0, -.6), (.5, .1), (1, -.35), (1, .55)]
    d.polygon([(cx + x * s, cy + y * s) for x, y in pts], fill=col)
    d.rectangle([cx - s, cy + .62 * s, cx + s, cy + .85 * s], fill=col)
def phone(d, img, x, y, rows, a, title='GB_FX PRIME'):
    """stylised Prime phone screen; rows = list of (text, color, kind)"""
    if a <= 0: return
    w, h = 250, 300; yy = y + (1 - ease(a)) * 40
    d.rounded_rectangle([x, yy, x + w, yy + h], radius=26, fill=(11, 11, 14), outline=fade(GOLD, a * .7), width=2)
    d.text((x + 20, yy + 18), title, font=orb(13, 800), fill=fade(GOLD, a))
    cy = yy + 50
    for text, col, kind in rows:
        if kind == 'card':
            d.rounded_rectangle([x + 14, cy, x + w - 14, cy + 52], radius=12, fill=(20, 20, 26), outline=fade(col, a * .8), width=2)
            t1, t2 = text.split('|'); d.text((x + 26, cy + 9), t1, font=inter(15, 800), fill=fade(TXT, a)); d.text((x + 26, cy + 29), t2, font=inter(13, 600), fill=fade(col, a)); cy += 62
        else:
            d.text((x + 22, cy), text, font=inter(14, 600), fill=fade(col, a)); cy += 26

# ───────── scenes (p = 0..1 progress inside the scene)
R = lambda p, s=0.0, e=0.55: ease((p - s) / (e - s))
A = lambda p, s: clamp((p - s) / 0.12)
def sc_trend(img, d, p, up=True):
    wp = [0.18, 0.42, 0.3, 0.6, 0.48, 0.78, 0.66, 0.9] if up else [0.88, 0.62, 0.74, 0.46, 0.58, 0.28, 0.4, 0.12]
    cl = path(wp, 42, 3 if up else 4); cs = candles(cl, 5); draw_candles(d, cs, R(p))
    pv = [(i, k) for i, k in pivots([c[3] for c in cs]) if 3 <= i <= 40]
    seq = []
    for j, (i, k) in enumerate(pv):
        if seq and seq[-1][1] == k: continue
        seq.append((i, k))
    lows = [(i, cs[i][2]) for i, k in seq if k == 'L']; highs = [(i, cs[i][1]) for i, k in seq if k == 'H']
    al = A(p, 0.5)
    for pts, col, tx in ((lows, GRN if up else RED, ('HL' if up else 'LL')), (highs, GRN if up else RED, ('HH' if up else 'LH'))):
        for j in range(len(pts) - 1):
            dashed(d, (xmap(pts[j][0], 42), ymap(pts[j][1])), (xmap(pts[j + 1][0], 42), ymap(pts[j + 1][1])), fade(col, al * .7), 2)
        for j, (i, v) in enumerate(pts):
            if j == 0: continue
            off = 22 if tx in ('HL', 'LL') else -22
            tag(d, xmap(i, 42), ymap(v) + off, tx, col, A(p, 0.5 + j * 0.06))
    tag(d, CX1 - 10, CY0 + 8, 'BUYERS IN CONTROL' if up else 'SELLERS IN CONTROL', GRN if up else RED, A(p, 0.8), anchor='rm')
def sc_range(img, d, p):
    cl = path([0.32, 0.72, 0.3, 0.74, 0.31, 0.71, 0.33, 0.7, 0.45], 42, 6); cs = candles(cl, 7); draw_candles(d, cs, R(p))
    a = A(p, 0.45)
    for v, t, c in ((0.745, 'RANGE HIGH', RED), (0.29, 'RANGE LOW', GRN)):
        dashed(d, (CX0, ymap(v)), (CX1, ymap(v)), fade(c, a), 2); label(d, CX1 - 4, ymap(v) + (-14 if v > .5 else 16), t, c, a, F_LBLB, 'rm')
    tag(d, (CX0 + CX1) / 2, (ymap(.5)), 'NO CLEAR SIDE  ·  WAIT', GOLD, A(p, 0.75))
def sc_bos(img, d, p):
    cl = path([0.2, 0.55, 0.38, 0.62, 0.45, 0.58, 0.52, 0.8], 40, 8); cs = candles(cl, 9)
    sh = max(range(14, 26), key=lambda i: cs[i][1]); lvl = cs[sh][1]
    brk = next((i for i in range(sh + 3, 40) if cs[i][3] > lvl), 36)
    cols = [None] * 40; cols[brk] = GOLD
    draw_candles(d, cs, R(p, 0, 0.7), colors=cols if p > 0.62 else None)
    a = A(p, 0.25); dashed(d, (xmap(sh, 40), ymap(lvl)), (CX1, ymap(lvl)), fade(GOLD, a), 2); label(d, xmap(sh, 40), ymap(lvl) - 16, 'LAST SWING HIGH', GOLD, a, F_LBLB, 'lm')
    if p > 0.66: tag(d, xmap(brk, 40), ymap(cs[brk][1]) - 34, 'BOS: CLOSE ABOVE', GOLD, A(p, 0.66))
def sc_support(img, d, p, res=False):
    if not res: cl = path([0.7, 0.3, 0.55, 0.31, 0.6, 0.3, 0.66, 0.82], 42, 10)
    else: cl = path([0.3, 0.72, 0.45, 0.71, 0.4, 0.72, 0.36, 0.2], 42, 11)
    cs = candles(cl, 12); lv = 0.3 if not res else 0.72; col = GRN if not res else RED
    zone(img, ymap(lv + 0.035), ymap(lv - 0.035), col, A(p, 0.05)); d = ImageDraw.Draw(img)
    draw_candles(d, cs, R(p))
    label(d, CX0 + 10, ymap(lv) + (30 if not res else -30), 'SUPPORT · FLOOR' if not res else 'RESISTANCE · CEILING', col, A(p, 0.1), F_LBLB, 'lm')
    touches = [i for i in range(2, 40) if (cs[i][2] < lv + 0.03 if not res else cs[i][1] > lv - 0.03) and (i < 4 or abs(i - 0) > 0)]
    seen = -9
    for i in touches:
        if i - seen < 5: continue
        seen = i; y = ymap(lv - 0.08) if not res else ymap(lv + 0.08)
        arrow(d, (xmap(i, 42), y + (30 if not res else -30)), (xmap(i, 42), y), col, A(p, i / 42 * 0.55 + 0.05), 3)
    return ImageDraw.Draw(img)
def sc_flip(img, d, p):
    cl = path([0.3, 0.58, 0.42, 0.59, 0.45, 0.8, 0.62, 0.6, 0.85], 44, 13); cs = candles(cl, 14)
    lv = 0.6; k = R(p, 0.0, 0.7); ccol = mix(RED, GRN, clamp((p - 0.45) / 0.2))
    zone(img, ymap(lv + 0.03), ymap(lv - 0.03), ccol, 1); d = ImageDraw.Draw(img)
    draw_candles(d, cs, k)
    label(d, CX0 + 10, ymap(lv) - 28, 'OLD RESISTANCE', RED, 1 - clamp((p - 0.45) / 0.2), F_LBLB, 'lm')
    label(d, CX0 + 10, ymap(lv) + 30, 'NEW SUPPORT', GRN, clamp((p - 0.5) / 0.2), F_LBLB, 'lm')
    if p > 0.72: tag(d, xmap(37, 44), ymap(0.5), 'RETEST HOLDS', GRN, A(p, 0.72))
def sc_zones(img, d, p):
    cl = path([0.75, 0.34, 0.6, 0.33, 0.62, 0.35, 0.8], 36, 15); cs = list(candles(cl, 16))
    for i in (8, 20): o, h, l, c = cs[i]; cs[i] = (o, h, 0.27, c)    # wicks poke through
    zone(img, ymap(0.37), ymap(0.3), GRN, A(p, 0.05)); d = ImageDraw.Draw(img)
    draw_candles(d, cs, R(p))
    for i in (8, 20): tag(d, xmap(i, 36), ymap(0.22), 'WICK POKES', GOLD, A(p, 0.45))
    a = A(p, 0.7); dashed(d, (CX0, ymap(0.2)), (CX1, ymap(0.2)), fade(RED, a), 3); tag(d, CX1 - 10, ymap(0.2) + 26, 'STOP LOSS BEYOND THE ZONE', RED, a, anchor='rm')
def sc_fvg(img, d, p):
    cs = [(0.28, 0.40, 0.24, 0.37), (0.37, 0.78, 0.35, 0.74), (0.74, 0.86, 0.6, 0.82)]
    x0, x1 = 300, 660; draw_candles(d, cs, R(p, 0, 0.5), n=3, x0=x0, x1=x1, wmul=0.45, colors=[GRN, GRN, GRN])
    for i in range(3): label(d, xmap(i, 3, x0, x1), CY1 + 4, str(i + 1), MUT, A(p, 0.1 + i * 0.1), F_LBLB)
    a = A(p, 0.55)
    if a > 0:
        zone(img, ymap(0.6), ymap(0.40), GOLD, a, x0 - 40, x1 + 150, 0.28); d = ImageDraw.Draw(img)
        tag(d, x1 + 75, ymap(0.5), 'THE GAP', GOLD, a)
        label(d, x0 - 50, ymap(0.40), 'candle 1 high', MUT, a, F_LBL, 'rm'); label(d, x0 - 50, ymap(0.6), 'candle 3 low', MUT, a, F_LBL, 'rm')
def sc_fill(img, d, p, inverse=False):
    if not inverse:
        cl = path([0.2, 0.25, 0.7, 0.78, 0.72, 0.5, 0.47, 0.75, 0.9], 44, 17, 0.006); cs = candles(cl, 18, 0.01)
        g0, g1 = 0.42, 0.55
        zone(img, ymap(g1), ymap(g0), GOLD, A(p, 0.15), xmap(10, 44), CX1, 0.25); d = ImageDraw.Draw(img)
        draw_candles(d, cs, R(p, 0, 0.75))
        label(d, xmap(10, 44) + 8, ymap(g1) - 14, 'FVG', GOLD, A(p, 0.15), F_LBLB, 'lm')
        if p > 0.6: tag(d, xmap(26, 44), ymap(0.33), 'PRICE COMES BACK', GOLD, A(p, 0.6))
    else:
        cl = path([0.8, 0.75, 0.35, 0.3, 0.4, 0.72, 0.78, 0.6, 0.58, 0.85], 46, 19, 0.006); cs = candles(cl, 20, 0.01)
        g0, g1 = 0.5, 0.62; k = clamp((p - 0.45) / 0.2)
        zone(img, ymap(g1), ymap(g0), mix(RED, GRN, k), A(p, 0.1), xmap(8, 46), CX1, 0.25); d = ImageDraw.Draw(img)
        draw_candles(d, cs, R(p, 0, 0.8))
        label(d, xmap(8, 46) + 8, ymap(g1) - 14, 'BEARISH FVG' if k < 0.5 else 'iFVG · FLIPPED TO SUPPORT', mix(RED, GRN, k), A(p, 0.1), F_LBLB, 'lm')
def sc_retest(img, d, p):
    cl = path([0.15, 0.22, 0.55, 0.62, 0.56, 0.47, 0.5, 0.72, 0.84], 44, 21, 0.006); cs = candles(cl, 22, 0.01)
    zone(img, ymap(0.5), ymap(0.4), GOLD, A(p, 0.1), xmap(9, 44), CX1, 0.22); d = ImageDraw.Draw(img)
    draw_candles(d, cs, R(p, 0, 0.75))
    label(d, xmap(9, 44) + 8, ymap(0.4) + 16, 'FRESH FVG · WITH THE TREND', GOLD, A(p, 0.1), F_LBLB, 'lm')
    a = A(p, 0.55); xe = xmap(25, 44)
    if a > 0:
        dashed(d, (xe, ymap(0.49)), (CX1, ymap(0.49)), fade(BLU, a), 2); tag(d, CX1 - 6, ymap(0.49) - 18, 'ENTRY · 15m RETEST', BLU, a, anchor='rm')
        dashed(d, (xe, ymap(0.36)), (CX1, ymap(0.36)), fade(RED, a), 2); tag(d, CX1 - 6, ymap(0.36) + 18, 'STOP LOSS', RED, a, anchor='rm')
        dashed(d, (xe, ymap(0.6)), (CX1, ymap(0.6)), fade(GRN, A(p, 0.65)), 2); tag(d, CX1 - 6, ymap(0.6) - 18, 'TP1', GRN, A(p, 0.65), anchor='rm')
def sc_rev(img, d, p, kind):
    cl = path([0.4, 0.45, 0.42, 0.5, 0.62, 0.78, 0.9, 0.84, 0.7, 0.62], 48, 23, 0.008); cs = candles(cl, 24, 0.012)
    em = ema([c[3] for c in cs], 16); em = [e * 0.75 + 0.1 for e in em]
    rv = R(p, 0, 0.6) if kind != 'snap' else 1.0; n = len(cs)
    if kind in ('stretch', 'atr', 'risk'): cs2 = cs[:33]; nn = 48
    else: cs2 = cs; nn = 48
    draw_candles(d, cs2, rv if kind != 'snap' else R(p, 0, 0.7), n=nn)
    shown = int((rv if kind != 'snap' else R(p, 0, 0.7)) * len(cs2))
    pts = [(xmap(i, nn), ymap(em[i])) for i in range(max(1, shown))]
    if len(pts) > 1: d.line(pts, fill=GOLD, width=3)
    label(d, CX0 + 10, ymap(em[2]) + 22, 'EMA 50 · 1H (the average)', GOLD, 1, F_LBLB, 'lm')
    ip = 31; xp, yp, ye = xmap(ip, nn), ymap(cs[ip][3]), ymap(em[ip])
    if kind == 'stretch' and p > 0.5:
        a = A(p, 0.5); dashed(d, (xp, yp), (xp, ye), fade(GOLD, a), 3, 6, 5); tag(d, xp + 20, (yp + ye) / 2, 'STRETCHED', GOLD, a, anchor='lm')
    if kind == 'atr':
        seg = (ye - yp) / 3
        for j in range(3):
            a = A(p, 0.45 + j * 0.12); d.line([(xp + 14, ye - seg * j), (xp + 14, ye - seg * (j + 1))], fill=fade([GRN, GOLD, RED][j], a), width=8)
            label(d, xp + 30, ye - seg * (j + 0.5), f'{j + 1} ATR', [GRN, GOLD, RED][j], a, F_LBLB, 'lm')
        tag(d, xp - 20, yp - 26, '3 ATR AWAY = SETUP', GOLD, A(p, 0.85), anchor='rm')
    if kind == 'snap' and p > 0.55: arrow(d, (xmap(36, nn), ymap(0.88)), (xmap(44, nn), ymap(0.66)), GOLD, A(p, 0.55), 5); tag(d, xmap(40, nn), ymap(0.95), 'BACK TOWARD THE AVERAGE', GOLD, A(p, 0.6))
    if kind == 'risk':
        a = A(p, 0.4); e0 = cs[32][3]
        zone(img, ymap(e0 + 0.09), ymap(e0), RED, a, xp, CX1, 0.22); d = ImageDraw.Draw(img)
        tag(d, CX1 - 6, ymap(e0 + 0.09) - 18, 'WIDER STOP · 4H', RED, a, anchor='rm'); tag(d, CX1 - 6, ymap(e0) + 18, 'SELL · AGAINST THE PUSH', BLU, a, anchor='rm')
        tag(d, (CX0 + xp) / 2, ymap(0.2), 'HIGHER RISK', RED, A(p, 0.75))
    return ImageDraw.Draw(img)
def big_lines(d, rows, p, y0=150, gap=58):
    for j, (t, c, f) in enumerate(rows):
        a = A(p, 0.05 + j * 0.13); d.text((W / 2, y0 + j * gap + (1 - ease(a)) * 14), t, font=f, fill=fade(c, a), anchor='mm')
def sc_money(img, d, p):
    big_lines(d, [('EXAMPLE', MUT, F_LBLB), ('Account  $5,000', TXT, orb(34, 800)), ('Risk 1%  =  $50', GOLD, orb(40, 900)), ('Decide the loss first — then the lot', GRN, inter(24, 700))], p, 160, 64)
def sc_distance(img, d, p):
    for k, (x, stop, lot, col) in enumerate(((250, 160, '0.20 lots', GOLD), (690, 80, '0.40 lots', GRN))):
        a = A(p, 0.08 + k * 0.25); top = 170
        d.line([(x - 90, top), (x + 90, top)], fill=fade(BLU, a), width=3); label(d, x + 98, top, 'ENTRY', BLU, a, F_LBLB, 'lm')
        d.line([(x - 90, top + stop), (x + 90, top + stop)], fill=fade(RED, a), width=3); label(d, x + 98, top + stop, 'SL', RED, a, F_LBLB, 'lm')
        d.line([(x, top), (x, top + stop)], fill=fade(MUT, a), width=2)
        label(d, x, top - 30, 'FAR STOP · 50 pips' if k == 0 else 'CLOSE STOP · 25 pips', TXT, a, F_LBLB)
        tag(d, x, 380, ('smaller lot  ' if k == 0 else 'bigger lot  ') + lot, col, A(p, 0.4 + k * 0.2))
    label(d, W / 2, 432 - 10, 'same $50 at risk in both', MUT, A(p, 0.75), inter(18, 600))
def sc_formula(img, d, p):
    big_lines(d, [('LOT SIZE', MUT, F_LBLB), ('Money at risk  ÷  (stop pips × $ per pip per lot)', TXT, inter(25, 700)), ('$50  ÷  (25 × $10)  =  0.20 lots', GOLD, orb(32, 900)), ('Hit the stop = you lose exactly $50', GRN, inter(23, 700))], p, 160, 66)
def sc_locked(img, d, p):
    cl = path([0.5, 0.62, 0.55, 0.66, 0.5, 0.42, 0.36], 30, 25); cs = candles(cl, 26)
    draw_candles(d, cs, R(p, 0, 0.6), n=40)
    sl = 0.34; d.line([(CX0, ymap(sl)), (CX1, ymap(sl))], fill=RED, width=3); lockicon(d, CX1 - 40, ymap(sl) - 30, GOLD, 1.1)
    tag(d, CX0 + 10, ymap(sl) + 24, 'STOP LOSS · LOCKED', RED, 1, anchor='lm')
    a = A(p, 0.5)
    if a > 0:
        dashed(d, (CX0 + 300, ymap(0.16)), (CX1 - 80, ymap(0.16)), fade(MUT, a), 2); arrow(d, (CX0 + 520, ymap(sl) + 6), (CX0 + 520, ymap(0.17)), MUT, a, 3)
        c = fade(RED, A(p, 0.62)); xx, yy = CX0 + 520, ymap(0.25); d.line([(xx - 26, yy - 26), (xx + 26, yy + 26)], fill=c, width=7); d.line([(xx - 26, yy + 26), (xx + 26, yy - 26)], fill=c, width=7)
        tag(d, CX0 + 580, ymap(0.12), 'NEVER MOVE IT FURTHER AWAY', RED, A(p, 0.7), anchor='lm')
def sc_news(img, d, p):
    cl = path([0.45, 0.48, 0.44, 0.47, 0.46], 26, 27, 0.01); cs = candles(cl, 28, 0.012)
    cs.append((cs[-1][3], cs[-1][3] + 0.02, 0.1, 0.14)); cs += candles(path([0.14, 0.22, 0.18], 8, 29), 30)
    lvl = 0.38; d.line([(CX0, ymap(lvl)), (CX1, ymap(lvl))], fill=fade(GRN, .8), width=2); label(d, CX0 + 8, ymap(lvl) - 14, 'SUPPORT', GRN, 1, F_LBLB, 'lm')
    d.line([(CX0, ymap(0.3)), (CX1, ymap(0.3))], fill=fade(RED, .8), width=2); label(d, CX0 + 8, ymap(0.3) + 14, 'STOP LOSS', RED, 1, F_LBLB, 'lm')
    draw_candles(d, cs, R(p, 0, 0.7), n=40)
    if p > 0.48:
        x = xmap(26, 40); a = A(p, 0.48); tag(d, x, ymap(0.72), 'HIGH-IMPACT NEWS', RED, a, fg=TXT)
        tag(d, x + 40, ymap(0.02), 'JUMPS THROUGH LEVELS · SPREAD WIDENS', GOLD, A(p, 0.62), anchor='lm')
def sc_shield(img, d, p):
    y = 280; x0, x1 = 120, 840; d.line([(x0, y), (x1, y)], fill=LINE, width=6)
    k = R(p, 0, 0.6); d.line([(x0, y), (x0 + (x1 - x0) * k, y)], fill=GOLD, width=6)
    pts = [(0.25, '−40 min', 'WARNING PUSH', GOLD), (0.62, '0:00', 'VOICE ALERT', RED)]
    for f, t1, t2, c in pts:
        a = A(p, f * 0.6); x = x0 + (x1 - x0) * f; d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=fade(c, a))
        label(d, x, y - 40, t1, c, a, orb(20, 800)); label(d, x, y + 40, t2, TXT, a, F_LBLB)
    a = A(p, 0.55); xa, xb = x0 + (x1 - x0) * 0.45, x0 + (x1 - x0) * 0.8
    if a > 0: zone(img, y - 70, y + 70, RED, a, xa, xb, 0.14); d = ImageDraw.Draw(img); label(d, (xa + xb) / 2, y + 95, 'NEW TRADES PAUSED', RED, a, F_LBLB)
    return d
def sc_spread(img, d, p):
    cl = path([0.5, 0.56, 0.52, 0.6, 0.57], 40, 31, 0.008)
    bid = [(xmap(i, 40), ymap(c)) for i, c in enumerate(cl)]; ask = [(x, y - 26) for x, y in bid]
    k = max(2, int(R(p, 0, 0.6) * 40))
    d.line(ask[:k], fill=BLU, width=3); d.line(bid[:k], fill=RED, width=3)
    label(d, CX0 + 8, ask[0][1] - 16, 'ASK · you buy here', BLU, A(p, 0.1), F_LBLB, 'lm'); label(d, CX0 + 8, bid[0][1] + 18, 'BID · you sell here', RED, A(p, 0.15), F_LBLB, 'lm')
    a = A(p, 0.55); x = bid[30][0]
    if a > 0:
        d.line([(x, ask[30][1]), (x, bid[30][1])], fill=fade(GOLD, a), width=4); tag(d, x + 18, (ask[30][1] + bid[30][1]) / 2, 'SPREAD + COMMISSION = YOUR COST', GOLD, a, anchor='lm')
        tag(d, W / 2, 400, 'PAID THE MOMENT YOU ENTER', GOLD, A(p, 0.72))
def sc_ratio(img, d, p):
    for k, (y, pc, ok) in enumerate(((190, 2, True), (320, 6, False))):
        a = A(p, 0.1 + k * 0.3); x0, x1 = 160, 760
        d.rounded_rectangle([x0, y, x1, y + 34], radius=10, fill=fade((30, 34, 44), a)); label(d, x0, y - 18, 'STOP DISTANCE = 100%', MUT, a, F_LBLB, 'lm')
        wpx = (x1 - x0) * pc / 100 * ease(a); d.rounded_rectangle([x0, y, x0 + max(wpx, 4), y + 34], radius=10, fill=fade(GOLD if ok else RED, a))
        label(d, x0 + wpx + 12, y + 17, f'spread {pc}%', TXT, a, F_LBLB, 'lm')
        tag(d, x1 + 20, y + 17, 'OK  (3% or less)' if ok else 'SKIPPED  (over 3%)', GRN if ok else RED, A(p, 0.3 + k * 0.3), anchor='lm')
    label(d, W / 2, 420, 'Risk Guardian: spread must be 3% of the stop or less', GOLD, A(p, 0.8), inter(20, 700))
PRIME_ROWS = {
 1: [('AGENTS', MUT, 't'), ('HTF  Weekly · Daily · 4H|agrees', GRN, 'card'), ('Structure  1H + 4H|break of structure', GRN, 'card'), ('Both timeframes agree|or Prime stays out', GOLD, 'card')],
 2: [('ANALYSIS', MUT, 't'), ('Nearest resistance|1H · 4H swing high', RED, 'card'), ('Nearest support|1H · 4H swing low', GRN, 'card'), ('Where price may react|plan around it', GOLD, 'card')],
 3: [('FORMING', MUT, 't'), ('PRIME TREND · FVG|retest building...', GOLD, 'card'), ('Not a signal yet|levels locked while forming', MUT, 'card'), ('Signal only when|all 4 agents pass', GRN, 'card')],
 4: [('FORMING', MUT, 't'), ('PRIME REVERSION|cross pair · stretched', BLU, 'card'), ('No US dollar pairs|e.g. EURJPY, GBPAUD', MUT, 'card'), ('Wider 4H stop|higher risk', RED, 'card')],
 5: [('PLAN', MUT, 't'), ('Lot size shown|on every plan', GOLD, 'card'), ('Loss if SL is hit|shown in $', RED, 'card'), ('Change the amount|Prime recalculates', GRN, 'card')],
 6: [('NEWS', MUT, 't'), ('Next red news|countdown on Home + News', RED, 'card'), ('News Shield|pauses new trades', GOLD, 'card'), ('Plan around it|not through it', GRN, 'card')]}
PRIME_TEXT = {1: ['1H + 4H', 'must agree'], 2: ['Analysis', 'nearest S/R'], 3: ['Forming tab', 'watch it build'], 4: ['Cross pairs', 'only'], 5: ['Lot size', 'on every plan'], 6: ['News tab', 'countdown']}
def sc_prime(img, d, p, n):
    t1, t2 = PRIME_TEXT[n]; a = A(p, 0.05)
    crown(d, 150, 190, 26, fade(GOLD, a)); d.text((110, 250), 'IN PRIME', font=orb(22, 800), fill=fade(MUT, a))
    d.text((110, 285), t1, font=orb(36, 900), fill=fade(GOLD, A(p, 0.12))); d.text((110, 335), t2, font=inter(26, 700), fill=fade(TXT, A(p, 0.2)))
    phone(d, img, 600, 110, PRIME_ROWS[n], A(p, 0.1))
def sc_title(img, d, p, L):
    a = A(p, 0.02); crown(d, W / 2, 150, 34, fade(GOLD, a))
    d.text((W / 2, 225), f'LESSON {L["n"]}', font=orb(20, 800), fill=fade(MUT, A(p, 0.08)), anchor='mm')
    d.text((W / 2, 285), L['title'].upper(), font=F_BIG, fill=fade(GOLD, A(p, 0.14)), anchor='mm')
    d.text((W / 2, 345), L['sub'], font=inter(22, 600), fill=fade(TXT, A(p, 0.22)), anchor='mm')
def sc_end(img, d, p, L):
    crown(d, W / 2, 150, 28, GOLD)
    d.text((W / 2, 225), 'KEY TAKEAWAY', font=orb(20, 800), fill=fade(MUT, A(p, 0.05)), anchor='mm')
    d.text((W / 2, 280), L['title'], font=orb(34, 900), fill=fade(GOLD, A(p, 0.1)), anchor='mm')
    d.text((W / 2, 340), 'Trading carries risk · always use a stop loss', font=inter(22, 700), fill=fade(RED, A(p, 0.3)), anchor='mm')
    d.text((W / 2, 380), 'Education only — not financial advice', font=inter(17, 600), fill=fade(MUT, A(p, 0.4)), anchor='mm')
    if L['n'] < 6: d.text((W / 2, 420), f'Next: Lesson {L["n"] + 1}', font=orb(17, 800), fill=fade(GOLD2, A(p, 0.6)), anchor='mm')
HEAD = {'title': '', 'end': '', 'uptrend': 'Uptrend', 'downtrend': 'Downtrend', 'range': 'Range', 'bos': 'Break of structure', 'prime': 'How Prime uses it',
        'support': 'Support', 'resistance': 'Resistance', 'flip': 'The flip', 'zones': 'Zones, not lines', 'fvg': 'Fair value gap', 'fill': 'Price returns',
        'ifvg': 'Inverse FVG (iFVG)', 'retest': 'The 15m retest', 'stretch': 'The rubber band', 'atr': 'How far is far: ATR', 'snap': 'The snap back', 'risk': 'Higher risk',
        'money': 'Start with money', 'distance': 'Stop distance', 'formula': 'The formula', 'locked': 'Stop loss stays locked', 'news': 'Red news', 'shield': 'News Shield',
        'spread': 'Spread and commission', 'ratio': 'Cost vs stop'}
def scene(img, d, v, p, L):
    if v == 'title': return sc_title(img, d, p, L)
    if v == 'end': return sc_end(img, d, p, L)
    if v == 'prime': return sc_prime(img, d, p, L['n'])
    f = {'uptrend': lambda: sc_trend(img, d, p, True), 'downtrend': lambda: sc_trend(img, d, p, False), 'range': lambda: sc_range(img, d, p), 'bos': lambda: sc_bos(img, d, p),
         'support': lambda: sc_support(img, d, p), 'resistance': lambda: sc_support(img, d, p, True), 'flip': lambda: sc_flip(img, d, p), 'zones': lambda: sc_zones(img, d, p),
         'fvg': lambda: sc_fvg(img, d, p), 'fill': lambda: sc_fill(img, d, p), 'ifvg': lambda: sc_fill(img, d, p, True), 'retest': lambda: sc_retest(img, d, p),
         'stretch': lambda: sc_rev(img, d, p, 'stretch'), 'atr': lambda: sc_rev(img, d, p, 'atr'), 'snap': lambda: sc_rev(img, d, p, 'snap'), 'risk': lambda: sc_rev(img, d, p, 'risk'),
         'money': lambda: sc_money(img, d, p), 'distance': lambda: sc_distance(img, d, p), 'formula': lambda: sc_formula(img, d, p), 'locked': lambda: sc_locked(img, d, p),
         'news': lambda: sc_news(img, d, p), 'shield': lambda: sc_shield(img, d, p), 'spread': lambda: sc_spread(img, d, p), 'ratio': lambda: sc_ratio(img, d, p)}[v]
    f()

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines
def timing(L, dur):
    # scene boundaries ∝ characters, snapped to the nearest pause in the narration (±1.5 s)
    out = subprocess.run([FF, '-i', f'{D}/l{L["n"]}.mp3', '-af', 'silencedetect=noise=-38dB:d=0.25', '-f', 'null', '-'], capture_output=True, text=True).stderr
    sil = [(float(a), float(b)) for a, b in re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)', out)]
    mids = [(a + b) / 2 for a, b in sil]
    ch = [len(s['t']) + 12 for s in L['scenes']]; tot = sum(ch); b = [0.0]; acc = 0
    for c in ch[:-1]:
        acc += c; est = dur * acc / tot
        near = [m for m in mids if abs(m - est) <= 1.5 and m > b[-1] + 2]
        b.append(min(near, key=lambda m: abs(m - est)) if near else est)
    b.append(dur + 0.6); return b
def frame(L, B, caps, t, total, n):
    k = max(i for i in range(len(B) - 1) if B[i] <= t) if t < B[-1] else len(B) - 2
    sd = B[k + 1] - B[k]; pr = (t - B[k]) / sd; v = L['scenes'][k]['v']
    img = BGIMG.copy(); d = ImageDraw.Draw(img)
    # top bar
    crown(d, 34, 30, 11, GOLD); d.text((52, 22), 'GB_FX PRIME', font=F_TOP, fill=GOLD); d.text((176, 22), '|  EDUCATION', font=F_TOP, fill=MUT)
    d.text((W - 30, 22), f'LESSON {n} / 6', font=F_TOP, fill=MUT, anchor='ra')
    if HEAD.get(v): d.text((CX0, 72), HEAD[v], font=F_H, fill=fade(GOLD, clamp(pr / 0.08)))
    try: scene(img, d, v, pr, L)
    except Exception as e: print('scene err', v, e, file=sys.stderr); raise
    d = ImageDraw.Draw(img)
    # subtitles
    cap = next((c for c in caps if c[0] <= t < c[1]), None)
    if cap and v not in ('title',):
        lines = wrap(d, cap[2], F_CAP, 860)[:2]; y = 468 if len(lines) == 2 else 482
        d.rounded_rectangle([40, y - 10, W - 40, y + 30 * len(lines) + 4], radius=12, fill=(10, 10, 13))
        for j, ln in enumerate(lines): d.text((W / 2, y + j * 30), ln, font=F_CAP, fill=TXT, anchor='ma')
    # progress
    d.rectangle([0, H - 4, W, H], fill=(20, 20, 24)); d.rectangle([0, H - 4, int(W * t / total), H], fill=GOLD)

    return img
def render(n):
    L = next(x for x in json.load(open(f'{D}/lessons.json')) if x['n'] == n)
    out = subprocess.run([FF, '-i', f'{D}/l{n}.mp3'], capture_output=True, text=True).stderr
    hh, mm, ss = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out).groups(); dur = int(hh) * 3600 + int(mm) * 60 + float(ss)
    B = timing(L, dur); total = B[-1]; nf = int(total * FPS)
    os.makedirs(f'{D}/out', exist_ok=True)
    p = subprocess.Popen([FF, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{D}/l{n}.mp3',
                          '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', '96', '-c:a', 'aac', '-b:a', '64k', '-ac', '1',
                          '-af', 'apad', '-t', f'{total:.2f}', '-movflags', '+faststart', f'{D}/out/edu{n}.mp4'], stdin=subprocess.PIPE)
    caps = []
    for k, s in enumerate(L['scenes']):   # subtitle chunks: sentences, time ∝ length
        sents = re.findall(r'[^.!?]+[.!?]?', s['t']); sents = [x.strip() for x in sents if x.strip()]
        t0, t1 = B[k], B[k + 1]; tl = sum(len(x) for x in sents); acc = t0
        for x in sents: dd = (t1 - t0) * len(x) / tl; caps.append((acc, acc + dd, x)); acc += dd
    for fi in range(nf):
        t = fi / FPS
        img = frame(L, B, caps, t, total, n)
        p.stdin.write(img.tobytes())
    p.stdin.close(); p.wait()
    print(f'edu{n}.mp4', round(total, 1), 's', os.path.getsize(f'{D}/out/edu{n}.mp4') // 1024, 'KB', flush=True)
def still(n, ts):
    """preview frames → out/still{n}_{t}.png"""
    import types
    L = next(x for x in json.load(open(f'{D}/lessons.json')) if x['n'] == n)
    out = subprocess.run([FF, '-i', f'{D}/l{n}.mp3'], capture_output=True, text=True).stderr
    hh, mm, ss = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out).groups(); dur = int(hh) * 3600 + int(mm) * 60 + float(ss)
    return timing(L, dur)
if __name__ == '__main__':
    for a in sys.argv[1:]: render(int(a))
