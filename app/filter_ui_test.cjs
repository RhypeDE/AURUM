const assert=require('node:assert/strict');
const {boot,until,legacy}=require('./ui_test.cjs');
const Core=require('./ui/core.js');

const bet=(id,changes={})=>({...legacy,id,event:id,market:'Sieger',selection:'Heimteam',stakeCents:1000,...changes});
const records=[
  bet('Heimsieg',{status:'won',odds:'1.5'}),
  bet('Auswaertssieg',{status:'lost',stakeCents:2000}),
  bet('NBA-Spieler',{sport:'NBA',market:'PRA',selection:'Über 25,5 PRA',line:'25.5',side:'over',date:'2026-12-07'}),
  bet('Tennis-Push',{sport:'Tennis',status:'void',date:'2026-12-06'}),
  bet('Vormonat',{status:'won',odds:'2',date:'2026-11-15'}),
  Core.validateBet({...bet('Mixed-Kombi',{date:'2026-12-07'}),type:'combo',oddsMode:'auto',settlementMode:'auto',legs:[
    {id:'prop',event:'Kombi-Spieler',sport:'NBA',market:'PRA',selection:'Über 30,5 PRA',line:'30.5',side:'over',odds:'1.2',status:'won'},
    {id:'football',event:'Kombi-Partie',sport:'Fußball',market:'Sieger',selection:'Heimteam',line:'',side:'none',odds:'1.5',status:'won'}
  ]})
];
const disk=bets=>({data:JSON.stringify({app:'AURUM',version:3,bets,accent:'gold'}),revision:'1'});
const values=app=>Array.from(app.d.querySelectorAll('#global-stats .stat-value:not(.stat-value-previous)'),n=>n.textContent.replace(/\s+/g,' ').trim());
const expect=(app,expected)=>assert.deepEqual(values(app),expected);

