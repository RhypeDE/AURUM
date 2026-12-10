const {chromium}=require('playwright-core');const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function main(){
 const browser=await chromium.launch({executablePath:process.env.AURUM_CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const html=fs.readFileSync(path.join(__dirname,'ui.html'),'utf8'),errors=[];
 try{
 for(const [width,height,reduced]of [[1380,930,false],[760,640,false],[375,667,false],[375,667,true]]){
  const c=await browser.newContext({reducedMotion:reduced?'reduce':'no-preference'});
  await c.addInitScript(()=>{window.testMenuNodes=[];const create=document.createElement.bind(document);document.createElement=(...args)=>{const n=create(...args);window.testMenuNodes.push(n);return n;};let data=JSON.stringify({app:'AURUM',version:5,currency:'EUR',accent:'blue',language:'de',bets:[{id:'sample',date:'2026-12-09',event:'Hertha BSC - Bayern München',selection:'Hertha BSC',sport:'Fußball',market:'Sieger',status:'pending',stakeCents:2500,odds:'1.35'}]}),revision=0;window.testDisk={writes:0};window.aurumDesktop={load:async()=>({data,revision:String(revision),file:'Test/journal.json'}),save:async next=>{await new Promise(r=>setTimeout(r,25));data=next;window.testDisk.data=data;window.testDisk.writes++;return {data,revision:String(++revision)};},setLanguage:async()=>true};});
  await c.route('**/*',r=>r.request().url()==='http://aurum-menus.test/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
  const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.setViewportSize({width,height});await p.goto('http://aurum-menus.test/');await p.waitForSelector('#global-stats .stat');await p.waitForSelector('#filter-status-control');
  const live=()=>p.locator('.select-menu:not(.is-closing)');
  async function checkMenu(id){
   await p.locator('#'+id+'-control').click();await live().waitFor();await p.waitForTimeout(reduced?10:230);
   const r=await live().boundingBox();assert.ok(r.x>=7&&r.y>=7&&r.x+r.width<=width-7&&r.y+r.height<=height-7,`${width} ${id} is outside viewport: ${JSON.stringify(r)}`);
   assert.equal(await live().evaluate(n=>n.matches(':popover-open')),true,'Menu belongs to the top layer');
   assert.equal(await p.locator('#'+id+'-control').getAttribute('aria-expanded'),'true');if(reduced)assert.equal(await live().evaluate(n=>n.getAnimations().length),0);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  let preparedRows;
  if(width===1380&&!reduced){
   await p.locator('#filter-status-control').scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>['filter-status','filter-sport','filter-scope'].every(id=>window.testMenuNodes.some(n=>n.matches('.select-menu')&&!n.isConnected&&n.getAttribute('aria-labelledby')==='aurum-select-label-'+id)));
   assert.equal(await live().count(),0,'Idle preparation never opens an invisible popup');
   assert.equal(await p.locator('#filter-status-control').getAttribute('aria-expanded'),'false');
   preparedRows=await p.evaluate(()=>window.testMenuNodes.filter(n=>n.matches('.select-option')).length);
  }
  await checkMenu('filter-status');
  if(preparedRows!==undefined){assert.equal(await p.evaluate(()=>window.testMenuNodes.filter(n=>n.matches('.select-option')).length),preparedRows,'First click performs no option-node construction');assert.equal(await live().evaluate(n=>getComputedStyle(n).backdropFilter),'none');assert.equal(await live().evaluate(n=>n.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.filter&&k.filter!=='none'))),false,'No filter-blur animation');}
  assert.equal(await live().locator('[aria-selected="true"]').count(),1);
  if(width===1380&&!reduced&&process.env.AURUM_SCREENSHOT_DIR){fs.mkdirSync(process.env.AURUM_SCREENSHOT_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.AURUM_SCREENSHOT_DIR,'filter-menu.png')});}
  if(width===1380){await p.setViewportSize({width,height:680});await p.waitForTimeout(70);assert.equal(await live().getAttribute('data-side'),'above');await p.setViewportSize({width,height});await p.waitForTimeout(70);}
  await p.keyboard.press('ArrowDown');assert.equal(await p.locator('#filter-status').inputValue(),'all');await p.keyboard.press('Escape');assert.equal(await live().count(),0);assert.equal(await p.locator('#filter-status-control').evaluate(n=>n===document.activeElement),true);
  await p.locator('#filter-status-control').click();await p.keyboard.press('Escape');await p.locator('#filter-status-control').click();assert.equal(await live().count(),1);await p.keyboard.press('Escape');
  await checkMenu('filter-sport');await p.keyboard.press('b');await p.keyboard.press('Enter');assert.equal(await p.locator('#filter-sport').inputValue(),'Basketball');assert.equal(await p.evaluate(()=>window.testDisk.writes),0);
  await p.locator('[data-action="reset-filters"]').first().click();await p.waitForFunction(()=>document.querySelector('#filter-sport-control').textContent==='Alle Sportarten');
  await p.locator('.tracker-actions [data-action="add"]').click();await p.locator('#bet-event').fill('Hertha BSC - Bayern München');await p.locator('#bet-pick').fill('Hertha BSC');
  await checkMenu('bet-sport');await live().locator('[role="option"]').filter({hasText:'Basketball'}).click();await p.waitForFunction(()=>document.querySelector('#bet-sport-control').textContent==='Basketball');assert.equal(await p.locator('#bet-pick').inputValue(),'Hertha BSC');
  await checkMenu('bet-market');await live().locator('[role="option"]').filter({hasText:'PAR'}).click();await p.waitForFunction(()=>document.querySelector('#bet-market-control').textContent==='PAR');assert.equal(await p.locator('#bet-market').inputValue(),'PRA');
  await p.locator('#bet-editor [data-action="editor-close"]').first().click();await p.locator('[data-action="edit"][data-id="sample"]').first().click();await p.waitForSelector('#bet-edit-dialog[open]');await checkMenu('bet-sport');
  assert.equal(await live().evaluate(n=>n.parentElement.id),'bet-edit-dialog');await p.keyboard.press('Escape');assert.equal(await p.locator('#bet-edit-dialog').getAttribute('open'),'');await p.keyboard.press('Escape');assert.equal(await p.locator('#bet-edit-dialog').getAttribute('open'),null);
  await p.locator('.tracker-actions [data-action="add"]').click();await p.locator('[data-bet-type="combo"]').click();const first=p.locator('#combo-legs [data-leg-field="sport"]').first();const id=await first.getAttribute('id');await checkMenu(id);await live().locator('[role="option"]').filter({hasText:'Tennis'}).click();await p.waitForFunction(id=>document.getElementById(id+'-control').textContent==='Tennis',id);assert.equal(await first.inputValue(),'Tennis');assert.equal(await p.locator('#'+id+'-control').count(),1,'Combo re-render creates one control');
  await p.locator('#bet-editor [data-action="editor-close"]').first().click();await p.locator('.top-actions [data-action="settings"]').click();await checkMenu('settings-currency');
  if(width===1380&&!reduced&&process.env.AURUM_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.AURUM_SCREENSHOT_DIR,'settings-menu.png')});
  await p.keyboard.press('Escape');assert.equal(await p.locator('#settings-dialog').getAttribute('open'),'');await p.locator('#settings-dialog [data-close="settings-dialog"]').last().click();
  await p.locator('#profit-chart-toggle').click();await checkMenu('profit-filter-scope');await live().locator('[role="option"]').filter({hasText:'Eigener Zeitraum'}).click();assert.equal(await p.locator('#profit-filter-scope').inputValue(),'custom');await p.locator('[data-action="profit-reset"]').click();assert.equal(await p.locator('#profit-filter-scope-control').evaluate(n=>n===document.activeElement),true);await p.locator('[data-action="profit-close"]').click();
  await p.locator('#language-en').click();await p.waitForFunction(()=>!document.body.classList.contains('is-saving'));await checkMenu('filter-status');assert.match(await live().textContent(),/Pending/);await p.locator('#search').click();assert.equal(await live().count(),0,'Outside pointer closes the menu and allows the click');
  assert.equal(await p.locator('#search').evaluate(n=>n===document.activeElement),true);assert.equal(await p.evaluate(()=>window.testDisk.writes),1,'Only the explicit language choice saved');await c.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS: real custom menus top-layer/viewport/above-fit at 1380/760/375px, pointer/keyboard/typeahead/Escape/outside, no browsing saves, DE/EN, native model events, modal edit/settings/chart and re-rendered combo controls; reduced motion.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
