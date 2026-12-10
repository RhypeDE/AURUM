/* Native-looking details of the trusted journal only, not external websites. */
const UIChrome=(()=>{
  let started=false,queued=false,notify=()=>{},tooltip=null,tooltipTarget=null,tooltipTimer=0,context=null;
  const numbers=new Map(),searches=new Map();let tooltipSerial=0;
  const native=()=>window.aurumDesktop;
  function clearTooltip(){clearTimeout(tooltipTimer);tooltipTimer=0;if(tooltip){const id=tooltip.id;UISurfaces.hide(tooltip,{instant:true});if(tooltipTarget){const ids=(tooltipTarget.getAttribute('aria-describedby')||'').split(' ').filter(x=>x&&x!==id);if(ids.length)tooltipTarget.setAttribute('aria-describedby',ids.join(' '));else tooltipTarget.removeAttribute('aria-describedby');}}tooltip=null;tooltipTarget=null;}
  function tooltipFor(target){
    if(!target||target===tooltipTarget||!target.dataset.tooltip)return;clearTooltip();tooltipTarget=target;
    tooltipTimer=setTimeout(()=>{if(!target.isConnected||!target.dataset.tooltip||context||document.querySelector('.select-menu:not(.is-closing),.date-picker:not(.is-closing)')){clearTooltip();return;}
      tooltip=document.createElement('div');tooltip.id='aurum-tooltip-'+(++tooltipSerial);tooltip.className='ui-surface ui-tooltip';tooltip.setAttribute('role','tooltip');tooltip.textContent=I18n.t(target.dataset.tooltip);tooltip.dataset.userText='';
      const ids=(target.getAttribute('aria-describedby')||'').split(' ').filter(Boolean);target.setAttribute('aria-describedby',[...ids,tooltip.id].join(' '));UISurfaces.show(tooltip,target,{preferredWidth:Math.min(330,Math.max(120,tooltip.textContent.length*5.7+24))});
    },450);
  }
  function convertTitles(){for(const node of document.querySelectorAll('[title]')){const value=I18n.originalAttribute(node,'title');if(value)node.dataset.tooltip=value;node.removeAttribute('title');I18n.localize(node);}}
  function closeContext({focus=false}={}){if(!context)return;const s=context;context=null;UISurfaces.hide(s.node);if(focus&&s.target.isConnected){s.target.focus?.({preventScroll:true});if(s.edit&&s.start!==null)try{s.target.setSelectionRange(s.start,s.end);}catch{}}}
  function editor(node){return node.matches('textarea,input:not([type="hidden"]):not([type="file"])')&&!node.disabled;}
  function selected(state){return state.edit?state.start===null?state.value:state.value.slice(state.start,state.end):state.text;}
  async function copy(state){const value=selected(state);if(native()?.clipboardWrite)await native().clipboardWrite(value);else if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else throw new Error('Zwischenablage ist gerade nicht verfügbar. Bitte erneut versuchen.');}
  function prepareEdit(s){if(!s.target.isConnected||s.target.disabled||s.target.readOnly||s.target.value!==s.value)return false;s.target.focus({preventScroll:true});if(s.start!==null)try{s.target.setSelectionRange(s.start,s.end);}catch{}return true;}
  function insert(s,value){if(!prepareEdit(s))return;if(s.target.maxLength>=0)value=value.slice(0,Math.max(0,s.target.maxLength-(s.target.value.length-((s.end??s.target.value.length)-(s.start??0)))));let inserted=false;try{inserted=s.start!==null&&!!document.execCommand?.('insertText',false,value);}catch{}if(!inserted){if(s.start!==null)s.target.setRangeText(value,s.start,s.end,'end');else s.target.value=value;s.target.dispatchEvent(new Event('input',{bubbles:true}));}}
  async function command(s,action){
    closeContext({focus:true});
    try{
      if(action==='undo'||action==='redo'){if(prepareEdit(s))document.execCommand?.(action);}
      else if(action==='copy')await copy(s);
      else if(action==='cut'){await copy(s);insert(s,'');}
      else if(action==='paste'){let value;if(native()?.clipboardRead)value=await native().clipboardRead();else if(navigator.clipboard?.readText)value=await navigator.clipboard.readText();else throw new Error('Zwischenablage ist gerade nicht verfügbar. Bitte erneut versuchen.');if(String(value))insert(s,String(value));}
      else if(action==='all'){s.target.focus?.({preventScroll:true});if(s.edit)try{s.target.select();}catch{}else{const range=document.createRange();range.selectNodeContents(document.querySelector('main')||document.body);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);}}
    }catch(error){notify(I18n.t(String(error?.message||error)));}
  }
  document.addEventListener('contextmenu',event=>{
    const target=event.target.closest('input,textarea')||event.target,edit=editor(target),selection=getSelection()?.toString()||'';
    // Browsers without a clipboard bridge keep their own editing menu as fallback.
    if(edit&&!native()?.clipboardRead&&!navigator.clipboard?.readText)return;
    event.preventDefault();clearTooltip();if(!edit&&!selection)return;
    document.dispatchEvent(new CustomEvent('aurum-overlay-opening',{detail:{owner:'context'}}));closeContext();
    const state={target,edit,value:edit?target.value:'',start:edit?target.selectionStart:null,end:edit?target.selectionEnd:null,text:selection,node:document.createElement('div')};state.node.className='ui-surface context-menu';state.node.setAttribute('role','menu');state.node.setAttribute('aria-label',I18n.t('Text bearbeiten'));context=state;
    const writable=edit&&!target.readOnly;const actions=writable?[['undo','Rückgängig'],['redo','Wiederholen'],['cut','Ausschneiden'],['copy','Kopieren'],['paste','Einfügen'],['all','Alles auswählen']]:[['copy','Kopieren'],['all','Alles auswählen']];
    for(const [action,label]of actions){const button=document.createElement('button');button.type='button';button.className='context-command';button.dataset.editCommand=action;button.setAttribute('role','menuitem');button.textContent=I18n.t(label);button.disabled=['cut','copy'].includes(action)&&!selected(state)||['undo','redo'].includes(action)&&!document.queryCommandEnabled?.(action);button.addEventListener('click',()=>command(state,action));state.node.append(button);}
    UISurfaces.show(state.node,target,{preferredWidth:205,x:event.clientX||null,y:event.clientY||null});state.node.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    state.node.addEventListener('keydown',e=>{const choices=Array.from(state.node.querySelectorAll('button:not(:disabled)')),index=choices.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const to=e.key==='Home'?0:e.key==='End'?choices.length-1:(index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;choices[to]?.focus();}});
  });
  document.addEventListener('pointerover',event=>{const node=event.target.closest('[data-tooltip]');if(node)tooltipFor(node);});
  document.addEventListener('pointerout',event=>{if(tooltipTarget&&!tooltipTarget.contains(event.relatedTarget))clearTooltip();});
  document.addEventListener('focusin',event=>{if(event.target.matches(':focus-visible'))tooltipFor(event.target.closest('[data-tooltip]'));});
  document.addEventListener('focusout',clearTooltip);
  document.addEventListener('pointerdown',event=>{clearTooltip();if(context&&!context.node.contains(event.target))closeContext();},true);
  document.addEventListener('keydown',event=>{clearTooltip();if(context&&['Escape','Tab'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();closeContext({focus:true});}},true);
  document.addEventListener('aurum-overlay-opening',event=>{clearTooltip();if(event.detail?.owner!=='context')closeContext();});
  window.addEventListener('blur',()=>{clearTooltip();closeContext();});
  function refresh(){
    if(!window.document?.documentElement)return;started=true;DateFields.refresh();convertTitles();
    for(const form of document.forms)if(form.autocomplete!=='off')form.autocomplete='off';
    for(const input of document.querySelectorAll('input[type="text"],input[type="search"],textarea')){if(input.spellcheck!==false)input.spellcheck=false;if(input.tagName==='INPUT'&&input.autocomplete!=='off')input.autocomplete='off';}
    for(const input of document.querySelectorAll('input[type="number"]'))if(!numbers.has(input)){
      const wrapper=document.createElement('span'),controls=document.createElement('span');wrapper.className='number-field';controls.className='number-buttons';input.before(wrapper);wrapper.append(input,controls);
      for(const [label,direction]of [['Zahl erhöhen',1],['Zahl verringern',-1]]){const b=document.createElement('button');b.type='button';b.textContent=direction>0?'⌃':'⌄';b.setAttribute('aria-label',I18n.t(label));b.tabIndex=-1;b.addEventListener('click',()=>{if(input.disabled)return;direction>0?input.stepUp():input.stepDown();input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.focus({preventScroll:true});});controls.append(b);}
      numbers.set(input,controls);
    }
    for(const [input,buttons]of numbers)if(!input.isConnected)numbers.delete(input);else for(const [index,b]of Array.from(buttons.children).entries()){if(b.disabled!==input.disabled)b.disabled=input.disabled;const label=I18n.t(index===0?'Zahl erhöhen':'Zahl verringern');if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);}
    for(const input of document.querySelectorAll('.search-wrap input[type="search"]'))if(!searches.has(input)){
      const b=document.createElement('button');b.type='button';b.className='search-clear';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M7 17 17 7"/></svg>';b.setAttribute('aria-label',I18n.t('Suche leeren'));b.addEventListener('click',()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});});input.parentElement.append(b);searches.set(input,b);input.addEventListener('input',()=>{b.hidden=!input.value;});
    }
    for(const [input,b]of searches)if(!input.isConnected)searches.delete(input);else{if(b.hidden!==!input.value)b.hidden=!input.value;const label=I18n.t('Suche leeren');if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);}
  }
  new MutationObserver(records=>{if(!started||queued||!window.document)return;if(!records.some(r=>{const changed=[...r.addedNodes,...r.removedNodes];if(r.type==='childList'&&changed.length&&changed.every(n=>n.nodeType===1&&n.matches('.select-menu')))return false;const n=r.target.nodeType===1?r.target:r.target.parentElement;if(!n)return true;if(n.closest('.ui-surface,.select-menu,.stat-value-previous'))return false;if(n.closest('.date-field')&&!n.matches('input.date-native'))return false;return true;}))return;queued=true;queueMicrotask(()=>{queued=false;refresh();});}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['title','disabled','readonly','min','max','class','open','lang']});
  return {refresh,configure({toast}){notify=toast;},close(){DateFields.close();clearTooltip();closeContext();}};
})();
