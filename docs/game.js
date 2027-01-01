'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const vegetables = ['מלפפון','גזר','בצל סגול','כרובית','פלפל חריף','סלק'];
const patrons = all('.guest');
const dialog = $('#gameDialog');
const music = $('#music');
const pick = list => list[Math.floor(Math.random() * list.length)];
const food = i => '<img src="assets/food'+i+'.webp" alt="'+vegetables[i]+'">';
const same = (a,b) => [...a].sort().join() === [...b].sort().join();
let mode = 'home', served, lives, jar, slots, phase, mixing, notice, until, time, last;
let muted = false, context, finishAt, bonus;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mixMs = 1050;
const biteMs = 420;
const milestones = new Map([
  [4,'עולים לשלושה ירקות!'],
  [8,'גם הזמנות של ארבעה ירקות!'],
  [12,'ארבעה ירקות לכל סועד!'],
  [16,'הבר מתמלא מהר יותר!'],
  [24,'שעת העומס!'],
  [32,'הגעת לקצב שיא!']
]);
const bubbles = $('.fizz');
for(let i=0;i<14;i++){
  const dot=document.createElement('i');
  dot.style.cssText='left:'+((i*37)%92)+'%;width:'+(5+i%4*2)+'%;animation-delay:'+(i%7)*.065+'s';
  bubbles.append(dot);
}
music.volume = .4;

function syncAudio(){
  if (muted || document.hidden || !['playing','won','results'].includes(mode)) music.pause();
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
  $('#bar').classList.toggle('paused',mode==='paused');
  for(const el of document.querySelectorAll('.flying,#cook')){
    for(const effect of el.getAnimations()){
      if('animationName' in effect)continue;
      if(mode==='paused')effect.pause();
      else if(effect.playState==='paused')effect.play();
    }
  }
  $('#home').hidden=mode!=='home';
  $('#bar').hidden=!['playing','paused'].includes(mode);
  $('#results').hidden=mode!=='results';
  $('#ending').hidden=mode!=='won';
  $('#confetti').replaceChildren();
  syncAudio();
}

function modal(kind){
  const help=kind==='help';
  if (!help) screen(kind);
  $('#heading').textContent=help?'איך משחקים?':'הפסקה קטנה';
  $('#rules').hidden=!help;
  $('#message').hidden=help;
  $('#message').textContent='הזמנות שהוגשו: '+served+' · ניקוד: '+$('#points').textContent;
  $('#primary').textContent=help?'למשחק':'להמשיך';
  $('#exit').hidden=help;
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
  document.querySelectorAll('.flight').forEach(el=>el.remove());
  served=0;
  bonus=0;
  finishAt=0;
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
  $('#bar').dispatchEvent(new Event('roundstart'));
}

function updateHUD(){
  $('#count').textContent=served;
  $('#points').textContent=(served*1000+bonus).toLocaleString('en-US');
  $('#hearts').innerHTML=[0,1,2].map(n=>'<svg class="'+(n<lives?'':'lost')+'"><use href="#heart"/></svg>').join('');
  $('#hearts').setAttribute('aria-label',['לא נשארו לבבות','נשאר לב אחד','נשארו שני לבבות','נשארו שלושה לבבות'][lives]);
}

// Decide size and patience once, when a new guest takes a seat.
function ticketFor(count,face,otherSize){
  if(count===0)return {size:1,duration:26000};
  const patience=[1,0,2,-1,0,1][face];
  if(count<4)return {size:2,duration:((count<3?15:13)+patience)*1000};

  // Introduce the larger jar one seat at a time, then speed up both seats.
  const size=count>=12 || (count>=8 && otherSize!==4) ? 4 : 3;
  const base=count<8 ? 12000-(count-4)*750 : 9000-(count-8)*250;
  return {size,duration:Math.max(4000,base+patience*500)};
}

