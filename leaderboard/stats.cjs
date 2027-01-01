// Owner-only snapshot. The authenticated CLI reads D1 directly. Nothing goes in docs/.
const {execFileSync}=require('node:child_process');
const {mkdirSync,writeFileSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const local=process.argv.includes('--local');
const dir=join(__dirname,'..','reports',local?'local':'');
const sql='SELECT * FROM daily_stats ORDER BY day DESC';
const json=execFileSync('npx',['--yes','wrangler@4','d1','execute','pickle-queen-rankings',
  local?'--local':'--remote','--command',sql,'--json'],{
  cwd:__dirname,encoding:'utf8',maxBuffer:16*1024*1024,
  env:{...process.env,WRANGLER_HIDE_BANNER:'true'},stdio:['ignore','pipe','inherit']
});
const rows=JSON.parse(json)[0].results;
const timeZone='Asia/Jerusalem';
const today=new Intl.DateTimeFormat('sv-SE',{timeZone}).format(new Date());
const updated=new Date().toLocaleString('he-IL',{timeZone,dateStyle:'short',timeStyle:'short'});
const num=n=>n.toLocaleString('en-US');
const sum=k=>rows.reduce((n,row)=>n+row[k],0);
const rate=(a,b)=>sum(b)?Math.round(100*sum(a)/sum(b))+'%':'—';
const avg=k=>sum('finished')?num(Math.round(sum(k)/sum('finished'))):'—';
const dayLabel=d=>d.split('-').reverse().join('.');
const fields=['day','visits','visitors','new_visitors','playing_visits','players','new_players',
  'rounds','finished','orders','points','seconds','board_views','saves'];
const cards=[
  ['כניסות',num(sum('visits')),'דפדפנים שונים',num(sum('new_visitors'))],
  ['שחקנים',num(sum('new_players')),'כניסות שהובילו למשחק',rate('playing_visits','visits')],
  ['סיבובים',num(sum('rounds')),'סיבובים חוזרים',num(sum('rounds')-sum('playing_visits'))],
  ['סיבובים שהסתיימו',num(sum('finished')),'שיעור סיום',rate('finished','rounds')]
];
const avgStats=[['ניקוד ממוצע',avg('points')],['הזמנות לסיבוב',avg('orders')],['שניות לסיבוב',avg('seconds')],
  ['צפיות בטבלה',num(sum('board_views'))],['שמירות שיא',num(sum('saves'))]];
const days=Array.from({length:14},(_,i)=>{
  const date=new Date(today+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()-13+i);
  const day=date.toISOString().slice(0,10);
  return rows.find(row=>row.day===day)||{day,visitors:0,players:0};
});
const max=Math.max(1,...days.map(d=>Math.max(d.visitors,d.players)));
const blocks={
  stamp:updated,
  cards:cards.map(([label,n,detail,value])=>`<article><strong>${label}</strong><b>${n}</b><span>${detail} · <bdi>${value}</bdi></span></article>`).join(''),
  summary:avgStats.map(([label,n])=>`<div>${label}<b>${n}</b></div>`).join(''),
  chart:days.map(({day,visitors,players})=>`<div title="${dayLabel(day)} · ${visitors} מבקרים · ${players} שחקנים"><div class="bars"><i style="height:${visitors*100/max}%"></i><i style="height:${players*100/max}%"></i></div><small>${day.slice(-2)}/${day.slice(5,7)}</small></div>`).join(''),
  daily:rows.map(r=>`<tr><th>${dayLabel(r.day)}</th>${['visits','visitors','players','rounds','finished','orders','board_views','saves'].map(k=>'<td>'+num(r[k])+'</td>').join('')}</tr>`).join('')||
    '<tr><td colspan="9">עדיין אין נתונים. הכניסות הראשונות יופיעו בעדכון הבא.</td></tr>'
};
const html=readFileSync(join(__dirname,'report.html'),'utf8').replace(/{{(\w+)}}/g,(_,key)=>blocks[key]);
mkdirSync(dir,{recursive:true});
writeFileSync(join(dir,'index.html'),html);
writeFileSync(join(dir,'daily.csv'),[fields.join(','),...rows.map(r=>fields.map(k=>r[k]).join(','))].join('\n')+'\n');
console.log('Pickle Queen · '+updated+' · Israel time'+(local?' (local test data)':''));
console.table({visits:sum('visits'),browsers:sum('new_visitors'),players:sum('new_players'),
  rounds:sum('rounds'),finished:sum('finished'),playRate:rate('playing_visits','visits')});
console.log(join(dir,'index.html'));
