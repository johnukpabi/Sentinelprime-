# alwaysdata SSH helper: python3 adssh.py "<cmd>"  |  python3 adssh.py get <remote> <local>  |  python3 adssh.py put <local> <remote>
import sys, paramiko
P = open('/home/user/prime/.ssh/ad-pass').read().strip()
c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('ssh-gbfxprime.alwaysdata.net', username='gbfxprime', password=P, timeout=25, allow_agent=False, look_for_keys=False)
a = sys.argv[1:]
if a[0] == 'get': s = c.open_sftp(); s.get(a[1], a[2]); print('got', a[1])
elif a[0] == 'put': s = c.open_sftp(); s.put(a[1], a[2]); print('put', a[2])
else:
    i, o, e = c.exec_command(a[0], timeout=60); print(o.read().decode(errors='replace')); er = e.read().decode(errors='replace')
    if er: print('ERR:', er[-2000:])
c.close()