async function main(){
  const animations=[];let motionChange;
  const motion={matches:false,addEventListener:(type,fn)=>{motionChange=fn;}};
  const app=boot(disk(records),{beforeParse(w){
    const DateBase=w.Date;
    w.Date=class extends DateBase{constructor(...args){super(...(args.length?args:['2026-12-08T12:00:00Z']));}};
    w.matchMedia=()=>motion;
    w.HTMLElement.prototype.animate=function(frames,timing){
      const animation={node:this,frames,timing,cancelled:false,cancel(){this.cancelled=true;}};
      animations.push(animation);return animation;
    };
  }});
  await until(()=>app.$('#global-stats').children.length===5);
  expect(app,['6','3 – 1','75 %','+3,00 €','1']);assert.equal(animations.length,0);
  const firstCard=app.$('#global-stats .stat');
  app.change('#filter-sport','Basketball');
  expect(app,['2','1 – 0','100 %','+8,00 €','1']);
  assert.equal(app.$('#global-stats .stat'),firstCard,'Cards remain in place');
  assert.ok(app.d.querySelectorAll('[data-stat-counter]').length>0);
  for(const node of app.d.querySelectorAll('.stat-value-previous'))assert.equal(node.getAttribute('aria-hidden'),'true');
  assert.equal(app.$('.bet-row[data-id="NBA-Spieler"] .bet-desc').textContent,'PAR');
  app.click('[data-action="combo-toggle"][data-id="Mixed-Kombi"]');
  assert.equal(app.$('.combo-leg-main span').textContent,'PAR');
  // Rapid changes cancel outgoing animations and retain only one old layer/card.
  const oldLayers=Array.from(app.d.querySelectorAll('[data-stat-counter]'));app.change('#filter-status','pending');
  expect(app,['1','0 – 0','—','0,00 €','1']);
  assert.ok(oldLayers.some(node=>!node.isConnected));
  for(const card of app.d.querySelectorAll('.stat'))assert.ok(card.querySelectorAll('.stat-value-previous').length<=1);
  app.fill('#search','kein Treffer');expect(app,['0','0 – 0','—','0,00 €','0']);
  await until(()=>app.d.querySelectorAll('.stat-value-previous').length===0);
  const reset=app.$('[data-action="reset-filters"]');reset.click();expect(app,['6','3 – 1','75 %','+3,00 €','1']);
  app.fill('#search','PAR');expect(app,['2','1 – 0','100 %','+8,00 €','1']);
  app.fill('#search','');app.change('#filter-status','lost');expect(app,['1','0 – 1','0 %','-20,00 €','0']);
  app.change('#filter-status','void');expect(app,['1','0 – 0','—','0,00 €','0']);
  app.change('#filter-status','all');app.change('#filter-sport','Fußball');expect(app,['4','3 – 1','75 %','+3,00 €','0']);
  app.change('#filter-scope','month');expect(app,['3','2 – 1','66,7 %','-7,00 €','0']);
  app.change('#filter-sport','all');expect(app,['5','2 – 1','66,7 %','-7,00 €','1']);
  // Calendar keeps the complete month, regardless of the tracker filters.
  app.change('#filter-status','lost');app.click('#calendar-toggle');
  assert.match(app.$('#month-stats').textContent,/-7,00/);
  assert.ok(app.$('#global-stats').classList.contains('hidden'));
  app.change('#filter-status','all');app.click('[data-action="day"][data-date="2026-12-07"]');
  expect(app,['2','1 – 0','100 %','+8,00 €','1']);
  app.click('[data-action="clear-day"]');expect(app,['5','2 – 1','66,7 %','-7,00 €','1']);
  // Reduced motion removes active layers and suppresses future transitions.
  motion.matches=true;motionChange();assert.equal(app.d.querySelectorAll('.stat-value-previous').length,0);
  const animationCount=animations.length;app.change('#filter-scope','all');
  expect(app,['6','3 – 1','75 %','+3,00 €','1']);assert.equal(animations.length,animationCount);
  // Settling a filtered pending bet removes it from both the list and the cards.
  app.change('#filter-status','pending');expect(app,['1','0 – 0','—','0,00 €','1']);
  app.click('[data-action="settle-won"][data-id="NBA-Spieler"]');await until(()=>!app.d.body.classList.contains('is-saving'));
  expect(app,['0','0 – 0','—','0,00 €','0']);
  app.click('[data-action="toast-undo"]');await until(()=>!app.d.body.classList.contains('is-saving'));
  expect(app,['1','0 – 0','—','0,00 €','1']);
  // Editing existing PRA records shows PAR without rewriting the journal's keys.
  app.click('.bet-actions [data-action="edit"][data-id="NBA-Spieler"]');
  assert.equal(app.$('#bet-market').selectedOptions[0].textContent,'PAR');
  app.click('#bet-editor [data-action="editor-close"]');
  assert.equal(app.saved().bets.find(b=>b.id==='NBA-Spieler').market,'PRA');
  assert.equal(app.saved().bets.find(b=>b.id==='NBA-Spieler').selection,'Über 25,5 PRA');
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();

  // Pagination is a display limit, never a statistics limit.
  const large=boot(disk(Array.from({length:105},(_,i)=>bet('ticket_'+i))));
  await until(()=>large.$('#global-stats').children.length===5);
  expect(large,['105','0 – 0','—','0,00 €','105']);assert.equal(large.d.querySelectorAll('.bet-row').length,100);
  large.click('[data-action="more"]');expect(large,['105','0 – 0','—','0,00 €','105']);assert.equal(large.d.querySelectorAll('.bet-row').length,105);
  large.fill('#search','ticket');large.click('[data-action="more"]');assert.equal(large.d.querySelectorAll('.bet-row').length,105);
  large.click('[data-action="remove-filter"][data-filter="search"]');assert.equal(large.d.querySelectorAll('.bet-row').length,100);assert.equal(values(large)[0],'105');
  assert.equal(large.errors.length,0,large.errors.join('\n'));large.dom.window.close();
  await checkFilterChips();
  console.log('PASS: shared filtered statistics, intersections, combos, empty/pagination, settle/undo, PAR, motion; active chips independently remove search/sport/status/date/day, focus, invalid ranges, literal DE/EN search, escaping, no filter writes and independent chart.');
}
async function checkFilterChips(){
 const data=disk(records),app=boot(data,{beforeParse(w){const Base=w.Date;w.Date=class extends Base{constructor(...args){super(...(args.length?args:['2026-12-08T12:00:00Z']));}};}});
 await until(()=>app.$('#global-stats').children.length===5);
 const host=()=>app.$('#active-filter-chips'),chips=()=>Array.from(host().querySelectorAll('button'),n=>n.dataset.filter);
 const chip=key=>`#active-filter-chips [data-filter="${key}"]`;
 const snapshot=()=>['search','filter-sport','filter-status','filter-scope','filter-from','filter-to'].map(id=>app.$('#'+id).value);
 const raw=data.data,writes=app.writes();assert.deepEqual(chips(),[]);assert.ok(host().classList.contains('hidden'));
 app.fill('#search','   ');assert.deepEqual(chips(),[]);
 app.fill('#search','NBA');app.change('#filter-sport','Basketball');app.change('#filter-status','pending');app.change('#filter-scope','7d');
 assert.deepEqual(chips(),['search','sport','status','scope']);assert.equal(app.$(chip('scope')+' .filter-chip-label').textContent,'Letzte 7 Tage');assert.equal(values(app)[0],'1');
 app.click('#profit-chart-toggle');app.change('#profit-filter-scope','30d');app.click('[data-action="profit-close"]');const chartTotal=app.$('#profit-chart-total').textContent;
 app.$(chip('search')+' svg').dispatchEvent(new app.w.MouseEvent('click',{bubbles:true}));assert.deepEqual(snapshot().slice(0,4),['','Basketball','pending','7d']);assert.equal(app.d.activeElement,app.$(chip('sport')));
 app.click(chip('sport'));assert.deepEqual(snapshot().slice(0,4),['','all','pending','7d']);assert.equal(app.d.activeElement,app.$(chip('status')));
 app.click(chip('status'));assert.deepEqual(snapshot().slice(0,4),['','all','all','7d']);assert.equal(values(app)[0],'5');
 app.click(chip('scope'));assert.deepEqual(snapshot(),['','all','all','all','','']);assert.equal(values(app)[0],'6');assert.ok(host().classList.contains('hidden'));assert.equal(app.d.activeElement,app.$('#filter-scope-control'));
 assert.equal(app.$('#profit-filter-scope').value,'30d');assert.equal(app.$('#profit-chart-total').textContent,chartTotal);
 app.change('#filter-sport','Basketball');app.change('#filter-scope','month');assert.equal(app.$(chip('scope')+' .filter-chip-label').textContent,'Dezember 2026');
 app.click('#calendar-toggle');app.click('[data-action="day"][data-date="2026-12-07"]');assert.deepEqual(chips(),['sport','day']);assert.match(app.$('#selected-day-chip').textContent,/7.*Dez.*2026/);assert.equal(values(app)[0],'2');
 app.click(chip('day'));assert.deepEqual(chips(),['sport','scope']);assert.equal(app.$('#filter-sport').value,'Basketball');assert.equal(app.$('#filter-scope').value,'month');assert.equal(app.$('.day.selected'),null);
 app.change('#filter-scope','year');assert.equal(app.$(chip('scope')+' .filter-chip-label').textContent,'2026');
 app.click('#calendar-toggle');app.click('[data-action="year-prev"]');app.click('.navigation [data-action="view-tracker"]');assert.equal(app.$(chip('scope')+' .filter-chip-label').textContent,'2026','This-year chip follows its effective range, not the browsed calendar year');app.click('[data-action="year-next"]');
 app.change('#filter-scope','custom');app.change('#filter-from','2026-12-07');app.change('#filter-to','2026-12-08');assert.match(app.$(chip('scope')).textContent,/07\.12\.2026.*08\.12\.2026/);
 app.change('#filter-from','2026-12-09');assert.match(app.$(chip('scope')).textContent,/Bitte prüfen/);assert.equal(values(app)[0],'0');
 app.click(chip('scope'));assert.deepEqual(snapshot(),['','Basketball','all','all','','']);assert.ok(app.$('#range-error').classList.contains('hidden'));assert.equal(values(app)[0],'2');
 assert.equal(app.writes(),writes);assert.equal(data.data,raw);
 const literal='Gewonnen <img src=x onerror="alert(1)"> & Tennis';app.fill('#search',literal);assert.equal(app.$(chip('search')+' .filter-chip-label').textContent,'Suche: '+literal);assert.equal(host().querySelector('img'),null);
 app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(app.$(chip('search')+' .filter-chip-label').textContent,'Search: '+literal);assert.equal(app.$(chip('search')).getAttribute('aria-label'),'Remove filter: Search: '+literal);assert.equal(app.$('#search').value,literal);assert.equal(host().getAttribute('aria-label'),'Active filters');
 app.change('#filter-status','won');assert.equal(app.$(chip('status')+' .filter-chip-label').textContent,'Won');app.change('#filter-scope','30d');assert.equal(app.$(chip('scope')+' .filter-chip-label').textContent,'Last 30 days');
 app.click('#filter-reset');assert.deepEqual(chips(),[]);assert.ok(host().classList.contains('hidden'));assert.equal(app.$('#profit-filter-scope').value,'30d');
 assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
}
main().catch(error=>{console.error(error);process.exit(1);});
