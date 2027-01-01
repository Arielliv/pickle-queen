const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.env.GAME_URL || 'http://127.0.0.1:8143/';
async function play(browser, width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true, reducedMotion:width===320?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.setDefaultTimeout(4600);
  // Keep automated visits and scores out of production.
  await page.route('**/events',r=>r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*'}}));
  let posts=0;
  await page.route('**/scores',async route=>{
    if(route.request().method()==='POST')posts++;
    await route.fulfill({json:{scores:[{nickname:'פלפל',points:8123}],best:8123,improved:true},
      headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.goto(base);
  const tap=q=>page.locator(q).tap();
  const hidden=q=>page.locator(q).isHidden();
  const count=()=>page.locator('#count').textContent();
  const order=async n=>page.locator('.guest').nth(n).locator('.order img').evaluateAll(els=>els.map(el=>el.alt));
  const select=async name=>tap('.veg:has([alt="'+name+'"])');
  async function checkHebrew(){
    const labels=await page.evaluate(()=>[
      document.title,document.body.innerText.replace(document.querySelector('#ending').hidden?'':'OCD',''),
      ...Array.from(document.querySelectorAll('[aria-label],[alt]'),el=>el.getAttribute('aria-label')||el.getAttribute('alt'))
    ].join(' '));
    assert.doesNotMatch(labels,/[a-z]/i);
  }
  await checkHebrew();
  await tap('#help');
  await checkHebrew();
  await tap('#primary');
  await tap('#audio');
  assert(await page.locator('audio').evaluate(el=>el.paused));
  await tap('#audio');
  await tap('#pause');
  assert(!await hidden('#gameDialog'));
  await checkHebrew();
  await tap('#primary');
  assert(await hidden('#gameDialog'));
  assert(await hidden('#ending'));
  for(let i=0;i<10;i++){
    const n=i%2;
    if(i===1)await page.waitForTimeout(2950);
    await page.locator('.guest').nth(n).locator('.order').waitFor();
    const ingredients=await order(n);
    assert(ingredients.length>=1 && ingredients.length<=4);
    if(i===0){
      await tap('.veg:not(:has([alt="'+ingredients[0]+'"])) >> nth=0');
      assert.equal(await page.locator('#pickle .contents img').count(),0);
    }
    await select(ingredients[0]);
    await tap('#undoVeg');
    assert.equal(await page.locator('#pickle .contents img').count(),0);
    for(const ingredient of ingredients.reverse())await select(ingredient);
    await tap('#pickle');
    await page.waitForSelector('#pickle.ready');
    await checkHebrew();
    if(i===1){
      await page.locator('.guest').nth(1-n).tap();
      assert.equal(await count(), '1');
    }
    await page.locator('.guest').nth(n).tap();
    assert.equal(await count(),String(i+1));
    assert(await hidden('#ending'));
  }
  assert(await hidden('#results'));
  assert.equal(await page.locator('#hearts .lost').count(),0);
  const points=await page.locator('#points').textContent();
  await page.evaluate(()=>{for(let i=0;i<9 && mode==='playing';i++)update(35000)});
  await page.waitForSelector('#results:visible');
  assert.equal(await page.locator('#hearts .lost').count(),3);
  assert.equal(await page.locator('#score').textContent(),points);
  assert(await hidden('#ending'));
  assert.equal(await page.locator('#ordersScore').innerText(),'10');
  assert.match(await page.locator('#score').innerText(),/^10,[0-9]{3}$/);
  await checkHebrew();
  await page.fill('#nickname','   ');
  await tap('#saveScore');
  assert.equal(posts,0);
  if(process.env.GUEST_NICKNAME && width!==320){
    await page.fill('#nickname',process.env.GUEST_NICKNAME);
    await tap('#saveScore');
    await page.waitForSelector('#ending:visible');
    assert.equal(posts,0);
    assert.match(await page.locator('#ending').innerText(),/מותק/);
    assert.equal(await page.locator('#ending bdi[dir=ltr][lang=en]').textContent(),'OCD');
    assert.match(await page.locator('#ending').innerText(),/מסעדת OCD!/);
    await checkHebrew();
    await tap('.invitation button');
  }else{
    await page.fill('#nickname','פלפל');
    await tap('#saveScore');
    await page.waitForSelector('#leaders .mine');
    assert.equal(posts,1);
    assert(await hidden('#ending'));
    await tap('#backBoard');
    await tap('#results .homeBtn');
  }
  await tap('#home .standings');
  await page.waitForSelector('#leaders li');
  await tap('#closeBoard');
  await tap('#start');
  await select((await order(0))[0]);
  await tap('#pickle');
  await page.waitForSelector('#pickle.ready');
  await tap('.guest:visible');
  // Advance the game clock through 3 customer timeouts, preserving the actual update loop.
  await page.evaluate(()=>{for(let i=0;i<9 && mode==='playing';i++)update(35000)});
  assert(!await hidden('#results'));
  assert.equal(await page.locator('#ordersScore').innerText(),'1');
  assert.match(await page.locator('#score').innerText(),/^1,[01][0-9]{2}$/);
  await checkHebrew();
  assert(await hidden('#ending'));
  await tap('#replay');
  assert.equal(await count(),'0');
  assert.equal(await page.locator('#hearts .lost').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Passed',width,height);
}
(async()=>{
  const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try {await Promise.all([[390,844],[320,568],[844,390],[1366,768]].map(d=>play(browser,...d)))}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
