// Owner-only snapshot. The authenticated CLI reads D1 directly. Nothing goes in docs/.
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const local=process.argv.includes('--local');
const {root,ownerDir,snapshot}=require('./private.cjs');
const {readKey,decode}=require('./read-events.cjs');
ownerDir(root);
const key=readKey();
const dir=ownerDir(join(root,local?'local':'reports'));
const fields=['day','visits','visitors','new_visitors','playing_visits','players','new_players',
  'rounds','finished','orders','points','seconds','board_views','saves'];
const totals=new Map();
let after=0;
while (true) {
  const sql='SELECT id,payload FROM sealed_events WHERE id>'+after+' ORDER BY id LIMIT 2000';
  const json=execFileSync('npx',['--yes','wrangler@4.177.0','d1','execute','pickle-queen-rankings',
    local?'--local':'--remote','--command',sql,'--json'],{
    cwd:__dirname,encoding:'utf8',maxBuffer:4*1024*1024,
    env:{...process.env,WRANGLER_HIDE_BANNER:'true'},stdio:['ignore','pipe','inherit']
  });
  const events=JSON.parse(json)[0].results;
  for (const {id,payload} of events) {
    if (!Number.isSafeInteger(id) || id<=after) throw Error('Invalid event index');
    after=id;
    const event=decode(key,payload);
    if (!event) continue;
    const {day,delta}=event;
    if (!totals.has(day)) totals.set(day,Object.fromEntries(fields.map(f=>[f,f==='day'?day:0])));
    const row=totals.get(day);
    for (const [field,value] of Object.entries(delta)) row[field]+=value;
  }
  if (events.length<2000) break;
}
const rows=[...totals.values()].sort((a,b)=>b.day.localeCompare(a.day));
const timeZone='Asia/Jerusalem';
const today=new Intl.DateTimeFormat('sv-SE',{timeZone}).format(new Date());
const updated=new Date().toLocaleString('he-IL',{timeZone,dateStyle:'short',timeStyle:'short'});
const num=n=>n.toLocaleString('en-US');
const sum=k=>rows.reduce((n,row)=>n+row[k],0);
const rate=(a,b)=>sum(b)?Math.round(100*sum(a)/sum(b))+'%':'—';
const avg=k=>sum('finished')?num(Math.round(sum(k)/sum('finished'))):'—';
const dayLabel=d=>d.split('-').reverse().join('.');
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
snapshot(dir,'index.html',html);
snapshot(dir,'daily.csv',[fields.join(','),...rows.map(r=>fields.map(k=>r[k]).join(','))].join('\n')+'\n');
console.log('Pickle Queen · '+updated+' · Israel time'+(local?' (local test data)':''));
console.log(join(dir,'index.html'));
