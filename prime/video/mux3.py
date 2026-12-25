import json,subprocess,imageio_ffmpeg as I,sys
FF=I.get_ffmpeg_exe(); T=json.load(open('timing3.json')); LEAD=0.6
tot=sum(x['d'] for x in T); st=[]; a=0
for x in T: st.append(a); a+=x['d']
ins=[]; fl=[]
for i in range(10):
    ins+=['-i',f'vo3/{i+1:02d}.mp3']; ms=int((st[i]+LEAD)*1000); fl.append(f'[{i}:a]aresample=44100,adelay={ms}|{ms},volume=1.0[v{i}]')
ins+=['-stream_loop','-1','-i','/tmp/fs/out/anubis.mp3']
fl.append(''.join(f'[v{i}]' for i in range(10))+f'amix=inputs=10:normalize=0,apad,atrim=0:{tot+0.6:.2f}[vo]')
fl.append(f'[10:a]aresample=44100,atrim=0:{tot+0.6:.2f},volume=0.33,afade=t=in:d=1.5,afade=t=out:st={tot-2.4:.2f}:d=3[mu]')
fl.append('[vo]asplit[vo1][vo2]')
fl.append('[mu][vo1]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=500[duck]')
fl.append('[duck][vo2]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]')
subprocess.run([FF,'-y',*ins,'-filter_complex',';'.join(fl),'-map','[out]','-c:a','aac','-b:a','128k','/tmp/track3.m4a'],check=True,capture_output=True)
print('track ok',round(tot,1))
