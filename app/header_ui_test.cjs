/* jsdom checks fixed layout constraints, not actual pixel coordinates. */
const assert=require('node:assert/strict');
const {boot,until,delay}=require('./ui_test.cjs');
async function main(){
  const app=boot({data:JSON.stringify({app:'AURUM',version:3,bets:[],accent:'gold',language:'de'}),revision:'1'});
  await until(()=>app.$('#global-stats').children.length===5);
  const selectors=['.navigation','.navigation a:nth-child(1)','.navigation a:nth-child(2)','.navigation a:nth-child(3)','.top-actions','.language-switch','#language-de','#language-en','.top-actions > [data-action="settings"]','#save-badge'];
  const snapshot=()=>selectors.map(selector=>{const style=app.w.getComputedStyle(app.$(selector));return {display:style.display,width:style.width,height:style.height,columns:style.gridTemplateColumns,gap:style.gap};});
  const initial=snapshot();
  assert.equal(app.w.getComputedStyle(app.$('.top-actions')).display,'grid');
  assert.equal(app.w.getComputedStyle(app.$('.top-actions')).gridTemplateColumns,'74px 40px 180px');
  assert.equal(app.w.getComputedStyle(app.$('#save-badge')).width,'180px');
  for(const node of app.d.querySelectorAll('.navigation a')){assert.equal(app.w.getComputedStyle(node).width,'104px');assert.equal(app.w.getComputedStyle(node).height,'36px');}
  for(const language of ['en','de','en','de']){
    app.click('#language-'+language);await until(()=>!app.d.body.classList.contains('is-saving'));await delay(5);
    assert.equal(app.d.documentElement.lang,language);assert.deepEqual(snapshot(),initial);
  }
  for(const text of ['Wird gespeichert …','Saving …','Demo · nicht gespeichert','Speicherung prüfen']){
    app.$('#save-badge').textContent=text;await delay(5);assert.deepEqual(snapshot(),initial);
  }
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: fixed header/nav/control/status sizing is unchanged by DE/EN cycles and save/demo/error text; jsdom does not measure rendered positions.');
}
main().catch(error=>{console.error(error);process.exit(1);});
