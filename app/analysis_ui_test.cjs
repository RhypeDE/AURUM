const assert=require('node:assert/strict');const {boot,until,delay,legacy}=require('./ui_test.cjs');const sites=require('./internal/analysis/sites.json');
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:2,accent:'blue',bets:[legacy]}),revision:'1'};
 const app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);const calls=[];let fail=false,hold=null;
 const n=app.w.aurumDesktop;const state={site:'flashscore',url:sites.find(s=>s.id==='flashscore').url,ready:true,loading:false,canGoBack:false,canGoForward:false,error:''};
 const remembered=new Map();
 n.analysisOpen=async(id,rect)=>{calls.push(['open',id,rect]);if(hold)await hold;if(fail)throw Error('Webseitenansicht ist nicht verfügbar');if(state.site!==id){remembered.set(state.site,{...state});Object.assign(state,remembered.get(id)||{site:id,url:sites.find(s=>s.id===id).url});}return {...state};};
 n.analysisLayout=async rect=>{calls.push(['layout',rect]);return {...state};};n.analysisHide=async()=>{calls.push(['hide']);return true;};
 n.analysisCommand=async command=>{calls.push(['command',command]);return {...state};};n.analysisExternal=async id=>{calls.push(['external',id]);return true;};
 Object.defineProperty(app.w,'devicePixelRatio',{value:1.5});Object.defineProperty(app.w,'innerHeight',{value:800});
 const slot=app.$('#analysis-viewport');slot.getBoundingClientRect=()=>({left:0,top:170,width:940,height:parseFloat(slot.style.height)||600});
 app.click('.tracker-actions [data-action="add"]');app.fill('#bet-event','Mein offener Entwurf');
 app.click('.navigation [data-action="view-analysis"]');assert.equal(app.$('#page-title').textContent,'Analysen');assert.equal(app.d.querySelectorAll('.analysis-card').length,5);assert.deepEqual(Array.from(app.d.querySelectorAll('.analysis-card h2'),n=>n.textContent),['Flashscore','OddsFilter','RotoWire','StatIQ','Backed By Stats']);assert.ok(app.$('#global-stats').classList.contains('hidden'));assert.equal(app.$('.navigation [aria-current="page"]').textContent,'Analysen');
 for(const site of sites)assert.ok(Array.from(app.d.querySelectorAll('.analysis-card h2')).some(n=>n.textContent===site.name));
 app.click('[data-analysis-action="browser-site"][data-site="rotowire"]');await delay(5);assert.ok(calls.some(c=>c[0]==='external'&&c[1]==='rotowire'));
 app.click('[data-analysis-action="open"][data-site="flashscore"]');await until(()=>slot.classList.contains('is-ready'));assert.ok(app.d.body.classList.contains('is-analysis-viewer'));
 const opened=calls.find(c=>c[0]==='open');assert.equal(opened[1],'flashscore');assert.deepEqual(JSON.parse(JSON.stringify(opened[2])),{x:0,y:255,width:1410,height:945});
 assert.equal(app.$('#analysis-site-name').textContent,'Flashscore');assert.equal(app.$('#analysis-url').textContent,sites.find(s=>s.id==='flashscore').url);
 state.canGoBack=true;state.canGoForward=true;state.url='https://www.flashscore.de/basketball/?x=<img data-injected=x>';
 app.w.dispatchEvent(new app.w.CustomEvent('aurum-analysis-state',{detail:{...state}}));assert.equal(app.$('#analysis-back').disabled,false);assert.equal(app.$('[data-injected]'),null);
 for(const command of ['back','forward','reload','external']){app.click('[data-analysis-action="'+command+'"]');await delay(5);assert.ok(calls.some(c=>c[0]==='command'&&c[1]===command));}
 const hides=()=>calls.filter(c=>c[0]==='hide').length;let before=hides();app.click('[data-action="settings"]');await until(()=>hides()>before);assert.equal(app.$('#settings-dialog').open,true);
 const layouts=calls.filter(c=>c[0]==='layout').length;app.click('#settings-dialog [data-close="settings-dialog"]');await until(()=>calls.filter(c=>c[0]==='layout').length>layouts);
 before=hides();app.click('.navigation [data-action="view-tracker"]');await until(()=>hides()>before);assert.ok(!app.d.body.classList.contains('is-analysis-viewer'));assert.equal(app.$('#bet-event').value,'Mein offener Entwurf');assert.equal(app.$('#bet-editor').classList.contains('hidden'),false);assert.equal(app.$('#page-title').textContent,'AURUM - Dein Tracker');assert.ok(!app.$('#global-stats').classList.contains('hidden'));
 app.click('.navigation [data-action="view-analysis"]');await delay(30);assert.ok(app.d.body.classList.contains('is-analysis-viewer'));app.click('[data-analysis-action="catalog"]');assert.ok(!app.d.body.classList.contains('is-analysis-viewer'));
 // Reopening the current provider restores its page/history without requesting
 // a new navigation. Another provider still navigates to its own fixed link.
 let openCount=calls.filter(c=>c[0]==='open').length,layoutCount=calls.filter(c=>c[0]==='layout').length;
 const retainedURL=state.url;
 app.click('[data-analysis-action="open"][data-site="flashscore"]');await until(()=>slot.classList.contains('is-ready'));
 assert.equal(calls.filter(c=>c[0]==='open').length,++openCount,'Native activation selects the retained tab');
 await until(()=>calls.filter(c=>c[0]==='layout').length>layoutCount);
 assert.equal(app.$('#analysis-url').textContent,retainedURL);assert.equal(app.$('#analysis-back').disabled,false);
 app.click('[data-analysis-action="catalog"]');app.click('[data-analysis-action="open"][data-site="rotowire"]');
 await until(()=>slot.classList.contains('is-ready')&&state.site==='rotowire');
 assert.equal(calls.filter(c=>c[0]==='open').length,++openCount);
 assert.equal(app.$('#analysis-url').textContent,sites.find(s=>s.id==='rotowire').url);
 app.click('[data-analysis-action="catalog"]');app.click('[data-analysis-action="open"][data-site="flashscore"]');
 await until(()=>slot.classList.contains('is-ready')&&state.site==='flashscore');
 assert.equal(calls.filter(c=>c[0]==='open').length,++openCount);
 assert.equal(app.$('#analysis-url').textContent,retainedURL,'A different provider no longer displaces the prior page');
 app.click('[data-analysis-action="catalog"]');
 // A failed native initialization must still allow the exact shortcut in browser.
 fail=true;app.click('[data-analysis-action="open"][data-site="flashscore"]');await until(()=>app.$('#analysis-status').textContent.includes('nicht verfügbar'));assert.ok(!slot.classList.contains('is-ready'));app.click('[data-analysis-action="external"]');await delay(5);assert.ok(calls.some(c=>c[0]==='external'&&c[1]==='flashscore'));fail=false;
 app.click('[data-analysis-action="catalog"]');let release;hold=new Promise(resolve=>release=resolve);app.click('[data-analysis-action="open"][data-site="statiq"]');await until(()=>calls.some(c=>c[0]==='open'&&c[1]==='statiq'));
 app.click('.navigation [data-action="view-calendar"]');release();await delay(50);hold=null;assert.equal(app.$('#page-title').textContent,'Kalender');assert.ok(!app.d.body.classList.contains('is-analysis-viewer'));assert.equal(calls[calls.length-1][0],'hide');
 assert.equal(app.writes(),0);assert.equal(app.saved().bets[0].notes,legacy.notes);assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 console.log('PASS: five exact default shortcuts in requested order, internal browser commands, DPI layout, safe URL display, settings visibility, provider fallback, cancellation, preserved drafts and zero journal writes.');
}
main().catch(e=>{console.error(e);process.exit(1);});
