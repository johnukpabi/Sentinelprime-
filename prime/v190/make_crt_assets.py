# Rebuilds the CRT Desk page (from crtdesk/original.html) + kit files. Output: prime/v190/crt/{index.html,crt-cheat-sheet.pdf,crt-practice-journal.xlsx}
import os, subprocess
OUT='/home/user/prime/v190/crt'; os.makedirs(OUT, exist_ok=True)
s=open('/home/user/crtdesk/original.html').read()
def rep(a,b):
    global s; assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep("\n</style>","""
/* APP: phone fit (header overflowed on phones) */
@media(max-width:600px){
  .topbar{gap:8px;padding:0 10px}
  .logo{flex:0 0 auto}.logo-mark{flex:0 0 32px;width:32px}
  .logo>div:last-child{display:none}
  .pair-chip{padding:5px 8px;gap:7px}
  .pair-chip small{display:none}
  .ticker{gap:10px}
  .tick b{font-size:13px}
  .icon-btn{display:none}
  .pill{padding:5px 8px}
  .toast{left:12px;right:12px;max-width:none}
}
@media(max-width:440px){.pill{font-size:0;gap:0;padding:7px}.pill i{width:8px;height:8px}}
@media(max-width:340px){.pill{display:none}}
</style>""")
rep("const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));",
"""if(window.CRTApp&&CRTApp.saveText){CRTApp.saveText('crt-review-journal.csv','text/csv',csv);return}
  try{const P=window.parent;if(P&&P!==window&&P.SentinelApp){fetch('/crt/csv',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({csv})}).then(r=>r.json()).then(j=>{if(!j.url)throw 0;const a=document.createElement('a');a.href=j.url;document.body.appendChild(a);a.click();a.remove();toast('Downloading CSV — check your Downloads.')}).catch(()=>toast('Could not export. Check your internet and try again.'));return}}catch(x){}
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));""")
rep("window.addEventListener('resize',drawChart);","""document.querySelectorAll('a[href^="./crt-"]').forEach(a=>a.addEventListener('click',ev=>{if(window.CRTApp&&CRTApp.saveAsset){ev.preventDefault();CRTApp.saveAsset(a.getAttribute('href').slice(2))}}));
window.CRTToast=toast;
window.addEventListener('resize',drawChart);""")
rep("<title>CRT DESK — XAUUSD Signal Terminal</title>","<title>CRT DESK — Sentinel FX Prime</title>")
open(OUT+'/index.html','w').write(s)
# PDF from kit/cheat.html
js="""const { chromium } = require('/opt/playwright/node_modules/playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file:///home/user/crtdesk/kit/cheat.html'); await p.pdf({ path: '%s/crt-cheat-sheet.pdf', format: 'A4', printBackground: true }); await b.close(); })();""" % OUT
open('/home/user/prime/v190/_pdf.js','w').write(js); subprocess.run(['node','/home/user/prime/v190/_pdf.js'],check=True)
# XLSX
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
wb=Workbook(); ws=wb.active; ws.title='Journal'
hd=PatternFill('solid',fgColor='0E1620'); thin=Side(style='thin',color='243447')
cols=['Date (WAT)','Pair','HTF','Side','CRH','CRL','50% EQ','Sweep','Key level','LTF model','Entry model','Entry','Stop','TP1 (50%)','TP2 (opposite)','R to TP1','R to TP2','Gates /7','Result','R achieved','Note']
w=[16,10,7,8,11,11,11,16,22,10,11,11,11,11,13,9,9,8,11,10,34]
ws.append(cols)
for i,c in enumerate(ws[1]):
    c.font=Font(bold=True,color='00E5A0'); c.fill=hd; c.alignment=Alignment(horizontal='center',vertical='center',wrap_text=True); c.border=Border(bottom=thin)
    ws.column_dimensions[c.column_letter].width=w[i]
