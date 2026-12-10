/* Small local surfaces share placement and motion. No remote assets. */
const UISurfaces=(()=>{
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function place(node,anchor,{x=null,y=null,preferredWidth=320}={}){
    const r=anchor.getBoundingClientRect(),width=window.visualViewport?.width||innerWidth,height=window.visualViewport?.height||innerHeight;
    node.style.width=Math.max(0,Math.min(preferredWidth,width-16))+'px';
    const above=y===null&&height-r.bottom-14<Math.min(300,node.scrollHeight||300)&&r.top>height-r.bottom;
    node.style.maxHeight=Math.max(80,Math.min(410,y!==null?height-16:above?r.top-14:height-r.bottom-14))+'px';
    const h=node.offsetHeight||Math.min(node.scrollHeight||300,height-16),w=node.offsetWidth||Math.min(preferredWidth,width-16);
    node.style.left=Math.max(8,Math.min(width-w-8,x===null?r.left:x))+'px';
    node.style.top=Math.max(8,Math.min(height-h-8,y===null?(above?r.top-h-6:r.bottom+6):y))+'px';
    node.style.transformOrigin=above?'bottom left':'top left';return above;
  }
  function show(node,anchor,options={}){
    (anchor.closest('dialog[open]')||document.body).append(node);node.setAttribute('popover','manual');
    try{if(node.showPopover)node.showPopover();else node.removeAttribute('popover');}catch{node.removeAttribute('popover');}
    const above=place(node,anchor,options);
    if(!reduced?.matches)node._opening=node.animate?.([{opacity:0,transform:`translateY(${above?4:-4}px) scale(.97)`},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:180,easing:'cubic-bezier(.16,1,.3,1)'});
    return node;
  }
  function hide(node,{instant=false}={}){
    if(!node||node.classList.contains('is-closing'))return;
    node.classList.add('is-closing');node.inert=true;node.setAttribute('aria-hidden','true');
    const style=getComputedStyle(node),from={opacity:style.opacity,transform:style.transform};node._opening?.cancel();
    const done=()=>{try{node.hidePopover?.();}catch{}node.remove();};
    if(!instant&&!reduced?.matches&&node.animate){const a=node.animate([from,{opacity:0,transform:'scale(.98)'}],{duration:100,easing:'ease-out',fill:'forwards'});const timer=setTimeout(done,150);a?.finished?.then(()=>{clearTimeout(timer);done();},()=>{clearTimeout(timer);done();});}else done();
  }
  return {show,hide,place,get reduced(){return !!reduced?.matches;}};
})();