function spawn(index){
  const other=slots[1-index];
  const previous=slots[index]?.face;
  const face=pick([0,1,2,3,4,5].filter(i=>i!==other?.face && i!==previous));
  const {size,duration}=ticketFor(served,face,other?.order?.length);
  const pool=[0,1,2,3,4,5];
  const order=[];
  while(order.length<size){
    const veg=pick(pool);
    order.push(veg);
    pool.splice(pool.indexOf(veg),1);
  }
  if(other?.order && same(order,other.order)) order[0]=pool[0];
  const el=patrons[index];
  el.className='guest';
  el.disabled=false;
  el.hidden=false;
  const orderLabel='הגשת ההזמנה של '+order.map(i=>vegetables[i]).join(', ');
  el.innerHTML='<span class="ticket'+(size===4?' largeOrder':'')+'"><span class="bubble"><span class="order">'+order.map(food).join('')+
    '</span></span><span class="watch"><span class="timer"><i></i></span><b></b></span></span>'+
    '<span class="diner"><img class="patron" src="assets/cast'+face+'.webp" alt=""><span class="effects" aria-hidden="true"></span></span>';
  const s=slots[index]={order,face,duration,expires:time+duration,state:'hungry',el,orderLabel,
    bar:el.querySelector('.timer i'),clock:el.querySelector('.watch b'),image:el.querySelector('.patron')};
  patience(s);
  showTip();
}

function active(s){ return s?.state==='hungry' }
function expression(s,mood,portrait){
  if(s.el.dataset.mood===mood && s.portrait===portrait)return;
  s.el.dataset.mood=mood;
  s.portrait=portrait;
  s.image.src='assets/'+portrait+s.face+'.webp';
}

function patience(s){
  const left=s.expires-time;
  const seconds=Math.ceil(left/1000);
  if(s.seconds!==seconds){
    s.seconds=seconds;
    s.clock.textContent=seconds;
    const remaining=seconds===1?'נותרה שנייה אחת':seconds===2?'נותרו שתי שניות':'נותרו '+seconds+' שניות';
    s.el.setAttribute('aria-label',s.orderLabel+'. '+remaining);
  }
  const segments=Math.ceil(8*left/s.duration);
  if(segments!==s.segments){
    s.segments=segments;
    s.bar.style.transform='scaleY('+segments/8+')';
  }
  if(left<=s.duration*.3){
    if(s.portrait!=='angry')pop(200,110,0,.2);
    expression(s,'angry','angry');
  }else if(left<=s.duration*.6)expression(s,'impatient','waiting');
  else expression(s,'calm','cast');
}

function matching(){ return slots.findIndex(s=>active(s) && same(s.order,jar)) }
function jarFull(){ return jar.length >= (slots.some(s=>active(s) && s.order.length===4)?4:3) }

function showTip(){
  const suggested=slots[0]?.order?.[0];
  const hint = !lives?'נגמרו הלבבות':
    time<until ? notice :
    !slots.some(active)?(slots.some(s=>s?.state==='meal')?'בתיאבון!':'עוד רגע מגיעים סועדים…'):
    phase==='mix'?'כובשים…':
    phase==='ready'?'לחצי על הסועד כדי להגיש':
    matching()>=0?'לחצי על הצנצנת כדי לכבוש':
    !served?'לחצי על '+vegetables[suggested]:
    jarFull()?'הצנצנת מלאה. לחצי על ביטול':
    jar.length && !slots.some(s=>active(s) && jar.every(i=>s.order.includes(i)))?'הירקות לא מתאימים. לחצי על ביטול':
    jar.length?'הוסיפי את הירק הבא':'בחרי ירקות לפי ההזמנה';
  $('#tip').textContent=hint;
  $('#tip').classList.toggle('milestone',hint===milestones.get(served));
  all('.veg').forEach((el,i)=>el.classList.toggle('guide',active(slots[0]) && served===0 && !jar.length && suggested===i));
  $('#pickle').classList.toggle('guide',!served && phase==='fill' && matching()>=0);
  patrons.forEach((el,i)=>el.classList.toggle('correct',phase==='ready' && matching()===i));
}