ws.row_dimensions[1].height=30; ws.freeze_panes='A2'
for r in range(2,202):
    ws[f'G{r}']=f'=IF(AND(ISNUMBER(E{r}),ISNUMBER(F{r})),(E{r}+F{r})/2,"")'
    ws[f'N{r}']=f'=G{r}'
    ws[f'O{r}']=f'=IF(D{r}="Long",E{r},IF(D{r}="Short",F{r},""))'
    ws[f'P{r}']=f'=IF(AND(ISNUMBER(L{r}),ISNUMBER(M{r}),ISNUMBER(N{r}),L{r}<>M{r}),ABS(N{r}-L{r})/ABS(L{r}-M{r}),"")'
    ws[f'Q{r}']=f'=IF(AND(ISNUMBER(L{r}),ISNUMBER(M{r}),ISNUMBER(O{r}),L{r}<>M{r}),ABS(O{r}-L{r})/ABS(L{r}-M{r}),"")'
    for col in 'GNOEFLM': ws[f'{col}{r}'].number_format='0.000'
    for col in 'PQT': ws[f'{col}{r}'].number_format='0.00'
for col,f in [('C','"1H,4H"'),('D','"Long,Short"'),('H','"Low swept · close in,High swept · close in,Breakout,Unclear"'),('I','"Previous day H/L,Asian range H/L,HTF FVG,HTF order block,Other"'),('J','"TBS,TS,None"'),('K','"M#1,M#2"'),('S','"TP2,TP1 + BE,SL,BE,Skipped"')]:
    dv=DataValidation(type='list',formula1=f,allow_blank=True); ws.add_data_validation(dv); dv.add(f'{col}2:{col}201')
ws.conditional_formatting.add('T2:T201',CellIsRule(operator='greaterThan',formula=['0'],font=Font(color='00A070')))
ws.conditional_formatting.add('T2:T201',CellIsRule(operator='lessThan',formula=['0'],font=Font(color='E0404F')))
s2=wb.create_sheet('Summary'); s2['A1']='CRT practice journal — summary'; s2['A1'].font=Font(bold=True,size=14)
for i,(a,f) in enumerate([('Trades logged','=COUNTIF(Journal!S2:S201,"<>Skipped")-COUNTBLANK(Journal!S2:S201)'),('Reached TP1 or better','=COUNTIF(Journal!S2:S201,"TP2")+COUNTIF(Journal!S2:S201,"TP1 + BE")'),('Hit SL','=COUNTIF(Journal!S2:S201,"SL")'),('TP1 hit rate','=IFERROR(B4/B3,"")'),('Total R','=SUM(Journal!T2:T201)'),('Average R per trade','=IFERROR(B7/B3,"")'),('Skipped (gates failed)','=COUNTIF(Journal!S2:S201,"Skipped")')],start=3): s2[f'A{i}']=a; s2[f'B{i}']=f
s2['B6'].number_format='0.0%'; s2['B7'].number_format='0.00'; s2['B8'].number_format='0.00'; s2.column_dimensions['A'].width=28; s2.column_dimensions['B'].width=14
s2['A12']='How to use: one row per reviewed setup. Fill CRH, CRL, Side, Entry and Stop — EQ, TP1, TP2 and R calculate by themselves.'
s2['A13']='Record the real result in R (e.g. TP2 = R to TP1 × 0.5 + R to TP2 × 0.5; SL = -1). Judge the method on Average R, not win rate.'
s2['A15']='Not financial advice. Practice log only.'; s2['A15'].font=Font(italic=True,color='888888')
h=wb.create_sheet('Checklist')
for i,t in enumerate(['HTF range defined','Key level + bias align','Correct-side sweep, close back in','Displacement + MSS','Matching LTF model (TBS/TS)','M#1/M#2 plan + valid R (TP1 ≥ 1R, TP2 ≥ 2.5R)','Risk + session + news + spread'],start=1): h[f'A{i}']=i; h[f'B{i}']=t
h.column_dimensions['B'].width=52
wb.save(OUT+'/crt-practice-journal.xlsx'); print('assets ok', os.listdir(OUT))
