const assert=require('node:assert/strict');const {boot,until,delay}=require('./ui_test.cjs');
async function main(){
  const app=boot({data:'',revision:'0'});await until(()=>app.$('#global-stats').children.length===5);
  app.click('.tracker-actions [data-action="add"]');assert.match(app.$('#bet-event').placeholder,/Tatum/);assert.match(app.$('#bet-home-team').placeholder,/Hertha BSC/);assert.match(app.$('#bet-away-team').placeholder,/Bayern München/);assert.match(app.$('#bet-pick').placeholder,/Hertha BSC/);assert.doesNotMatch(app.$('#bet-pick').placeholder,/Schalke/);
  app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));await delay(5);assert.match(app.$('#bet-event').placeholder,/e.g. Tatum/);assert.match(app.$('#bet-pick').placeholder,/Hertha BSC/);
  app.click('[data-bet-type="combo"]');await delay(5);for(const node of app.d.querySelectorAll('[data-leg-field="event"]'))assert.match(node.placeholder,/Tatum/);for(const node of app.d.querySelectorAll('[data-leg-field="choice"]'))assert.match(node.placeholder,/Hertha BSC/);
  assert.equal(app.saved().bets.length,0,'Examples never create real bets');assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();console.log('PASS: Tatum/Hertha examples in both languages and both bet forms, without adding real bets.');
}
main().catch(error=>{console.error(error);process.exit(1);});
