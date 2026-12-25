for s in $(cat /tmp/fz/csyms.txt); do [ -s /tmp/fz/${s}_D.json ] || node fetch.js $s D 2025-06-01 utc; node fetch.js $s H1 2026-11-20 utc; done
echo CDONE