function renderJar(){
  const contents=$('#pickle .contents');
  if(contents.dataset.items!==jar.join()){
    contents.dataset.items=jar.join();
    contents.innerHTML=jar.map(food).join('');
  }
  $('#cook').classList.toggle('working',phase==='mix');
  $('#pickle').className=phase==='mix'?'mixing':phase;
  $('#pickle').disabled=phase==='mix';
  $('#pickle').setAttribute('aria-label',phase==='mix'?'הירקות בכבישה':phase==='ready'?'הצנצנת מוכנה להגשה':'לכבוש את הירקות');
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
  if(mode!=='playing' || finishAt || phase!=='fill' || !slots.some(active)) return;
  if(jar.includes(i)) return warn('הירק הזה כבר בצנצנת',el);
  if(jarFull()) return warn('הצנצנת מלאה. לחצי על ביטול',el);
  if(!served && slots[0].order[0]!==i) return warn('נסי שוב, צריך '+vegetables[slots[0].order[0]],el);
  toss(el.querySelector('img'));
  jar.push(i);
  until=0;
  pop(310+jar.length*70,890);
  renderJar();
}

function pickle(){
  if(mode!=='playing' || finishAt || phase==='mix') return;
  if(phase==='ready') return warn('לחצי על הסועד המתאים',$('#pickle'));
  if(!jar.length) return warn('קודם בחרי ירקות',$('#pickle'));
  if(matching()<0) return warn('הירקות לא תואמים להזמנה',$('#pickle'));
  phase='mix';
  mixing=time+mixMs;
  until=0;
  pop(380,105,.02,.18);
  pop(520,210,.2,.13);
  renderJar();
}

function toss(img){
  if(reduced.matches)return;
  const from=img.getBoundingClientRect(),to=$('#pickle .jar').getBoundingClientRect();
  const dx=to.x+to.width/2-from.x-from.width/2,dy=to.y+to.height*.48-from.y-from.height/2;
  const piece=img.cloneNode();
  piece.className='flying flight';
  piece.alt='';
  Object.assign(piece.style,{left:from.x+'px',top:from.y+'px',width:from.width+'px'});
  document.body.append(piece);
  const spin=dx<0?-1:1;
  $('#cook').animate([{rotate:'0deg'},{rotate:(-spin*5)+'deg'},{rotate:'0deg'}],{duration:310});
  const motion=piece.animate([
    {transform:'scale(1)'},
    {transform:'translate('+dx*.75+'px,'+(Math.min(dy,0)-to.height*.62)+'px) rotate('+spin*100+'deg) scale(.82)',offset:.55},
    {transform:'translate('+dx+'px,'+dy+'px) rotate('+spin*210+'deg) scale(.45)'}
  ],{duration:330,easing:'ease-in-out'});
  motion.onfinish=()=>piece.remove();
}

function react(s,mood,portrait,words){
  expression(s,mood,portrait);
  s.el.querySelector('.ticket').classList.remove('largeOrder');
  s.el.querySelector('.ticket').innerHTML='<span class="bubble reply">'+words+'</span>';
  s.el.setAttribute('aria-label',words);
}

function settle(index,success){
  const s=slots[index];
  s.el.disabled=true;
  s.el.classList.remove('correct');
  if(success){
    served++;
    const waited=time-(s.expires-s.duration);
    bonus+=Math.max(0,100-Math.floor(waited/200));
    s.state='meal';
    s.bite=time+biteMs;
    // Keep the bite, smile and walk-out visible as tables turn over faster.
    const rush=Math.min(16,Math.max(0,served-8));
    s.full=s.bite+760+Math.min(3,s.order.length)*110-rush*40;
    s.exit=s.full+820-rush*15;
    react(s,'bite','cast','איזה ריח!');
    const snack=document.createElement('span');
    snack.className='snack';
    snack.innerHTML=food(s.order[0]);
    s.el.querySelector('.diner').append(snack);
    jar=[];
    phase='fill';
    until=0;
    if(milestones.has(served)){
      notice=milestones.get(served);
      until=time+1500;
      pop(1150,1580,.25,.2);
    }
    pop(570,820);
    pop(880,1420,.11,.18);
    if(served===1)slots[1]={state:'next',arrival:time+650};
  }else{
    lives--;
    s.state='upset';
    s.exit=time+1050;
    react(s,'furious','angry',pick(['נו באמת!','אין לי זמן!','כמה זמן?!','זהו, הלכתי!']));
    // A sealed three-item jar cannot go to a four-item guest, even if all
    // three vegetables also appear in that order. Keep useful loose picks.
    const usable=phase==='fill'
      ? slots.some(a=>active(a) && jar.every(i=>a.order.includes(i)))
      : matching()>=0;
    if(!usable){
      phase='fill';
      jar=[];
    }
    warn('הזמן נגמר, איבדת לב', $('#hearts'));
  }
  s.arrival=s.exit+610;
  updateHUD();
  renderJar();
  // Let the final guest finish reacting before showing the result.
  if(!lives)finishAt=s.arrival;
}

