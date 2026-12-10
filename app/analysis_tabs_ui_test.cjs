const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
const defaults=require('./internal/analysis/sites.json');
// An existing saved six-site list remains supported after the default change.
const sites=[...defaults.slice(0,2),{id:'outlier',name:'Outlier',mark:'O',url:'https://app.outlier.bet/NBA/trending/picks',description:'NBA · Trends & Picks'},...defaults.slice(2)];
async function main(){
  const app=boot({data:JSON.stringify({app:'AURUM',version:3,bets:[legacy],accent:'blue',language:'en'}),revision:'1'},{beforeParse(w){w.aurumDesktop.analysisCatalogLoad=async()=>({sites,revision:'existing'});w.aurumDesktop.analysisCatalogSave=async()=>{throw Error('must not save');};}});
  await until(()=>app.$('#global-stats').children.length===5);
  const n=app.w.aurumDesktop,pages=new Map(),loads=new Map(),calls=[];let active='',hides=0,closeFailure=false;
  const make=id=>({site:id,url:sites.find(s=>s.id===id).url,loaded:true,loading:false,ready:true,error:'',hostHeight:1000,canGoBack:false,canGoForward:false});
  n.analysisOpen=async(id,rect,fresh)=>{calls.push(['open',id,fresh]);active=id;if(!pages.has(id)||fresh){pages.set(id,make(id));loads.set(id,(loads.get(id)||0)+1);}return {...pages.get(id),ready:true};};
  n.analysisLayout=async()=>active?{...pages.get(active),ready:!pages.get(active)?.error}:{};
  n.analysisHide=async()=>{hides++;return true;};
  n.analysisClose=async id=>{if(closeFailure)throw Error('close failed');calls.push(['close',id]);pages.delete(id);if(active===id)active='';return true;};
  n.analysisCommand=async command=>{calls.push([command,active]);return {...pages.get(active),ready:true};};
  const slot=app.$('#analysis-viewport');slot.getBoundingClientRect=()=>({left:0,top:220,width:1200,height:parseFloat(slot.style.height)||700});
  const tab=id=>app.$('#analysis-tab-'+id),tabs=()=>app.d.querySelectorAll('#analysis-tabs [role="tab"]');
  async function settled(id){await until(()=>active===id&&tab(id)?.getAttribute('aria-selected')==='true'&&!tab(id).disabled);await delay(20);}
  async function open(id){app.click('.analysis-toolbar [data-analysis-action="catalog"]');app.click('#analysis-grid [data-analysis-action="open"][data-site="'+id+'"]');await settled(id);}
  function push(id,changes){Object.assign(pages.get(id),changes);app.w.dispatchEvent(new app.w.CustomEvent('aurum-analysis-state',{detail:{...pages.get(id),ready:id===active&&!pages.get(id).error}}));}
  app.click('.navigation [data-action="view-analysis"]');
  assert.ok(app.$('#analysis-tabsbar').classList.contains('hidden'));assert.equal(pages.size,0,'No provider preload');
  await open('outlier');assert.equal(tabs().length,1);const originalTab=tab('outlier');
  push('outlier',{url:'https://app.outlier.bet/NBA/players/tatum',canGoBack:true});
  await open('rotowire');assert.equal(tabs().length,2);assert.equal(pages.size,2);
  app.click('#analysis-tab-outlier');await settled('outlier');
  assert.equal(loads.get('outlier'),1);assert.match(app.$('#analysis-url').textContent,/players\/tatum/);assert.equal(app.$('#analysis-back').disabled,false);
  assert.equal(tab('outlier'),originalTab,'State changes retain tab DOM/focus targets');
  originalTab.focus();push('rotowire',{error:'network failed',loading:false,loaded:false});await delay(10);
  assert.equal(app.d.activeElement,originalTab);assert.equal(slot.classList.contains('is-ready'),true);assert.ok(tab('rotowire').parentElement.classList.contains('has-error'));
  app.click('#analysis-tab-rotowire');await settled('rotowire');assert.equal(loads.get('rotowire'),2,'Failed tab is freshly retried');
  app.click('#analysis-tab-outlier');await settled('outlier');
  const beforeHides=hides;app.click('[data-analysis-action="close-tab"][data-site="rotowire"]');await until(()=>!tab('rotowire'));
  assert.equal(active,'outlier');assert.equal(hides,beforeHides,'Background close leaves foreground alone');assert.equal(pages.size,1);
  await open('rotowire');assert.equal(loads.get('rotowire'),3);
  app.click('[data-analysis-action="close-tab"][data-site="rotowire"]');await until(()=>!tab('rotowire'));await settled('outlier');assert.equal(app.d.activeElement,tab('outlier'));
  for(const id of ['rotowire','statiq','oddsfilter','flashscore'])await open(id);
  assert.equal(tabs().length,5);assert.equal(pages.size,5);
  const firstCount=loads.get('statiq');await open('statiq');assert.equal(tabs().length,5);assert.equal(loads.get('statiq'),firstCount,'One retained tab per provider');
  const order=()=>Array.from(tabs(),button=>button.dataset.site),originalOrder=order(),beforeMoveCalls=calls.length,beforeMoveLoads=JSON.stringify([...loads]);
  const list=app.$('#analysis-tabs');list.getBoundingClientRect=()=>({left:0,right:700,width:700});
  for(const button of tabs())button.parentElement.getBoundingClientRect=()=>({left:order().indexOf(button.dataset.site)*140,width:130});
  // The retired HTML drag/drop path is suppressed; keyboard sorting uses the
  // same animated reorder controller as pointer sorting (tested separately).
  const oldDrag=new app.w.Event('dragstart',{bubbles:true,cancelable:true});tab('outlier').dispatchEvent(oldDrag);assert.equal(oldDrag.defaultPrevented,true);
  const alt=(id,key)=>tab(id).dispatchEvent(new app.w.KeyboardEvent('keydown',{key,altKey:true,bubbles:true,cancelable:true}));
  alt('outlier','ArrowRight');assert.deepEqual(order(),['rotowire','outlier','statiq','oddsfilter','flashscore']);
  push('rotowire',{canGoBack:true});await delay(10);assert.deepEqual(order(),['rotowire','outlier','statiq','oddsfilter','flashscore']);
  alt('outlier','ArrowLeft');
  assert.deepEqual(order(),originalOrder);alt('outlier','ArrowLeft');assert.deepEqual(order(),originalOrder,'No wrap at reorder boundary');
  assert.equal(active,'statiq');assert.equal(calls.length,beforeMoveCalls,'Reordering sends no navigation or close commands');assert.equal(JSON.stringify([...loads]),beforeMoveLoads);
  await until(()=>tab('outlier').getAttribute('data-tooltip')==='Drag to reorder · Alt + ←/→');
  tab('statiq').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'End',bubbles:true}));await settled('flashscore');
  tab('flashscore').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Home',bubbles:true}));await settled('outlier');
  tab('outlier').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));await settled('flashscore');
  tab('flashscore').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Delete',bubbles:true}));await until(()=>!tab('flashscore'));await settled('oddsfilter');
  assert.equal(app.$('#analysis-tabs').getAttribute('aria-label'),'Open research tabs');
  assert.equal(app.$('.analysis-new-tab').getAttribute('aria-label'),'Open another research site');
  assert.equal(app.$('.analysis-tab-close').getAttribute('aria-label'),'Close tab');
  await open('backedbystats');assert.equal(app.$('#analysis-url').textContent,'https://backedbystats.com/nba/');
  const newCard=app.$('[data-analysis-action="open"][data-site="backedbystats"]').closest('.analysis-card');assert.match(newCard.textContent,/NBA · Hit rates & trends/);
  await open('flashscore');assert.equal(tabs().length,6);assert.equal(pages.size,6);
  app.click('#analysis-tab-backedbystats');await settled('backedbystats');assert.equal(loads.get('backedbystats'),1,'New provider retains its page when switching');
  app.click('[data-analysis-action="close-tab"][data-site="flashscore"]');await until(()=>!tab('flashscore'));
  closeFailure=true;app.click('[data-analysis-action="close-tab"][data-site="outlier"]');await delay(40);assert.ok(tab('outlier'));assert.equal(pages.size,5);closeFailure=false;
  const count=tabs().length;app.click('[data-action="settings"]');await until(()=>app.$('#settings-dialog').open);app.click('#settings-dialog [data-close="settings-dialog"]');await delay(40);assert.equal(tabs().length,count);
  app.click('.navigation [data-action="view-tracker"]');await delay(25);app.click('.navigation [data-action="view-analysis"]');await delay(40);assert.equal(tabs().length,count);
  for(const id of ['outlier','rotowire','statiq','oddsfilter','backedbystats']){app.click('[data-analysis-action="close-tab"][data-site="'+id+'"]');await until(()=>!tab(id));await delay(30);}
  assert.equal(pages.size,0);assert.ok(app.$('#analysis-tabsbar').classList.contains('hidden'));assert.equal(app.$('#analysis-catalog').classList.contains('hidden'),false);assert.equal(app.d.body.classList.contains('is-analysis-viewer'),false);
  assert.equal(app.writes(),0);assert.equal(app.saved().bets[0].notes,legacy.notes);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: six retained tabs, Backed By Stats URL/translation, per-site URL/history, background errors, close/reopen/last close, keyboard navigation, dialogs and journal isolation.');
}
main().catch(error=>{console.error(error);process.exit(1);});
