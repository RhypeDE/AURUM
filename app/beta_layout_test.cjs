/* Real Chromium layout/interaction tests. Native WebView2 remains a Windows gate. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'ui.html'),'utf8');
const sites=JSON.parse(fs.readFileSync(path.join(__dirname,'internal/analysis/sites.json'),'utf8'));
const screenshotDir=process.env.AURUM_SCREENSHOT_DIR;
async function main(){
 const browser=await chromium.launch({executablePath:process.env.AURUM_CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const failures=[];
 async function context({fresh=false,language='de',scale=1}={}){
  const c=await browser.newContext({deviceScaleFactor:scale,reducedMotion:'reduce'});
  await c.addInitScript(({fresh,language,sites})=>{
   const long='Hertha BSC - Bayern München · '+ 'Langer Matchname '.repeat(9);
   let data=fresh?'':JSON.stringify({app:'AURUM',version:3,accent:'gold',language,bets:Array.from({length:10},(_,i)=>({id:'layout_'+i,date:'2026-12-'+String(i+1).padStart(2,'0'),event:i?long.slice(0,180):'Tatum',selection:i?'Hertha BSC':'Über 24,5 Punkte',sport:i?'Fußball':'Basketball',market:i?'Sieger':'Punkte',side:i?'none':'over',line:i?'':'24.5',status:i%3===0?'pending':i%3===1?'won':'lost',stakeCents:i===1?100000000:2550,odds:i===1?'1000':'1.35'}))});
   window.testDisk={writes:0,data};let revision=0;
   window.aurumDesktop={load:async()=>({data,revision:String(revision),file:'C:\\Users\\Test\\AppData\\Local\\AURUM-Desktop\\Daten\\journal.json'}),save:async next=>{await new Promise(r=>setTimeout(r,15));data=next;window.testDisk={data,writes:window.testDisk.writes+1};return {data,revision:String(++revision)};},setLanguage:async()=>true,analysisCatalogLoad:async()=>({sites,revision:'initial'}),analysisCatalogSave:async next=>({sites:next,revision:'saved',invalidated:[]}),analysisHide:async()=>true};
  },{fresh,language,sites});
  await c.route('**/*',route=>route.request().url()==='http://aurum-beta.test/'?route.fulfill({contentType:'text/html',body:html}):route.abort());
  const p=await c.newPage();p.on('pageerror',e=>failures.push(String(e)));
  return {c,p};
 }
 async function fits(p,label){
  const result=await p.evaluate(()=>{
   const vw=innerWidth,issues=[];
   if(document.documentElement.scrollWidth>vw+1){issues.push('document width '+document.documentElement.scrollWidth+' > '+vw);for(const n of document.querySelectorAll('body *')){const r=n.getBoundingClientRect();if(r.width&&r.right>vw+.5&&issues.length<12)issues.push(n.tagName+'.'+n.className+' right='+r.right);}}
   for(const selector of ['.topbar','.navigation','.top-actions','#global-stats','.bet-day-group','.bet-row','.calendar-panel','.analysis-card','dialog[open]']){
    for(const node of document.querySelectorAll(selector)){
     if(!node.getClientRects().length)continue;const r=node.getBoundingClientRect();
     if(r.left<-.5||r.right>vw+.5)issues.push(selector+': '+r.left+' to '+r.right);
    }
   }
   const dialog=document.querySelector('dialog[open]');if(dialog&&dialog.scrollWidth>dialog.clientWidth+1)issues.push('dialog horizontal overflow');
   return issues;
  });assert.deepEqual(result,[],label+': '+result.join(', '));
 }
 try{
  // Device scale and CSS width are independent: cover both raster scale and
  // reduced logical window sizes encountered with Windows display scaling.
  for(const [width,height,scale] of [[1380,930,1],[1024,768,1.25],[760,640,1.5],[640,480,2],[480,640,2],[375,667,1]]){
   for(const language of ['de','en']){
    const {c,p}=await context({language,scale});await p.setViewportSize({width,height});await p.goto('http://aurum-beta.test/');
    await p.waitForSelector('.bet-row');await fits(p,`${width}/${scale} ${language} tracker`);
    const literal='Gewonnen <Tatum & Hertha> '+ 'LangerSuchtext'.repeat(10);
    await p.locator('#search').fill(literal);await p.locator('#filter-sport').selectOption('Basketball');await p.locator('#filter-status').selectOption('pending');await p.locator('#filter-scope').selectOption('7d');
    assert.equal(await p.locator('#active-filter-chips button').count(),4);await fits(p,`${width} ${language} active filters`);
    assert.equal(await p.locator('[data-filter="search"] .filter-chip-label').textContent(),(language==='de'?'Suche: ':'Search: ')+literal);
    await p.locator('[data-filter="sport"] svg').click();assert.equal(await p.locator('#filter-sport').inputValue(),'all');assert.equal(await p.locator('#filter-status').inputValue(),'pending');
    await p.locator('[data-filter="search"]').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('#search').inputValue(),'');assert.equal(await p.evaluate(()=>document.activeElement.dataset.filter),'status');
    await p.locator('[data-filter="status"]').click();await p.locator('[data-filter="scope"]').click();assert.equal(await p.locator('#active-filter-chips').isVisible(),false);assert.equal(await p.locator('#filter-scope-control').evaluate(n=>n===document.activeElement),true);
    const adjacent=await p.locator('.tracker-secondary-actions').evaluate(node=>{const [a,b]=Array.from(node.children,e=>e.getBoundingClientRect());return Math.abs(a.y-b.y)<1&&a.right<=b.left;});assert.equal(adjacent,true);
    await p.locator('#profit-chart-toggle').scrollIntoViewIfNeeded();const originalScroll=await p.evaluate(()=>scrollY);
    await p.locator('#profit-chart-toggle').click();await p.waitForSelector('#profit-chart-dialog[open]');await fits(p,`${width} ${language} compact profit dialog`);
    assert.equal(await p.locator('#tracker-view #profit-chart').count(),0);const chartBounds=await p.locator('#profit-chart-dialog').boundingBox();assert.ok(chartBounds.width<=720.5);
    const listBefore=await p.locator('#bets-list').innerHTML();
    for(const mode of ['7d','30d','month','year','custom']){
      await p.locator('#profit-filter-scope').selectOption(mode);
      if(mode==='month')await p.locator('#profit-filter-month').fill('2026-12');
      if(mode==='year')await p.locator('#profit-filter-year').fill('2026');
      if(mode==='custom'){await p.locator('#profit-filter-from').fill('2026-12-01');await p.locator('#profit-filter-to').fill('2026-12-10');}
      await fits(p,`${width} ${language} chart period ${mode}`);
      assert.equal(await p.locator('#filter-scope').inputValue(),'all');assert.equal(await p.locator('#bets-list').innerHTML(),listBefore);
    }
    await p.locator('#profit-filter-from').fill('2027-01-01');await p.locator('#profit-filter-error').waitFor({state:'visible'});await fits(p,`${width} ${language} invalid chart range`);
    await p.locator('[data-action="profit-reset"]').click();

    await p.locator('#profit-chart-svg').focus();await p.keyboard.press('End');await p.waitForSelector('#profit-chart-tooltip:not(.hidden)');
    await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.closest('dialog')?.id),'profit-chart-dialog');
    if(width===1380&&language==='de'&&screenshotDir){fs.mkdirSync(screenshotDir,{recursive:true});await p.screenshot({path:path.join(screenshotDir,'profit-window.png')});}
    await p.locator('#profit-filter-scope').selectOption('7d');
    await p.keyboard.press('Escape');await p.waitForSelector('#profit-chart-dialog',{state:'hidden'});
    assert.equal(await p.locator('#profit-chart-toggle').evaluate(node=>node===document.activeElement),true);assert.ok(Math.abs((await p.evaluate(()=>scrollY))-originalScroll)<1);
    await p.locator('#profit-chart-toggle').click();assert.equal(await p.locator('#profit-filter-scope').inputValue(),'all');await p.locator('[data-action="profit-close"]').click();await p.waitForSelector('#profit-chart-dialog',{state:'hidden'});

    await p.locator('.navigation [data-action="view-calendar"]').click();await fits(p,`${width} ${language} calendar`);
    await p.locator('.navigation [data-action="view-analysis"]').click();await p.waitForSelector('.analysis-card');await fits(p,`${width} ${language} research`);
    await p.locator('[data-analysis-manager="manage"]').click();await p.waitForSelector('#analysis-manage-dialog[open]');await fits(p,`${width} ${language} manager`);
    await p.locator('#analysis-link-description').fill('NBA · Trefferquoten & Trends '+ 'Eine ausführliche Beschreibung '.repeat(4));await fits(p,`${width} ${language} description`);await p.locator('#analysis-link-name').fill('Meine sehr lange Analyseseite für Basketball und Fußball');await fits(p,`${width} ${language} long custom name`);
    await p.keyboard.press('Escape');await p.locator('.navigation [data-action="view-tracker"]').click();
    await p.locator('.tracker-actions [data-action="add"]').click();await fits(p,`${width} ${language} inline editor`);
    await p.locator('[data-bet-type="combo"]').click();assert.equal(await p.locator('.entry-sport').isVisible(),false);assert.equal(await p.locator('.leg-editor [data-leg-field="sport"]').count(),2);const quoteFields=p.locator('.leg-editor [data-leg-field="odds"]');await quoteFields.nth(0).fill('1.15');await quoteFields.nth(1).fill('1.15');assert.equal(await p.locator('#bet-odds').inputValue(),language==='de'?'1,32':'1.32',`${width} ${language}: ${await p.locator('.leg-editor [data-leg-field="odds"]').evaluateAll(nodes=>nodes.map(n=>n.value).join('|'))}`);await fits(p,`${width} ${language} combo editor`);
    await p.locator('#bet-editor [data-action="editor-close"]').first().click();
    await p.locator('.bet-actions [data-action="edit"]').first().click();await p.waitForSelector('#bet-edit-dialog[open]');await fits(p,`${width} ${language} edit dialog`);
    await p.keyboard.press('Escape');
    await p.locator('.top-actions [data-action="settings"]').click();await fits(p,`${width} ${language} settings`);
    for(const currency of ['USD','CHF','DKK','EUR']){await p.locator('#settings-currency').selectOption(currency);await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));await fits(p,`${width} ${language} ${currency}`);}
    assert.equal(await p.locator('#stake-favorites-editor').isVisible(),false);await p.locator('[data-action="stake-favorites-toggle"]').click();
    await p.locator('#stake-favorite-0').fill(language==='de'?'7,50':'7.50');
    await p.locator('[data-action="stake-favorite-up"][data-index="1"]').click();
    await p.locator('[data-action="stake-favorites-save"]').click();await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));
    assert.equal(await p.locator('#stake-presets button').nth(1).getAttribute('data-stake'),'7.5');await fits(p,`${width} ${language} custom favourites`);
    await p.locator('[data-action="stake-favorites-toggle"]').click();assert.equal(await p.locator('.stake-favorite-currency').first().evaluate(n=>n.getBoundingClientRect().height<20),true,'Currency code must stay on one line');
    await p.locator('[data-action="stake-favorites-toggle"]').click();await p.locator('.about-changelog summary').click();await p.locator('.about-changelog').scrollIntoViewIfNeeded();await fits(p,`${width} ${language} About expanded`);
    if(width===1380&&language==='de'&&screenshotDir)await p.screenshot({path:path.join(screenshotDir,'about-settings.png')});
    await p.locator('[data-action="stake-favorites-toggle"]').click();await p.locator('#stake-favorite-0').scrollIntoViewIfNeeded();
    if(width===1380&&language==='de'&&screenshotDir)await p.screenshot({path:path.join(screenshotDir,'stake-settings.png')});
    // Focus loop stays in the dialog in both directions.
    await p.locator('#settings-dialog [data-close="settings-dialog"]').last().focus();await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(()=>document.activeElement.closest('dialog')?.id),'settings-dialog');
    await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.closest('dialog')?.id),'settings-dialog');
    await p.keyboard.press('Escape');assert.equal(await p.locator('#settings-dialog').getAttribute('open'),null);
    assert.equal(await p.locator('.top-actions [data-action="settings"]').evaluate(node=>node===document.activeElement),true);
    if(width===1380&&language==='de'&&screenshotDir){fs.mkdirSync(screenshotDir,{recursive:true});await p.screenshot({path:path.join(screenshotDir,'tracker.png'),fullPage:true});}
    await c.close();
   }
  }
  for(const width of [1380,760,480,375]){
   const {c,p}=await context({fresh:true});await p.setViewportSize({width,height:640});await p.goto('http://aurum-beta.test/');await p.waitForSelector('#onboarding-dialog[open]');
   assert.equal(await p.evaluate(()=>window.testDisk.writes),0);await fits(p,`${width} onboarding`);
   await p.locator('#setup-language').selectOption('en');await p.locator('[data-setup-theme="blue"]').click();await p.locator('#setup-currency').selectOption('USD');
   await p.locator('#setup-next').click();await fits(p,`${width} guide`);
   if(width===760&&screenshotDir)await p.screenshot({path:path.join(screenshotDir,'first-start.png')});
   await p.locator('#setup-tracker').click();await p.waitForSelector('#onboarding-dialog:not([open])',{state:'attached'});
   await p.locator('.tracker-actions [data-action="add"]').click();assert.equal(await p.locator('label[for="bet-stake"]').textContent(),'Stake (USD)');await c.close();
  }
  assert.deepEqual(failures,[]);
  console.log('PASS: real Chromium DE/EN tracker/calendar/research/editor/settings at 1380/1024/760/640/480/375px and 1/1.25/1.5/2 device scales; long names and large profits; first-run setup, keyboard dialog loops/restore, no horizontal overflow.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exit(1);});
