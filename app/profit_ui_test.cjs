const assert=require('node:assert/strict');
const {boot,until,legacy}=require('./ui_test.cjs');
const bet=(id,date,status,changes={})=>({...legacy,id,event:id,date,status,market:'Sieger',selection:'Heimteam',stakeCents:1000,odds:'1.5',...changes});
const records=[
  bet('LastYear','2025-12-31','won'),bet('EarlyYear','2026-01-01','won'),
  bet('Before30','2026-11-08','won'),bet('Start30','2026-11-09','won'),
  bet('Before7','2026-12-01','lost'),bet('Start7','2026-12-02','won'),
  bet('Today','2026-12-08','lost'),bet('Pending','2026-12-08','pending',{sport:'Basketball'}),
  bet('Tomorrow','2026-12-09','won'),bet('Push','2026-12-08','void')
];
const disk={data:JSON.stringify({app:'AURUM',version:3,bets:records,accent:'gold'}),revision:'1'};
async function main(){
  const app=boot(disk,{beforeParse(w){const Base=w.Date;w.Date=class extends Base{constructor(...args){super(...(args.length?args:['2026-12-08T12:00:00Z']));}};}});
  await until(()=>app.$('#global-stats').children.length===5);
  const value=index=>app.d.querySelectorAll('#global-stats .stat-value:not(.stat-value-previous)')[index].textContent.replace(/\s+/g,' ').trim();
  const ids=()=>Array.from(app.d.querySelectorAll('.bet-row'),n=>n.dataset.id).sort();
  const total=()=>app.$('#profit-chart-total').textContent.replace(/\s+/g,' ').trim();
  const card=()=>app.$('.stat.profit');
  assert.equal(card().dataset.result,'positive');assert.equal(total(),'+10,00 €');assert.equal(value(3),total());
  assert.ok(app.$('.chart-line'));assert.ok(app.$('.chart-area'));
  assert.equal(app.$('#profit-chart').querySelector('script'),null);
  app.change('#filter-scope','7d');assert.deepEqual(ids(),['Pending','Push','Start7','Today']);assert.equal(value(0),'4');assert.equal(total(),'+10,00 €');assert.equal(card().dataset.result,'negative');
  app.click('[data-action="settings"]');app.click('[data-action="theme-blue"]');await until(()=>!app.d.body.classList.contains('is-saving'));
  assert.equal(card().dataset.result,'negative');assert.equal(app.d.documentElement.style.getPropertyValue('--accent'),'#98baff');app.click('#settings-dialog [data-close="settings-dialog"]');
  app.change('#filter-status','won');assert.equal(card().dataset.result,'positive');assert.equal(total(),'+10,00 €');
  app.change('#filter-status','all');app.change('#filter-scope','30d');assert.deepEqual(ids(),['Before7','Pending','Push','Start30','Start7','Today']);assert.equal(total(),'+10,00 €');assert.equal(card().dataset.result,'negative');app.change('#filter-status','void');assert.equal(card().dataset.result,'neutral');app.change('#filter-status','all');
  app.change('#filter-scope','year');assert.equal(value(0),'9');assert.ok(!ids().includes('LastYear'));assert.equal(total(),'+10,00 €');
  app.change('#filter-scope','custom');assert.equal(app.$('#filter-custom').classList.contains('hidden'),false);
  app.change('#filter-from','2026-12-02');app.change('#filter-to','2026-12-08');assert.deepEqual(ids(),['Pending','Push','Start7','Today']);assert.equal(total(),'+10,00 €');
  app.click('#profit-chart-toggle');
  app.change('#profit-filter-scope','custom');app.fill('#profit-filter-from','2026-12-02');app.fill('#profit-filter-to','2026-12-08');assert.equal(total(),'-5,00 €');
  const svg=app.$('#profit-chart-svg');
  svg.focus();assert.match(svg.getAttribute('aria-valuetext'),/8\. Dezember 2026/);assert.match(svg.getAttribute('aria-valuetext'),/-5,00/);assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),false);
  const key=name=>svg.dispatchEvent(new app.w.KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true}));
  key('Home');assert.equal(svg.getAttribute('aria-valuenow'),'0');assert.match(app.$('#profit-chart-tooltip-date').textContent,/Startwert/);
  key('ArrowRight');assert.match(app.$('#profit-chart-tooltip-date').textContent,/2\. Dezember/);assert.equal(app.$('#profit-chart-tooltip-total').textContent.replace(/\s+/g,' ').trim(),'+5,00 €');
  key('End');assert.match(app.$('#profit-chart-tooltip-day').textContent,/Tagesprofit -10,00/);
  key('Escape');assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),true);
  svg.blur();svg.getBoundingClientRect=()=>({left:0,top:0,width:900,height:236});
  const move=x=>svg.dispatchEvent(new app.w.MouseEvent('pointermove',{clientX:x,bubbles:true}));
  move(895);assert.match(app.$('#profit-chart-tooltip-date').textContent,/8\. Dezember/);
  move(0);assert.match(app.$('#profit-chart-tooltip-date').textContent,/Startwert/);
  svg.dispatchEvent(new app.w.Event('pointerleave'));assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),true);
  svg.dispatchEvent(new app.w.MouseEvent('pointerdown',{clientX:895,bubbles:true}));assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),false);
  app.click('[data-action="profit-close"]');app.change('#filter-status','pending');assert.equal(total(),'-5,00 €');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),true);assert.equal(app.$('#profit-chart-svg').classList.contains('hidden'),false);assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),true);
  app.change('#filter-status','all');app.change('#filter-from','2026-12-09');assert.equal(value(0),'0');assert.match(app.$('#range-error').textContent,/nicht nach/);assert.equal(app.$('#filter-from').getAttribute('aria-invalid'),'true');
  app.change('#filter-from','');assert.match(app.$('#range-error').textContent,/gültiges/);assert.equal(value(0),'0');
  app.change('#filter-from','2026-12-08');assert.deepEqual(ids(),['Pending','Push','Today']);assert.equal(total(),'-5,00 €');assert.equal(app.$('#range-error').classList.contains('hidden'),true);
  // Calendar stays complete; a selected day replaces the custom date range.
  app.click('#calendar-toggle');app.click('[data-action="day"][data-date="2026-12-02"]');assert.equal(value(0),'1');assert.equal(total(),'-5,00 €');assert.equal(app.$('#filter-scope').value,'month');assert.equal(app.$('#filter-custom').classList.contains('hidden'),true);
  app.click('[data-action="clear-day"]');assert.equal(value(0),'6');assert.equal(total(),'-5,00 €');
  app.click('#filter-reset');assert.equal(value(0),'10');assert.equal(total(),'-5,00 €');assert.equal(app.$('#filter-from').value,'');
  app.change('#filter-sport','Basketball');assert.equal(value(0),'1');assert.equal(total(),'-5,00 €');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),true);
  const before=app.writes();app.change('#filter-sport','all');app.fill('#search','Start7');assert.equal(value(0),'1');assert.equal(total(),'-5,00 €');assert.equal(app.writes(),before,'Filters and chart interaction must not write bets');
  app.fill('#search','Pending');app.click('[data-action="settle-won"][data-id="Pending"]');await until(()=>!app.d.body.classList.contains('is-saving'));
  assert.equal(total(),'0,00 €');assert.equal(value(3),'+5,00 €');assert.ok(app.$('.chart-line'));
  app.click('[data-action="toast-undo"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(total(),'-5,00 €');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),true);
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  // Flat/cashout data remains navigable; a large series keeps exact totals.
  const many=Array.from({length:4000},(_,i)=>bet('large_'+i,new Date(Date.UTC(2000,0,i+1)).toISOString().slice(0,10),i%3===0?'lost':'won'));
  many.push(bet('flat','2026-12-08','won',{profitOverrideCents:0}));
  const stress=boot({data:JSON.stringify({app:'AURUM',version:3,bets:many,accent:'blue'}),revision:'1'});
  await until(()=>stress.$('#global-stats').children.length===5);
  assert.doesNotMatch(stress.$('.chart-line').getAttribute('d'),/NaN|Infinity/);assert.ok(stress.$('.chart-line').getAttribute('d').length<4000*20);
  stress.fill('#search','flat');stress.click('#profit-chart-toggle');stress.change('#profit-filter-scope','custom');stress.fill('#profit-filter-from','2026-12-08');stress.fill('#profit-filter-to','2026-12-08');assert.equal(stress.$('#profit-chart-empty').classList.contains('hidden'),true);assert.ok(stress.$('.chart-line'));stress.$('#profit-chart-svg').focus();assert.match(stress.$('#profit-chart-svg').getAttribute('aria-valuetext'),/0,00/);
  assert.equal(stress.errors.length,0,stress.errors.join('\n'));stress.dom.window.close();
  console.log('PASS: independent chart and tracker date filters, sign-dependent tile in blue/gold, separate chart/table totals, pointer/touch/keyboard inspection, empty/pending states, invalid ranges, calendar-day transitions and no data writes.');
}
main().catch(error=>{console.error(error);process.exit(1);});
