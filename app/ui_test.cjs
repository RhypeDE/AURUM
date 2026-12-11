/* npm install --no-save jsdom@26.1.0; node ui_test.cjs */
const { JSDOM, VirtualConsole }=require(process.env.AURUM_JSDOM_PATH||'jsdom');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const Core=require('./ui/core.js'),html=fs.readFileSync(path.join(__dirname,'ui.html'),'utf8');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async condition=>{for(let n=0;n<250;n++){if(condition())return;await delay(5);}throw new Error('Async condition not reached');};
const legacy={id:'legacy_1',date:'2026-12-08',event:'Vorhandene Wette',selection:'Heimsieg @ Live',sport:'Fußball',status:'pending',stakeCents:2500,odds:'1.35',bookmaker:'Altbestand',notes:'Nicht verlieren',createdAt:'2026-12-08T10:00:00Z'};
function boot(disk,options={}){
 const errors=[],exports=[];let localReads=0,writeCount=0,failSave=false,cancelExport=false;
 const console=new VirtualConsole();console.on('jsdomError',e=>errors.push(String(e)));
 const snapshot=()=>({...disk,folder:'C:\\Users\\Test\\AppData\\Local\\AURUM-Desktop\\Daten',file:'C:\\Users\\Test\\AppData\\Local\\AURUM-Desktop\\Daten\\journal.json'});
 const dom=new JSDOM(html,{url:'https://aurum.local.test/',runScripts:'dangerously',virtualConsole:console,pretendToBeVisual:true,beforeParse(w){
  w.Blob=Blob;w.TextEncoder=TextEncoder;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  Object.defineProperty(w,'localStorage',{get(){localReads++;throw new Error('Browser storage is unavailable');}});
  w.aurumDesktop={load:async()=>{await delay(10);return snapshot();},save:async(data,recover)=>{
   await delay(30);if(failSave)throw new Error('Datenträger ist schreibgeschützt');
   Core.validateBackup(JSON.parse(data));disk.recovery=disk.data;disk.data=data;disk.revision=String(Number(disk.revision||0)+1);writeCount++;return snapshot();
  },exportFile:async(name,base64)=>{if(cancelExport)return {saved:false};exports.push({name,data:Buffer.from(base64,'base64')});return {saved:true,path:'C:\\Downloads\\'+name};},noteBackup:async()=>{disk.backupAt='2026-12-08T12:00:00Z';return disk.backupAt;},openFolder:async()=>true};
  options.beforeParse?.(w);
 }});
 const w=dom.window,d=w.document,$=selector=>d.querySelector(selector);
 const click=selector=>{assert.ok($(selector),selector);$(selector).click();};
 const fill=(selector,value)=>{
  const n=$(selector);assert.ok(n,selector);
  if(n.id==='bet-event'&&$('#bet-type').value!=='combo'&&n.closest('.entry-match').classList.contains('hidden')){
   const parts=String(value).split(/\s+[-–—]\s+/u);
   if(parts.length===2&&parts.every(x=>x.trim())){click('[data-event-kind="match"]');fill('#bet-home-team',parts[0]);fill('#bet-away-team',parts[1]);return;}
   click('[data-event-kind="player"]');
  }
  if(n.dataset.legField==='event'&&n.closest('.leg-event').classList.contains('hidden')){
   const leg=n.closest('[data-leg-id]'),id=leg.dataset.legId,parts=String(value).split(/\s+[-–—]\s+/u);
   if(parts.length===2&&parts.every(x=>x.trim())){click(`[data-leg-id="${id}"] [data-leg-kind="match"]`);fill(`[data-leg-id="${id}"] [data-leg-field="home"]`,parts[0]);fill(`[data-leg-id="${id}"] [data-leg-field="away"]`,parts[1]);return;}
   click(`[data-leg-id="${id}"] [data-leg-kind="player"]`);const input=$(`[data-leg-id="${id}"] [data-leg-field="event"]`);input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));return;
  }
  n.value=value;n.dispatchEvent(new w.Event('input',{bubbles:true}));
 };
 const change=(selector,value)=>{$(selector).value=value;$(selector).dispatchEvent(new w.Event('change',{bubbles:true}));};
 return {w,d,$,dom,click,fill,change,errors,exports,saved:()=>disk.data?JSON.parse(disk.data):null,reads:()=>localReads,writes:()=>writeCount,fail(value){failSave=value;},cancel(value){cancelExport=value;}};
}
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:1,bets:[legacy],accent:'gold'}),recovery:'',revision:'1',backupAt:''};
 let app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);
 let {$,click,fill,change}=app;
 assert.equal(app.reads(),0);assert.equal(app.writes(),0);assert.equal(app.saved().bets[0].notes,'Nicht verlieren');
 click('[data-action="settle-won"][data-id="legacy_1"]');
 assert.match($('#save-badge').textContent,/Wird gespeichert/);assert.equal(app.saved().bets[0].status,'pending');
 assert.equal($('.tracker-actions [data-action="add"]').disabled,true);
 await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(app.saved().bets[0].status,'won');assert.match($('#save-badge').textContent,/In Datendatei gespeichert/);
 click('[data-action="toast-undo"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].status,'pending');
 // New NBA entry: native write must complete before editor closes.
 click('.tracker-actions [data-action="add"]');click('[data-event-kind=player]');change('#bet-sport','Basketball');change('#bet-market','PRA');fill('#bet-event','Nikola Jokić');fill('#bet-date','2026-12-08');fill('#bet-line','35,5');click('[data-stake="50"]');fill('#bet-odds','1,35');
 click('#bet-form button[type=submit]');assert.equal($('#bet-editor').classList.contains('hidden'),false);
 await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal($('#bet-editor').classList.contains('hidden'),true);
 let rich=app.saved().bets.find(b=>b.event==='Nikola Jokić');assert.equal(rich.line,'35.5');assert.equal(rich.selection,'Über 35,5 PAR');
 // Failed filesystem write is rejected, not applied or marked as saved.
 app.fail(true);const previous=disk.data;click('[data-action="settle-lost"][data-id="'+rich.id+'"]');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(disk.data,previous);assert.equal($('#storage-error').classList.contains('hidden'),false);assert.match($('#save-badge').textContent,/Speicherung prüfen/);
 app.fail(false);click('[data-action="settle-lost"][data-id="'+rich.id+'"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets.find(b=>b.id===rich.id).status,'lost');
 click('.bet-actions [data-action="edit"][data-id="'+rich.id+'"]');fill('#bet-profit-override','−10,00');click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets.find(b=>b.id===rich.id).profitOverrideCents,-1000);
 click('[data-action="settings"]');click('#settings-dialog [data-action="backup"]');await until(()=>app.exports.length===1);await delay(10);assert.equal(JSON.parse(app.exports[0].data.toString()).bets.length,2);assert.ok(disk.backupAt);
 const count=app.exports.length;app.cancel(true);click('#settings-dialog [data-action="backup"]');await delay(20);assert.equal(app.exports.length,count);app.cancel(false);click('#settings-dialog [data-close="settings-dialog"]');
 click('#calendar-toggle');click('[data-action="export-csv"]');await until(()=>app.exports.length===2);assert.match(app.exports[1].data.toString(),/PAR/);
 assert.ok(app.$('#calendar-section')&&!app.$('#calendar-section').classList.contains('hidden'));click('.navigation [data-action="view-tracker"]');
 // Demo edits never call the native save API or change the journal file.
 const before=disk.data,writes=app.writes();click('[data-action="settings"]');click('#settings-dialog [data-action="demo"]');click('[data-action="settle-won"]');await delay(10);click('#demo-banner [data-action="demo-exit"]');assert.equal(disk.data,before);assert.equal(app.writes(),writes);
 assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 // New application instance, unchanged data file: all bets and overrides survive.
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.saved().bets.length,2);assert.equal(app.saved().bets.find(b=>b.id===rich.id).profitOverrideCents,-1000);assert.match(app.$('#native-data-path').textContent,/journal.json/);
 // Native recovery reads the filesystem recovery snapshot.
 app.click('[data-action="settings"]');app.click('[data-action="recovery"]');app.click('#confirm-ok');await delay(60);assert.equal(app.saved().bets.find(b=>b.id===rich.id).profitOverrideCents,null);
 assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 // First-time migration imports a normal JSON backup from the HTML version.
 const fresh={data:'',recovery:'',revision:'',backupAt:''};app=boot(fresh);await until(()=>app.$('#global-stats').children.length===5);
 app.click('[data-action="settings"]');Object.defineProperty(app.$('#import-file'),'files',{value:[new Blob([JSON.stringify({app:'AURUM',version:1,bets:[legacy],accent:'gold'})])],configurable:true});
 app.$('#import-file').dispatchEvent(new app.w.Event('change',{bubbles:true}));await delay(10);app.click('#confirm-ok');await until(()=>app.saved()?.bets.length===1);await delay(10);
 assert.equal(app.saved().bets[0].selection,'Heimsieg @ Live');assert.equal(app.saved().bets[0].bookmaker,'Altbestand');assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 // Settled rows are read-only; corrections must use the editor. Older picks keep
 // their original stored selection when the view adds an over/under marker.
 const records=[
  {...legacy,id:'over',event:'NBA Over',sport:'NBA',market:'PRA',side:'over',line:'35.5',selection:'Über 35,5 PRA'},
  {...legacy,id:'under',event:'Tore Under',market:'Gesamttore',side:'under',line:'2.5',selection:'Unter 2,5 Gesamttore',status:'won'},
  {...legacy,id:'straight',date:'2026-12-07',market:'Sieger',selection:'Sieger',status:'lost'},
  {...legacy,id:'old_pick',selection:'Over 10.5 Rebounds'}
 ];
 const rowsDisk={data:JSON.stringify({app:'AURUM',version:1,bets:records,accent:'blue'}),revision:'1'};
 app=boot(rowsDisk);await until(()=>app.$('#global-stats').children.length===5);
 const row=id=>app.$('.bet-row[data-id="'+id+'"]');
 assert.equal(row('over').querySelector('.bet-desc').textContent,'PAR');
 assert.equal(row('over').querySelector('.bet-pick').textContent,'Über 35,5');
 assert.ok(row('over').querySelector('.pick-marker.over'));
 assert.ok(row('under').querySelector('.pick-marker.under'));
 assert.ok(row('old_pick').querySelector('.pick-marker.over'));
 assert.equal(row('straight').querySelector('.bet-pick').textContent,'Auswahl fehlt');
 assert.equal(app.$('.bet-row .cell-label'),null);
 assert.equal(app.$('.bet-row select'),null);
 assert.equal(row('under').querySelector('.result-badge').textContent,'Gewonnen');
 assert.doesNotMatch(app.$('.bet-day-group[data-date="2026-12-07"] .bet-day-title').textContent,/0P/);
 app.click('[data-action="settle-won"][data-id="over"]');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(row('over').querySelector('.quick-results'),null);
 assert.equal(row('over').querySelector('.result-badge').textContent,'Gewonnen');
 assert.equal(app.saved().bets.find(b=>b.id==='old_pick').selection,'Over 10.5 Rebounds');
 const writesBefore=app.writes();
 const stale=app.d.createElement('button');stale.dataset.action='settle-lost';stale.dataset.id='under';app.d.body.append(stale);stale.click();await delay(40);
 assert.equal(app.writes(),writesBefore);assert.equal(app.saved().bets.find(b=>b.id==='under').status,'won');stale.remove();
 app.click('.bet-actions [data-action="edit"][data-id="under"]');app.click('[data-form-status="lost"]');app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(app.saved().bets.find(b=>b.id==='under').status,'lost');
 assert.equal(row('under').querySelector('.result-badge').textContent,'Verloren');
 assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 console.log('PASS: native loading/saving without browser storage, write acknowledgement, rejected writes, W/L undo, inline NBA entry, cashout, native JSON/CSV export/cancel, demo isolation, restart/update, recovery, HTML migration, pick markers, settled-row protection and editor correction.');
}
module.exports={boot,until,delay,legacy};
if(require.main===module)main().catch(error=>{console.error(error);process.exit(1);});
