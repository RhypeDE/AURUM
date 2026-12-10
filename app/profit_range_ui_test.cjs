const assert=require('node:assert/strict');const {boot,until,legacy}=require('./ui_test.cjs');
const record=(id,date,status='won',extra={})=>({...legacy,id,event:id,date,status,stakeCents:1000,odds:'1.5',...extra});
const records=[record('lastyear','2025-12-31','won',{odds:'2'}),record('early','2026-01-01','lost'),record('before30','2026-11-08'),record('start30','2026-11-09'),record('before7','2026-12-01','lost'),record('start7','2026-12-02'),record('today','2026-12-08','lost'),record('pending','2026-12-08','pending',{sport:'Basketball'}),record('push','2026-12-08','void'),record('future','2026-12-09'),record('leap','2024-02-29')];
const clock=w=>{const Base=w.Date;w.Date=class extends Base{constructor(...args){super(...(args.length?args:['2026-12-08T12:00:00Z']));}};};
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:4,currency:'EUR',bets:records}),revision:'1'};let app=boot(disk,{beforeParse:clock});await until(()=>app.$('#global-stats').children.length===5);
 const total=()=>app.$('#profit-chart-total').textContent.replace(/\s+/gu,' ').trim();
 const tracker=()=>({ids:Array.from(app.d.querySelectorAll('.bet-row'),n=>n.dataset.id),stats:app.$('#global-stats').textContent,scope:app.$('#filter-scope').value,from:app.$('#filter-from').value,to:app.$('#filter-to').value,search:app.$('#search').value,sport:app.$('#filter-sport').value,status:app.$('#filter-status').value,day:app.$('#selected-day-chip').textContent});
 assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(total(),'+5,00 €');
 // Neither calendar day nor list date/search/sport/result filters affect the chart.
 app.click('#calendar-toggle');app.click('[data-action="day"][data-date="2026-12-08"]');assert.equal(app.$('#filter-scope').value,'month');assert.equal(total(),'+5,00 €');
 app.change('#filter-scope','custom');app.change('#filter-from','2026-12-09');app.change('#filter-to','2026-12-08');assert.equal(app.$('#bet-count').textContent,'0');assert.equal(total(),'+5,00 €');assert.equal(app.$('#profit-filter-error').classList.contains('hidden'),true);
 app.fill('#search','no match');app.change('#filter-sport','Tennis');app.change('#filter-status','pending');assert.equal(total(),'+5,00 €');
 const list=tracker(),raw=disk.data,writes=app.writes();app.click('#profit-chart-toggle');
 app.change('#profit-filter-scope','7d');assert.equal(total(),'-5,00 €');assert.match(app.$('#profit-chart-period').textContent,/02\.12\.2026.*08\.12\.2026/);assert.deepEqual(tracker(),list);
 app.change('#profit-filter-scope','30d');assert.equal(total(),'-10,00 €');
 app.change('#profit-filter-scope','month');app.fill('#profit-filter-month','2026-11');assert.equal(total(),'+10,00 €');
 app.fill('#profit-filter-month','2024-02');assert.equal(total(),'+5,00 €','Leap day must be included');
 app.fill('#profit-filter-month','');assert.equal(total(),'—');assert.equal(app.$('#profit-filter-month').getAttribute('aria-invalid'),'true');assert.equal(app.$('#profit-filter-error').classList.contains('hidden'),false);assert.equal(app.$('#profit-chart-svg').classList.contains('hidden'),true);
 app.fill('#profit-filter-month','1899-12');assert.equal(total(),'—');app.fill('#profit-filter-month','2026-11');assert.equal(total(),'+10,00 €');
 app.change('#profit-filter-scope','year');app.fill('#profit-filter-year','2025');assert.equal(total(),'+10,00 €');app.fill('#profit-filter-year','2026');assert.equal(total(),'-10,00 €');
 app.fill('#profit-filter-year','2201');assert.equal(total(),'—');assert.match(app.$('#profit-filter-error').textContent,/1900.*2200/);app.fill('#profit-filter-year','2024');assert.equal(total(),'+5,00 €');
 app.change('#profit-filter-scope','custom');app.fill('#profit-filter-from','2026-12-02');app.fill('#profit-filter-to','2026-12-08');assert.equal(total(),'-5,00 €');
 app.fill('#profit-filter-to','2026-12-02');assert.equal(total(),'+5,00 €','Both range boundaries must be inclusive');
 app.fill('#profit-filter-from','2026-12-09');assert.equal(total(),'—');assert.match(app.$('#profit-filter-error').textContent,/nicht nach/);assert.equal(app.$('#profit-filter-from').getAttribute('aria-invalid'),'true');
 app.fill('#profit-filter-from','');assert.equal(total(),'—');assert.match(app.$('#profit-filter-error').textContent,/gültiges/);
 app.fill('#profit-filter-from','2027-01-01');app.fill('#profit-filter-to','2027-01-31');assert.equal(total(),'0,00 €');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),false);
 assert.deepEqual(tracker(),list);assert.equal(disk.data,raw);assert.equal(app.writes(),writes);
 for(const mode of ['7d','30d','month','year','custom']){
   app.change('#profit-filter-scope',mode);if(mode==='custom'){app.fill('#profit-filter-from','');app.fill('#profit-filter-to','');}
   app.click('[data-action="profit-close"]');app.click('#profit-chart-toggle');assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(total(),'+5,00 €');assert.equal(app.$('#profit-filter-error').classList.contains('hidden'),true);assert.equal(app.$('#profit-range-custom').classList.contains('hidden'),true);assert.deepEqual(tracker(),list);
 }
 app.change('#profit-filter-scope','7d');app.click('[data-action="profit-reset"]');assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(total(),'+5,00 €');assert.equal(app.d.activeElement,app.$('#profit-filter-scope-control'));assert.deepEqual(tracker(),list);
 app.change('#profit-filter-scope','7d');app.click('[data-action="profit-close"]');app.click('#filter-reset');assert.equal(total(),'-5,00 €','Resetting the list must not reset the chart');
 app.fill('#search','pending');app.click('[data-action="settle-won"][data-id="pending"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(total(),'0,00 €','Settlement updates the chart in its own selected period');assert.equal(app.$('#profit-filter-scope').value,'7d');
 app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));app.click('#profit-chart-toggle');assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(total(),'+€10.00');assert.match(app.$('#profit-filter-scope').textContent,/All time.*Choose month.*Choose year/);
 app.change('#profit-filter-scope','year');app.fill('#profit-filter-year','2201');assert.match(app.$('#profit-filter-error').textContent,/Please choose a year/);assert.equal(app.$('#filter-status').value,'all');
 app.click('[data-action="profit-reset"]');assert.equal(total(),'+€10.00');app.click('[data-action="profit-close"]');assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot(disk,{beforeParse:clock});await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(app.writes(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 console.log('PASS: independent chart vs list/calendar/search/sport/status; all/7/30/month/year/custom, leap/inclusive bounds/errors/empty ranges, reset/reopen/language, settlement updates and no filter writes.');
}
main().catch(error=>{console.error(error);process.exit(1);});
