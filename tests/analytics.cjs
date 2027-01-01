const {chromium,webkit} = require('playwright');
const assert = require('node:assert/strict');
const site = 'http://127.0.0.1:8143';
const endpoint = 'http://127.0.0.1:8789/events';

(async()=>{
  const post=(data,origin=site)=>fetch(endpoint,{method:'POST',headers:{origin},body:JSON.stringify(data)});
  assert.equal((await fetch(endpoint)).status,405);
  assert.equal((await post({event:'unknown'})).status,400);
  assert.equal((await post({event:'start',frequency:'bad',replay:true})).status,400);
  assert.equal((await post({event:'finish',served:20,bonus:11,seconds:1})).status,400);
  assert.equal((await post({event:'board'},'https://example.org')).status,403);
  const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const sent=[], responses=[];
    page.on('request',request=>{if(request.url()===endpoint && request.method()==='POST')sent.push(request.postDataJSON())});
    page.on('response',response=>{if(response.url()===endpoint)responses.push(response.status())});
    page.setDefaultTimeout(5000);
    await page.goto(site);
    await page.tap('#home .standings');
    await page.tap('#closeBoard');
    await page.tap('#help');
    await page.tap('#primary');
    await page.tap('#pause');
    await page.tap('#primary');
    await page.evaluate(()=>{
      for(let i=0; i<9 && mode==='playing'; i++)update(30000);
    });
    await page.fill('#nickname','בדיקה');
    await page.tap('#saveScore');
    await page.waitForSelector('#leaders .mine');
    await page.tap('#backBoard');
    const replayed=page.waitForResponse(response=>response.url()===endpoint && response.request().postDataJSON().replay===true);
    await page.tap('#replay');
    await replayed;
    await page.reload();
    await page.tap('#start');
    await page.tap('#pause');
    for(let i=0;i<40 && responses.length<8;i++)await page.waitForTimeout(100);
    assert.deepEqual(responses,Array(8).fill(204));
    assert.deepEqual(sent.map(d=>d.event),['visit','board','start','finish','save','start','visit','start']);
    assert.deepEqual(sent.filter(d=>d.event==='start').map(d=>[d.frequency,d.replay]),
      [['new',false],['repeat',true],['repeat',false]]);
    assert.deepEqual(sent.filter(d=>d.event==='visit').map(d=>d.frequency),['new','repeat']);
    assert.equal(sent[3].served,0);
    assert.doesNotMatch(JSON.stringify(sent),/בדיקה|nickname|player|cookie/i);
    // Analytics outages and blocked local storage must not prevent a round.
    await page.route('**/events',r=>r.abort());
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}}));
    await page.goto(site);
    await page.tap('#start');
    await page.evaluate(()=>{for(let i=0;i<9 && mode==='playing';i++)update(30000)});
    assert(await page.isVisible('#results'));
    console.log('Passed analytics, replay, refresh, pause, form privacy, validation and offline fallback');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
