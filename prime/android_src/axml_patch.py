# Patch a compiled (binary) AndroidManifest.xml inside an APK.
# usage: python3 axml_patch.py in.apk out_unsigned.apk <versionCode> <versionName(same length)> [--drop-access]
import sys, struct, zipfile

def parse_pool(b, off):
    typ, hs, size, n, sn, flags, so, sso = struct.unpack_from('<HHIIIIII', b, off)
    utf8 = bool(flags & 0x100); offs = struct.unpack_from('<%dI' % n, b, off + hs)
    out = []
    for o in offs:
        p = off + so + o
        if utf8:
            l = b[p]; p += 2 if l & 0x80 else 1
            l2 = b[p]
            if l2 & 0x80: l2 = ((l2 & 0x7f) << 8) | b[p + 1]; p += 2
            else: p += 1
            out.append((b[p:p + l2].decode('utf-8', 'replace'), p, l2, True))
        else:
            l = struct.unpack_from('<H', b, p)[0]; p += 2
            if l & 0x8000: l = ((l & 0x7fff) << 16) | struct.unpack_from('<H', b, p)[0]; p += 2
            out.append((b[p:p + 2 * l].decode('utf-16le', 'replace'), p, l, False))
    return out, size

def patch(xml, vcode, vname, drop):
    b = bytearray(xml)
    assert struct.unpack_from('<H', b, 0)[0] == 3
    pool, psize = parse_pool(b, 8)
    S = [s[0] for s in pool]
    # in-place versionName edit
    if vname:
        idx = [i for i, s in enumerate(pool) if s[0] == '1.8.5']
        assert len(idx) == 1, ('versionName string', idx)
        _, p, l, u8 = pool[idx[0]]; assert len(vname) == l
        b[p:p + (l if u8 else 2 * l)] = vname.encode('utf-8' if u8 else 'utf-16le')
    off = 8 + psize; chunks = []
    while off < len(b):
        t, hs, sz = struct.unpack_from('<HHI', b, off); chunks.append((t, off, sz)); off += sz
    keep = []; skip_depth = 0; dropped = 0; vc_done = False
    for t, o, sz in chunks:
        if skip_depth:
            if t == 0x0102: skip_depth += 1
            elif t == 0x0103: skip_depth -= 1
            continue
        if t == 0x0102:
            name = S[struct.unpack_from('<I', b, o + 16 + 4)[0]]
            ast, asz, acount = struct.unpack_from('<HHH', b, o + 16 + 8)
            attrs = []
            for k in range(acount):
                ao = o + 16 + ast + k * asz
                ns, an, raw, vs, z, vt, vd = struct.unpack_from('<IIIHBBI', b, ao)
                attrs.append((S[an] if an < len(S) else '?', raw, vt, vd, ao))
            if drop and name == 'service' and any(a[0] == 'name' and a[1] != 0xffffffff and S[a[1]] == 'com.gbfx.sentinel.JohnAccess' for a in attrs):
                skip_depth = 1; dropped += 1; continue
            if name == 'manifest' and vcode:
                for a in attrs:
                    if a[0] == 'versionCode':
                        assert a[2] == 0x10, a; struct.pack_into('<I', b, a[4] + 16, vcode); vc_done = True
        keep.append(bytes(b[o:o + sz]))
    assert vc_done or not vcode
    assert dropped == (1 if drop else 0), dropped
    body = bytes(b[8:8 + psize]) + bytes(b[8 + psize:chunks[0][1]]) + b''.join(keep)
    return struct.pack('<HHI', 3, 8, 8 + len(body)) + body

src, dst, vcode, vname = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
drop = '--drop-access' in sys.argv
zin = zipfile.ZipFile(src)
with zipfile.ZipFile(dst, 'w') as zout:
    for it in zin.infolist():
        if it.filename.startswith('META-INF/') and it.filename.split('/')[-1].split('.')[-1] in ('SF', 'RSA', 'DSA', 'EC', 'MF'):
            continue
        data = zin.read(it.filename)
        if it.filename == 'AndroidManifest.xml': data = patch(data, vcode, vname, drop)
        ni = zipfile.ZipInfo(it.filename, date_time=it.date_time); ni.compress_type = it.compress_type; ni.external_attr = it.external_attr
        zout.writestr(ni, data)
print('ok', dst, 'versionCode', vcode, 'versionName', vname, 'dropAccess', drop)
