const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
async function ready(reduced=false){
 const disk={data:JSON.stringify({app:'AURUM',version:5,currency:'EUR',accent:'blue',language:'de',bets:[legacy]}),revision:'1'};
 const app=boot(disk,{beforeParse(w){w.matchMedia=()=>({matches:reduced,addEventListener(){}});}});
 await until(()=>app.$('#global-stats').children.length===5);app.click('[data-action="settings"]');
 const v=app.$('#theme-palette');Object.defineProperty(v,'clientWidth',{value:500});Object.defineProperty(v,'scrollWidth',{value:1400});
 v.getBoundingClientRect=()=>({left:0,right:500});
 Array.from(v.children).forEach((button,index)=>{Object.defineProperty(button,'offsetLeft',{value:index*100});button.getBoundingClientRect=()=>({left:index*100-v.scrollLeft,right:index*100-v.scrollLeft+92});});
 v.dispatchEvent(new app.w.Event('scroll'));
 const wheel=(deltaY,options={})=>{const e=new app.w.WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true,...options});v.dispatchEvent(e);return e;};
 return {app,v,wheel};
}
async function main(){
 let {app,v,wheel}=await ready();
 assert.equal(app.$('#page-title').textContent,'AURUM - Dein Tracker');assert.equal(v.firstElementChild.id,'theme-gold');assert.equal(v.children.length,14);assert.equal(app.$('#theme-blue').getAttribute('aria-pressed'),'true');assert.equal(v.scrollLeft,0);
 assert.equal(app.$('[data-action="setup"]'),null);assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);assert.equal(app.$('#stake-favorites-summary').children.length,9);
 assert.equal(wheel(180).defaultPrevented,true);await delay(35);assert.ok(v.scrollLeft>0&&v.scrollLeft<180,'Wheel animates through intermediate positions');await until(()=>Math.abs(v.scrollLeft-180)<1.1);
 assert.equal(wheel(200).defaultPrevented,true);wheel(-70);await until(()=>Math.abs(v.scrollLeft-310)<1.1);assert.equal(app.writes(),0,'Scrolling must not select/persist a theme');assert.equal(app.saved().accent,'blue');
 const before=v.scrollLeft;assert.equal(wheel(100,{ctrlKey:true}).defaultPrevented,false);await delay(10);assert.ok(Math.abs(v.scrollLeft-before)<1.1);
 wheel(5000);await until(()=>v.scrollLeft===900);assert.equal(app.$('#theme-next').disabled,true);assert.equal(wheel(100).defaultPrevented,false,'Page scrolling is free at the final edge');
 wheel(-5000);await until(()=>v.scrollLeft===0);assert.equal(app.$('#theme-previous').disabled,true);assert.equal(wheel(-100).defaultPrevented,false);
 wheel(0,{deltaX:120});await until(()=>Math.abs(v.scrollLeft-120)<1.1);app.click('#theme-next');await until(()=>Math.abs(v.scrollLeft-220)<1.1);
 v.focus();v.dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));await until(()=>v.scrollLeft===900);v.dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));await until(()=>v.scrollLeft===0);
 app.$('#theme-gold').focus();app.$('#theme-gold').dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));assert.equal(app.d.activeElement.id,'theme-yellow');assert.equal(app.saved().accent,'blue');
 app.click('[data-action="stake-favorites-toggle"]');app.fill('#stake-favorite-0','99');app.click('[data-action="stake-favorites-toggle"]');assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);assert.equal(app.writes(),0);app.click('[data-action="stake-favorites-toggle"]');assert.equal(app.$('#stake-favorite-0').value,'5,00','Cancel restores the saved amounts');
 app.fill('#stake-favorite-0','7,50');app.click('[data-action="stake-favorites-save"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);assert.match(app.$('#stake-favorites-summary').textContent,/7,50/);assert.equal(app.saved().bets[0].event,legacy.event);
 app.click('[data-close="settings-dialog"]');app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#page-title').textContent,'AURUM - Your Tracker');assert.equal(app.$('#page-subtitle').textContent,'Every bet. Every result.');app.click('[data-action="settings"]');assert.equal(v.scrollLeft,0);assert.equal(app.$('#stake-favorites-toggle-label').textContent,'Edit');assert.match(app.$('#theme-carousel-hint').textContent,/Scroll or use the arrows/);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 ({app,v,wheel}=await ready(true));wheel(240);assert.equal(v.scrollLeft,240,'Reduced motion has no delayed animation');assert.equal(app.writes(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 console.log('PASS: accent wheel inertia/reversal/edges/zoom/horizontal/keyboard/reduced motion without saves, Gold-first open, compact favourites cancel/save, removed setup and DE/EN tracker heading.');
}
main().catch(e=>{console.error(e);process.exit(1);});
