const assert=require('node:assert/strict');const {boot,until,legacy}=require('./ui_test.cjs');
async function main(){
 const frames=new Map();let seq=0,motionChange;const motion={matches:false,addEventListener:(type,fn)=>motionChange=fn};
 const records=[{...legacy,id:'one',event:'Hertha BSC',status:'won',stakeCents:10000,odds:'2'},{...legacy,id:'two',event:'Tatum',sport:'NBA',status:'lost',stakeCents:2000},{...legacy,id:'three',event:'Neutral',status:'pending'}];
 const app=boot({data:JSON.stringify({app:'AURUM',version:5,currency:'EUR',bets:records,accent:'blue'}),revision:'1'},{beforeParse(w){w.requestAnimationFrame=cb=>{frames.set(++seq,cb);return seq;};w.cancelAnimationFrame=id=>frames.delete(id);w.matchMedia=()=>motion;}});
 await until(()=>app.$('#global-stats').children.length===5);const step=time=>{const batch=Array.from(frames);frames.clear();batch.forEach(([,cb])=>cb(time));};
 const values=()=>Array.from(app.d.querySelectorAll('#global-stats .stat-value:not(.stat-value-previous)'),n=>n.textContent);
 const layer=index=>app.$(`#global-stats .stat:nth-child(${index+1}) [data-stat-counter]`);
 assert.equal(values()[0],'3');assert.equal(layer(0),null,'Initial load shows final values without a fictional zero baseline');
 const row=app.$('.bet-row');app.fill('#search','H');assert.equal(app.d.querySelectorAll('.bet-row').length,3);assert.equal(app.$('.bet-row'),row);assert.equal(app.$('[data-stat-counter]'),null);app.fill('#search','He');assert.equal(app.d.querySelectorAll('.bet-row').length,3);assert.equal(app.$('[data-filter="search"]'),null);
 app.fill('#search','Her');assert.equal(app.d.querySelectorAll('.bet-row').length,1);assert.equal(values()[0],'1');assert.equal(layer(0).textContent,'3');assert.equal(layer(3).textContent,'+80,00 €');
 step(0);step(140);assert.equal(layer(0).textContent,'2');const visibleProfit=layer(3).textContent;
 const previousTotalLayer=layer(0);app.fill('#search','Tat');assert.equal(values()[0],'1');assert.equal(layer(0),previousTotalLayer,'Unchanged target keeps the active transition');assert.equal(layer(3).textContent,visibleProfit,'Rapid retarget starts at the displayed intermediate value');assert.equal(app.$('.bet-row').dataset.id,'two');
 step(200);step(410);assert.ok(layer(3).textContent.startsWith('-'),'Can animate through zero into a loss');step(640);assert.equal(app.$('[data-stat-counter]'),null);assert.equal(values()[3],'-20,00 €');
 app.fill('#search','zzz');assert.equal(values()[0],'0');assert.equal(layer(0).textContent,'1');assert.equal(layer(3).textContent,'-20,00 €');step(700);step(910);assert.equal(layer(3).textContent,'-2,50 €');step(1140);assert.equal(values()[3],'0,00 €');assert.equal(app.$('[data-stat-counter]'),null,'Zero targets also finish exactly');
 app.fill('#search','Ta');assert.equal(app.d.querySelectorAll('.bet-row').length,3);assert.equal(values()[0],'3');assert.equal(layer(0).textContent,'0');step(1200);step(1340);assert.equal(layer(0).textContent,'2');
 app.fill('#search','');app.change('#filter-sport','Basketball');assert.equal(values()[0],'1');app.fill('#search','He');assert.equal(values()[0],'1');app.fill('#search','Her');assert.equal(values()[0],'0');
 for(const card of app.d.querySelectorAll('.stat'))assert.ok(card.querySelectorAll('[data-stat-counter]').length<=1);
 motion.matches=true;motionChange();assert.equal(app.$('[data-stat-counter]'),null);app.fill('#search','');assert.equal(values()[0],'1');assert.equal(app.$('[data-stat-counter]'),null);assert.equal(app.writes(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 console.log('PASS: current-to-target numeric frames, rapid intermediate retarget, up/down/zero/sign-crossing/exact final values, unchanged-target continuity, initial/reduced-motion direct display, 3-character search and no saves.');
}
main().catch(e=>{console.error(e);process.exit(1);});