function reaction(s){
  if(s.state==='meal'){
    if(time>=s.full && s.el.dataset.mood!=='happy'){
      react(s,'happy','cast',pick(['תודה!','איזה טעם!','מושלם!','טעים בטירוף!','אלופה!']));
      s.el.querySelector('.effects').innerHTML='<svg><use href="#heart"/></svg>'.repeat(3);
      pop(820,1420);
    }else if(time>=s.bite && time<s.full && s.el.dataset.mood==='bite'){
      s.el.querySelector('.snack').remove();
      react(s,'chewing','chewing','מממ…');
      pop(230,68,0,.07);
      pop(300,85,.12,.08);
    }
  }
  if(time>=s.exit)s.el.classList.add('depart');
}

function serve(index){
  if(mode!=='playing' || finishAt || !active(slots[index])) return;
  if(phase!=='ready') return warn(phase==='mix'?'עוד רגע…':jar.length?'קודם כבשי את הירקות':'קודם בחרי ירקות',patrons[index]);
  if(matching()!==index) return warn('הצנצנת שייכת לסועד השני',patrons[index]);
  deliver(patrons[index]);
  settle(index,true);
}

function deliver(guest){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const jarEl=$('#pickle .jar');
  $('#cook').animate([{rotate:'0deg'},{rotate:guest===patrons[0]?'8deg':'-8deg'},{rotate:'0deg'}],{duration:470});
  const from=jarEl.getBoundingClientRect();
  const to=guest.querySelector('.patron').getBoundingClientRect();
  const dx=to.left+to.width/2-from.left-from.width/2;
  const dy=to.top+to.height*.68-from.top-from.height/2;
  const copy=jarEl.cloneNode(true);
  const holder=document.createElement('div');
  holder.className='ready flight';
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

function celebrate(){
  $('#confetti').innerHTML=Array.from({length:105},()=>'<i style="left:'+Math.random()*100+'%;background:'+pick(['#f74558','#ffd942','#0bf5cb','#a0f833','#fb75f8'])+';animation-delay:'+Math.random()*3+'s;animation-duration:'+(2.7+Math.random()*2)+'s"></i>').join('');
  pop(580,1400,0,.28);
  pop(1100,1850,.24,.32);
}

function finishRound(){
  screen('results');
  $('#results').dispatchEvent(new CustomEvent('roundend',{detail:{served,lives,bonus,seconds:Math.floor(time/1000)}}));
  if(served>0)celebrate();
}

function update(delta){
  time+=delta;
  if(until && time>=until){until=0;showTip()}
  if(phase==='mix' && time>=mixing){phase='ready';pop(700,1100);renderJar()}
  for(let i=0;i<slots.length;i++){
    const s=slots[i];
    if(!s)continue;
    if(active(s)){
      if(finishAt)continue;
      if(time>=s.expires)settle(i,false);
      else patience(s);
    }else if(time>=s.arrival){
      if(!finishAt)spawn(i);
      else if(s.el)s.el.hidden=true;
    }else if(s.state!=='next')reaction(s);
  }
  if(finishAt && time>=finishAt)finishRound();
}

function frame(now){
  if(mode==='playing')update(Math.max(0,now-last));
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
  if(mode!=='playing' || finishAt || phase==='mix')return;
  phase='fill';
  jar.pop();
  until=0;
  pop(420,210);
  renderJar();
};
$('#start').onclick=begin;
$('#replay').onclick=begin;
$('#pause').onclick=()=>{if(mode==='playing')modal('paused')};
$('#help').onclick=()=>{pop();modal('help')};
$('#primary').onclick=()=>mode==='paused'?resume():begin();
$('#close').onclick=resume;
dialog.oncancel=e=>{e.preventDefault();resume()};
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
for(const kind of ['cast','waiting','angry','chewing']){
  for(let i=0;i<6;i++)new Image().src='assets/'+kind+i+'.webp';
}
new Image().src='assets/kitchen.webp';
requestAnimationFrame(frame);
