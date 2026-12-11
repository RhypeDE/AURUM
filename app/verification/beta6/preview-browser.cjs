const fs=require('node:fs'),A=require('node:assert/strict');
const {launch}=require(process.env.AURUM_BROWSER_HELPER),Core=require('../../ui/core.js');
const dir=process.env.AURUM_TEST_OUTPUT||'preview-checks';fs.mkdirSync(dir+'/previews',{recursive:true});
const single=(id,status='pending')=>Core.validateBet({id,date:'2026-12-10',sport:'Fußball',event:'Hertha BSC - Bayern München',eventType:'match',homeTeam:'Hertha BSC',awayTeam:'Bayern München',market:'Sieger',selection:'Hertha BSC',side:'none',line:'',odds:'1.4',stakeCents:2500,status});
const player=Core.validateBet({...single('player'),sport:'Basketball',event:'Tatum',eventType:'player',homeTeam:undefined,awayTeam:undefined,market:'PRA',selection:'Über 35,5 PAR',side:'over',line:'35.5'});
const combo=Core.validateBet({id:'combo',date:'2026-12-10',type:'combo',stakeCents:5000,oddsPrecision:2,legs:Array.from({length:20},(_,i)=>({...player,id:'leg'+i,event:'Player '+i}))});
const seed={app:'AURUM',version:5,currency:'EUR',language:'de',accent:'gold',bets:[single('pending'),single('won','won'),single('lost','lost'),single('void','void'),player,combo,...Array.from({length:20},(_,i)=>single('padding'+i))]};
(async()=>{const browser=await launch();try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 await ctx.addInitScript(seed=>{let disk=JSON.stringify(seed),rev=1;window.testDisk={writes:0,exports:[]};window.aurumDesktop={load:async()=>({data:disk,revision:String(rev),file:'Test/journal.json'}),save:async next=>{Core.validateBackup(JSON.parse(next));disk=next;window.testDisk.writes++;return{data:disk,revision:String(++rev)};},exportFile:async(name,base64)=>{window.testDisk.exports.push({name,base64});return{saved:true};},analysisHide:async()=>true};},seed);
 await ctx.route('**/*',r=>r.request().url()==='http://preview.test/'?r.fulfill({contentType:'text/html',body:fs.readFileSync(require('node:path').join(__dirname,'../../ui.html'))}):r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto('http://preview.test/');await page.locator('.bet-row').first().waitFor();
 const dialog=page.locator('#tip-preview-dialog'),canvas=dialog.locator('canvas');let baseline=0;
 async function open(id){const title=page.locator(`.bet-title[data-id="${id}"]`);await title.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>scrollY);await title.click();await canvas.waitFor();await page.waitForFunction(()=>!document.getElementById('tip-preview-download').disabled);A.equal(await page.locator('#bet-edit-dialog').evaluate(d=>d.open),false);return {title,y};}
 async function close(position){await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});A.equal(await page.evaluate(()=>scrollY),position.y);A.equal(await position.title.evaluate(n=>n===document.activeElement),true);}
 for(const id of ['pending','won','lost','void','player','combo']){
  const position=await open(id);const data=await canvas.evaluate(c=>({png:c.toDataURL('image/png').split(',')[1],kind:c.dataset.kind,profit:c.dataset.profit,w:c.width,h:c.height}));
  A.equal(data.kind,['pending','player','combo'].includes(id)?'tip':'result');A.equal(data.w,1200);if(id==='combo')A.ok(data.h>5000);
  await page.locator('#tip-preview-download').click();await page.waitForFunction(n=>window.testDisk.exports.length===n,++baseline);let exported=await page.evaluate(()=>window.testDisk.exports.at(-1));A.equal(exported.base64,data.png,'download must equal visible canvas pixels/PNG');fs.writeFileSync(`${dir}/previews/card-${id}.png`,Buffer.from(exported.base64,'base64'));
  if(['pending','won','player'].includes(id))await dialog.screenshot({path:`${dir}/previews/dialog-${id}.png`});
  await close(position);
  await page.locator(`.bet-actions [data-action="tip-image"][data-id="${id}"]`).click();await page.waitForFunction(n=>window.testDisk.exports.length===n,++baseline);exported=await page.evaluate(()=>window.testDisk.exports.at(-1));A.equal(exported.base64,data.png,'existing share export must remain exactly identical');
 }
 A.equal(await page.evaluate(()=>window.testDisk.writes),0);
 await page.locator('[data-action="combo-toggle"][data-id="combo"]').click();A.equal(await page.locator('#combo-details-combo').isVisible(),true);
 await page.locator('.bet-actions [data-action="edit"][data-id="player"]').click();await page.locator('#bet-edit-dialog[open]').waitFor();A.equal(await page.locator('#bet-event').inputValue(),'Tatum');await page.locator('#bet-editor [data-action="editor-close"]').first().click();
 const sizes=[];for(const width of [1440,1024,760,390]){
  await page.setViewportSize({width,height:900});const position=await open('player');const box=await dialog.boundingBox();A.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=900,'dialog viewport '+width);
  const fits=await dialog.evaluate(d=>({w:d.scrollWidth,c:d.clientWidth,stage:document.getElementById('tip-preview-stage').getBoundingClientRect().width,canvas:d.querySelector('canvas').getBoundingClientRect().width}));A.ok(fits.w<=fits.c+1);A.ok(fits.canvas<=fits.stage+1);await page.locator('#tip-preview-download').scrollIntoViewIfNeeded();A.equal(await page.locator('#tip-preview-download').isVisible(),true);
  await dialog.screenshot({path:`${dir}/previews/preview-${width}.png`});sizes.push(width);await close(position);
 }
 await page.setViewportSize({width:1440,height:1000});const position=await open('pending');await page.mouse.click(10,10);await dialog.waitFor({state:'hidden'});A.equal(await page.evaluate(()=>scrollY),position.y);
 await page.locator('#language-en').click();await page.waitForFunction(()=>document.documentElement.lang==='en');await open('player');A.equal(await page.locator('#tip-preview-title').innerText(),'Bet slip preview');A.match(await page.locator('#tip-preview-download').innerText(),/Download PNG/);await page.keyboard.press('Tab');A.equal(await page.locator('#tip-preview-download').evaluate(n=>n===document.activeElement),true);await page.keyboard.press('Tab');A.equal(await page.locator('#tip-preview-dialog').evaluate(d=>d.contains(document.activeElement)),true);await dialog.screenshot({path:`${dir}/previews/dialog-english.png`});await page.keyboard.press('Escape');
 A.deepEqual(errors,[]);fs.writeFileSync(`${dir}/checks-browser.json`,JSON.stringify({exactPngParity:true,outcomes:['pending','won','lost','void'],player:true,twentyLegCombo:true,edit:true,expand:true,scrollAndFocus:true,escape:true,backdrop:true,keyboardTrap:true,widths:sizes,english:true,noPreviewWrites:true,errors},null,2));console.log('PASS real Chromium: exact preview/download/direct-export PNG equality, outcomes/player/20-leg combo, retained edit/expand, focus/scroll, keyboard/backdrop, DE/EN and four widths.');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
