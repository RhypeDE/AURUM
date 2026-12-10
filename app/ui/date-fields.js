/* Date/month inputs keep their ISO model; visible entry and pickers are local. */
const DateFields=(()=>{
  const entries=new Map();let active=null,serial=0;
  const pad=x=>String(x).padStart(2,'0');
  const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>';
  const attr=(n,k,v)=>{if(v===null){if(n.hasAttribute(k))n.removeAttribute(k);}else if(n.getAttribute(k)!==String(v))n.setAttribute(k,String(v));};
  function valid(value,month=false){return month?/^\d{4}-\d{2}$/.test(value)&&Core.validDate(value+'-01'):Core.validDate(value);}
  function within(entry,value){return valid(value,entry.month)&&(!entry.source.min||value>=entry.source.min)&&(!entry.source.max||value<=entry.source.max);}
  function parse(text,month){const value=text.trim();if(valid(value,month))return value;const parts=value.match(month?/^(\d{1,2})[./](\d{4})$/:/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);if(!parts)return '';return month?`${parts[2]}-${pad(parts[1])}`:`${parts[3]}-${pad(parts[2])}-${pad(parts[1])}`;}
  function display(value,month){if(!valid(value,month))return '';const sep=I18n.language==='en'?'/':'.';return month?value.slice(5,7)+sep+value.slice(0,4):value.slice(8,10)+sep+value.slice(5,7)+sep+value.slice(0,4);}
  function close({focus=false,instant=false}={}){if(!active)return;const s=active;active=null;attr(s.entry.button,'aria-expanded','false');attr(s.entry.button,'aria-controls',null);UISurfaces.hide(s.node,{instant});if(focus&&s.entry.input.isConnected&&!s.entry.input.disabled)s.entry.input.focus({preventScroll:true});}
  function emit(entry,value){const changed=entry.source.value!==value;entry.source.value=value;entry.last=value;entry.draft=false;entry.input.value=display(value,entry.month);attr(entry.input,'aria-invalid',null);if(changed){entry.source.dispatchEvent(new Event('input',{bubbles:true}));entry.source.dispatchEvent(new Event('change',{bubbles:true}));}}
  function choose(value){if(!active||!within(active.entry,value))return;const entry=active.entry;close({focus:true});emit(entry,value);}
  function button(label,action,value,disabled=false){const n=document.createElement('button');n.type='button';n.textContent=label;n.dataset.dateAction=action;if(value!==undefined)n.dataset.dateValue=value;n.disabled=disabled;return n;}
  function bounds(entry){return {min:Number((entry.source.min||'1900').slice(0,4)),max:Number((entry.source.max||'2200').slice(0,4))};}
  function monthAllowed(entry,y,m){const prefix=`${y}-${pad(m+1)}`;return (!entry.source.min||prefix>=entry.source.min.slice(0,7))&&(!entry.source.max||prefix<=entry.source.max.slice(0,7))&&y>=1900&&y<=2200;}
  function render({focusDay=false}={}){
    if(!active)return;const s=active,{entry}=s;const {min,max}=bounds(entry);s.node.replaceChildren();
    const head=document.createElement('div');head.className='date-picker-head';
    const previous=button('‹','previous'),next=button('›','next');previous.className=next.className='icon-btn';previous.setAttribute('aria-label',I18n.t('Zurück'));next.setAttribute('aria-label',I18n.t('Weiter'));
    previous.disabled=s.view==='days'?!monthAllowed(entry,s.year+(s.month===0?-1:0),(s.month+11)%12):s.view==='years'?s.page<=min:s.year<=min;
    next.disabled=s.view==='days'?!monthAllowed(entry,s.year+(s.month===11?1:0),(s.month+1)%12):s.view==='years'?s.page+11>=max:s.year>=max;
    const title=document.createElement('div');title.className='date-picker-heading';
    const monthName=new Intl.DateTimeFormat(I18n.locale(),{month:'long'}).format(new Date(s.year,s.month,1));
    if(s.view==='days')title.append(button(monthName,'months'));
    const yearLabel=s.view==='years'?`${s.page} – ${Math.min(max,s.page+11)}`:String(s.year);title.append(button(yearLabel,'years'));
    head.append(previous,title,next);s.node.append(head);
    const grid=document.createElement('div');grid.className='date-picker-grid '+(s.view==='days'?'date-picker-days':'date-picker-choices');grid.setAttribute('role','group');grid.setAttribute('aria-label',I18n.t(s.view==='days'?'Datum wählen':s.view==='months'?'Monat wählen':'Jahr wählen'));
    if(s.view==='days'){
      const weekdays=document.createElement('div');weekdays.className='date-picker-weekdays';
      for(let i=0;i<7;i++){const span=document.createElement('span');span.textContent=new Intl.DateTimeFormat(I18n.locale(),{weekday:'short'}).format(new Date(2026,0,5+i));weekdays.append(span);}s.node.append(weekdays);
      const offset=(new Date(s.year,s.month,1).getDay()+6)%7,count=new Date(s.year,s.month+1,0).getDate();
      for(let i=0;i<offset;i++){const empty=document.createElement('span');empty.setAttribute('aria-hidden','true');grid.append(empty);}
      for(let day=1;day<=count;day++){const value=`${s.year}-${pad(s.month+1)}-${pad(day)}`,b=button(String(day),'day',value,!within(entry,value));b.className='date-picker-day';b.tabIndex=-1;b.setAttribute('aria-label',new Intl.DateTimeFormat(I18n.locale(),{dateStyle:'full'}).format(new Date(value+'T12:00:00')));b.setAttribute('aria-pressed',String(value===entry.source.value));if(value===today())b.setAttribute('aria-current','date');if(value===s.cursor)b.tabIndex=0;grid.append(b);}
      if(!grid.querySelector('[tabindex="0"]')){const first=grid.querySelector('button:not(:disabled)');if(first){first.tabIndex=0;s.cursor=first.dataset.dateValue;}}
    }else if(s.view==='months'){
      for(let m=0;m<12;m++){const b=button(new Intl.DateTimeFormat(I18n.locale(),{month:'short'}).format(new Date(s.year,m,1)),'month',String(m),!monthAllowed(entry,s.year,m));b.className='date-picker-choice';b.setAttribute('aria-pressed',String(entry.source.value.slice(0,7)===`${s.year}-${pad(m+1)}`));grid.append(b);}
    }else{
      for(let y=s.page;y<s.page+12;y++){const b=button(String(y),'year',String(y),y<min||y>max);b.className='date-picker-choice';b.setAttribute('aria-pressed',String(y===s.year));grid.append(b);}
    }
    s.node.append(grid);
    const foot=document.createElement('div');foot.className='date-picker-foot';const now=today().slice(0,entry.month?7:10);foot.append(button(I18n.t('Heute'),'today',now,!within(entry,now)));if(!entry.source.required)foot.append(button(I18n.t('Leeren'),'clear'));foot.append(button(I18n.t('Schließen'),'close'));s.node.append(foot);
    UISurfaces.place(s.node,entry.wrapper,{preferredWidth:310});if(focusDay)(grid.querySelector('[tabindex="0"]')||grid.querySelector('[aria-pressed="true"]')||grid.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
  function open(entry){
    if(entry.source.disabled||entry.source.readOnly)return;if(active?.entry===entry){close({focus:true});return;}
    document.dispatchEvent(new CustomEvent('aurum-overlay-opening',{detail:{owner:'date'}}));close({instant:true});SelectMenus.close({instant:true});
    const value=valid(entry.source.value,entry.month)?entry.source.value:today().slice(0,entry.month?7:10);const parsed=value+'-01';const year=Number(value.slice(0,4)),month=Number(value.slice(5,7))-1;
    const node=document.createElement('div');node.className='ui-surface date-picker';node.id='aurum-date-popup-'+(++serial);node.setAttribute('role','dialog');node.setAttribute('aria-label',I18n.t(entry.month?'Monat wählen':'Datum wählen'));
    active={entry,node,year,month,view:entry.month?'months':'days',page:Math.floor(year/12)*12,cursor:entry.month?parsed:value};
    attr(entry.button,'aria-expanded','true');attr(entry.button,'aria-controls',node.id);UISurfaces.show(node,entry.wrapper,{preferredWidth:310});render({focusDay:true});
    node.addEventListener('click',event=>{
      const b=event.target.closest('[data-date-action]');if(!b||b.disabled||!active)return;const action=b.dataset.dateAction,v=b.dataset.dateValue,s=active;
      if(action==='close')close({focus:true});else if(action==='clear'){close({focus:true});emit(entry,'');}else if(action==='day'||action==='today')choose(v);
      else if(action==='months'){s.view='months';render({focusDay:true});}else if(action==='years'){s.view='years';s.page=Math.floor(s.year/12)*12;render({focusDay:true});}
      else if(action==='month'){s.month=Number(v);if(entry.month)choose(`${s.year}-${pad(s.month+1)}`);else{s.view='days';s.cursor=`${s.year}-${pad(s.month+1)}-01`;render({focusDay:true});}}
      else if(action==='year'){s.year=Number(v);s.view='months';render({focusDay:true});}
      else if(action==='previous'||action==='next'){const delta=action==='previous'?-1:1;if(s.view==='days'){const d=new Date(s.year,s.month+delta,1);s.year=d.getFullYear();s.month=d.getMonth();}else if(s.view==='months')s.year+=delta;else s.page+=12*delta;render({focusDay:true});}
    });
    node.addEventListener('keydown',event=>{
      if(!active)return;
      if(active.view!=='days'){const items=Array.from(node.querySelectorAll('.date-picker-choice:not(:disabled)')),at=items.indexOf(event.target),delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[event.key];if(at>=0&&(delta||['Home','End'].includes(event.key))){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,at+delta))]?.focus({preventScroll:true});}return;}
      if(!event.target.matches('.date-picker-day'))return;
      const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};let d=new Date(event.target.dataset.dateValue+'T12:00:00');
      if(event.key in shifts)d.setDate(d.getDate()+shifts[event.key]);else if(event.key==='Home')d.setDate(d.getDate()-(d.getDay()+6)%7);else if(event.key==='End')d.setDate(d.getDate()+6-(d.getDay()+6)%7);else if(event.key==='PageUp'||event.key==='PageDown'){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(event.key==='PageUp'?-1:1)*(event.shiftKey?12:1));d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));}else return;
      event.preventDefault();const iso=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;if(within(entry,iso)){active.year=d.getFullYear();active.month=d.getMonth();active.cursor=iso;render({focusDay:true});}
    });
  }
  function sync(entry){
    const {source,input,button}=entry;
    if(source.value!==entry.last){entry.draft=false;input.value=display(source.value,entry.month);entry.last=source.value;}
    else if(!entry.draft&&entry.language!==I18n.language)input.value=display(source.value,entry.month);
    entry.language=I18n.language;input.placeholder=entry.month?(I18n.language==='en'?'MM/YYYY':'MM.JJJJ'):I18n.language==='en'?'DD/MM/YYYY':'TT.MM.JJJJ';
    if(input.disabled!==source.disabled)input.disabled=source.disabled;if(button.disabled!==(source.disabled||source.readOnly))button.disabled=source.disabled||source.readOnly;if(input.readOnly!==source.readOnly)input.readOnly=source.readOnly;
    const label=source.getAttribute('aria-label')||Array.from(source.labels||[],l=>l.textContent.trim()).join(' ')||I18n.t(entry.month?'Monat wählen':'Datum wählen');attr(input,'aria-label',label);attr(input,'aria-describedby',source.getAttribute('aria-describedby'));attr(button,'aria-label',I18n.t(entry.month?'Monat wählen':'Datum wählen'));
    attr(input,'aria-invalid',entry.draft?'true':source.getAttribute('aria-invalid'));attr(input,'aria-required',source.required?'true':null);
    if(active?.entry===entry&&(source.disabled||source.closest('.hidden,[hidden],dialog:not([open])')))close({instant:true});
  }
  function enhance(source){
    const wrapper=document.createElement('span'),input=document.createElement('input'),b=document.createElement('button');wrapper.className='date-field';wrapper.dataset.dateId=source.id;input.className='date-entry';input.id=source.id+'-control';input.type='text';input.inputMode='numeric';input.autocomplete='off';input.spellcheck=false;input.maxLength=10;b.type='button';b.className='date-trigger';b.id=source.id+'-calendar';b.innerHTML=icon;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
    source.before(wrapper);wrapper.append(source,input,b);source.classList.add('date-native');source.tabIndex=-1;source.setAttribute('aria-hidden','true');
    const entry={source,wrapper,input,button:b,month:source.type==='month',last:null,draft:false,language:''};entries.set(source,entry);source.addEventListener('focus',()=>input.focus({preventScroll:true}));source.addEventListener('input',()=>sync(entry));source.addEventListener('change',()=>sync(entry));
    b.addEventListener('click',()=>open(entry));input.addEventListener('keydown',event=>{if(event.key==='ArrowDown'&&event.altKey){event.preventDefault();open(entry);}});
    input.addEventListener('input',()=>{const value=parse(input.value,entry.month);if(!input.value.trim()){emit(entry,'');return;}if(value&&within(entry,value)){const shown=input.value;emit(entry,value);input.value=shown;}else{entry.draft=true;source.value='';entry.last='';attr(input,'aria-invalid','true');}});
    input.addEventListener('blur',()=>{if(!entry.draft)input.value=display(source.value,entry.month);else{source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));}});sync(entry);
  }
  function refresh(){for(const [source,entry]of entries)if(!source.isConnected){if(active?.entry===entry)close({instant:true});entries.delete(source);}for(const source of document.querySelectorAll('input[type="date"],input[type="month"]'))if(!entries.has(source))enhance(source);for(const entry of entries.values())sync(entry);}
  document.addEventListener('pointerdown',event=>{if(active&&!active.node.contains(event.target)&&!active.entry.wrapper.contains(event.target))close();},true);
  document.addEventListener('focusin',event=>{if(active&&!active.node.contains(event.target)&&!active.entry.wrapper.contains(event.target))close();});
  document.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close({focus:true});}},true);
  document.addEventListener('aurum-overlay-opening',event=>{if(event.detail?.owner!=='date')close({instant:true});});
  document.addEventListener('close',event=>{if(active&&event.target.contains?.(active.entry.wrapper))close({instant:true});},true);
  const reposition=()=>{if(active)UISurfaces.place(active.node,active.entry.wrapper,{preferredWidth:310});};window.addEventListener('resize',reposition);document.addEventListener('scroll',event=>{if(active&&!active.node.contains(event.target))reposition();},true);window.addEventListener('blur',()=>close({instant:true}));
  return {refresh,close};
})();
