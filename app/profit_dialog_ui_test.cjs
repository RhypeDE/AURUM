const assert=require('node:assert/strict');const {boot,until,delay,legacy}=require('./ui_test.cjs');
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:4,currency:'USD',accent:'blue',bets:[{...legacy,status:'won'}]}),revision:'1'};
 let x=0,y=680;const app=boot(disk,{beforeParse(w){Object.defineProperty(w,'scrollY',{get:()=>y});Object.defineProperty(w,'scrollX',{get:()=>x});w.scrollTo=position=>{x=position.left??x;y=position.top??y;};}});
 await until(()=>app.$('#global-stats').children.length===5);
 const dialog=app.$('#profit-chart-dialog'),toggle=app.$('#profit-chart-toggle');
 assert.equal(dialog.open,false);assert.equal(app.$('#tracker-view #profit-chart'),null);assert.equal(app.$('#profit-chart summary'),null);
 assert.deepEqual(Array.from(app.$('.tracker-secondary-actions').children,n=>n.id),['studio-toggle','profit-chart-toggle','calendar-toggle']);
 assert.equal(toggle.getAttribute('aria-haspopup'),'dialog');assert.equal(toggle.getAttribute('aria-controls'),dialog.id);
 const raw=disk.data,writes=app.writes();
 app.click('#profit-chart-toggle');assert.equal(dialog.open,true);assert.match(app.$('#profit-chart-total').textContent,/8,75.*\$/);
 const svg=app.$('#profit-chart-svg');svg.focus();assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),false);
 app.click('[data-action="profit-close"]');assert.equal(dialog.open,false);assert.equal(app.d.activeElement,toggle);assert.equal(y,680);assert.equal(app.$('#profit-chart-tooltip').classList.contains('hidden'),true);
 app.change('#filter-status','pending');app.click('#profit-chart-toggle');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),true);app.change('#profit-filter-scope','custom');app.fill('#profit-filter-from','2027-01-01');app.fill('#profit-filter-to','2027-01-31');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),false);
 const cancel=new app.w.Event('cancel',{cancelable:true});dialog.dispatchEvent(cancel);assert.equal(cancel.defaultPrevented,true);assert.equal(dialog.open,false);assert.equal(y,680);
 app.change('#filter-status','all');app.click('#profit-chart-toggle');assert.equal(app.$('#profit-filter-scope').value,'all');assert.equal(app.$('#profit-chart-empty').classList.contains('hidden'),true);assert.equal(app.$('#profit-filter-error').classList.contains('hidden'),true);
 app.click('[data-action="profit-close"]');app.click('#profit-chart-toggle');dialog.dispatchEvent(new app.w.Event('close'));assert.equal(dialog.open,true,'Late close event must not reset a newly opened window');
 app.click('[data-action="profit-close"]');assert.equal(app.writes(),writes);assert.equal(disk.data,raw);
 app.click('.tracker-actions [data-action="add"]');app.fill('#bet-event','Keep this draft');app.fill('#bet-pick','Hertha BSC');app.fill('#bet-stake','25');
 app.click('#profit-chart-toggle');app.click('[data-action="profit-close"]');await delay(60);assert.equal(app.$('#bet-event').value,'Keep this draft');assert.equal(app.$('#bet-pick').value,'Hertha BSC');assert.equal(app.$('#bet-stake').value,'25');
 app.click('#profit-chart-toggle');app.click('#calendar-toggle');assert.equal(dialog.open,false);assert.equal(app.$('#calendar-section').classList.contains('hidden'),false);
 app.click('.navigation [data-action="view-tracker"]');assert.equal(dialog.open,false);app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(toggle.textContent.trim(),'Profit chart');
 app.click('#profit-chart-toggle');assert.equal(app.$('#profit-chart-title').textContent,'Profit chart');assert.equal(app.$('[data-action="profit-close"]').getAttribute('aria-label'),'Close profit chart');app.click('[data-action="profit-close"]');
 assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 const again=boot(disk);await until(()=>again.$('#global-stats').children.length===5);assert.equal(again.$('#profit-chart-dialog').open,false);assert.equal(again.writes(),0);again.w.close();
 console.log('PASS: no inline chart, adjacent buttons, modal default/open/X/Escape/late-close, independent filters and empty states, tooltip cleanup, exact scroll/focus return, draft preservation, DE/EN, restart and no chart writes.');
}
main().catch(error=>{console.error(error);process.exit(1);});
