const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
const Core=require('./ui/core.js');
const disk={data:JSON.stringify({app:'AURUM',version:3,accent:'gold',bets:[
  {...legacy,id:'name',event:'Deine Wetten',market:'Sieger',selection:'Gewonnen',status:'won'},
  {...legacy,id:'prop',event:'Prop player',sport:'NBA',market:'PRA',selection:'Unter 25,5 PAR',side:'under',line:'25.5',status:'lost'}
]}),revision:'1'};
async function main(){
  const captions=[],canvasText=[];
  let app=boot(disk,{beforeParse(w){
    w.aurumDesktop.setLanguage=async language=>{captions.push(language);return true;};
    w.HTMLCanvasElement.prototype.getContext=()=>({beginPath(){},roundRect(){},fill(){},stroke(){},fillRect(){},fillText(value){canvasText.push(value);},measureText(value){return {width:String(value).length*8};}});
    w.HTMLCanvasElement.prototype.toBlob=function(callback){callback(new Blob(['test-render-data']));};
  }});
  await until(()=>app.$('#global-stats').children.length===5);
  assert.equal(app.$('#profit-chart').tagName,'SECTION');assert.equal(app.$('#profit-chart-dialog').open,false);
  app.click('#profit-chart-toggle');assert.equal(app.$('#profit-chart-dialog').open,true);app.click('[data-action="profit-close"]');await delay(5);
  app.change('#filter-status','won');assert.equal(app.$('#profit-chart-dialog').open,false);app.change('#filter-status','all');
  const order=Array.from(app.$('.top-actions').children,n=>n.className||n.dataset.action);
  assert.deepEqual(order,['language-switch','icon-btn','save-badge']);
  assert.equal(app.$('#language-en svg').getAttribute('viewBox'),'0 0 30 20');
  const normalized=Core.validateBackup(JSON.parse(disk.data)).bets;
  app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));await delay(5);
  assert.equal(app.saved().language,'en');assert.equal(app.d.documentElement.lang,'en');assert.equal(app.d.title,'AURUM - Your private betting journal');assert.equal(captions.at(-1),'en');
  assert.match(app.$('.navigation').textContent,/Overview.*Calendar.*Research/);assert.match(app.$('#save-badge').textContent,/Saved locally/);
  assert.equal(app.$('#profit-chart-title').textContent,'Profit chart');assert.equal(app.$('#profit-chart-dialog').open,false);app.click('#profit-chart-toggle');
  app.$('#profit-chart-svg').focus();await delay(5);assert.match(app.$('#profit-chart-svg').getAttribute('aria-valuetext'),/cumulative profit/);app.$('#profit-chart-svg').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Home',bubbles:true}));await delay(5);assert.match(app.$('#profit-chart-svg').getAttribute('aria-valuetext'),/Starting balance.*cumulative profit/);assert.doesNotMatch(app.$('#profit-chart-svg').getAttribute('aria-valuetext'),/kumulierter/);app.$('#profit-chart-svg').blur();app.click('[data-action="profit-close"]');
  assert.equal(app.$('.bet-row[data-id="name"] .bet-title').textContent,'Deine Wetten');assert.equal(app.$('.bet-row[data-id="name"] .bet-pick span').textContent,'Gewonnen');
  assert.equal(app.$('.bet-row[data-id="prop"] .bet-pick span').textContent,'Under 25.5');assert.equal(app.$('.bet-row[data-id="prop"] .bet-desc').textContent,'PAR');
  assert.deepEqual(app.saved().bets,normalized,'Preferences must not alter stored bets');
  app.click('.tracker-actions [data-action="add"]');await delay(5);app.fill('#bet-event','Gewonnen');app.fill('#bet-pick','Schließen');app.fill('#bet-odds','1.35');app.fill('#bet-stake','25.00');
  assert.equal(app.$('#bet-sport').value,'Fußball');assert.equal(app.$('#bet-sport').selectedOptions[0].textContent,'Football');
  assert.equal(app.$('label[for="bet-market"]').textContent,'Market');
  app.click('#language-de');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#bet-event').value,'Gewonnen');assert.equal(app.$('#bet-pick').value,'Schließen');assert.equal(app.$('#bet-stake').value,'25.00');assert.equal(app.$('#bet-sport').selectedOptions[0].textContent,'Fußball');assert.equal(app.$('#profit-chart-dialog').open,false);
  app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));await delay(5);assert.equal(app.$('#bet-sport').value,'Fußball');assert.equal(app.$('#bet-sport').selectedOptions[0].textContent,'Football');
  app.click('#bet-editor [data-action="editor-close"]');
  app.click('[data-action="settings"]');assert.equal(app.d.querySelectorAll('.theme-choice').length,14);
  for(const theme of Core.themes){app.click('#theme-'+theme.id);await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().accent,theme.id);assert.equal(app.d.documentElement.style.getPropertyValue('--accent'),theme.color);assert.equal(app.$('#theme-'+theme.id).getAttribute('aria-pressed'),'true');}
  assert.deepEqual(app.saved().bets,normalized);
  app.fail(true);app.click('#theme-purple');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().accent,'white');assert.match(app.$('#storage-error').textContent,/could not be saved/);app.fail(false);
  app.click('#theme-purple');await until(()=>!app.d.body.classList.contains('is-saving'));
  app.click('#settings-dialog [data-action="backup"]');await until(()=>app.exports.length===1);const backup=JSON.parse(app.exports[0].data.toString());assert.equal(backup.language,'en');assert.equal(backup.accent,'purple');
  app.click('#settings-dialog [data-close="settings-dialog"]');app.click('[data-action="export-all-csv"]');await until(()=>app.exports.length===2);const csv=app.exports[1].data.toString();assert.match(csv,/Date;Sport;Event;Selection/);assert.match(csv,/Football/);assert.match(csv,/Under 25.5 PAR/);assert.match(csv,/25.00;1.35;Won/);assert.match(csv,/Deine Wetten/);
  app.click('#calendar-toggle');await delay(5);assert.equal(app.$('#page-title').textContent,'Calendar');assert.equal(app.d.querySelector('.weekdays').textContent,'MonTueWedThuFriSatSun');
  app.click('[data-action="export-png"]');await until(()=>app.exports.length===3);assert.ok(canvasText.includes('YOUR BETTING JOURNAL'));assert.ok(canvasText.includes('MONTHLY PROFIT'));assert.ok(canvasText.includes('MONDAY'));assert.ok(canvasText.some(text=>text.startsWith('YEAR OVERVIEW ')));
  app.click('.navigation [data-action="view-tracker"]');await delay(5);assert.equal(app.$('#profit-chart-dialog').open,false);app.click('#profit-chart-toggle');assert.equal(app.$('#profit-chart-dialog').open,true);app.click('[data-action="profit-close"]');assert.equal(app.$('#profit-chart-dialog').open,false);
  app.click('[data-action="help"]');await delay(5);assert.equal(app.$('#help-title').textContent,'How calculations work');assert.match(app.$('#help-dialog').textContent,/Win rate = wins/);
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.d.documentElement.lang,'en');assert.equal(app.saved().accent,'purple');assert.equal(app.$('#profit-chart-dialog').open,false);assert.equal(app.$('#language-en').getAttribute('aria-pressed'),'true');
  app.click('#language-de');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#profit-chart-title').textContent,'Profitverlauf');assert.match(app.$('.navigation').textContent,/Übersicht/);assert.deepEqual(app.saved().bets,normalized);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: closed chart dialog/toggle, header order/flags, DE↔EN draft and enum preservation, all 14 persisted themes, failed preference writes, restart, English CSV/calendar labels and help.');
}
// The help button lives in the footer, not inside settings.
main().catch(error=>{console.error(error);process.exit(1);});
