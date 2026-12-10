const assert=require('node:assert/strict');const {boot,until,delay,legacy}=require('./ui_test.cjs');const sites=require('./internal/analysis/sites.json');
async function main(){
  const app=boot({data:JSON.stringify({app:'AURUM',version:3,bets:[legacy],accent:'gold',language:'de'}),revision:'1'},{beforeParse(w){const timer=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timer(fn,ms===30000?65:ms,...args);}});
  await until(()=>app.$('#global-stats').children.length===5);
  let state={site:'flashscore',url:sites.find(s=>s.id==='flashscore').url,ready:false,loaded:false,loading:true,error:'',canGoBack:false,canGoForward:false},opens=0,hides=0;
  const n=app.w.aurumDesktop;n.analysisOpen=async id=>{opens++;state={...state,site:id,ready:false,loaded:false,loading:true,error:''};return {...state};};n.analysisLayout=async()=>({...state});n.analysisHide=async()=>{hides++;return true;};n.analysisCommand=async()=>{state={...state,ready:false,loaded:false,loading:true};return {...state};};n.analysisExternal=async()=>true;
  const slot=app.$('#analysis-viewport');slot.getBoundingClientRect=()=>({left:20,top:170,width:900,height:600});
  const push=changes=>{state={...state,...changes};app.w.dispatchEvent(new app.w.CustomEvent('aurum-analysis-state',{detail:{...state}}));};
  app.click('.navigation [data-action="view-analysis"]');app.click('[data-analysis-action="open"][data-site="flashscore"]');await until(()=>opens===1);await delay(5);
  assert.equal(slot.classList.contains('is-ready'),false);assert.match(app.$('.analysis-loading p').textContent,/geladen/);
  push({ready:true,loaded:true,loading:false});assert.equal(slot.classList.contains('is-ready'),true);await delay(85);assert.equal(app.$('#analysis-recovery').classList.contains('hidden'),true,'Completed navigation clears its deadline');
  push({ready:false,loaded:false,loading:false,error:'Die Seite konnte nicht geladen werden. Bei Bedarf im Browser öffnen.'});assert.equal(slot.classList.contains('is-ready'),false);assert.equal(app.$('#analysis-recovery').classList.contains('hidden'),false);assert.ok(hides>0);
  push({ready:true,loaded:true,error:''});assert.equal(slot.classList.contains('is-ready'),false,'A late success cannot reveal a failed/hidden surface');assert.ok(app.$('#analysis-tab-flashscore').parentElement.classList.contains('has-error'),'Late success cannot clear a failed tab marker');
  app.click('#analysis-recovery [data-analysis-action="retry"]');await until(()=>opens===2);push({ready:true,loaded:true,loading:false});assert.equal(slot.classList.contains('is-ready'),true);
  app.click('[data-analysis-action="reload"]');await until(()=>!slot.classList.contains('is-ready'));await until(()=>app.$('#analysis-status').textContent.includes('zu lange'));assert.equal(app.$('#analysis-recovery').classList.contains('hidden'),false);assert.equal(slot.classList.contains('is-ready'),false);
  // Retry recovers, and switching tabs during a load cannot expose late content.
  app.click('#analysis-recovery [data-analysis-action="retry"]');await until(()=>opens===3);app.click('.navigation [data-action="view-calendar"]');push({ready:true,loaded:true,loading:false});await delay(85);assert.ok(!app.d.body.classList.contains('is-analysis-viewer'));
  assert.equal(app.writes(),0);assert.equal(app.saved().bets[0].notes,legacy.notes);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: controller creation does not hide loading UI; native success/error, 30s navigation timeout, retry, late events and tab cancellation preserve the journal.');
}
main().catch(error=>{console.error(error);process.exit(1);});
