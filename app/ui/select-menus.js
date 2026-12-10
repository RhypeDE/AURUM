/* Select-only combobox UI. Native selects remain the sole value/event model. */
const SelectMenus=(()=>{
  const entries=new Map();let serial=0,active=null,queued=false,positionFrame=0,started=false,prepareJob=0;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const $=tag=>document.createElement(tag);
  const chevron='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
  const check='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
  function attr(node,name,value){if(value===null){if(node.hasAttribute(name))node.removeAttribute(name);}else if(node.getAttribute(name)!==String(value))node.setAttribute(name,String(value));}
  function text(node,value){if(node.textContent!==value)node.textContent=value;}
  function options(select){return Array.from(select.options,(o,index)=>({index,value:o.value,label:o.label||o.textContent,disabled:o.disabled||o.parentElement?.disabled===true}));}
  function available(entry){return entry.select.isConnected&&!entry.select.disabled&&!entry.select.closest('.hidden,[hidden],dialog:not([open])')&&!document.body.classList.contains('is-saving');}
  function enable(entry){return entry.items.filter(item=>!item.disabled).map(item=>item.index);}
  function close({focus=false,instant=false}={}){
    const state=active;if(!state)return;active=null;
    attr(state.entry.button,'aria-expanded','false');attr(state.entry.button,'aria-activedescendant',null);attr(state.entry.button,'aria-controls',null);
    state.menu.classList.add('is-closing');state.menu.inert=true;state.menu.setAttribute('aria-hidden','true');
    const computed=getComputedStyle(state.menu),from={opacity:computed.opacity,transform:computed.transform==='none'?'translateY(0) scale(1)':computed.transform};
    state.openAnimation?.cancel();
    const remove=()=>{try{state.menu.hidePopover?.();}catch{}state.menu.remove();};
    if(!instant&&!reduced?.matches&&state.menu.animate){
      const animation=state.menu.animate([from,{opacity:0,transform:`translateY(${state.above?2:-2}px) scale(.98)`}],{duration:110,easing:'ease-out',fill:'forwards'});
      const timer=setTimeout(remove,160);animation?.finished?.then(()=>{clearTimeout(timer);remove();},()=>{clearTimeout(timer);remove();});
    }else remove();
    if(focus&&state.entry.button.isConnected&&!state.entry.button.disabled)state.entry.button.focus({preventScroll:true});
    queuePreparation();
  }
  function position(){
    if(!active)return;
    const state=active,{button}=state.entry;
    if(!available(state.entry)){close({instant:true});return;}
    const modal=Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    if(modal&&!modal.contains(button)){close({instant:true});return;}
    const rect=button.getBoundingClientRect(),vw=window.visualViewport?.width||innerWidth,vh=window.visualViewport?.height||innerHeight;
    // Test DOMs have no layout. Real windows close a menu whose control left view.
    if((rect.width||rect.height)&&(rect.bottom<0||rect.top>vh||rect.right<0||rect.left>vw)){close({instant:true});return;}
    const width=Math.max(0,Math.min(vw-16,Math.max(rect.width,state.entry.widthHint)));
    const below=vh-rect.bottom-14,above=rect.top-14;
    state.menu.style.width=width+'px';
    const contentHeight=state.menu.scrollHeight;
    state.above=below<Math.min(220,contentHeight||220)&&above>below;
    const room=Math.max(40,Math.min(320,state.above?above:below));
    state.menu.style.maxHeight=room+'px';
    // Border-box height from one content measurement; do not force a second
    // layout between the max-height and position writes.
    const height=Math.min(room,contentHeight+2);
    const left=Math.max(8,Math.min(vw-width-8,rect.left));
    const top=Math.max(8,Math.min(vh-height-8,state.above?rect.top-height-6:rect.bottom+6));
    state.menu.style.left=left+'px';state.menu.style.top=top+'px';state.menu.style.transformOrigin=state.above?'bottom left':'top left';
    state.menu.dataset.side=state.above?'above':'below';
  }
  function queuePosition(){if(!positionFrame)positionFrame=requestAnimationFrame(()=>{positionFrame=0;position();});}
  function highlight(index,{scroll=true}={}){
    if(!active)return;
    const state=active,item=state.entry.items.find(item=>item.index===index);if(!item||item.disabled)return;
    state.index=index;
    for(const row of state.menu.children)row.classList.toggle('is-highlighted',Number(row.dataset.index)===index);
    const row=state.menu.querySelector(`[data-index="${index}"]`);if(!row)return;
    attr(state.entry.button,'aria-activedescendant',row.id);
    if(scroll){const r=row.getBoundingClientRect(),m=state.menu.getBoundingClientRect();if(r.top<m.top+6)state.menu.scrollTop-=m.top+6-r.top;else if(r.bottom>m.bottom-6)state.menu.scrollTop+=r.bottom-m.bottom+6;}
  }
  function paint(state){
    state.menu.replaceChildren();
    for(const item of state.entry.items){
      const row=$('div');row.className='select-option';row.id=state.id+'-'+item.index;row.dataset.index=String(item.index);row.setAttribute('role','option');row.setAttribute('aria-selected',String(item.index===state.entry.select.selectedIndex));
      if(item.disabled)row.setAttribute('aria-disabled','true');
      const mark=$('span');mark.className='select-option-check';mark.innerHTML=check;
      const label=$('span');label.className='select-option-text';label.dataset.userText='';label.textContent=item.label;
      row.append(mark,label);state.menu.append(row);
    }
  }
  function prepare(entry){
    if(entry.prepared||active?.entry===entry||!available(entry)||entry.button.disabled)return;
    const menu=$('div'),id='aurum-select-menu-'+(++serial);menu.className='select-menu';menu.id=id;menu.setAttribute('role','listbox');menu.setAttribute('aria-labelledby',entry.label.id);menu.setAttribute('popover','manual');
    const state={entry,menu,id,index:entry.select.selectedIndex,above:false,typed:'',typedAt:0};paint(state);
    menu.addEventListener('pointerdown',event=>{if(active===state&&event.target.closest('[role="option"]'))event.preventDefault();});
    menu.addEventListener('pointermove',event=>{const row=event.target.closest('[role="option"]');if(active===state&&row)highlight(Number(row.dataset.index),{scroll:false});});
    menu.addEventListener('click',event=>{const row=event.target.closest('[role="option"]');if(active===state&&row)choose(Number(row.dataset.index));});
    entry.prepared=state;
  }
  function queuePreparation(){
    if(prepareJob||document.hidden)return;
    const run=deadline=>{
      prepareJob=0;if(!window.document?.documentElement)return;
      const candidates=Array.from(entries.values()).filter(entry=>!entry.prepared&&active?.entry!==entry&&available(entry)&&!entry.button.disabled&&entry.button.getClientRects().length);
      let count=0;
      for(const entry of candidates){
        if(count>=2||count&&deadline?.timeRemaining()<3)break;
        const rect=entry.button.getBoundingClientRect();
        if(rect.bottom<0||rect.top>innerHeight)continue;
        prepare(entry);count++;
      }
      if(candidates.some(entry=>!entry.prepared&&entry.button.getBoundingClientRect().bottom>=0&&entry.button.getBoundingClientRect().top<=innerHeight))queuePreparation();
    };
    prepareJob=window.requestIdleCallback?window.requestIdleCallback(run,{timeout:500}):setTimeout(run,80);
  }
  function choose(index){
    const state=active;if(!state||!available(state.entry)||!state.entry.items.some(item=>item.index===index&&!item.disabled))return;
    const select=state.entry.select,changed=select.selectedIndex!==index;
    close({focus:true});
    if(changed){select.selectedIndex=index;sync(state.entry);select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}
    refresh();
  }
  function open(entry){
    if(!available(entry)||entry.button.disabled)return;
    if(active?.entry===entry){close({focus:true});return;}
    document.dispatchEvent(new CustomEvent('aurum-overlay-opening',{detail:{owner:'select'}}));close({instant:true});sync(entry);
    prepare(entry);const state=entry.prepared;if(!state)return;entry.prepared=null;
    const {menu,id}=state;active=state;state.index=entry.select.selectedIndex;
    for(const row of menu.children)attr(row,'aria-selected',String(Number(row.dataset.index)===entry.select.selectedIndex));
    (entry.select.closest('dialog[open]')||document.body).append(menu);
    try{if(menu.showPopover)menu.showPopover();else menu.removeAttribute('popover');}catch{menu.removeAttribute('popover');}
    attr(entry.button,'aria-expanded','true');attr(entry.button,'aria-controls',id);
    position();if(active!==state)return;
    const enabled=enable(entry);if(!enabled.includes(state.index))state.index=enabled[0]??-1;
    highlight(state.index);entry.button.focus({preventScroll:true});
    if(!reduced?.matches)state.openAnimation=menu.animate?.([{opacity:0,transform:`translateY(${state.above?4:-4}px) scale(.965)`},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:185,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  function key(entry,event){
    if(event.altKey||event.ctrlKey||event.metaKey||!available(entry))return;
    const navigation=['ArrowDown','ArrowUp','Home','End','PageDown','PageUp'].includes(event.key);
    const commit=event.key==='Enter'||event.key===' ';
    const printable=event.key.length===1&&!commit;
    if(!navigation&&!commit&&!printable)return;
    event.preventDefault();
    const wasOpen=active?.entry===entry;
    if(!wasOpen){open(entry);if(!active)return;}
    const ids=enable(entry),at=ids.indexOf(active.index);
    if(commit){if(wasOpen)choose(active.index);return;}
    if(printable){
      const now=performance.now();active.typed=(now-active.typedAt<650?active.typed:'')+event.key.toLocaleLowerCase();active.typedAt=now;
      const query=Array.from(active.typed).every(c=>c===active.typed[0])?active.typed[0]:active.typed;
      const start=query.length===1?at+1:at;
      for(let offset=0;offset<ids.length;offset++){const index=ids[(Math.max(0,start)+offset)%ids.length],item=entry.items[index];if(item.label.toLocaleLowerCase().startsWith(query)){highlight(index);break;}}
      return;
    }
    if(event.key==='Home')highlight(ids[0]);else if(event.key==='End')highlight(ids.at(-1));
    else if(wasOpen||event.key.startsWith('Page'))highlight(ids[Math.max(0,Math.min(ids.length-1,at+(event.key==='ArrowUp'?-1:event.key==='PageUp'?-5:event.key==='PageDown'?5:1)))]);
  }
  function sync(entry){
    const {select,button}=entry;entry.items=options(select);
    const signature=JSON.stringify(entry.items),changed=signature!==entry.signature;entry.signature=signature;
    if(changed){entry.prepared=null;entry.widthHint=Math.min(360,Math.max(180,Math.max(0,...entry.items.map(item=>item.label.length))*6.6+54));}
    const chosen=select.options[select.selectedIndex];text(entry.value,chosen?.label||chosen?.textContent||I18n.t('Bitte wählen'));
    const label=select.getAttribute('aria-label')||Array.from(select.labels||[],l=>l.textContent.trim()).join(' ')||I18n.t('Auswahl');text(entry.label,label);
    const disabled=select.disabled||!enable(entry).length;if(button.disabled!==disabled)button.disabled=disabled;
    attr(button,'aria-describedby',select.getAttribute('aria-describedby'));attr(button,'aria-invalid',select.getAttribute('aria-invalid'));attr(button,'aria-required',select.required?'true':null);
    const hidden=select.hidden||select.classList.contains('hidden');if(entry.wrapper.hidden!==hidden)entry.wrapper.hidden=hidden;
    if(active?.entry===entry){if(!available(entry)||disabled){close({instant:true});return;}if(changed){paint(active);const ids=enable(entry);highlight(ids.includes(active.index)?active.index:ids[0]);}else for(const row of active.menu.children)attr(row,'aria-selected',String(Number(row.dataset.index)===select.selectedIndex));}
  }
  function enhance(select){
    const wrapper=$('span'),button=$('button'),value=$('span'),label=$('span'),arrow=$('span');
    if(!select.id)select.id='aurum-select-'+(++serial);
    wrapper.className='select-field';wrapper.dataset.selectId=select.id;
    button.className='select-trigger';button.type='button';button.id=select.id+'-control';button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');button.dataset.userText='';
    value.className='select-trigger-value';value.id='aurum-select-value-'+select.id;label.className='sr-only';label.id='aurum-select-label-'+select.id;label.dataset.userText='';
    arrow.className='select-trigger-arrow';arrow.innerHTML=chevron;
    button.setAttribute('aria-labelledby',label.id+' '+value.id);button.append(value,arrow);
    select.before(wrapper);wrapper.append(select,label,button);select.classList.add('select-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    const entry={select,wrapper,button,value,label,signature:'',items:[]};entries.set(select,entry);
    button.addEventListener('click',()=>open(entry));button.addEventListener('keydown',event=>key(entry,event));
    button.addEventListener('pointerenter',()=>prepare(entry));button.addEventListener('focus',()=>prepare(entry));
    select.addEventListener('focus',()=>button.focus({preventScroll:true}));
    select.addEventListener('click',event=>{event.preventDefault();open(entry);});
    select.addEventListener('change',()=>sync(entry));select.addEventListener('input',()=>sync(entry));sync(entry);
  }
  function refresh(){
    if(!window.document?.documentElement)return;started=true;
    for(const [select,entry]of entries)if(!select.isConnected){if(active?.entry===entry)close({instant:true});entries.delete(select);}
    for(const select of document.querySelectorAll('select:not([multiple])'))if(!entries.has(select)&&select.size<=1&&!select.hidden&&!select.classList.contains('hidden'))enhance(select);
    for(const entry of entries.values())sync(entry);
    if(active)queuePosition();
    queuePreparation();
  }
  function schedule(){if(!window.document?.documentElement)return;if(!queued){queued=true;queueMicrotask(()=>{queued=false;refresh();});}}
  new MutationObserver(records=>{if(!started)return;if(records.some(record=>{const changed=[...record.addedNodes,...record.removedNodes];if(record.type==='childList'&&changed.length&&changed.every(node=>node.nodeType===1&&node.matches('.select-menu')))return false;const node=record.target.nodeType===1?record.target:record.target.parentElement;if(!node)return true;if(node.closest('.select-menu,.stat-value-previous'))return false;if(node.closest('.select-field')&&!node.closest('select'))return false;return true;}))schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','selected','value','label','class','hidden','open','aria-label','aria-describedby','aria-invalid']});
  document.addEventListener('pointerdown',event=>{if(active&&!active.entry.wrapper.contains(event.target)&&!active.menu.contains(event.target))close();},true);
  document.addEventListener('focusin',event=>{if(active&&event.target!==active.entry.button&&event.target!==active.entry.select&&!active.menu.contains(event.target))close();});
  document.addEventListener('keydown',event=>{if(!active)return;if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close({focus:true});}else if(event.key==='Tab')close();},true);
  document.addEventListener('scroll',event=>{if(active&&!active.menu.contains(event.target))queuePosition();else if(!active)queuePreparation();},true);
  document.addEventListener('close',event=>{if(active&&event.target.contains?.(active.entry.button))close({instant:true});},true);
  document.addEventListener('aurum-overlay-opening',event=>{if(event.detail?.owner!=='select')close({instant:true});});
  document.addEventListener('reset',()=>queueMicrotask(refresh));window.addEventListener('blur',()=>close({instant:true}));window.addEventListener('resize',queuePosition);window.visualViewport?.addEventListener('resize',queuePosition);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)queuePreparation();});
  return {refresh,close};
})();
