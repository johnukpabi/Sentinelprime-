for s in EURUSD AUDUSD USDCAD CADJPY EURCAD EURCHF AUDCAD NZDCAD XAUUSD XAGUSD USOIL UKOIL; do [ -s /tmp/fz/${s}_H4.json ] || node fetch.js $s H4 2015-06-01; done; echo P2DONE
