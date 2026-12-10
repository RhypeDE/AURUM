/* Real renderer regression: no translated text may move the header controls. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const browser=await chromium.launch({executablePath:process.env.AURUM_CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const context=await browser.newContext();
    await context.addInitScript(()=>{
      let data=JSON.stringify({app:'AURUM',version:3,bets:[],accent:'gold',language:'de'}),revision=0;
      window.aurumDesktop={load:async()=>({data,revision:String(revision),folder:'Test',file:'Test/journal.json'}),save:async next=>{await new Promise(r=>setTimeout(r,60));data=next;return {data,revision:String(++revision)};},setLanguage:async()=>true};
    });
    const html=fs.readFileSync(process.env.AURUM_TEST_HTML||path.join(__dirname,'ui.html'),'utf8');
    await context.route('**/*',route=>route.request().url()==='http://aurum-layout.test/'?route.fulfill({contentType:'text/html',body:html}):route.abort());
    const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(String(error)));
    const selectors=['.brand','.navigation','.navigation a:nth-child(1)','.navigation a:nth-child(2)','.navigation a:nth-child(3)','.language-switch','#language-de','#language-en','.top-actions > [data-action="settings"]','#save-badge'];
    const snapshot=()=>page.evaluate(selectors=>Object.fromEntries(selectors.map(selector=>{const el=document.querySelector(selector),r=el.getBoundingClientRect();return [selector,{x:r.x,y:r.y,width:r.width,height:r.height,display:getComputedStyle(el).display}];})),selectors);
    function same(before,after,context){for(const selector of selectors)for(const property of ['x','y','width','height'])assert.ok(Math.abs(before[selector][property]-after[selector][property])<.15,`${context}: ${selector} ${property}: ${before[selector][property]} → ${after[selector][property]}`);}
    for(const width of [1380,1180,1150,1000,800,760]){
      await page.setViewportSize({width,height:930});await page.goto('http://aurum-layout.test/');
      await page.waitForFunction(()=>document.querySelector('#global-stats').children.length===5&&!document.body.classList.contains('is-saving'));
      const before=await snapshot();
      for(const language of ['en','de','en','de']){
        await page.locator('#language-'+language).click();
        await page.waitForFunction(language=>document.documentElement.lang===language&&!document.body.classList.contains('is-saving'),language);
        same(before,await snapshot(),`${width}px ${language}`);
      }
      // Saving/demo/error messages must also fit the same reserved status slot.
      for(const text of ['Wird gespeichert …','Saving …','Demo · nicht gespeichert','Speicherung prüfen']){
        await page.locator('#save-badge').evaluate((node,text)=>{node.textContent=text;},text);
        same(before,await snapshot(),`${width}px status ${text}`);
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,`Header overflow at ${width}px`);
      const visible=await snapshot();assert.notEqual(visible['#save-badge'].display,'none',`Status hidden at ${width}px`);
    }
    assert.deepEqual(errors,[]);await context.close();
    console.log('PASS: real Chromium header positions and sizes stay fixed across DE/EN cycles and save/demo/error states at 1380/1180/1150/1000/800/760px; no horizontal overflow.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exit(1);});
