# Same-length string edit inside classes.dex of an (unsigned) APK + fix dex SHA-1 signature and adler32 checksum.
# usage: python3 dex_ver.py in.apk out.apk 1.8.5 1.8.6
import sys, struct, zipfile, hashlib, zlib

def uleb(b, p):
    r = s = 0
    while True:
        x = b[p]; p += 1; r |= (x & 0x7f) << s; s += 7
        if not x & 0x80: return r, p

def fix(dex, old, new):
    b = bytearray(dex); assert b[:4] == b'dex\n' and len(old) == len(new)
    n, off = struct.unpack_from('<II', b, 0x38)
    sids = [struct.unpack_from('<I', b, off + 4 * i)[0] for i in range(n)]
    strs = []
    for so in sids:
        ln, p = uleb(b, so); e = b.index(0, p); strs.append((p, e))
    vals = [bytes(b[p:e]) for p, e in strs]
    o8, n8 = old.encode(), new.encode(); hit = 0
    for i, v in enumerate(vals):
        if o8 in v: vals[i] = v.replace(o8, n8); p, e = strs[i]; b[p:e] = vals[i]; hit += 1
    # ART: string_ids must stay strictly sorted (compare as UTF-16 code units; ASCII-only change -> byte compare of the decoded text is fine)
    key = lambda x: x.decode('utf-8', 'surrogatepass').encode('utf-16-be', 'surrogatepass')
    for i in range(1, n):
        assert key(vals[i - 1]) < key(vals[i]), ('order broken', vals[i - 1][:40], vals[i][:40])
    b[12:32] = hashlib.sha1(bytes(b[32:])).digest()
    struct.pack_into('<I', b, 8, zlib.adler32(bytes(b[12:])) & 0xffffffff)
    return bytes(b), hit

src, dst, old, new = sys.argv[1:5]
zin = zipfile.ZipFile(src)
with zipfile.ZipFile(dst, 'w') as zout:
    for it in zin.infolist():
        data = zin.read(it.filename)
        if it.filename.endswith('.dex'): data, h = fix(data, old, new); print(it.filename, 'strings changed:', h)
        ni = zipfile.ZipInfo(it.filename, date_time=it.date_time); ni.compress_type = it.compress_type; ni.external_attr = it.external_attr
        zout.writestr(ni, data)
print('ok', dst)
