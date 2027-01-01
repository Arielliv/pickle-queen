// Integration test against a local Worker and D1 database only.
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');
const site = 'http://127.0.0.1:8143';
const endpoint = 'http://127.0.0.1:8789/scores';

async function post(data) {
  return fetch(endpoint,{method:'POST',headers:{origin:site,'content-type':'application/json'},
    body:JSON.stringify(data)});
}

(async()=>{
  const base = {name:'Pepper', served:18, lives:0, bonus:500};
  for(const bad of [{name:'<img>'},{name:'  '},{lives:1},{served:-1},{bonus:1801},{bonus:-1}]){
    assert.equal((await post({...base,...bad})).status,400);
  }
  const b=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try{
    const one=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const two=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
    for(const page of [one,two]) {
      page.setDefaultTimeout(4000);
      await page.route('**/events',r=>r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*'}}));
      await page.goto(site);
    }
    await one.evaluate(()=>{begin();served=18;lives=0;bonus=500;finishRound()});
    await one.fill('#nickname','  Pepper  ');
    await one.tap('#saveScore');
    await one.waitForSelector('#leaders .mine');
    assert.equal(await one.locator('.mine b').innerText(),'18,500');
    assert(await one.locator('#ending').isHidden());
    const lower=await (await post({...base,name:'PEPPER',bonus:200})).json();
    assert.equal(lower.improved,false);
    assert.equal(lower.best,18500);
    await two.tap('#home .standings');
    await two.waitForSelector('#leaders li');
    assert.equal(await two.locator('#leaders li').filter({hasText:'Pepper'}).count(),1);
    assert.equal(await two.locator('#leaders li').filter({hasText:'Pepper'}).locator('b').innerText(),'18,500');
    await two.tap('#backBoard');
    await two.evaluate(()=>{begin();served=2;lives=0;bonus=160;finishRound()});
    await two.fill('#nickname','מלפפון');
    await two.route('**/scores',route=>route.abort(),{times:1});
    await two.tap('#saveScore');
    await two.waitForSelector('#saveScore:has-text("ניסיון נוסף")');
    assert.equal(await two.inputValue('#nickname'),'מלפפון');
    await two.tap('#saveScore');
    await two.waitForSelector('#leaders .mine');
    assert.equal(await two.locator('.mine b').innerText(),'2,160');
    console.log('Passed shared scores, nickname matching, best score, validation, and retry');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
