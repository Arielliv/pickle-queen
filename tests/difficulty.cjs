const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.GAME_URL || 'http://127.0.0.1:8143/';
(async()=>{
  const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await page.route('**/events',route=>route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*'}}));
    await page.goto(base);
    await page.tap('#audio');
    const run=await page.evaluate(()=>{
      const verify=(ok,msg)=>{if(!ok)throw Error(msg)};
      for(let face=0;face<6;face++){
        let prev=Infinity;
        for(let n=0;n<=44;n++){
          const t=ticketFor(n,face,3);
          verify(t.duration<=prev && t.duration>=4000,'Patience out of range at '+n);
          verify(t.size===(n===0?1:n<4?2:n<8?3:4),'Order size at '+n);
          prev=t.duration;
        }
        verify(prev===4000,'Peak pace');
      }
      verify(ticketFor(8,0,4).size===3 && ticketFor(12,0,4).size===4,'Stagger large orders');
      const add=v=>document.querySelectorAll('.veg')[v].click();
      begin();
      let firstLarge,fastest=Infinity,slowest=0;
      // Play at a quick but consistent pace using the same taps and clock as a real round.
      for(let n=0;n<44;n++){
        while(!slots.some(active) && lives)update(50);
        const guest=slots.filter(active).sort((a,b)=>a.expires-b.expires)[0];
        verify(guest && lives===3,'Fast player lost a heart at '+n);
        const other=slots.find(s=>active(s) && s!==guest);
        const deadline=other?.expires;
        if(guest.order.length===4){
          firstLarge??=n;
          verify(new Set(guest.order).size===4,'Repeated ingredient');
          verify(guest.el.querySelectorAll('.order img').length===4,'Missing icons');
          verify(!other || !same(guest.order,other.order),'Duplicate order');
        }
        update(300);
        for(const v of guest.order){add(v);update(180)}
        if(guest.order.length===4){
          add([0,1,2,3,4,5].find(i=>!guest.order.includes(i)));
          verify(jar.length===4,'Jar accepted a fifth vegetable');
          $('#undoVeg').click();
          verify(jar.length===3,'Undo on large order');
          add(guest.order.at(-1));
        }
        $('#pickle').click();
        update(1150);
        guest.el.click();
        verify(served===n+1 && lives===3,'Delivery failed at '+n);
        verify(!other || deadline===other.expires,'Seated guest lost time');
        if(milestones.has(served))verify($('#tip').classList.contains('milestone'),'Missing milestone');
        fastest=Math.min(fastest,guest.arrival-time);
        slowest=Math.max(slowest,guest.arrival-time);
      }
      const delivered=served;
      for(let i=0;i<10 && mode==='playing';i++)update(15000);
      verify(mode==='results' && lives===0,'Third missed order must end play');
      $('#replay').click();
      verify(served===0 && lives===3 && slots[0].duration===26000 && slots[0].order.length===1,'Replay did not reset');
      // A smaller guest times out while a larger order includes all their ingredients.
      for(const state of ['fill','mix','ready']){
        begin();
        served=8;
        spawn(0);spawn(1);
        slots[0].order=[0,1,2,3];
        slots[1].order=[0,1,2];
        [0,1,2].forEach(add);
        if(state!=='fill')pickle();
        if(state==='ready')update(1100);
        verify(phase===state,'Wrong setup');
        slots[1].expires=time+10;
        update(20);
        verify(phase==='fill' && jar.length===(state==='fill'?3:0),'Expired jar in '+state);
        if(state!=='fill')[0,1,2].forEach(add);
        add(3);pickle();update(1100);serve(0);
        verify(served===9 && lives===2,'Surviving order is blocked');
      }
      return {delivered,firstLarge,fastest,slowest};
    });
    assert.equal(run.delivered,44);
    assert(run.firstLarge>=8 && run.firstLarge<=10);
    assert(run.fastest<run.slowest);
    console.log('Passed progressive difficulty, large orders, timeouts and reset',run);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
