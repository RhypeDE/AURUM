/* External content uses a separate native WebView2, never an iframe or the journal renderer. */
const Analysis=(()=>{
  const defaults=/*__ANALYSIS_SITES__*/[];
  function create({native,icon,toast,onViewerChange,loadTimeoutMs=30000}){
    const $=id=>document.getElementById(id);
    let sites=defaults.map(site=>({...site})),catalogReady=typeof native?.analysisCatalogLoad!=='function';
    let active=false,viewer=false,current=null,busy=false,epoch=0,frame=0,lastRect='',queue=Promise.resolve();
    let loadTimer=null,failed=false,hostHeight=0;
    let openTabs=[];const tabStates=new Map(),tabNodes=new Map();
    const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function renderTabs(){
      $('analysis-tabsbar').classList.toggle('hidden',!openTabs.length);
      for(const [id,node] of tabNodes)if(!openTabs.includes(id)){node.remove();tabNodes.delete(id);}
      for(const [index,id] of openTabs.entries()){
        const site=sites.find(s=>s.id===id);let node=tabNodes.get(id);
        if(!node){
          node=document.createElement('div');node.className='analysis-tab';
          node.dataset.site=id;
          node.innerHTML=`<button class="analysis-tab-select" id="analysis-tab-${id}" role="tab" aria-controls="analysis-viewport" data-analysis-action="tab" data-site="${id}"><span class="analysis-tab-mark" data-user-text>${escape(site.mark)}</span><span class="analysis-tab-label" data-user-text>${escape(site.name)}</span><span class="analysis-tab-status" aria-hidden="true"></span></button><button class="analysis-tab-close" data-analysis-action="close-tab" data-site="${id}" aria-label="Tab schließen" aria-describedby="analysis-tab-${id}" title="Tab schließen">${icon('close')}</button>`;
          tabNodes.set(id,node);$('analysis-tabs').append(node);
        }
        node.querySelector('.analysis-tab-label').textContent=site.name;node.querySelector('.analysis-tab-mark').textContent=site.mark;
        const reference=$('analysis-tabs').children[index];if(reference!==node)$('analysis-tabs').insertBefore(node,reference||null);
        const selected=viewer&&current?.id===id,state=tabStates.get(id)||{};
        node.classList.toggle('is-selected',selected);node.classList.toggle('is-loading',!!state.loading);node.classList.toggle('has-error',!!state.error);
        const button=node.querySelector('[role="tab"]');button.setAttribute('aria-selected',String(selected));button.tabIndex=selected||!viewer&&id===openTabs[0]?0:-1;button.disabled=busy;
        button.draggable=false;button.setAttribute('title','Zum Verschieben ziehen · Alt + ←/→');button.setAttribute('aria-keyshortcuts','Alt+ArrowLeft Alt+ArrowRight');
        node.querySelector('.analysis-tab-close').disabled=busy;
      }
    }
    const motion=TabMotion.create({list:$('analysis-tabs'),getOrder:()=>openTabs,applyOrder:order=>{openTabs=order;renderTabs();},enabled:()=>!busy&&active});
    const moveTab=(id,target,after=false)=>motion.move(id,target,after);
    function renderCatalog(){
      $('analysis-grid').innerHTML=sites.map(site=>`<article class="analysis-card"><div class="analysis-card-top"><span class="analysis-mark">${escape(site.mark)}</span><span class="analysis-domain">${escape(new URL(site.url).hostname.replace(/^www\./,''))}</span></div><h2 data-user-text>${escape(site.name)}</h2><p ${defaults.some(base=>base.id===site.id&&base.description===site.description)?'':'data-user-text'}>${escape(site.description)}</p><div class="analysis-card-actions"><button class="btn primary" data-analysis-action="open" data-site="${escape(site.id)}">In AURUM öffnen${icon('chevronRight')}</button><button class="icon-btn" data-analysis-action="browser-site" data-site="${escape(site.id)}" aria-label="${escape(site.name)} im Browser öffnen" title="Im Browser öffnen">${icon('external')}</button></div></article>`).join('');
      $('analysis-catalog-empty').classList.toggle('hidden',sites.length>0);
      for(const button of $('analysis-grid').querySelectorAll('button'))button.disabled=!catalogReady;
      for(const button of document.querySelectorAll('[data-analysis-manager="manage"],[data-analysis-manager="add"]'))button.disabled=!catalogReady||typeof native?.analysisCatalogSave!=='function';
    }
    function acceptSites(next,invalidated=[]){
      motion.cancel();sites=next.map(site=>({...site}));const allowed=new Set(sites.map(site=>site.id)),invalid=new Set(invalidated);
      openTabs=openTabs.filter(id=>allowed.has(id)&&!invalid.has(id));
      for(const id of tabStates.keys())if(!openTabs.includes(id))tabStates.delete(id);
      if(current){
        const replacement=sites.find(site=>site.id===current.id);
        if(!replacement||invalid.has(current.id)){clearLoadTimer();epoch++;lastRect='';current=null;viewer=false;failed=false;presentation();hide();}
        else{current=replacement;$('analysis-site-name').textContent=current.name;}
      }
      renderCatalog();renderTabs();
    }
    renderCatalog();
    const capable=()=>typeof native?.analysisOpen==='function';
    const dialogsOpen=()=>!!document.querySelector('dialog[open]');
    const canShow=()=>active&&viewer&&!dialogsOpen()&&!document.hidden;
    function enqueue(job){const next=queue.catch(()=>{}).then(job);queue=next;return next;}
    function status(message,error=false){$('analysis-status').textContent=message;$('analysis-status').classList.toggle('hidden',!message);$('analysis-status').classList.toggle('analysis-error',error);}
    function clearLoadTimer(){if(loadTimer!==null){clearTimeout(loadTimer);loadTimer=null;}}
    function hide(){clearLoadTimer();epoch++;lastRect='';if(typeof native?.analysisHide==='function')Promise.resolve(native.analysisHide()).catch(()=>{});}
    function fail(message){failed=true;if(current)tabStates.set(current.id,{...tabStates.get(current.id),error:message,loading:false});renderTabs();status(message,true);$('analysis-viewport').classList.remove('is-ready');$('analysis-viewport').querySelector('.analysis-loading p').textContent=message;$('analysis-recovery').classList.remove('hidden');hide();}
    function watchLoading(){if(loadTimer!==null||!canShow())return;loadTimer=setTimeout(()=>{loadTimer=null;if(canShow()&&!failed)fail('Die Seite braucht zu lange zum Laden. Bitte erneut versuchen oder im Browser öffnen.');},loadTimeoutMs);}
    function applyState(state){
      if(!state?.site||!openTabs.includes(state.site))return;
      if(failed&&current?.id===state.site)return;
      tabStates.set(state.site,state);renderTabs();
      if(!active||!viewer||!current||failed||state.site!==current.id)return;
      if(Number.isFinite(state.hostHeight)&&state.hostHeight>0)hostHeight=state.hostHeight;
      $('analysis-site-name').textContent=current.name;
      $('analysis-url').textContent=state.url||current.url;$('analysis-url').title=state.url||current.url;
      $('analysis-back').disabled=!state.canGoBack;$('analysis-forward').disabled=!state.canGoForward;
      $('analysis-viewport').classList.toggle('is-ready',!!state.ready);
      if(state.error){fail(state.error);return;}
      if(state.ready){clearLoadTimer();status('');$('analysis-recovery').classList.add('hidden');}
      else {status('Seite wird geladen …');$('analysis-viewport').querySelector('.analysis-loading p').textContent='Seite wird geladen …';watchLoading();}
      schedule();
    }
    function rect(){
      const slot=$('analysis-viewport'),top=slot.getBoundingClientRect().top,scale=window.devicePixelRatio||1;
      // The local WebView becomes a top strip after load. Its innerHeight is
      // deliberately smaller than the native window; never feed it back as the
      // external page's available height.
      const fullHeight=hostHeight>0?hostHeight/scale:window.innerHeight;
      slot.style.height=Math.max(160,fullHeight-top)+'px';
      const b=slot.getBoundingClientRect();
      return {x:Math.round(b.left*scale),y:Math.round(b.top*scale),width:Math.max(1,Math.round(b.width*scale)),height:Math.max(1,Math.round(b.height*scale))};
    }
    function schedule(){
      if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!canShow()||failed){hide();return;}const generation=epoch;
        const bounds=rect(),key=JSON.stringify(bounds);if(key===lastRect)return;lastRect=key;
        enqueue(async()=>{if(!canShow()||generation!==epoch||typeof native?.analysisLayout!=='function')return;const state=await native.analysisLayout(bounds);if(canShow()&&generation===epoch&&state)applyState(state);}).catch(error=>{if(!canShow()||generation!==epoch)return;lastRect='';fail('Webseitenfläche konnte nicht angepasst werden. Im Browser öffnen bleibt verfügbar.');});
      });
    }
    function presentation(){
      $('analysis-catalog').classList.toggle('hidden',viewer);$('analysis-viewer').classList.toggle('hidden',!viewer);
      document.body.classList.toggle('is-analysis-viewer',active&&viewer);onViewerChange?.(active&&viewer);
      if(viewer&&current)$('analysis-viewport').setAttribute('aria-labelledby','analysis-tab-'+current.id);else $('analysis-viewport').removeAttribute('aria-labelledby');
      renderTabs();
    }
    async function open(id,{fresh=false}={}){
      if(busy||!catalogReady)return;motion.cancel();const site=sites.find(s=>s.id===id);if(!site)return;
      fresh=!!(fresh||tabStates.get(id)?.error||current?.id===id&&failed);
      if(!openTabs.includes(id)){openTabs.push(id);tabStates.set(id,{site:id,loading:true});}
      clearLoadTimer();failed=false;current=site;viewer=true;busy=true;epoch++;lastRect='';presentation();$('analysis-site-name').textContent=site.name;$('analysis-url').textContent=site.url;
      $('analysis-recovery').classList.add('hidden');
      $('analysis-viewport').classList.remove('is-ready');$('analysis-viewport').querySelector('.analysis-loading p').textContent='Webseite wird vorbereitet …';status('Webseite wird vorbereitet …');
      const generation=epoch;
      try{
        if(!capable())throw Error('Diese Vorschau kann Webseiten nicht intern öffnen. Bitte die aktuelle AURUM.exe verwenden.');
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if(!canShow()||generation!==epoch)return;
        const bounds=rect();
        const state=await enqueue(()=>native.analysisOpen(site.id,bounds,fresh));
        if(!canShow()){hide();return;}
        if(generation!==epoch){lastRect='';schedule();return;}
        applyState(state);lastRect='';schedule();
      }catch(error){fail(String(error?.message||error));}
      finally{busy=false;renderTabs();if(active&&viewer&&current?.id===id)$('analysis-tab-'+id)?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
    }
    async function closeTab(id){
      if(busy||!openTabs.includes(id))return;motion.cancel();
      const index=openTabs.indexOf(id),selected=current?.id===id,wasViewer=viewer;
      busy=true;renderTabs();
      try{
        if(typeof native?.analysisClose!=='function')throw Error('Bitte die aktuelle AURUM.exe verwenden.');
        await enqueue(()=>native.analysisClose(id));
        openTabs=openTabs.filter(tab=>tab!==id);tabStates.delete(id);
        const next=openTabs[Math.min(index,openTabs.length-1)];
        if(selected){
          clearLoadTimer();epoch++;lastRect='';current=null;failed=false;
          if(wasViewer&&next){busy=false;await open(next);$('analysis-tab-'+next)?.focus({preventScroll:true});return;}
          viewer=false;presentation();hide();
        }
        renderTabs();
        if(wasViewer&&current)$('analysis-tab-'+current.id)?.focus({preventScroll:true});
        else $('analysis-grid').querySelector('[data-analysis-action="open"]')?.focus({preventScroll:true});
      }catch(error){toast('Tab konnte nicht geschlossen werden: '+String(error?.message||error));}
      finally{busy=false;renderTabs();}
    }
    async function external(siteId){
      try{
        if(!catalogReady)return;
        if(siteId){const site=sites.find(s=>s.id===siteId);if(!site)return;if(typeof native?.analysisExternal==='function')await native.analysisExternal(site.id);else window.open(site.url,'_blank','noopener,noreferrer');}
        else if(typeof native?.analysisCommand==='function'&&$('analysis-viewport').classList.contains('is-ready'))await enqueue(()=>native.analysisCommand('external'));
        else if(current&&typeof native?.analysisExternal==='function')await native.analysisExternal(current.id);
        else if(current)window.open(current.url,'_blank','noopener,noreferrer');
      }catch(error){toast('Browser konnte nicht geöffnet werden: '+String(error?.message||error));}
    }
    $('analysis-section').addEventListener('click',async event=>{
      const button=event.target.closest('[data-analysis-action]');if(!button||button.disabled)return;
      const action=button.dataset.analysisAction;
      if(action==='open'||action==='tab')return open(button.dataset.site);
      if(action==='close-tab')return closeTab(button.dataset.site);
      if(action==='retry')return current&&open(current.id,{fresh:true});
      if(action==='browser-site')return external(button.dataset.site);
      if(action==='external')return external();
      if(action==='catalog'){viewer=false;presentation();hide();return;}
      if(['back','forward','reload'].includes(action)){
        if(failed&&action==='reload')return current&&open(current.id);
        try{if(typeof native?.analysisCommand!=='function')return;applyState(await enqueue(()=>native.analysisCommand(action)));}catch(error){fail(String(error?.message||error));}
      }
    });
    $('analysis-tabs').addEventListener('keydown',async event=>{
      const tab=event.target.closest('[role="tab"]');if(!tab||busy)return;
      const index=openTabs.indexOf(tab.dataset.site);let target;
      if(event.altKey&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
        event.preventDefault();const step=event.key==='ArrowLeft'?-1:1,neighbor=openTabs[index+step];
        if(neighbor)moveTab(tab.dataset.site,neighbor,step>0);return;
      }
      if(event.key==='ArrowRight')target=openTabs[(index+1)%openTabs.length];
      if(event.key==='ArrowLeft')target=openTabs[(index-1+openTabs.length)%openTabs.length];
      if(event.key==='Home')target=openTabs[0];if(event.key==='End')target=openTabs.at(-1);
      if(event.key==='Delete'){event.preventDefault();return closeTab(tab.dataset.site);}
      if(target){event.preventDefault();await open(target);const button=$('analysis-tab-'+target);button?.focus({preventScroll:true});button?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
    });
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;observer?.observe($('analysis-viewport'));
    const mutations=new MutationObserver(()=>{if(!active||!viewer)return;if(dialogsOpen())hide();else{lastRect='';schedule();}});document.querySelectorAll('dialog').forEach(dialog=>mutations.observe(dialog,{attributes:true,attributeFilter:['open']}));
    window.addEventListener('resize',()=>{lastRect='';schedule();});window.addEventListener('scroll',schedule,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!canShow())hide();else{lastRect='';schedule();}});
    window.addEventListener('aurum-analysis-state',event=>applyState(event.detail||{}));
    AnalysisManager.create({native,defaults,getSites:()=>sites,onSites:acceptSites,onReady:value=>{catalogReady=value;renderCatalog();},toast});
    return {setActive(value){if(!value)motion.cancel();active=!!value;presentation();if(!active)hide();else if(viewer){epoch++;lastRect='';schedule();}},isViewer:()=>active&&viewer};
  }
  return {sites:defaults,create};
})();
