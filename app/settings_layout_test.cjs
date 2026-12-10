/* Real scroll geometry and motion, independent of OS-native WebView2 gates. */
const {chromium}=require('playwright-core');const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
 const browser=await chromium.launch({executablePath:process.env.AURUM_CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const html=fs.readFileSync(path.join(__dirname,'ui.html'),'utf8'),errors=[];
 try{
 for(const reduced of [false,true]){
  const c=await browser.newContext({reducedMotion:reduced?'reduce':'no-preference'});
  await c.addInitScript(()=>{let data=JSON.stringify({app:'AURUM',version:5,currency:'EUR',accent:'blue',language:'de',bets:[]}),revision=0;window.testWrites=0;window.aurumDesktop={load:async()=>({data,revision:String(revision),file:'Test/journal.json'}),save:async next=>{await new Promise(r=>setTimeout(r,25));data=next;window.testWrites++;return {data,revision:String(++revision)};},setLanguage:async()=>true};});
  await c.route('**/*',r=>r.request().url()==='http://aurum-settings.test/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
  const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));
  for(const width of [1380,760,480,375]){
   await p.setViewportSize({width,height:900});await p.goto('http://aurum-settings.test/');await p.waitForSelector('#global-stats .stat');await p.locator('[data-action="settings"]').click();
   const palette=p.locator('#theme-palette');await palette.waitFor();await p.waitForTimeout(50);
   let original;
   assert.equal(await palette.evaluate(n=>n.scrollLeft),0);assert.equal(await palette.locator('.theme-choice').count(),14);assert.equal(await p.locator('#theme-blue').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#stake-favorites-editor').isVisible(),false);assert.equal(await p.locator('[data-action="setup"]').count(),0);
   const row=await palette.evaluate(n=>{const box=n.getBoundingClientRect();return Array.from(n.children).filter(x=>{const r=x.getBoundingClientRect();return r.left>=box.left-.5&&r.right<=box.right+.5;}).length;});assert.equal(row,width<=480?3:5,'Keep the first accent row');
   await palette.hover();original=await p.locator('#settings-dialog').evaluate(n=>n.scrollTop);await p.mouse.wheel(0,240);await p.waitForTimeout(60);const intermediate=await palette.evaluate(n=>n.scrollLeft);
   assert.ok(intermediate>0&&intermediate<=240);if(!reduced)assert.ok(intermediate<240,'Animation has intermediate positions');
   await p.waitForFunction(()=>Math.abs(document.querySelector('#theme-palette').scrollLeft-240)<2);
   assert.equal(await p.locator('#settings-dialog').evaluate(n=>n.scrollTop),original,`Wheel inside carousel must not move settings (${width}px reduced=${reduced})`);assert.equal(await p.evaluate(()=>window.testWrites),0);
   await p.mouse.wheel(0,180);await p.mouse.wheel(0,-100);await p.waitForFunction(()=>Math.abs(document.querySelector('#theme-palette').scrollLeft-320)<2);
   await palette.focus();await p.keyboard.press('End');await p.waitForFunction(()=>{const n=document.querySelector('#theme-palette');return Math.abs(n.scrollLeft-(n.scrollWidth-n.clientWidth))<2;});await p.waitForTimeout(40);assert.equal(await p.locator('#theme-next').isDisabled(),true);
   await p.keyboard.press('Home');await p.waitForFunction(()=>document.querySelector('#theme-palette').scrollLeft<2);await p.waitForTimeout(40);assert.equal(await p.locator('#theme-previous').isDisabled(),true);
   await p.locator('#theme-gold').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.id),'theme-yellow');assert.equal(await p.evaluate(()=>window.testWrites),0);await p.keyboard.press('Enter');await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));assert.equal(await p.locator('#theme-yellow').getAttribute('aria-pressed'),'true');
   await p.locator('[data-action="stake-favorites-toggle"]').click();await p.locator('#stake-favorite-0').fill('7,50');await p.locator('[data-action="stake-favorites-save"]').click();await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));assert.equal(await p.locator('#stake-favorites-editor').isVisible(),false);assert.match(await p.locator('#stake-favorites-summary').textContent(),/7,50/);assert.equal(await p.evaluate(()=>document.activeElement.id),'stake-favorites-toggle');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   const bounds=await p.locator('#settings-dialog').evaluate(n=>({client:n.clientWidth,scroll:n.scrollWidth}));assert.ok(bounds.scroll<=bounds.client+1);
   if(width===1380&&!reduced){const dir=process.env.AURUM_SCREENSHOT_DIR;if(dir){fs.mkdirSync(dir,{recursive:true});await p.locator('#theme-palette').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(dir,'compact-settings.png')});}}
   await p.locator('#settings-dialog [data-close="settings-dialog"]').last().click();await p.locator('#language-en').click();await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));assert.equal(await p.locator('#page-title').textContent(),'AURUM - Your Tracker');await p.locator('[data-action="settings"]').click();assert.equal(await palette.evaluate(n=>n.scrollLeft),0);assert.equal(await p.locator('#stake-favorites-editor').isVisible(),false);assert.equal(await p.locator('#stake-favorites-toggle-label').textContent(),'Edit');
   await p.locator('#settings-dialog [data-close="settings-dialog"]').last().click();
  }
  await c.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS: real Chromium 5/3-col accent row, wheel intermediate motion/reversal, edge/keyboard navigation, no vertical scroll/save, compact favourites save/focus, Gold-first reopen, DE/EN and 1380..375px with reduced motion.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
