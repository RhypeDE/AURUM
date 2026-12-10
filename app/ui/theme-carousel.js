/* One accent row. Wheel input changes position, never the chosen theme. */
const ThemeCarousel=(()=>{
  function create({viewport,previous,next}) {
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let target=0,frame=0,lastTime=0;
    const max=()=>Math.max(0,viewport.scrollWidth-viewport.clientWidth);
    const clamp=value=>Math.max(0,Math.min(max(),value));
    function refresh(){
      const limit=max(),position=viewport.scrollLeft;
      previous.disabled=position<1;next.disabled=position>=limit-1;
      viewport.dataset.edge=limit<1?'both':position<1?'start':position>=limit-1?'end':'middle';
    }
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0;target=clamp(viewport.scrollLeft);refresh();}
    function tick(time){
      if(!viewport.clientWidth){stop();return;}
      target=clamp(target);
      const distance=target-viewport.scrollLeft,elapsed=lastTime?Math.min(40,time-lastTime):16;
      lastTime=time;
      if(Math.abs(distance)<1.1){viewport.scrollLeft=target;frame=0;lastTime=0;refresh();return;}
      viewport.scrollLeft+=distance*(1-Math.exp(-elapsed/48));
      refresh();frame=requestAnimationFrame(tick);
    }
    function move(value){
      target=clamp(value);
      if(reduced?.matches){if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0;viewport.scrollLeft=target;refresh();return;}
      if(!frame){lastTime=0;frame=requestAnimationFrame(tick);}
    }
    function step(){const items=viewport.querySelectorAll('.theme-choice');return items.length>1&&items[1].offsetLeft>items[0].offsetLeft?items[1].offsetLeft-items[0].offsetLeft:100;}
    function reveal(button){
      const outer=viewport.getBoundingClientRect(),inner=button.getBoundingClientRect();
      if(inner.left<outer.left)move(viewport.scrollLeft+inner.left-outer.left);
      else if(inner.right>outer.right)move(viewport.scrollLeft+inner.right-outer.right);
    }
    viewport.addEventListener('wheel',event=>{
      if(event.ctrlKey||!viewport.clientWidth||max()<1)return;
      const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
      if(!delta)return;
      const factor=event.deltaMode===1?16:event.deltaMode===2?viewport.clientWidth:1;
      const start=frame?target:viewport.scrollLeft,destination=clamp(start+delta*factor);
      // At the actual edge, ordinary vertical page scrolling can continue.
      if(Math.abs(destination-viewport.scrollLeft)<.7&&!frame)return;
      event.preventDefault();move(destination);
    },{passive:false});
    viewport.addEventListener('pointerdown',stop);
    viewport.addEventListener('scroll',refresh,{passive:true});
    viewport.addEventListener('focusin',event=>{const button=event.target.closest('.theme-choice');if(button)reveal(button);});
    viewport.addEventListener('keydown',event=>{
      if(event.altKey||event.ctrlKey||event.metaKey)return;
      const buttons=Array.from(viewport.querySelectorAll('.theme-choice')),index=buttons.indexOf(event.target);
      const direction=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
      if(!direction&&!['Home','End','PageDown','PageUp'].includes(event.key))return;
      event.preventDefault();
      if(index>=0&&(direction||event.key==='Home'||event.key==='End')){
        const to=event.key==='Home'?0:event.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,index+direction));
        buttons[to]?.focus({preventScroll:true});if(buttons[to])reveal(buttons[to]);
      }else move(event.key==='Home'?0:event.key==='End'?max():(frame?target:viewport.scrollLeft)+(direction?direction*step():(event.key==='PageUp'?-1:1)*viewport.clientWidth));
    });
    previous.addEventListener('click',()=>move((frame?target:viewport.scrollLeft)-step()));
    next.addEventListener('click',()=>move((frame?target:viewport.scrollLeft)+step()));
    // ResizeObserver is optional in lightweight renderers/tests.
    if(typeof ResizeObserver==='function')new ResizeObserver(()=>{stop();refresh();}).observe(viewport);
    reduced?.addEventListener('change',()=>{if(reduced.matches)move(target);});
    return {refresh,stop,reset(){stop();viewport.scrollLeft=0;target=0;refresh();}};
  }
  return {create};
})();
