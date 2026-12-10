const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require(process.env.AURUM_JSDOM_PATH||'jsdom');
function boot({reduced=false,width=700}={}){
  const dom=new JSDOM('<body><div id="tabs"></div></body>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,list=w.document.getElementById('tabs');
  let order=['a','b','c','d','e'],now=0,frameId=0,canStart=true;const pending=new Map(),animations=[],map=new Map();
  w.requestAnimationFrame=fn=>{pending.set(++frameId,fn);return frameId;};w.cancelAnimationFrame=id=>pending.delete(id);w.matchMedia=()=>({matches:reduced});w.performance.now=()=>now;
  let captured=false;list.setPointerCapture=()=>{captured=true;};list.hasPointerCapture=()=>captured;list.releasePointerCapture=()=>{captured=false;};
  list.getBoundingClientRect=()=>({left:100,right:100+width,width});Object.defineProperty(list,'clientWidth',{get:()=>width});Object.defineProperty(list,'scrollWidth',{get:()=>order.length*128-8});
  for(const id of order){const node=w.document.createElement('div');node.dataset.site=id;node.className='analysis-tab';node.innerHTML=`<button role="tab" data-site="${id}">${id}</button><button class="close">x</button>`;map.set(id,node);list.append(node);
    Object.defineProperty(node,'offsetLeft',{get:()=>order.indexOf(id)*128});Object.defineProperty(node,'offsetWidth',{value:120});
    node.getBoundingClientRect=()=>({left:100+node.offsetLeft-list.scrollLeft+(parseFloat(node.style.getPropertyValue('--tab-drag-x'))||0),width:120});
    node.animate=(frames,options)=>{const a={id,frames,options,canceled:false,finished:Promise.resolve(),cancel(){this.canceled=true;}};animations.push(a);return a;};
  }
  w.eval(fs.readFileSync(__dirname+'/ui/tab-motion.js','utf8')+'\nwindow.installMotion=TabMotion.create;');
  const motion=w.installMotion({list,getOrder:()=>order,applyOrder:next=>{order=Array.from(next);for(const id of order)list.append(map.get(id));},enabled:()=>canStart});
  const tab=id=>map.get(id).querySelector('[role="tab"]');
  function event(type,id,x,y=20,pointerId=1,extra={}){const target=id?tab(id):list,e=new w.Event(type,{bubbles:true,cancelable:true});for(const [k,v]of Object.entries({clientX:x,clientY:y,pointerId,button:0,isPrimary:true,...extra}))Object.defineProperty(e,k,{value:v});target.dispatchEvent(e);return e;}
  function tick(count=1){for(let i=0;i<count;i++){now+=16;const callbacks=Array.from(pending.values());pending.clear();callbacks.forEach(fn=>fn(now));}}
  return {dom,w,list,map,tab,event,tick,motion,animations,order:()=>order,pending,enabled:value=>canStart=value,captured:()=>captured};
}
async function main(){
  const app=boot();const original=app.order().slice();
  // Ordinary clicks, close buttons and sub-threshold motion must remain clicks.
  app.event('pointerdown','a',110);app.event('pointermove','a',113);app.tick();app.event('pointerup','a',113);assert.deepEqual(app.order(),original);assert.equal(app.animations.length,0);
  app.event('pointerdown','a',110);app.event('pointermove','a',430);app.tick();
  assert.deepEqual(app.order(),['b','c','a','d','e']);assert.equal(app.captured(),true);assert.ok(app.map.get('a').classList.contains('is-dragging'));assert.ok(app.animations.some(a=>a.id==='b'&&a.options.duration===220));
  const continuous=app.map.get('a').getBoundingClientRect().left;assert.equal(continuous,420,'Dragged tab follows the pointer after DOM reordering');
  app.tick(5);assert.deepEqual(app.order(),['b','c','a','d','e'],'Stationary pointer does not oscillate');assert.equal(app.map.get('a').getBoundingClientRect().left,continuous);
  app.event('pointerup',null,430);assert.equal(app.captured(),false);assert.equal(app.map.get('a').classList.contains('is-dragging'),false);assert.equal(app.pending.size,0);assert.equal(app.w.document.activeElement,app.tab('a'));
  const click=new app.w.MouseEvent('click',{bubbles:true,cancelable:true,detail:1});app.tab('a').dispatchEvent(click);assert.equal(click.defaultPrevented,true,'Drop cannot activate/navigate a tab');
  // Reverse movement, Escape, lost capture, blur and pointer identity.
  const committed=app.order().slice();app.event('pointerdown','e',622);app.event('pointermove','e',90);app.tick();assert.equal(app.order()[0],'e');
  app.w.document.dispatchEvent(new app.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert.deepEqual(app.order(),committed);assert.equal(app.pending.size,0);
  app.event('pointerdown','d',494);app.event('pointermove','d',130,20,2);app.tick();assert.deepEqual(app.order(),committed,'Second pointer is ignored');app.event('pointermove','d',130);app.tick();app.event('lostpointercapture',null,130);assert.deepEqual(app.order(),committed);
  app.event('pointerdown','e',622);app.event('pointermove','e',130);app.tick();app.w.dispatchEvent(new app.w.Event('blur'));assert.deepEqual(app.order(),committed);assert.equal(app.pending.size,0);
  app.enabled(false);app.event('pointerdown','a',366);app.event('pointermove','a',130);app.tick();assert.deepEqual(app.order(),committed);app.enabled(true);
  app.motion.move('e','b');assert.equal(app.order()[0],'e');assert.equal(app.w.document.activeElement,app.tab('e'));assert.ok(app.animations.every(a=>a.frames.every(f=>!String(f.transform).includes('NaN'))));
  app.dom.window.close();
  const fast=boot();fast.event('pointerdown','a',110);fast.event('pointermove','a',430);fast.event('pointerup',null,430);assert.deepEqual(fast.order(),['b','c','a','d','e'],'Release flushes the last move even before the next animation frame');assert.equal(fast.pending.size,0);fast.dom.window.close();
  const noCapture=boot();noCapture.list.setPointerCapture=()=>{throw Error('capture unavailable');};noCapture.event('pointerdown','a',110);noCapture.event('pointermove','a',430);assert.deepEqual(noCapture.order(),original);assert.equal(noCapture.pending.size,0);assert.equal(noCapture.map.get('a').classList.contains('is-dragging'),false);noCapture.dom.window.close();
  const small=boot({width:280});small.event('pointerdown','a',110);small.event('pointermove','a',375);small.tick(80);assert.ok(small.list.scrollLeft>0,'Edge scrolling advances the strip');assert.equal(small.order().at(-1),'a','Last slot remains reachable');small.event('pointerup',null,375);assert.equal(small.pending.size,0);small.dom.window.close();
  const calm=boot({reduced:true});calm.event('pointerdown','a',110);calm.event('pointermove','a',430);calm.tick();calm.event('pointerup',null,430);assert.deepEqual(calm.order(),['b','c','a','d','e']);assert.equal(calm.animations.length,0,'Reduced motion skips settling/sibling animations');calm.dom.window.close();
  console.log('PASS: pointer threshold/capture, live reordering without oscillation, FLIP/snap frames, reverse/cancel/blur/lost capture, click suppression, edge scroll and reduced motion.');
}
main().catch(error=>{console.error(error);process.exit(1);});
