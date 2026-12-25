#!/bin/bash
# usage: run.sh style1 style2 ...  — runs every instrument once its D file exists
cd /home/user/prime/work
ALL=$(python3 -c "exec(open('/tmp/ab/fetch.py').read().split('G=')[0].split('H={')[0]) if False else None; import re;s=open('/tmp/ab/fetch.py').read();print(' '.join(re.findall(r\"'([A-Z0-9]+_[A-Z]+)'\",s)))")
for st in "$@"; do rm -f /tmp/ab/res_$st.jsonl; done
for ins in $ALL; do
  while [ ! -f /tmp/ab/${ins}_D.json ] && ! grep -q DONE /tmp/ab/fetch.log; do sleep 10; done
  for st in "$@"; do node --max-old-space-size=300 anubis_auto_bt.js $st $ins; done
done
echo ALLDONE
