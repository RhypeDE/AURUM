/* First-run setup is a draft until the journal acknowledges a successful save. */
const Onboarding=(()=>{
  function create({Core,I18n,getState,save,restore,onStart,onDemo}) {
    const $=id=>document.getElementById(id),dialog=$('onboarding-dialog');
    let step=0,busy=false,accent='gold',originLanguage='de';
    const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function theme() {
      const current=Core.themes.find(t=>t.id===accent)||Core.themes[0];
      dialog.style.setProperty('--accent',current.color);dialog.style.setProperty('--accentSoft',current.color+'1a');
      $('setup-themes').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.setupTheme===accent)));
    }
    function showStep(next) {
      step=next;$('setup-preferences').classList.toggle('hidden',!!step);$('setup-guide').classList.toggle('hidden',!step);
      $('setup-step-one').toggleAttribute('aria-current',!step);$('setup-step-two').toggleAttribute('aria-current',!!step);
      if(!step)$('setup-step-one').setAttribute('aria-current','step');else $('setup-step-two').setAttribute('aria-current','step');
      $('setup-back').textContent=step?'Zurück':'Später einrichten';$('setup-next').textContent=step?'Erste Wette hinzufügen':'Weiter';
      $('setup-next').classList.toggle('primary',!step);$('setup-next').classList.toggle('ghost',!!step);
      for(const id of ['setup-demo','setup-tracker'])$(id).classList.toggle('hidden',!step);
      $('setup-error').textContent='';I18n.localize(dialog);
    }
    function validate() {
      const valid=Core.isCurrency($('setup-currency').value);
      $('setup-error').textContent=valid?'':'Bitte eine unterstützte Währung wählen.';
      if(!valid){I18n.localize(dialog);$('setup-currency').focus();}
      return valid;
    }
    function close() {
      if(busy)return;
      dialog.close();I18n.setLanguage(originLanguage);restore();
    }
    function setBusy(value) {busy=value;dialog.setAttribute('aria-busy',String(value));dialog.querySelectorAll('button,input,select').forEach(node=>node.disabled=value);}
    async function finish(action) {
      if(busy||!validate())return;
      const options={language:$('setup-language').value,accent,currency:$('setup-currency').value};
      setBusy(true);let ok=false;
      try {ok=await save(options);if(!ok)throw new Error('Die Einrichtung konnte nicht gespeichert werden. Bitte erneut versuchen.');}
      catch(error){$('setup-error').textContent=error.message;I18n.localize(dialog);}
      finally{setBusy(false);}
      if(!ok)return;
      originLanguage=options.language;dialog.close();restore();
      if(action==='start')onStart();else if(action==='demo')onDemo();else document.querySelector('.tracker-actions [data-action="add"]')?.focus({preventScroll:true});
    }
    function open() {
      if(busy||dialog.open)return;
      const state=getState();originLanguage=state.language||'de';accent=state.accent||'gold';
      $('setup-language').value=originLanguage;
      $('setup-currency').innerHTML=Core.currencies.map(item=>`<option value="${esc(item.code)}">${esc(item.code)} · ${esc(item.label)}</option>`).join('');
      $('setup-currency').value=state.currency||'EUR';
      $('setup-themes').innerHTML=Core.themes.map(t=>`<button type="button" class="theme-choice" data-setup-theme="${esc(t.id)}" style="--swatch:${esc(t.color)}" aria-pressed="false"><i></i>${esc(t.label)}</button>`).join('');
      theme();showStep(0);dialog.showModal();$('setup-language').focus({preventScroll:true});
    }
    $('setup-language').addEventListener('change',()=>{I18n.setLanguage($('setup-language').value);});
    dialog.addEventListener('click',event=>{
      if(busy)return;
      const choice=event.target.closest('[data-setup-theme]');if(choice){accent=choice.dataset.setupTheme;theme();return;}
      const action=event.target.closest('[data-onboarding]')?.dataset.onboarding;
      if(action==='close'||action==='back'&&!step)close();
      else if(action==='back'){showStep(0);$('setup-language').focus();}
      else if(action==='next'){if(step)void finish('start');else if(validate()){showStep(1);$('setup-guide-title').focus();}}
      else if(action==='tracker'||action==='demo')void finish(action);
    });
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    return {open};
  }
  return {create};
})();
