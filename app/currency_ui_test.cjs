const assert=require('node:assert/strict');
const Core=require('./ui/core.js');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
const norm=s=>s.replace(/\s+/gu,' ').trim();
async function main(){
 const records=[{...legacy,id:'won',status:'won'},{...legacy,id:'void',date:'2026-12-07',status:'void'},{...legacy,id:'pending',date:'2026-12-06'}];
 const raw={app:'AURUM',version:3,bets:records,accent:'blue',defaultStakeCents:2550};
 const disk={data:JSON.stringify(raw),revision:'1'};const before=Core.validateBackup(raw).bets,canvas=[];
 let app=boot(disk,{beforeParse(w){
  w.HTMLCanvasElement.prototype.getContext=()=>({beginPath(){},roundRect(){},fill(){},stroke(){},fillRect(){},fillText(value){canvas.push(value);},measureText(value){return {width:String(value).length*8};}});
  w.HTMLCanvasElement.prototype.toBlob=function(cb){cb(new Blob(['test-image']));};
 }});
 await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.writes(),0);assert.equal(app.$('#settings-currency').value,'EUR');
 assert.deepEqual(Array.from(app.d.querySelectorAll('[data-stake]'),b=>Number(b.dataset.stake)),[5,10,15,20,25,50,100,250,500]);
 app.click('#profit-chart-toggle');app.click('[data-action="profit-close"]');app.click('[data-action="settings"]');
 app.change('#settings-currency','USD');assert.match(app.$('.bet-stake').textContent,/€/,'Display must wait for file ACK');
 await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().currency,'USD');assert.equal(app.saved().version,5);assert.deepEqual(app.saved().bets,before);
 assert.match(app.$('.bet-stake').textContent,/\$/);assert.match(app.$('#profit-chart-total').textContent,/\$/);assert.match(app.$('#profit-chart-note').textContent,/\$/);
 assert.match(app.$('#profit-chart-svg .chart-grid').textContent,/\$/);assert.match(app.$('#days-grid [data-date="2026-12-07"]').textContent,/\$/);
 assert.match(app.$('#calendar-currency-note').textContent,/USD/);assert.match(app.$('#annual-total').textContent,/\$/);
 assert.equal(app.$('label[for="bet-stake"]').textContent,'Einsatz (USD)');assert.match(app.$('[data-stake="25"]').textContent,/\$/);
 for(const {code} of Core.currencies){
  app.change('#settings-currency',code);await until(()=>!app.d.body.classList.contains('is-saving'));
  const expected=new Intl.NumberFormat('de-DE',{style:'currency',currency:code}).format(25);
  assert.equal(norm(app.$('.bet-row[data-id="won"] .bet-stake').textContent),norm(expected));assert.deepEqual(app.saved().bets,before);
  for(const n of [5,10,15,20])assert.equal(norm(app.$('[data-stake="'+n+'"]').textContent),norm(new Intl.NumberFormat('de-DE',{style:'currency',currency:code,minimumFractionDigits:0,maximumFractionDigits:0}).format(n)));
 }
 app.change('#settings-currency','GBP');await until(()=>!app.d.body.classList.contains('is-saving'));
 app.fail(true);app.change('#settings-currency','CHF');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(app.saved().currency,'GBP');assert.equal(app.$('#settings-currency').value,'GBP');assert.match(app.$('.bet-stake').textContent,/£/);app.fail(false);
 app.change('#settings-currency','USD');await until(()=>!app.d.body.classList.contains('is-saving'));
 app.click('#settings-dialog [data-action="backup"]');await until(()=>app.exports.length===1);assert.equal(JSON.parse(app.exports[0].data.toString()).currency,'USD');
 app.click('#settings-dialog [data-close="settings-dialog"]');app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.match(app.$('#settings-currency').textContent,/US dollar/);assert.equal(app.$('label[for="bet-stake"]').textContent,'Stake (USD)');
 app.click('.tracker-actions [data-action="add"]');app.fill('#bet-event','Draft stays');app.fill('#bet-pick','Hertha BSC');app.fill('#bet-odds','1.35');app.fill('#bet-stake','12.50');
 const presetWrites=app.writes();for(const n of [5,10,15,20]){app.click('[data-stake="'+n+'"]');assert.equal(app.$('#bet-stake').value,n.toFixed(2));assert.equal(norm(app.$('#preview-profit').textContent),norm('+'+new Intl.NumberFormat('en-GB',{style:'currency',currency:'USD'}).format(n*.35)));assert.equal(app.$('#bet-event').value,'Draft stays');assert.equal(app.$('#bet-pick').value,'Hertha BSC');}assert.equal(app.writes(),presetWrites,'Preset clicks only change the draft');app.fill('#bet-stake','12.50');
 app.click('[data-action="settings"]');app.change('#settings-currency','CHF');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(app.$('#bet-event').value,'Draft stays');assert.equal(app.$('#bet-stake').value,'12.50');assert.match(app.$('#preview-profit').textContent,/CHF/);
 app.click('#settings-dialog [data-close="settings-dialog"]');app.click('#bet-editor [data-action="editor-close"]');
 app.click('[data-action="export-all-csv"]');await until(()=>app.exports.length===2);const csv=app.exports[1].data.toString();assert.match(csv,/Stake_CHF/);assert.match(csv,/Profit_override_CHF/);assert.match(csv,/Currency/);assert.doesNotMatch(csv,/_EUR/);assert.match(csv,/;CHF\r?\n/);
 app.click('#calendar-toggle');app.click('[data-action="export-png"]');await until(()=>app.exports.length===3);app.click('[data-action="export-pdf"]');await until(()=>app.exports.length===4);
 assert.ok(canvas.some(value=>value.includes('CHF')));assert.ok(canvas.some(value=>value.includes('Profit / loss by recorded date')));assert.equal(canvas.some(value=>/€|Euro/.test(value)),false);
 // A foreign-currency merge is rejected; explicit restore adopts its currency.
 const foreign={app:'AURUM',version:4,currency:'USD',accent:'gold',language:'en',bets:[{...legacy,id:'foreign'}]};
 const importFile=async data=>{
  Object.defineProperty(app.$('#import-file'),'files',{value:[new Blob([JSON.stringify(data)])],configurable:true});
  app.$('#import-file').dispatchEvent(new app.w.Event('change',{bubbles:true}));await until(()=>app.$('#confirm-dialog').open);
 };
 await importFile(foreign);assert.match(app.$('#confirm-message').textContent,/Currency: USD/);assert.match(app.$('#confirm-message').textContent,/Current journal: CHF/);assert.doesNotMatch(app.$('#confirm-message').textContent,/Wetten in dieser Datei/);
 const writes=app.writes();app.click('#confirm-ok');await delay(35);assert.equal(app.writes(),writes);assert.equal(app.saved().currency,'CHF');assert.match(app.$('#toast').textContent,/different currencies/);
 await importFile(foreign);app.change('#import-mode','replace');app.click('#confirm-ok');await until(()=>app.saved().currency==='USD'&&!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets.length,1);
 const bytes=disk.data;assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.$('#settings-currency').value,'USD');assert.equal(disk.data,bytes);assert.equal(app.writes(),0);
 app.click('[data-action="settings"]');app.click('#settings-dialog [data-action="demo"]');const real=disk.data;app.click('[data-action="settings"]');app.change('#settings-currency','EUR');await delay(10);assert.equal(disk.data,real);app.click('#settings-dialog [data-close="settings-dialog"]');app.click('#demo-banner [data-action="demo-exit"]');assert.equal(app.$('#settings-currency').value,'USD');app.w.close();
 // Empty target imports adopt the source currency; malformed schema4 never loads.
 app=boot({data:JSON.stringify({app:'AURUM',version:3,bets:[],accent:'gold'}),revision:'1'});
 await until(()=>app.$('#global-stats').children.length===5);
 Object.defineProperty(app.$('#import-file'),'files',{value:[new Blob([JSON.stringify(foreign)])]});app.$('#import-file').dispatchEvent(new app.w.Event('change',{bubbles:true}));await until(()=>app.$('#confirm-dialog').open);app.click('#confirm-ok');await until(()=>app.saved().currency==='USD');app.w.close();
 for(const currency of [undefined,'BTC','JPY','usd'])assert.throws(()=>Core.validateBackup({app:'AURUM',version:4,currency,bets:[]}));
 assert.throws(()=>Core.validateBackup({app:'AURUM',version:3,currency:'USD',bets:[]}));
 console.log('PASS: all ten currencies, ACK/failure/restart, unchanged cents/results, legacy EUR, labels/presets/zero days/chart axis and note, DE/EN, editor draft, JSON/CSV/PNG/PDF, import currency boundaries and demo isolation.');
}
main().catch(error=>{console.error(error);process.exit(1);});
