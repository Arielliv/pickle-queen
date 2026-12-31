'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const goal = 8;
const vegetables = ['מלפפון','גזר','בצל סגול','כרובית','פלפל חריף','סלק'];
const patrons = all('.guest');
const dialog = $('dialog');
const music = $('#music');
const pick = list => list[Math.floor(Math.random() * list.length)];
const food = i => '<img src="assets/food'+i+'.webp" alt="'+vegetables[i]+'">';
const same = (a,b) => [...a].sort().join() === [...b].sort().join();
let mode = 'home', served, lives, jar, slots, phase, mixing, notice, until, time, last, attempts=0;
let muted = false, context;
music.volume = .4;

function syncAudio(){
  if (muted || document.hidden || !['playing','won'].includes(mode)) music.pause();
  else music.play().catch(()=>{});
  $('#audio use').setAttribute('href',muted?'#sound-off':'#sound-on');
  $('#audio').setAttribute('aria-label',muted?'הפעלת צלילים':'השתקת צלילים');
}

// Short UI sounds. The soundtrack is a separate local recording.
function pop(from=480,to=850,delay=0,length=.1){
  if (muted || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume().catch(()=>{});
  const osc=context.createOscillator(), amp=context.createGain(), t=context.currentTime+delay;
  osc.frequency.setValueAtTime(from,t);
  osc.frequency.exponentialRampToValueAtTime(to,t+length);
  amp.gain.setValueAtTime(.001,t);
  amp.gain.exponentialRampToValueAtTime(.13,t+.009);
  amp.gain.exponentialRampToValueAtTime(.001,t+length);
  osc.connect(amp).connect(context.destination);
  osc.start(t);
  osc.stop(t+length);
}

function screen(next){
  mode=next;
  $('#home').hidden=mode!=='home';
  $('#bar').hidden=!['playing','paused','lost'].includes(mode);
  $('#ending').hidden=mode!=='won';
  syncAudio();
}

function modal(kind){
  const help=kind==='help', lost=kind==='lost';
  if (!help) screen(kind);
  $('#heading').textContent=help?'איך משחקים?':lost?'נגמרו הלבבות':'הפסקה קטנה';
  $('#rules').hidden=!help;
  $('#message').hidden=help;
  $('#message').textContent='הגשת '+served+' מתוך '+goal+' הזמנות.'+(lost?' בסיבוב הבא יהיה לך יותר זמן.':'');
  $('#primary').textContent=help?'למשחק':lost?'ננסה שוב':'להמשיך';
  $('#exit').hidden=help;
  $('#close').hidden=lost;
  dialog.showModal();
  dialog.scrollTop=0;
}

function resume(){
  dialog.close();
  if(mode==='paused'){
    last=performance.now();
    screen('playing');
  }
}

function begin(){
  dialog.close();
  served=0;
  lives=3;
  time=until=mixing=0;
  phase='fill';
  jar=[];
  slots=[null,null];
  patrons.forEach(el=>{el.hidden=true;el.replaceChildren()});
  screen('playing');
  spawn(0);
  updateHUD();
  renderJar();
  last=performance.now();
  pop();
}

function updateHUD(){
  $('#count').textContent=served+' / '+goal;
  $('#hearts').innerHTML=[0,1,2].map(n=>'<svg class="'+(n<lives?'':'lost')+'"><use href="#heart"/></svg>').join('');
  $('#hearts').setAttribute('aria-label','נותרו '+lives+' לבבות');
}

function spawn(index){
  const other=slots[1-index];
  const previous=slots[index]?.face;
  const face=pick([0,1,2,3,4,5].filter(i=>i!==other?.face && i!==previous));
  const size=served===0?1:served<4?2:3;
  const pool=[0,1,2,3,4,5];
  const order=[];
  while(order.length<size){
    const veg=pick(pool);
    order.push(veg);
    pool.splice(pool.indexOf(veg),1);
  }
  if(other?.order && same(order,other.order)) order[0]=pool[0];
  const duration=(served<3?19000:served<6?16000:13000)+Math.min(attempts,4)*5000;
  const el=patrons[index];
  el.className='guest';
  el.hidden=false;
  el.setAttribute('aria-label','הגשה לסועד שהזמין '+order.map(i=>vegetables[i]).join(', '));
  el.innerHTML='<span class="bubble"><span class="order">'+order.map(food).join('')+
    '</span><span class="timer"><i></i></span></span><img class="patron" src="assets/cast'+face+'.webp" alt="">';
  slots[index]={order,face,duration,expires:served?time+duration:Infinity,bar:el.querySelector('.timer i')};
  showTip();
}

function active(s){ return s && !s.departing }
function matching(){ return slots.findIndex(s=>active(s) && same(s.order,jar)) }

function showTip(){
  const suggested=slots[0]?.order?.[0];
  const hint = served===goal?'כל הכבוד, מלכת החמוצים!':
    time<until ? notice :
    !slots.some(active)?'כל הכבוד!':
    phase==='mix'?'כובשים…':
    phase==='ready'?'לחצי על הסועד כדי להגיש':
    matching()>=0?'לחצי על הצנצנת כדי לכבוש':
    !served?'לחצי על '+vegetables[suggested]:
    jar.length===3?'הצנצנת מלאה. לחצי על ביטול':
    jar.length && !slots.some(s=>active(s) && jar.every(i=>s.order.includes(i)))?'הירקות לא מתאימים. לחצי על ביטול':
    jar.length?'הוסיפי את הירק הבא':'בחרי ירקות לפי ההזמנה';
  $('#tip').textContent=hint;
  all('.veg').forEach((el,i)=>el.classList.toggle('guide',served===0 && !jar.length && suggested===i));
  $('#pickle').classList.toggle('guide',!served && phase==='fill' && matching()>=0);
  patrons.forEach((el,i)=>el.classList.toggle('correct',phase==='ready' && matching()===i));
}

function renderJar(){
  $('.contents').innerHTML=jar.map(food).join('');
  $('#pickle').className=phase==='mix'?'mixing':phase;
  $('#pickle').disabled=phase==='mix';
  $('.action').textContent=phase==='mix'?'כובשים…':phase==='ready'?'מוכן!':'לכבוש!';
  $('#undoVeg').disabled=!jar.length || phase==='mix';
  all('.veg').forEach(el=>el.disabled=phase!=='fill');
  showTip();
}

function warn(text,el){
  notice=text;
  until=time+1550;
  showTip();
  pop(190,95);
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
    el.animate([{translate:'-5px'},{translate:'5px'},{translate:'0'}],{duration:115,iterations:2});
}

function addVeg(i,el){
  if(mode!=='playing' || phase!=='fill' || !slots.some(active)) return;
  if(jar.includes(i)) return warn('הירק הזה כבר בצנצנת',el);
  if(jar.length===3) return warn('הצנצנת מלאה. לחצי על ביטול',el);
  if(!served && slots[0].order[0]!==i) return warn('נסי שוב, צריך '+vegetables[slots[0].order[0]],el);
  jar.push(i);
  until=0;
  pop(310+jar.length*70,890);
  renderJar();
}

function pickle(){
  if(mode!=='playing' || phase==='mix') return;
  if(phase==='ready') return warn('לחצי על הסועד המתאים',$('#pickle'));
  if(!jar.length) return warn('קודם בחרי ירקות',$('#pickle'));
  if(matching()<0) return warn('הירקות לא תואמים להזמנה',$('#pickle'));
  phase='mix';
  mixing=time+480;
  until=0;
  pop(380,105,.02,.18);
  pop(520,210,.2,.13);
  renderJar();
}

function leave(index,success){
  const s=slots[index], el=patrons[index];
  s.departing=time+850;
  el.className='guest depart';
  el.querySelector('.bubble').textContent=success?pick(['טעים!','תודה!','איזה קראנץ׳!','מושלם!','אלופה!']):'חיכיתי יותר מדי…';
  if(success){
    served++;
    jar=[];
    phase='fill';
    until=0;
    pop(570,820);
    pop(880,1420,.11,.18);
    if(served===1) slots[1]={departing:time+2800};
  }else{
    lives--;
    if(!slots.some(a=>active(a) && jar.every(i=>a.order.includes(i)))){
      phase='fill';
      jar=[];
    }
    warn('הזמן נגמר, איבדת לב', $('#hearts'));
  }
  updateHUD();
  renderJar();
  if(!lives){
    attempts++;
    modal('lost');
  }else if(served===goal){
    mode='finishing';
    setTimeout(win,850);
  }
}

function serve(index){
  if(mode!=='playing' || !active(slots[index])) return;
  if(phase!=='ready') return warn(phase==='mix'?'עוד רגע…':jar.length?'קודם כבשי את הירקות':'קודם בחרי ירקות',patrons[index]);
  if(matching()!==index) return warn('הצנצנת שייכת לסועד השני',patrons[index]);
  deliver(patrons[index]);
  leave(index,true);
}

function deliver(guest){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const jarEl=$('.jar');
  const from=jarEl.getBoundingClientRect();
  const to=guest.querySelector('.patron').getBoundingClientRect();
  const dx=to.left+to.width/2-from.left-from.width/2;
  const dy=to.top+to.height*.68-from.top-from.height/2;
  const copy=jarEl.cloneNode(true);
  const holder=document.createElement('div');
  holder.className='ready';
  holder.setAttribute('aria-hidden','true');
  holder.append(copy);
  document.body.append(holder);
  copy.classList.add('flying');
  Object.assign(copy.style,{top:from.top+'px',left:from.left+'px',width:from.width+'px',height:from.height+'px'});
  const flight=copy.animate([
    {transform:'none'},
    {transform:'translate('+dx*.55+'px,'+dy*.9+'px) scale(.8) rotate(12deg)'},
    {transform:'translate('+dx+'px,'+dy+'px) scale(.38)',opacity:0}
  ],{duration:430,easing:'ease-out'});
  flight.onfinish=()=>holder.remove();
}

function win(){
  attempts=0;
  screen('won');
  $('#confetti').innerHTML=Array.from({length:105},()=>'<i style="left:'+Math.random()*100+'%;background:'+pick(['#f74558','#ffd942','#0bf5cb','#a0f833','#fb75f8'])+';animation-delay:'+Math.random()*3+'s;animation-duration:'+(2.7+Math.random()*2)+'s"></i>').join('');
  pop(580,1400,0,.28);
  pop(1100,1850,.24,.32);
}

function frame(now){
  if(mode==='playing'){
    time+=Math.max(0,now-last);
    if(until && time>=until){ until=0;showTip() }
    if(phase==='mix' && time>=mixing){phase='ready';pop(700,1100);renderJar()}
    for(let i=0;i<slots.length && mode==='playing';i++){
      const s=slots[i];
      if(!s)continue;
      if(s.departing){
        if(time>=s.departing)spawn(i);
      } else if(time>=s.expires)leave(i,false);
      else if(isFinite(s.expires)){
        const left=(s.expires-time)/s.duration;
        s.bar.style.transform='scaleX('+left+')';
        patrons[i].classList.toggle('rush',left<.25);
      }
    }
  }
  last=now;
  requestAnimationFrame(frame);
}

vegetables.forEach((name,i)=>{
  const el=document.createElement('button');
  el.className='veg';
  el.innerHTML=food(i);
  el.onclick=()=>addVeg(i,el);
  all('.rack')[Math.floor(i/3)].append(el);
});
patrons.forEach((el,i)=>el.onclick=()=>serve(i));
$('#pickle').onclick=pickle;
$('#undoVeg').onclick=()=>{
  if(mode!=='playing' || phase==='mix')return;
  phase='fill';
  jar.pop();
  until=0;
  pop(420,210);
  renderJar();
};
$('#start').onclick=begin;
$('#pause').onclick=()=>{if(mode==='playing')modal('paused')};
$('#help').onclick=()=>{pop();modal('help')};
$('#primary').onclick=()=>mode==='paused'?resume():begin();
$('#close').onclick=resume;
dialog.oncancel=e=>{e.preventDefault();if(mode!=='lost')resume()};
all('.homeBtn').forEach(el=>el.onclick=()=>{dialog.close();screen('home')});
$('#audio').onclick=()=>{muted=!muted;syncAudio();pop()};
if(document.fullscreenEnabled){
  const fs=$('#fullscreen');
  fs.hidden=false;
  fs.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen()}
    catch{fs.hidden=true}
  };
  document.onfullscreenchange=()=>{
    $('#fullscreen use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand');
    fs.setAttribute('aria-label',document.fullscreenElement?'יציאה ממסך מלא':'מסך מלא');
  };
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && mode==='playing')modal('paused');
  syncAudio();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && mode==='playing'){e.preventDefault();modal('paused')}
});
for(let i=0;i<6;i++)new Image().src='assets/cast'+i+'.webp';
new Image().src='assets/kitchen.webp';
requestAnimationFrame(frame);
