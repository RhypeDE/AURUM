/* Keyboard and dialog behavior shared by the trusted local UI only. */
(()=>{
  const returns=new WeakMap();
  const focusable='button:not(:disabled),a[href],input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]';
  const visible=node=>!node.matches('select.select-native,input.date-native')&&!node.closest('.hidden,[hidden],dialog:not([open])')&&getComputedStyle(node).display!=='none'&&getComputedStyle(node).visibility!=='hidden';
  document.addEventListener('click',event=>{
    const control=event.target.closest('button,a,input,select');if(!control)return;
    for(const dialog of document.querySelectorAll('dialog:not([open])'))returns.set(dialog,control);
  },true);
  const observer=new MutationObserver(records=>{
    for(const {target:dialog} of records){
      if(dialog.open)continue;
      const target=returns.get(dialog);
      // Editing restores its exact position and focus through its own handler.
      if(dialog.id==='bet-edit-dialog'||document.querySelector('dialog[open]'))continue;
      if(target?.isConnected&&visible(target)&&!target.disabled)target.focus({preventScroll:true});
    }
  });
  document.querySelectorAll('dialog').forEach(dialog=>observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('keydown',event=>{
    const dialog=Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    if(dialog&&event.key==='Tab'){
      const items=Array.from(dialog.querySelectorAll(focusable)).filter(visible);
      if(!items.length){event.preventDefault();return;}
      const index=items.indexOf(document.activeElement);
      if(event.shiftKey&&index<=0){event.preventDefault();items.at(-1).focus();}
      else if(!event.shiftKey&&(index<0||index===items.length-1)){event.preventDefault();items[0].focus();}
    }
    if(event.key==='Escape'&&document.body.classList.contains('is-saving')){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  document.addEventListener('cancel',event=>{
    if(document.body.classList.contains('is-saving'))event.preventDefault();
  },true);
})();
