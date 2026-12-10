/* Site preferences have a separate native revision/file; the journal is untouched. */
const AnalysisManager=(()=>{
  function create({native,defaults,getSites,onSites,onReady,toast}){
    const $=id=>document.getElementById(id),dialog=$('analysis-manage-dialog');
    const capable=typeof native?.analysisCatalogLoad==='function'&&typeof native?.analysisCatalogSave==='function';
    let draft=[],selected='',saving=false,ready=!capable;
    const clone=sites=>sites.map(site=>({...site}));
    const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function error(message=''){$('analysis-manage-error').textContent=message;$('analysis-manage-error').classList.toggle('hidden',!message);}
    function fields(){const site=draft.find(s=>s.id===selected);$('analysis-link-name').value=site?.name||'';$('analysis-link-url').value=site?.url||'';$('analysis-link-description').value=site?.description||'';for(const id of ['analysis-link-name','analysis-link-url','analysis-link-description'])$(id).disabled=saving||!site;dialog.querySelector('[data-analysis-manager="remove"]').disabled=saving||!site;}
    function render(){
      $('analysis-manage-list').innerHTML=draft.map((site,index)=>`<div class="analysis-manage-row ${site.id===selected?'is-selected':''}"><button class="analysis-manage-select" data-analysis-manager="select" data-site="${escape(site.id)}"><strong ${site.name?'data-user-text':''}>${escape(site.name||'Neue Webseite')}</strong><small data-user-text>${escape(site.url)}</small></button><button class="icon-btn" data-analysis-manager="up" data-site="${escape(site.id)}" aria-label="Nach oben" ${index===0||saving?'disabled':''}>↑</button><button class="icon-btn" data-analysis-manager="down" data-site="${escape(site.id)}" aria-label="Nach unten" ${index===draft.length-1||saving?'disabled':''}>↓</button></div>`).join('')||'<p class="muted">Noch keine Analyseseiten.</p>';
      for(const button of dialog.querySelectorAll('button'))button.disabled=saving||button.hasAttribute('disabled')&&['up','down'].includes(button.dataset.analysisManager);
      $('analysis-manage-save').textContent=saving?'Wird gespeichert …':'Änderungen speichern';
      fields();
    }
    function newSite(){
      if(saving)return;if(draft.length>=50){error('Maximal 50 Analyseseiten sind möglich');return;}
      const bytes=new Uint8Array(8);crypto.getRandomValues(bytes);
      const site={id:'site_'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),name:'',url:'',mark:'↗',description:''};
      draft.push(site);selected=site.id;render();$('analysis-link-name').focus();
    }
    function open(add=false){if(!capable||!ready||saving)return;draft=clone(getSites());selected=draft[0]?.id||'';error();render();dialog.showModal();if(add||!draft.length)newSite();else $('analysis-link-name').focus();}
    async function load(){
      if(!capable){onReady(true);return;}
      ready=false;onReady(false);$('analysis-catalog-status').textContent='Analyseseiten werden geladen …';$('analysis-catalog-status').classList.remove('hidden');$('analysis-catalog-retry').classList.add('hidden');
      try{const snapshot=await native.analysisCatalogLoad();onSites(snapshot.sites,[]);ready=true;onReady(true);$('analysis-catalog-status').classList.add('hidden');}
      catch(err){$('analysis-catalog-status').textContent='Analyseseiten konnten nicht geladen werden: '+String(err?.message||err);$('analysis-catalog-retry').classList.remove('hidden');}
    }
    async function save(){
      if(saving)return;error();
      const next=clone(draft);
      for(const site of next){
        site.name=site.name.trim();site.description=(site.description||'').trim();site.url=site.url.trim();if(!site.url.includes('://'))site.url='https://'+site.url;
        let valid=false;try{valid=new URL(site.url).protocol==='https:';}catch{}
        if(!site.name||!valid){selected=site.id;render();error(!site.name?'Bitte einen Namen eingeben.':'Bitte eine öffentliche HTTPS-Webadresse eingeben');(!site.name?$('analysis-link-name'):$('analysis-link-url')).focus();return;}
      }
      saving=true;render();
      try{const snapshot=await native.analysisCatalogSave(next);onSites(snapshot.sites,snapshot.invalidated||[]);dialog.close();toast('Analyseseiten gespeichert');}
      catch(err){error(String(err?.message||err));}
      finally{saving=false;render();}
    }
    function act(event){
      const button=event.target.closest('[data-analysis-manager]');if(!button||button.disabled)return;
      const action=button.dataset.analysisManager,id=button.dataset.site;
      if(action==='retry')return load();if(action==='manage')return open();if(action==='add')return open(true);
      if(saving)return;
      if(action==='cancel'){dialog.close();return;}
      if(action==='new')return newSite();if(action==='save')return save();
      if(action==='defaults'){draft=clone(defaults);selected=draft[0]?.id||'';error();render();return;}
      if(action==='select'){selected=id;error();render();return;}
      if(action==='up'||action==='down'){const index=draft.findIndex(s=>s.id===id),to=index+(action==='up'?-1:1);if(index>=0&&to>=0&&to<draft.length){[draft[index],draft[to]]=[draft[to],draft[index]];selected=id;render();}return;}
      if(action==='remove'){const index=draft.findIndex(s=>s.id===selected);draft=draft.filter(s=>s.id!==selected);selected=draft[Math.min(index,draft.length-1)]?.id||'';error();render();}
    }
    document.addEventListener('click',act);
    for(const [id,key]of [['analysis-link-name','name'],['analysis-link-url','url'],['analysis-link-description','description']])$(id).addEventListener('input',()=>{const site=draft.find(s=>s.id===selected);if(site&&!saving){site[key]=$(id).value;const value=$(id).value,start=$(id).selectionStart,end=$(id).selectionEnd;render();$(id).value=value;$(id).setSelectionRange(start,end);error();}});
    dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault();});
    for(const button of document.querySelectorAll('[data-analysis-manager="manage"],[data-analysis-manager="add"]'))button.disabled=!capable;
    Promise.resolve().then(load);
    return {ready:()=>ready};
  }
  return {create};
})();
