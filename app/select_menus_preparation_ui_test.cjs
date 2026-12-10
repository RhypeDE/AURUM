const assert=require('node:assert/strict');const {boot,until,delay,legacy}=require('./ui_test.cjs');
async function main(){
 const idle=new Map(),created=[];let serial=0;
 const app=boot({data:JSON.stringify({app:'AURUM',version:5,currency:'EUR',accent:'blue',language:'de',bets:[legacy]}),revision:'1'},{beforeParse(w){
  w.requestIdleCallback=fn=>{idle.set(++serial,fn);return serial;};
  const create=w.document.createElement.bind(w.document);w.document.createElement=(...args)=>{const n=create(...args);created.push(n);return n;};
  const rects=w.HTMLElement.prototype.getClientRects,rect=w.HTMLElement.prototype.getBoundingClientRect;
  w.HTMLElement.prototype.getClientRects=function(){return this.matches('.select-trigger')?[this.getBoundingClientRect()]:rects.call(this);};
  w.HTMLElement.prototype.getBoundingClientRect=function(){return this.matches('.select-trigger')?{x:20,y:100,left:20,right:195,top:100,bottom:140,width:175,height:40}:rect.call(this);};
 }});
 const drain=()=>{let turns=0;while(idle.size){assert.ok(++turns<25,'Preparation must finish instead of requeueing disabled/hidden controls');const jobs=Array.from(idle);idle.clear();for(const [,fn]of jobs)fn({timeRemaining:()=>10});}};
 await until(()=>app.$('#filter-status-control'));await delay(5);drain();
 assert.ok(created.filter(n=>n.matches('.select-menu')).length>=3,'Visible filter menus prepared before interaction');assert.equal(app.$('.select-menu'),null,'Preparation never inserts a hidden popup or opens an accessible menu');assert.equal(app.$('#filter-status-control').getAttribute('aria-expanded'),'false');assert.equal(app.writes(),0);
 created.length=0;app.click('#filter-status-control');assert.equal(created.filter(n=>n.matches('.select-menu,.select-option')).length,0,'First open reuses the prepared nodes');assert.equal(app.$('.select-menu').querySelectorAll('[aria-selected="true"]').length,1);app.$('#filter-status-control').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 await delay(5);drain();
 const source=app.$('#filter-status');source.options[1].label='Offene Tipps';source.options[2].disabled=true;source.selectedIndex=3;await delay(5);drain();created.length=0;app.click('#filter-status-control');assert.match(app.$('.select-menu').textContent,/Offene Tipps/);assert.equal(app.$('.select-option[data-index="2"]').getAttribute('aria-disabled'),'true');assert.equal(app.$('.select-option[data-index="3"]').getAttribute('aria-selected'),'true');assert.equal(created.filter(n=>n.matches('.select-menu,.select-option')).length,0,'Changed options invalidate and reprepare off the click path');app.$('#filter-status-control').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 const empty=app.d.createElement('select');empty.id='empty-for-test';app.$('#bets-section').append(empty);await delay(5);drain();assert.equal(app.$('#empty-for-test-control').disabled,true);
 source.options[1].removeAttribute('label');source.options[2].disabled=false;source.selectedIndex=0;app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));await delay(5);drain();app.click('#filter-status-control');assert.match(app.$('.select-menu').textContent,/All results.*Pending.*Won.*Lost/s);assert.equal(app.writes(),1,'Only explicit language preference saves');assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 console.log('PASS: idle preparation stays detached, first open reuses rows, cache invalidates for labels/disabled options/locale, selection stays current, disabled menus do not loop and preparation never saves.');
}
main().catch(e=>{console.error(e);process.exit(1);});
