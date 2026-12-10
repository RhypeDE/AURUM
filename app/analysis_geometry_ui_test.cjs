const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
const sites=require('./internal/analysis/sites.json');
async function main(){
  const app=boot({data:JSON.stringify({app:'AURUM',version:3,bets:[legacy],accent:'blue',language:'de'}),revision:'1'});
  await until(()=>app.$('#global-stats').children.length===5);
  let hostHeight=1200,layouts=[];
  Object.defineProperty(app.w,'devicePixelRatio',{value:1.5});
  Object.defineProperty(app.w,'innerHeight',{value:800,writable:true});
  const state=()=>({site:'flashscore',url:sites.find(s=>s.id==='flashscore').url,ready:true,loaded:true,loading:false,error:'',hostHeight});
  const n=app.w.aurumDesktop;
  n.analysisOpen=async()=>state();n.analysisLayout=async rect=>{layouts.push({...rect});return state();};n.analysisHide=async()=>true;
  const slot=app.$('#analysis-viewport');
  slot.getBoundingClientRect=()=>({left:0,top:170,width:940,height:parseFloat(slot.style.height)||600});
  const resize=()=>app.w.dispatchEvent(new app.w.Event('resize'));
  const nativeResize=()=>app.w.dispatchEvent(new app.w.CustomEvent('aurum-analysis-state',{detail:state()}));
  app.click('.navigation [data-action="view-analysis"]');
  app.click('[data-analysis-action="open"][data-site="flashscore"]');
  await until(()=>layouts.length>0&&slot.classList.contains('is-ready'));
  assert.equal(parseFloat(slot.style.height),630);
  // A loaded native split shrinks only the trusted renderer. It must not
  // collapse the external page, or produce a resize/layout feedback loop.
  app.w.innerHeight=171;resize();await delay(60);
  assert.equal(parseFloat(slot.style.height),630);
  assert.equal(layouts.at(-1).height,945);
  assert.equal(layouts.at(-1).x,0);assert.equal(layouts.at(-1).width,1410);
  const style=app.w.getComputedStyle(slot);assert.equal(style.borderTopWidth,'0px');assert.equal(style.marginInline,'-20px');
  const count=layouts.length;await delay(60);assert.equal(layouts.length,count);
  // Native height-only changes must work even when the top strip has no resize.
  hostHeight=1500;nativeResize();await until(()=>layouts.at(-1).height===1245);
  assert.equal(parseFloat(slot.style.height),830);
  hostHeight=1050;nativeResize();await until(()=>layouts.at(-1).height===795);
  assert.equal(parseFloat(slot.style.height),530);
  app.click('[data-action="settings"]');await until(()=>app.$('#settings-dialog').open);
  app.w.innerHeight=700;resize();await delay(30);
  app.click('#settings-dialog [data-close="settings-dialog"]');await delay(60);
  assert.equal(parseFloat(slot.style.height),530);
  app.click('.navigation [data-action="view-tracker"]');await delay(30);
  assert.equal(app.writes(),0);assert.equal(app.saved().bets[0].notes,legacy.notes);
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: native host height survives clipped-renderer resize, height-only window changes, stable layout, settings and journal preservation.');
}
main().catch(error=>{console.error(error);process.exit(1);});
