/* Pointer-driven tab sorting. Native pages are never touched by this component. */
const TabMotion=(()=>{
  function create({list,getOrder,applyOrder,enabled=()=>true}){
    let gesture=null,frame=0,lastTime=0,suppressId='',suppressUntil=0;
    const animations=new Map(),ease='cubic-bezier(.2,.8,.2,1)';
    const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const nodes=()=>Array.from(list.children),nodeFor=id=>nodes().find(node=>node.dataset.site===id);
    const cancelAnimations=()=>{for(const animation of animations.values())animation.cancel();animations.clear();};
    const snapshot=()=>new Map(nodes().map(node=>[node,node.getBoundingClientRect()]));
    function animate(node,frames){
      if(reduced()||typeof node.animate!=='function')return;
      const animation=node.animate(frames,{duration:220,easing:ease});animations.set(node,animation);
      const done=()=>{if(animations.get(node)===animation)animations.delete(node);};animation.finished?.then(done,done);
    }
    function shift(order,exclude=''){
      const before=snapshot();cancelAnimations();applyOrder(order);
      for(const node of nodes()){
        if(node.dataset.site===exclude)continue;
        const old=before.get(node);if(!old)continue;
        const dx=old.left-node.getBoundingClientRect().left;
        if(Math.abs(dx)>.5)animate(node,[{transform:`translate3d(${dx}px,0,0)`},{transform:'translate3d(0,0,0)'}]);
      }
    }
    function finish(cancel=false){
      const state=gesture;if(!state)return;gesture=null;
      if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0;
      if(!state.dragging)return;
      const before=state.node.getBoundingClientRect();
      if(cancel)shift(state.order,state.id);
      state.node.classList.remove('is-dragging');state.node.style.removeProperty('--tab-drag-x');
      document.body.classList.remove('is-sorting-tabs');
      const dx=before.left-state.node.getBoundingClientRect().left;
      animate(state.node,[{transform:`translate3d(${dx}px,-3px,0) scale(1.02)`},{transform:'translate3d(0,0,0) scale(1)'}]);
      suppressId=state.id;suppressUntil=performance.now()+180;
      try{if(list.hasPointerCapture?.(state.pointerId))list.releasePointerCapture(state.pointerId);}catch{}
      state.node.querySelector('[role="tab"]')?.focus({preventScroll:true});
    }
    function paint(time){
      frame=0;const state=gesture;if(!state?.dragging)return;
      if(!enabled()||!state.node.isConnected){finish(true);return;}
      const dt=lastTime?Math.min(32,time-lastTime):16;lastTime=time;
      const box=list.getBoundingClientRect(),width=state.node.offsetWidth||state.width;
      const maxScroll=Math.max(0,list.scrollWidth-list.clientWidth),edge=36;
      const speed=state.x<box.left+edge?-Math.min(1,(box.left+edge-state.x)/edge):state.x>box.right-edge?Math.min(1,(state.x-box.right+edge)/edge):0;
      list.scrollLeft=Math.max(0,Math.min(maxScroll,list.scrollLeft+speed*dt*.65));
      const left=Math.max(box.left,Math.min(Math.max(box.left,box.right-width),state.x-state.grab));
      const center=state.x-state.grab-box.left+list.scrollLeft+width/2;
      const order=getOrder().slice(),index=order.indexOf(state.id);let target=index;
      // Stable slot centers plus a small deadband make reversing predictable:
      // animated neighbors cannot move the swap threshold under the pointer.
      while(target<order.length-1&&center>(state.centers[target]+state.centers[target+1])/2+4)target++;
      while(target>0&&center<(state.centers[target-1]+state.centers[target])/2-4)target--;
      if(target!==index){order.splice(index,1);order.splice(target,0,state.id);shift(order,state.id);}
      state.node.style.setProperty('--tab-drag-x',(left-box.left+list.scrollLeft-state.node.offsetLeft)+'px');
      frame=requestAnimationFrame(paint);
    }
    list.addEventListener('pointerdown',event=>{
      const button=event.target.closest('[role="tab"]');
      if(!enabled()||event.button!==0||event.isPrimary===false||!button)return;
      finish(true);const node=button.parentElement,rect=node.getBoundingClientRect();
      gesture={id:button.dataset.site,node,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,grab:event.clientX-rect.left,width:rect.width,order:getOrder().slice(),dragging:false};
    });
    list.addEventListener('pointermove',event=>{
      const state=gesture;if(!state||event.pointerId!==state.pointerId)return;
      state.x=event.clientX;
      if(!state.dragging){
        const dx=event.clientX-state.startX,dy=event.clientY-state.startY;
        if(Math.abs(dx)<6)return;if(Math.abs(dy)>Math.abs(dx)*1.5){gesture=null;return;}
        cancelAnimations();state.dragging=true;state.node.classList.add('is-dragging');document.body.classList.add('is-sorting-tabs');
        state.centers=nodes().map(node=>node.offsetLeft+node.offsetWidth/2);
        try{list.setPointerCapture?.(event.pointerId);}catch{finish(true);return;}
      }
      event.preventDefault();if(!frame)frame=requestAnimationFrame(paint);
    });
    list.addEventListener('pointerup',event=>{
      if(gesture?.pointerId!==event.pointerId)return;
      if(gesture.dragging){
        if(frame)cancelAnimationFrame(frame);frame=0;
        gesture.x=event.clientX;paint(performance.now());
      }
      finish();
    });
    list.addEventListener('pointercancel',event=>{if(gesture?.pointerId===event.pointerId)finish(true);});
    list.addEventListener('lostpointercapture',event=>{if(gesture?.pointerId===event.pointerId)finish(true);});
    list.addEventListener('dragstart',event=>event.preventDefault());
    list.addEventListener('click',event=>{const button=event.target.closest('[role="tab"]');if(button?.dataset.site===suppressId&&event.detail>0&&performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
    document.addEventListener('keydown',event=>{if(gesture?.dragging&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();finish(true);}},true);
    window.addEventListener('blur',()=>finish(true));window.addEventListener('resize',()=>finish(true));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true);});
    return {
      cancel:()=>finish(true),
      move(id,target,after=false){
        if(!enabled()||gesture?.dragging||id===target)return;
        const order=getOrder().filter(tab=>tab!==id),index=order.indexOf(target);
        if(!getOrder().includes(id)||index<0)return;
        order.splice(index+(after?1:0),0,id);shift(order);
        const button=nodeFor(id)?.querySelector('[role="tab"]');button?.focus({preventScroll:true});button?.scrollIntoView?.({block:'nearest',inline:'nearest'});
      }
    };
  }
  return {create};
})();
