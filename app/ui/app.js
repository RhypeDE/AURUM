(async () => {
  'use strict';
  const native = window.aurumDesktop || null;
  let nativeSnapshot = null, saving = false, tipExportBusy = false, lastBackupAt = '';
  let disabledControls = [];
  const $ = id => document.getElementById(id);
  const scrollBehavior = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const STORE = 'aurum.journal.v1', RECOVERY = 'aurum.journal.recovery.v1', BACKUP_AT = 'aurum.backupAt.v1';
  const pad = number => String(number).padStart(2, '0');
  const localDate = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const today = localDate();
  let months = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  let shortMonths = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
  const labels = { won:'Gewonnen', lost:'Verloren', pending:'Ausstehend', void:'Storniert' };
  const paths = {
    tennis:'<circle cx="12" cy="12" r="9"/><path d="M5 6c8 2 5 10 14 12M6 19c2-8 10-5 12-14"/>',
    gamepad:'<path d="M7 7h10c3 0 5 10 3 12-1 1-4-3-5-3H9c-1 0-4 4-5 3C2 17 4 7 7 7Z"/><path d="M8 10v5m-2.5-2.5h5m5-1h.01m2 3h.01"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    external:'<path d="M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',
    reload:'<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 13 3M5 15a8 8 0 0 0 13 3"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', check:'<path d="m5 12 4 4L19 6"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>',
    chevronDown:'<path d="m6 9 6 6 6-6"/>',
    chevronLeft:'<path d="m14 6-6 6 6 6"/>', chevronRight:'<path d="m10 6 6 6-6 6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h.01M12 15h.01M16 15h.01"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    settings:'<path d="M11.22 4.04 12.98 2.05 14.90 2.43 15.77 4.94 17.08 5.82 19.73 5.66 20.82 7.29 19.66 9.68 19.96 11.22 21.95 12.98 21.57 14.90 19.06 15.77 18.18 17.08 18.34 19.73 16.71 20.82 14.32 19.66 12.78 19.96 11.02 21.95 9.10 21.57 8.23 19.06 6.92 18.18 4.27 18.34 3.18 16.71 4.34 14.32 4.04 12.78 2.05 11.02 2.43 9.10 4.94 8.23 5.82 6.92 5.66 4.27 7.29 3.18 9.68 4.34Z"/><circle cx="12" cy="12" r="3.4"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m21 16-6-6L3 21"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 13h8m-8 4h6"/>',
    table:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    cursor:'<path d="m4 3 6 18 3-8 8-3L4 3Z"/>', search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    edit:'<path d="m15 4 5 5M4 20l5-1 12-12a2 2 0 0 0-5-5L4 15v5Z"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    share:'<path d="M12 16V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3"/>',
    activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>', target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    wallet:'<path d="M20 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h15V7M20 11h-5v6h5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trophy:'<path d="M8 3h8v6a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 1v6m-4 2h8"/>',
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    ball:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-2 5h-4l-2-5 4-3Zm0 0V3m4 8 5-2m-7 7 3 4m-7-4-3 4m1-9L3 9"/>',
    basketball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M6 5c8 2 8 12 12 14M18 5C10 7 10 17 6 19"/>',
    hockey:'<path d="m16 3-6 15H4v3h8l7-17"/><ellipse cx="19" cy="20" rx="3" ry="1.5"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.layers}</svg>`;
  function hydrateIcons(root = document) { root.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); }); }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const number = {format:value=>I18n.number(value)};
  const money = I18n.money;
  const percent = value => value === null ? '—' : I18n.number(value,{maximumFractionDigits:1}) + (I18n.language==='en'?'%':' %');
  const profitClass = amount => amount > 0 ? 'positive' : amount < 0 ? 'negative' : '';
  const id = () => globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'bet_' + Date.now().toString(36) + Math.random().toString(36).slice(2,12);
  const themeCarousel=ThemeCarousel.create({viewport:$('theme-palette'),previous:$('theme-previous'),next:$('theme-next')});
  $('settings-dialog').addEventListener('close',()=>themeCarousel.stop());
  const blank = () => ({app:'AURUM',version:Core.schemaVersion,bets:[],currency:'EUR',accent:'gold',language:'de',updatedAt:null});
  let studio=null;
  let firstLaunch = false;
  let state = blank(), demoState = null, isDemo = false, corrupt = false, pageLimit = 100;
  let view = {year:Number(today.slice(0,4)),month:Number(today.slice(5,7)) - 1,day:null};
  let toastTimer, toastAction = null, confirmResolve = null;
  let eventDraft=null, comboNameDraft="";
  let editorSource = null, editorSelectionDirty = false, editorLegs = [], editorSportDirty = false;
  let editorModal=false,editorReturn=null;
  const expandedCombos = new Set();
  let currentView = 'tracker', analysisUI = null;
  const profitChart=ProfitChart.create({root:$('profit-chart'),Core,money});
  let profitReturn=null;
  // Chart periods are independent UI state; they never read list/calendar filters.
  $('profit-filter-month').value=today.slice(0,7);$('profit-filter-year').value=today.slice(0,4);
  $('profit-filter-from').value=today.slice(0,7)+'-01';$('profit-filter-to').value=today;
  function profitRange() {
    const mode=$('profit-filter-scope').value;
    if(mode==='month') {
      const month=$('profit-filter-month').value;
      if(!/^\d{4}-\d{2}$/.test(month)||!Core.validDate(month+'-01'))return {from:'',to:'',error:'Bitte einen gültigen Monat wählen.'};
      return Core.rangeBounds('month',{today,year:Number(month.slice(0,4)),month:Number(month.slice(5,7))-1});
    }
    if(mode==='year') {
      const year=$('profit-filter-year').value;
      if(!/^\d{4}$/.test(year)||Number(year)<1900||Number(year)>2200)return {from:'',to:'',error:'Bitte ein Jahr zwischen 1900 und 2200 wählen.'};
      return {from:year+'-01-01',to:year+'-12-31',error:''};
    }
    return Core.rangeBounds(mode,{today,from:$('profit-filter-from').value,to:$('profit-filter-to').value});
  }
  function renderProfitChart() {
    const mode=$('profit-filter-scope').value,range=profitRange();
    for(const name of ['month','year','custom'])$('profit-range-'+name).classList.toggle('hidden',mode!==name);
    document.querySelector('.profit-range-reset').classList.toggle('hidden',mode==='all');
    const fields=mode==='month'?['profit-filter-month']:mode==='year'?['profit-filter-year']:mode==='custom'?['profit-filter-from','profit-filter-to']:['profit-filter-scope'];
    for(const name of ['scope','month','year','from','to'])$('profit-filter-'+name).setAttribute('aria-invalid',String(!!range.error&&fields.includes('profit-filter-'+name)));
    const selected=range.error?[]:bets().filter(b=>(!range.from||b.date>=range.from)&&(!range.to||b.date<=range.to));
    profitChart.render(selected,range,rangeLabel(range));
    $('profit-filter-error').textContent=I18n.t(range.error);$('profit-filter-error').classList.toggle('hidden',!range.error);
    if(range.error){$('profit-chart-empty').classList.add('hidden');$('profit-chart-total').textContent='—';$('profit-chart-total').className='num';}
  }
  function resetProfitRange({focus=true}={}) {
    $('profit-filter-scope').value='all';$('profit-filter-month').value=today.slice(0,7);$('profit-filter-year').value=today.slice(0,4);
    $('profit-filter-from').value=today.slice(0,7)+'-01';$('profit-filter-to').value=today;renderProfitChart();if(focus)$('profit-filter-scope').focus({preventScroll:true});
  }
  $('profit-filter-scope').addEventListener('change',renderProfitChart);
  for(const name of ['month','year','from','to'])$('profit-filter-'+name).addEventListener('input',renderProfitChart);

  function restoreProfitChart() {
    if($('profit-chart-dialog').open)return;
    profitChart.clearInteraction();
    const position=profitReturn;profitReturn=null;
    if(position){position.focus?.focus({preventScroll:true});window.scrollTo({left:position.x,top:position.y,behavior:'instant'});}
  }
  function closeProfitChart() {
    if($('profit-chart-dialog').open)$('profit-chart-dialog').close();
    restoreProfitChart();
  }
  function openProfitChart() {
    if($('profit-chart-dialog').open)return;
    profitReturn={x:window.scrollX||0,y:window.scrollY||0,focus:$('profit-chart-toggle')};
    resetProfitRange({focus:false});$('profit-chart-dialog').showModal();profitChart.resize();
  }
  $('profit-chart-dialog').addEventListener('cancel',event=>{event.preventDefault();if(!saving)closeProfitChart();});
  $('profit-chart-dialog').addEventListener('close',restoreProfitChart);
  const marketsFor = Core.marketsFor;
  const editableSport = sport => Core.sportOptions.includes(Core.sportLabel(sport)) ? Core.sportLabel(sport) : 'Sonstiges';
  const sportSymbol = sport => Core.isBasketball(sport)?'basketball':sport==='Eishockey'?'hockey':sport==='Tennis'?'tennis':sport==='E-Sport'?'gamepad':sport==='Fußball'||sport==='Handball'?'ball':'layers';
  function showView(name) {
    if(name!=='tracker'&&$('profit-chart-dialog').open)closeProfitChart();
    currentView = ['calendar','analysis'].includes(name) ? name : 'tracker';
    const calendar = currentView === 'calendar', analysis = currentView === 'analysis', tracker = currentView === 'tracker';
    $('tracker-view').classList.toggle('hidden',!tracker);
    $('calendar-section').classList.toggle('hidden',!calendar);
    $('analysis-section').classList.toggle('hidden',!analysis);
    $('global-stats').classList.toggle('hidden',!tracker);
    if(!tracker) Array.from(statTransitions.keys()).forEach(stopStatTransition);
    $('tracker-actions').classList.toggle('hidden',!tracker);
    $('page-title').textContent = analysis ? 'Analysen' : calendar ? 'Kalender' : 'AURUM - Dein Tracker';
    $('page-subtitle').textContent = analysis ? 'Deine Tools. Ein Klick entfernt.' : calendar ? 'Klicke auf den Tag um die Wetten zu sehen' : 'Jede Wette. Jedes Ergebnis';
    const selectedAction=analysis?'view-analysis':calendar?'view-calendar':'view-tracker';
    document.querySelectorAll('.navigation a').forEach(link=>{
      const selected = link.dataset.action === selectedAction;
      link.classList.toggle('active',selected);
      if(selected) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
    });
    analysisUI?.setActive(analysis);
    if(tracker)profitChart.resize();
  }
  function closeEditor() {
    const modal=editorModal,position=editorReturn;
    editorModal=false;editorReturn=null;
    if($('bet-edit-dialog').open)$('bet-edit-dialog').close();
    $('bet-editor').classList.add('hidden');
    $('inline-editor-host').append($('bet-editor'));
    document.body.classList.remove('has-edit-dialog');
    editorSource=null;editorSelectionDirty=false;
    if(modal&&position) {
      const target=position.focus?.isConnected?position.focus:document.querySelector(`.bet-row[data-id="${position.id}"] .bet-title`);
      target?.focus({preventScroll:true});
      window.scrollTo({left:position.x,top:position.y,behavior:'instant'});
    }
  }
  $('bet-edit-dialog').addEventListener('cancel',event=>{event.preventDefault();if(!saving)closeEditor();});
  $('bet-edit-dialog').addEventListener('close',()=>{if(editorModal&&!$('bet-edit-dialog').open)closeEditor();});
  const marketKind = draft => draft?.original && !draft.original.eventType && !draft.dirty ? undefined : draft?.kind;
  function editorMarkets(sport,draft,current,retain=false) {
    const options=marketsFor(sport,marketKind(draft));
    // Historical records remain editable; unavailable stored markets are read-only.
    if(retain && current && !options.includes(current))return [{value:current,legacy:true},...options.map(value=>({value}))];
    return options.map(value=>({value}));
  }
  function configureMarkets(sport, preferred = '', retain=false) {
    const options=editorMarkets(sport,eventDraft,preferred,retain);
    const selected=retain&&options.some(o=>o.value===preferred)?preferred:Core.marketForSport(sport,preferred,marketKind(eventDraft));
    $('bet-market').innerHTML = options.length?options.map(({value,legacy})=>`<option value="${esc(value)}" ${value===selected?'selected':''} ${legacy?'disabled':''}>${esc(legacy?I18n.t('Bisheriger Eintrag')+': '+Core.marketLabel(value):Core.marketLabel(value))}</option>`).join(''):'<option value="" disabled selected>Sportart auswählen</option>';
    $('player-market-hint').classList.toggle('hidden',options.length>0);
  }
  function singleMarketSnapshot() {return {market:$('bet-market').value,choice:$('bet-pick').value,line:$('bet-line').value,side:$('bet-side').value,selection:$('bet-selection').value};}
  function switchSingleKind(kind) {
    if(eventDraft.kind===kind && !(eventDraft.original&&!eventDraft.original.eventType&&!eventDraft.dirty))return;
    eventDraft.marketDrafts ||= {};eventDraft.marketDrafts[eventDraft.kind]=singleMarketSnapshot();
    eventDraft.kind=kind;eventDraft.dirty=true;
    const draft=eventDraft.marketDrafts[kind],sport=$('bet-sport').value;
    configureMarkets(sport,draft?.market||'');
    const restore=draft&&draft.market===$('bet-market').value;
    $('bet-pick').value=restore?draft.choice:'';$('bet-line').value=restore?draft.line:'';
    applyMarketRules(!restore);if(restore)$('bet-side').value=draft.side;
    renderEventInputs();structuredSelection();
  }
  function switchLegKind(leg,kind) {
    const draft=leg.eventDraft;
    if(draft.kind===kind && !(draft.original&&!draft.original.eventType&&!draft.dirty))return;
    draft.marketDrafts ||= {};draft.marketDrafts[draft.kind]={market:leg.market,choice:leg.choice,line:leg.line,side:leg.side};
    draft.kind=kind;draft.dirty=true;
    const stored=draft.marketDrafts[kind],market=Core.marketForSport(leg.sport,stored?.market||'',kind);
    Object.assign(leg,stored&&stored.market===market?stored:{market,choice:'',line:'',side:market==='Sieger'||market==='Handicap'?'none':'over'});
    leg.event=draftSubject(draft).event;leg.selectionDirty=true;leg.selection=draftSelection(leg);
    renderLegs();preview();
  }
  function applyMarketRules(resetValues = false) {
    const market = $('bet-market').value;
    const straight = market === 'Sieger' || market === 'Handicap';
    const single=$('bet-type').value!=='combo';
    $('bet-pick').closest('.entry-pick').classList.toggle('hidden',!single||!straight);
    $('bet-pick').closest('.entry-pick').classList.toggle('is-winner',market==='Sieger');
    $('bet-pick').placeholder=eventDraft?.kind==='player'?'Über/Unter X':market==='Handicap'?'z. B. Hertha BSC (Linie separat)':'z. B. Hertha BSC oder Unentschieden';
    $('bet-side').closest('form').querySelector('.entry-side').classList.toggle('hidden',!single||straight);
    $('bet-line').closest('.entry-line').classList.toggle('hidden',!single||market==='Sieger');
    $('bet-line').disabled = market === 'Sieger';
    $('side-label').textContent=eventDraft?.kind==='player'?'Dein Tipp':'Richtung';
    $('bet-line').placeholder = market === 'Sieger' ? '—' : market === 'Handicap' ? 'z. B. −3,5' : 'z. B. 24,5';
    document.querySelectorAll('[data-form-side]').forEach(button=>{button.disabled=straight ? button.dataset.formSide!=='none' : button.dataset.formSide==='none';});
    if(resetValues) {
      $('bet-side').value = straight ? 'none' : 'over';
      if(market==='Sieger') $('bet-line').value = '';
    }
  }
  const active = () => isDemo ? demoState : state;
  const bets = () => active().bets;
  const prefix = () => `${view.year}-${pad(view.month + 1)}`;
  const monthName = () => `${months[view.month]} ${view.year}`;
  const dateLabel = value => new Intl.DateTimeFormat(I18n.locale(),{weekday:'short',day:'numeric',month:'long'}).format(new Date(value + 'T12:00:00'));
  function showStorageError(message) { $('storage-error').textContent = message; $('storage-error').classList.remove('hidden'); $('save-badge').innerHTML = '<span class="negative">Speicherung prüfen</span>'; }
  try {
    if(native){nativeSnapshot=await native.load();lastBackupAt=nativeSnapshot.backupAt||'';if(nativeSnapshot.error)throw new Error(nativeSnapshot.error);}
    const raw = native ? nativeSnapshot.data : localStorage.getItem(STORE);
    if (raw) state = Core.validateBackup(JSON.parse(raw));
    else firstLaunch = true;
    // Test storage even when the journal has not yet been used.
    if(!native){localStorage.setItem('aurum.storage-test', '1'); localStorage.removeItem('aurum.storage-test');}
  } catch (error) {
    corrupt = true;
    showStorageError('Die lokalen Daten konnten nicht sicher geladen werden. Es wird nichts überschrieben. Öffne Einstellungen → „Vorigen Stand retten“ oder lies eine gültige JSON-Sicherung ein. ' + error.message);
  }
  function setSaving(value) {
    saving=value;document.body.classList.toggle('is-saving',value);
    if(value){disabledControls=Array.from(document.querySelectorAll('button,input,select,textarea')).map(element=>[element,element.disabled]);for(const [element] of disabledControls)element.disabled=true;$('save-badge').innerHTML='<span class="gold">Wird gespeichert …</span>';}
    else{for(const [element,disabled] of disabledControls)element.disabled=disabled;disabledControls=[];if(!isDemo&&!corrupt&&$('storage-error').classList.contains('hidden'))$('save-badge').innerHTML='<i class="save-dot"></i><span>In Datendatei gespeichert</span>';}
  }
  async function commit(next, {recover = false} = {}) {
    if(saving){toast('Bitte den laufenden Speichervorgang abwarten.');return false;}
    next={...next,app:'AURUM',version:Core.schemaVersion,updatedAt:new Date().toISOString()};
    if(isDemo){demoState=next;render();return true;}
    if(corrupt&&!recover){toast('Speicherung blockiert. Bitte zuerst die Datensicherung prüfen.');return false;}
    setSaving(true);
    try {
      if(native){nativeSnapshot=await native.save(JSON.stringify(next),recover);}
      else{const current=localStorage.getItem(STORE);if(current&&!corrupt)localStorage.setItem(RECOVERY,current);localStorage.setItem(STORE,JSON.stringify(next));}
      state=next;corrupt=false;$('storage-error').classList.add('hidden');render();return true;
    } catch(error) {
      showStorageError('Die Änderung konnte nicht gespeichert werden und wurde nicht übernommen. Deine bisherigen Wetten bleiben erhalten. '+String(error?.message||error));
      toast('Nicht gespeichert. Bitte den Speicherhinweis beachten.');return false;
    } finally {setSaving(false);}
  }
  function toast(message, action) {
    clearTimeout(toastTimer); toastAction = action || null;
    $('toast').innerHTML = `<span>${esc(message)}</span>${action ? '<button data-action="toast-undo">Rückgängig</button>' : ''}`;
    $('toast').classList.remove('hidden');
    toastTimer = setTimeout(async () => { $('toast').classList.add('hidden'); toastAction = null; }, action ? 10000 : 4500);
  }
  function applyTheme() {
    const theme=Core.themes.find(theme=>theme.id===active().accent)||Core.themes[0];
    document.documentElement.style.setProperty('--accent',theme.color);
    document.documentElement.style.setProperty('--accentText',theme.id==='blue'?'#101b30':'#17150f');
    document.documentElement.style.setProperty('--accentSoft',theme.color+'1a');
    if(!$('theme-palette').children.length)$('theme-palette').innerHTML=Core.themes.map(item=>`<button class="theme-choice" data-action="theme-${item.id}" id="theme-${item.id}" style="--swatch:${item.color}" aria-pressed="false"><i></i>${item.label}</button>`).join('');
    Core.themes.forEach(item=>$('theme-'+item.id).setAttribute('aria-pressed',String(item.id===theme.id)));
    themeCarousel.refresh();
    for(const lang of ['de','en'])$('language-'+lang).setAttribute('aria-pressed',String(I18n.language===lang));
  }
  function statCard(label, symbol, extra = '') {
    return `<article class="stat ${extra}"><div class="stat-head"><span>${label}</span>${icon(symbol)}</div><div class="stat-value-host"><div class="stat-value num"></div></div></article>`;
  }
  const statTransitions = new Map();
  const statTargets = new WeakMap();
  const reducedStatsMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function fitStatValue(node) {
    node.style.fontSize='';
    if(node.clientWidth>0&&node.scrollWidth>node.clientWidth){const size=parseFloat(getComputedStyle(node).fontSize);node.style.fontSize=Math.max(12,size*(node.clientWidth-1)/node.scrollWidth)+'px';}
  }
  function stopStatTransition(node) {
    const running=statTransitions.get(node);
    if(!running)return;
    if(running.frame)cancelAnimationFrame(running.frame);
    running.previous.remove();node.style.opacity='';statTransitions.delete(node);
  }
  reducedStatsMotion?.addEventListener('change',()=>{
    if(reducedStatsMotion.matches) Array.from(statTransitions.keys()).forEach(stopStatTransition);
  });
  function updateStat(node,target,format,valueClass) {
    const value=target===null?'—':format(target);
    if(node.innerHTML===value&&node.dataset.tone===valueClass)return;
    const from=(statTransitions.get(node)?.current||statTargets.get(node))?.slice();
    stopStatTransition(node);
    statTargets.set(node,target?.slice()||null);
    // Screen readers receive the final value once; only the hidden visual layer counts.
    node.innerHTML=value;node.className=`stat-value num ${valueClass}`;node.dataset.tone=valueClass;fitStatValue(node);
    if(target===null||!from||from.length!==target.length||target.every((value,index)=>value===from[index])||reducedStatsMotion?.matches||currentView!=='tracker')return;
    const previous=node.cloneNode(true);previous.classList.add('stat-value-previous');previous.setAttribute('aria-hidden','true');previous.dataset.statCounter='';previous.style.opacity='1';previous.innerHTML=format(from);
    node.style.opacity='0';node.parentElement.append(previous);
    fitStatValue(previous);previous.style.fontSize=Math.min(parseFloat(getComputedStyle(node).fontSize),parseFloat(getComputedStyle(previous).fontSize))+'px';
    const running={previous,frame:0,start:null,current:from};statTransitions.set(node,running);
    const tick=time=>{
      if(statTransitions.get(node)!==running)return;
      if(running.start===null)running.start=time;
      const progress=Math.min(1,Math.max(0,(time-running.start)/420)),eased=1-Math.pow(1-progress,3);
      running.current=target.map((value,index)=>from[index]+(value-from[index])*eased);
      previous.innerHTML=format(running.current);
      if(progress>=1){stopStatTransition(node);return;}
      running.frame=requestAnimationFrame(tick);
    };
    running.frame=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>{for(const node of document.querySelectorAll('#global-stats .stat-value:not(.stat-value-previous)')){stopStatTransition(node);fitStatValue(node);}});
  function renderGlobal(s) {
    const host=$('global-stats');
    if(!host.children.length) host.innerHTML =
      statCard('Wetten','layers') + statCard('Bilanz W–L','trophy') +
      statCard('Trefferquote','target') + statCard('Profit / Verlust','activity','profit') + statCard('Ausstehend','clock');
    host.querySelector('.stat.profit').dataset.result=s.profit>0?'positive':s.profit<0?'negative':'neutral';
    const items=[
      {target:[s.total],format:v=>number.format(Math.round(v[0]))},
      {target:[s.won,s.lost],format:v=>`${number.format(Math.round(v[0]))}<span class="muted" style="font-weight:350"> – </span>${number.format(Math.round(v[1]))}`},
      {target:s.winrate===null?null:[s.winrate],format:v=>percent(v[0])},
      {target:[s.profit],format:v=>money(Math.round(v[0]),true)},
      {target:[s.pending],format:v=>number.format(Math.round(v[0]))}
    ];
    host.querySelectorAll('.stat-value:not(.stat-value-previous)').forEach((node,index)=>updateStat(node,items[index].target,items[index].format,index===3?profitClass(s.profit):''));
  }
  function renderCalendar() {
    const p = prefix(), s = Core.monthStats(bets(),p), daily = Core.days(bets());
    $('month-label').textContent = monthName();
    $('calendar-month').innerHTML = esc(monthName()) + '<small>Deine Monatsbilanz' + (isDemo ? ' · DEMO' : '') + '</small>';
    $('month-stats').innerHTML = `<div class="month-stat"><div class="month-stat-label">Monatsprofit</div><div class="month-stat-value num ${profitClass(s.profit)}">${money(s.profit,true)}</div></div><div class="month-stat"><div class="month-stat-label">Gewinntage</div><div class="month-stat-value num month-stat-ratio"><span>${s.winningDays}</span><span class="month-stat-divider"> / </span><span>${s.decidedDays}</span></div></div><div class="month-stat"><div class="month-stat-label">Bilanz · W–L–P</div><div class="month-stat-value num">${s.won}<span class="muted"> – </span>${s.lost}<span class="muted"> – </span><span class="gold">${s.pending}</span><small>${s.void ? ' · ' + s.void + ' storniert' : ''}</small></div></div>`;
    const offset = (new Date(view.year,view.month,1).getDay() + 6) % 7;
    const count = new Date(view.year,view.month+1,0).getDate();
    const cells = Math.ceil((offset+count)/7)*7;
    let html = '';
    for (let index=0;index<cells;index++) {
      const day = index-offset+1;
      if (day<1 || day>count) { html += '<div class="day outside" aria-hidden="true"></div>'; continue; }
      const date = p + '-' + pad(day), d = daily[date];
      const decided = d && d.won + d.lost > 0;
      const type = d ? (d.profit>0 ? 'win' : d.profit<0 ? 'loss' : !decided && d.pending ? 'pending' : '') : '';
      let content = '<span class="day-empty">—</span>';
      if (d) content = (decided ? `<span class="day-profit num ${profitClass(d.profit)}">${money(d.profit,true)}</span>` : d.pending ? `<span class="day-pending">${d.pending} offen</span>` : `<span class="day-profit num">${money(0)}</span>`) + `<span class="day-record">${d.won}W · ${d.lost}L${d.pending && decided ? ' · ' + d.pending + 'P' : ''}${d.void ? ' · ' + d.void + 'S' : ''}</span>`;
      const title = `${dateLabel(date)}: ${d ? money(d.profit,true) + ', ' + d.won + ' gewonnen, ' + d.lost + ' verloren, ' + d.pending + ' ausstehend' : 'keine Wetten'}`;
      html += `<button class="day ${type} ${date===today?'today':''} ${date===view.day?'selected':''}" data-action="day" data-date="${date}" title="${esc(title)}" aria-label="${esc(title)}" ${date===today?'aria-current="date"':''} aria-pressed="${date===view.day}"><span class="day-head"><span class="day-number">${day}</span>${date===today?'<span class="today-label">Heute</span>':''}</span>${content}</button>`;
    }
    $('days-grid').innerHTML = html;
    $('year-label').textContent = view.year;
    const yearBets = bets().filter(b => b.date.startsWith(view.year + '-')), year = Core.stats(yearBets);
    $('annual-total').innerHTML = `Jahresprofit <strong class="num ${profitClass(year.profit)}">${money(year.profit,true)}</strong>`;
    $('months-grid').innerHTML = months.map((name,index) => {
      const m = Core.monthStats(yearBets,`${view.year}-${pad(index+1)}`);
      return `<button class="month-cell ${index===view.month?'current':''}" data-action="month" data-month="${index}" aria-label="${name} ${view.year}: ${money(m.profit,true)}, ${m.total} Wetten" aria-pressed="${index===view.month}"><div class="month-name">${shortMonths[index]}</div><div class="month-amount num ${profitClass(m.profit)}">${m.total?money(m.profit,true):'—'}</div><div class="month-tiny">${m.total?m.won+'W · '+m.lost+'L · '+m.pending+'P':'Keine Wetten'}</div></button>`;
    }).join('');
  }
  function trackerRange() {
    if(view.day)return {from:view.day,to:view.day,error:''};
    return Core.rangeBounds($('filter-scope').value,{today,year:view.year,month:view.month,from:$('filter-from').value,to:$('filter-to').value});
  }
  function rangeLabel(range) {
    if(range.error)return I18n.t('Bitte den Zeitraum korrigieren');
    if(!range.from&&!range.to)return I18n.t('Gesamter Zeitraum · realisierter Profit');
    const format=value=>new Intl.DateTimeFormat(I18n.locale(),{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value+'T12:00:00'));
    return range.from===range.to?format(range.from):`${format(range.from)} – ${format(range.to)}`;
  }
  let lastRenderedSearch=null;
  function effectiveSearch() {const query=$('search').value.trim().normalize('NFC');return Array.from(query).length>=3?query:'';}
  function renderFilterReset() {$('filter-reset').classList.toggle('hidden',!view.day&&!$('search').value&&$('filter-status').value==='all'&&$('filter-sport').value==='all'&&$('filter-scope').value==='all');}
  function filteredBets(range=trackerRange()) {
    if(range.error)return [];
    const query = effectiveSearch().toLocaleLowerCase('de-DE');
    return bets().filter(b => (!range.from || b.date>=range.from) && (!range.to || b.date<=range.to) &&
      ($('filter-status').value==='all' || b.status===$('filter-status').value) && ($('filter-sport').value==='all' || (b.type!=='combo'&&Core.sportLabel(b.sport)===$('filter-sport').value) || b.legs?.some(leg=>Core.sportLabel(leg.sport)===$('filter-sport').value)) &&
      (!query || `${b.event} ${b.selection} ${Core.selectionLabel(b)} ${Core.marketLabel(b.market||'')} ${Core.sportLabel(b.sport)} ${I18n.t(Core.sportLabel(b.sport))} ${I18n.t(Core.marketLabel(b.market||''))} ${b.bookmaker} ${b.notes} ${(b.legs||[]).map(leg=>leg.event+' '+leg.selection+' '+Core.selectionLabel(leg)+' '+Core.marketLabel(leg.market)+' '+I18n.t(Core.sportLabel(leg.sport))+' '+I18n.t(Core.marketLabel(leg.market))).join(' ')}`.toLocaleLowerCase('de-DE').includes(query)))
      .sort((a,b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  }
  function renderActiveFilters(range) {
    const chip=(key,label)=>`<button type="button" class="filter-chip" data-action="${key==='day'?'clear-day':'remove-filter'}" data-filter="${key}" data-user-text title="${esc(I18n.t('Filter entfernen')+': '+label)}" aria-label="${esc(I18n.t('Filter entfernen')+': '+label)}"><span class="filter-chip-label">${esc(label)}</span><span class="filter-chip-close" aria-hidden="true">${icon('close')}</span></button>`;
    const query=effectiveSearch(),sport=$('filter-sport').value,status=$('filter-status').value,scope=$('filter-scope').value;
    let markup='';
    if(query)markup+=chip('search',I18n.t('Suche')+': '+query);
    if(sport!=='all')markup+=chip('sport',I18n.t(sport));
    if(status!=='all')markup+=chip('status',I18n.t(labels[status]));
    // A selected day overrides the period; show only the effective date filter.
    markup+=`<span id="selected-day-chip">${view.day?chip('day',new Intl.DateTimeFormat(I18n.locale(),{day:'numeric',month:'short',year:'numeric'}).format(new Date(view.day+'T12:00:00'))):''}</span>`;
    if(!view.day&&scope!=='all'){
      let label=I18n.t(scope==='7d'?'Letzte 7 Tage':scope==='30d'?'Letzte 30 Tage':'Eigener Zeitraum');
      if(scope==='month')label=monthName();
      if(scope==='year')label=range.from.slice(0,4);
      if(scope==='custom'&&!range.error)label=rangeLabel(range);
      if(scope==='custom'&&range.error)label+=' · '+I18n.t('Bitte prüfen');
      markup+=chip('scope',label);
    }
    const host=$('active-filter-chips');host.innerHTML=markup;host.classList.toggle('hidden',!host.querySelector('button'));
  }
  function removeActiveFilter(key) {
    const fields={search:'search',sport:'filter-sport',status:'filter-status',scope:'filter-scope',day:'filter-scope'};
    if(!fields[key])return;
    const oldButtons=Array.from($('active-filter-chips').querySelectorAll('button')),index=oldButtons.findIndex(node=>node.dataset.filter===key);
    if(key==='day')view.day=null;
    else if(key==='scope'){$('filter-scope').value='all';$('filter-from').value='';$('filter-to').value='';view.day=null;}
    else $(fields[key]).value=key==='search'?'':'all';
    pageLimit=100;renderList();if(key==='day')renderCalendar();
    const buttons=$('active-filter-chips').querySelectorAll('button');
    (buttons[Math.min(Math.max(index,0),buttons.length-1)]||$(fields[key])).focus({preventScroll:true});
  }
  function betPresentation(bet) {
    // Older backups may contain direction/line only inside their selection text.
    const legacy = /^(über|over|unter|under)\s+([+−-]?\d+(?:[.,]\d+)?)(?:\s|$)/i.exec(bet.selection);
    const side = ['over','under'].includes(bet.side) ? bet.side : legacy ? /^(über|over)$/i.test(legacy[1]) ? 'over' : 'under' : 'none';
    const rawLine = bet.line || legacy?.[2] || '';
    const line = rawLine ? new Intl.NumberFormat(I18n.locale(),{maximumFractionDigits:3}).format(Number(rawLine.replace(',','.').replace('−','-'))) : '';
    const market=bet.market || (/^(sieger|1x2|moneyline|winner)$/i.test(bet.selection.trim())?'Sieger':/^handicap(?:\s|$)/i.test(bet.selection.trim())?'Handicap':'');
    const straight=side==='none'&&['Sieger','Handicap'].includes(market);
    const choice=straight?Core.chosenTip({...bet,market}):'';
    let pick;
    if(side !== 'none' && line) pick = `${side === 'over' ? 'Über' : 'Unter'} ${line}`;
    else if(straight) pick = choice ? (market==='Handicap'&&bet.line?choice+' '+I18n.number(Core.signedDecimal(bet.line,3)/1000,{maximumFractionDigits:3,signDisplay:'exceptZero'}):choice) : 'Auswahl fehlt';
    else pick = [Core.marketLabel(bet.market),line].filter(Boolean).join(' ') || Core.selectionLabel(bet);
    return {side, pick, subtitle: market?I18n.t(Core.marketLabel(market)):Core.selectionLabel(bet), straight, missing:straight&&!choice};
  }
  function comboDetails(bet) {
    const expanded=expandedCombos.has(bet.id),domId='combo-details-'+bet.id;
    if(!expanded)return `<div id="${esc(domId)}" class="combo-details hidden"></div>`;
    const rows=bet.legs.map((leg,index)=>{
      const p=betPresentation(leg),symbol=sportSymbol(leg.sport);
      const marker=p.side!=='none'?`<svg class="pick-marker ${p.side}" viewBox="0 0 12 12" aria-hidden="true"><path d="${p.side==='over'?'M6 2 11 10H1Z':'M1 2h10L6 10Z'}"/></svg>`:'';
      const control=leg.status==='pending'&&bet.settlementMode==='auto'
        ? `<div class="quick-results" role="group" aria-label="Ergebnis für ${esc(leg.event)}">${[['won','win','W'],['lost','loss','L'],['void','push','S']].map(([value,style,label])=>`<button class="quick-result ${style}" data-action="leg-settle" data-id="${esc(bet.id)}" data-leg="${esc(leg.id)}" data-result="${value}" aria-label="${esc(leg.event)}: ${labels[value]}">${label}</button>`).join('')}</div>`
        : `<span class="result-badge ${leg.status}">${labels[leg.status]}</span>`;
      return `<div class="combo-leg-row" data-leg="${esc(leg.id)}"><span class="leg-index">${index+1}</span><div class="leg-sport" title="${esc(Core.sportLabel(leg.sport))}">${icon(symbol)}</div><div class="combo-leg-main"><strong>${esc(leg.event)}</strong><span>${esc(p.subtitle)}</span></div><div class="bet-pick${p.straight?' chosen-pick':''}${p.missing?' pick-missing':''}">${marker}<span>${esc(p.pick)}</span></div><span class="num leg-quote" title="Einzelquote">${esc(String(leg.odds).replace('.',I18n.decimalSeparator()))}</span><div class="bet-status">${control}</div></div>`;
    }).join('');
    const warning=bet.oddsMode==='manual'&&bet.legs.some(leg=>leg.status==='void')?'Storno: Prüfe die endgültige Gesamtquote beim Buchmacher und passe sie bei Bedarf über Bearbeiten an.':bet.settlementMode==='cashout'?'Cashout abgeschlossen · der manuelle Nettoprofit bestimmt die Scheinbilanz.':'Ein Einsatz für den ganzen Schein · Ergebnisse über Bearbeiten korrigieren.';
    return `<div id="${esc(domId)}" class="combo-details">${rows}<p class="combo-detail-note">${esc(warning)}</p></div>`;
  }
  function syncEditorLeg(parent,legId) {
    if($('bet-editor').classList.contains('hidden')||$('bet-id').value!==parent.id||$('bet-type').value!=='combo')return;
    editorLegs=editorLegs.map(draft=>draft.id===legId?{...draft,status:parent.legs.find(leg=>leg.id===draft.id)?.status||draft.status}:draft);
    editorSource=parent;renderLegs();preview();
  }
  async function settleLeg(parentId,legId,value) {
    if(!['won','lost','void'].includes(value))return;
    const previous=bets().find(b=>b.id===parentId),wasDemo=isDemo;
    if(previous?.type!=='combo'||previous.settlementMode!=='auto')return;
    const leg=previous.legs.find(l=>l.id===legId);if(!leg||leg.status!=='pending')return;
    // A bookie's boosted/fixed quote cannot be recalculated from one void leg.
    // Keep this as an unsaved editor draft until the user checks the final quote.
    if(value==='void'&&previous.oddsMode==='manual') {
      if($('bet-editor').classList.contains('hidden')||$('bet-id').value!==parentId||$('bet-type').value!=='combo')openBet(parentId);
      editorLegs=editorLegs.map(l=>l.id===legId?{...l,status:'void'}:l);
      renderLegs();preview();
      toast('Storno vorgemerkt. Bitte die Buchmacher-Gesamtquote prüfen und den Schein speichern.');
      return;
    }
    try {
      const next=Core.validateBet({...previous,legs:previous.legs.map(l=>l.id===legId?{...l,status:value}:l)});
      expandedCombos.add(parentId);
      if(await commit({...active(),bets:bets().map(b=>b.id===parentId?next:b)})) {
        syncEditorLeg(next,legId);
        toast(`Tipp entschieden: ${labels[value]}.`,async()=>{
          if(wasDemo!==isDemo)return toast('Bitte zum gleichen Journal zurückkehren.');
          const current=bets().find(b=>b.id===parentId),currentLeg=current?.legs?.find(l=>l.id===legId);
          if(current?.type!=='combo'||current.settlementMode!=='auto'||currentLeg?.status!==value)return toast('Der Schein wurde inzwischen geändert. Bitte Bearbeiten verwenden.');
          const restored=Core.validateBet({...current,legs:current.legs.map(l=>l.id===legId?{...l,status:leg.status}:l)});
          if(await commit({...active(),bets:bets().map(b=>b.id===parentId?restored:b)}))syncEditorLeg(restored,legId);
        });
      }
    } catch(error) {toast('Tipp nicht gespeichert: '+error.message);}
  }

  function renderList() {
    lastRenderedSearch=effectiveSearch();
    const range=trackerRange(), selected = filteredBets(range), display = selected.slice(0,pageLimit), s = Core.stats(selected);
    $('filter-custom').classList.toggle('hidden',$('filter-scope').value!=='custom');
    $('range-error').textContent=range.error;$('range-error').classList.toggle('hidden',!range.error);
    for(const field of ['filter-from','filter-to'])$(field).setAttribute('aria-invalid',String(!!range.error));
    renderFilterReset();
    renderGlobal(s);
    renderProfitChart();
    $('bet-count').textContent = selected.length;
    renderActiveFilters(range);
    let html = '', last = '';
    if (!selected.length) {
      const emptyJournal = !bets().length;
      html = `<div class="empty"><div class="empty-icon">${icon(emptyJournal?'layers':'search')}</div><h3>${emptyJournal?'Dein Journal beginnt hier.':'Hier sind noch keine passenden Wetten.'}</h3><p>${emptyJournal?'Trage deine erste Wette ein. Deine Bilanz und dein Kalender aktualisieren sich automatisch. Ein vorhandenes Journal kannst du über Einstellungen → Backup hochladen übernehmen.':'Passe deine Filter an oder trage eine Wette für diesen Zeitraum ein.'}</p><div class="empty-actions"><button class="btn primary" data-action="add">${icon('plus')}Erste Wette hinzufügen</button>${emptyJournal?'':'<button class="btn ghost" data-action="reset-filters">Filter zurücksetzen</button>'}</div></div>`;
    } else for (const b of display) {
      if (last!==b.date) {
        if (last) html += '</section>';
        const d = Core.stats(selected.filter(item => item.date===b.date));
        html += `<section class="bet-day-group" data-date="${esc(b.date)}" aria-labelledby="bet-day-${esc(b.date)}"><div class="bet-day-header"><h3 class="bet-day-title" id="bet-day-${esc(b.date)}">${esc(dateLabel(b.date))}<span>${d.won}W · ${d.lost}L${d.pending ? ' · ' + d.pending + 'P' : ''}</span></h3><div class="bet-day-profit num ${profitClass(d.profit)}">${money(d.profit,true)}</div></div>`;
        last=b.date;
      }
      const profit = Core.profit(b), symbol = sportSymbol(b.sport);
      const combo=b.type==='combo';
      if(combo) html += '<div class="combo-ticket">';
      const presentation = combo ? {side:'none',pick:`${b.legs.length} Tipps`,subtitle:`Kombi · ${b.legs.filter(leg=>leg.status!=='pending').length}/${b.legs.length} entschieden${b.settlementMode==='cashout'?' · Cashout':''}`} : betPresentation(b);
      const selectionMarkup=combo?`<button class="combo-expand" data-action="combo-toggle" data-id="${esc(b.id)}" aria-expanded="${expandedCombos.has(b.id)}" aria-controls="combo-details-${esc(b.id)}">${esc(presentation.pick)}${icon(expandedCombos.has(b.id)?'chevronDown':'chevronRight')}</button>`:null;
      const marker = presentation.side !== 'none' ? `<svg class="pick-marker ${presentation.side}" viewBox="0 0 12 12" aria-hidden="true"><path d="${presentation.side === 'over' ? 'M6 2 11 10H1Z' : 'M1 2h10L6 10Z'}"/></svg>` : '';
      const odds = new Intl.NumberFormat(I18n.locale(),{minimumFractionDigits:2,maximumFractionDigits:4}).format(Number(b.odds));
      const resultControl = b.status === 'pending' && !combo
        ? `<div class="quick-results" role="group" aria-label="Ergebnis für ${esc(b.event)}"><button class="quick-result win" data-action="settle-won" data-id="${esc(b.id)}" title="Als gewonnen markieren" aria-label="${esc(b.event)} als gewonnen markieren">W</button><button class="quick-result loss" data-action="settle-lost" data-id="${esc(b.id)}" title="Als verloren markieren" aria-label="${esc(b.event)} als verloren markieren">L</button><button class="quick-result push" data-action="settle-void" data-id="${esc(b.id)}" title="Push / Einsatz zurück" aria-label="${esc(b.event)} als Push markieren">S</button></div>`
        : `<span class="result-badge ${b.status}" title="Ergebnis über Bearbeiten ändern">${labels[b.status]}</span>`;
      html += `<article class="bet-row" data-id="${esc(b.id)}" aria-label="${esc(b.event)}"><div class="sport-icon" title="${esc(Core.sportLabel(b.sport))}" role="img" aria-label="${esc(Core.sportLabel(b.sport))}">${icon(symbol)}</div><div class="bet-main"><button class="bet-title" data-action="tip-preview" data-id="${esc(b.id)}" title="Wettschein-Vorschau öffnen" aria-haspopup="dialog">${esc(b.event)}</button><div class="bet-desc" title="${esc(Core.selectionLabel(b) + (b.notes?' · '+b.notes:''))}">${esc(combo?I18n.t(presentation.subtitle):presentation.subtitle)}</div></div><div class="bet-pick${presentation.straight?' chosen-pick':''}${presentation.missing?' pick-missing':''}" title="${esc(presentation.pick)}" aria-label="Wettauswahl: ${esc(presentation.pick)}">${selectionMarkup||marker+'<span>'+esc(presentation.pick)+'</span>'}</div><div class="bet-odds bet-number num" title="Quote" aria-label="Quote ${esc(odds)}">${odds}</div><div class="bet-stake bet-number num" title="Einsatz" aria-label="Einsatz ${esc(money(b.stakeCents))}">${money(b.stakeCents)}</div><div class="bet-status" aria-label="Ergebnis: ${labels[b.status]}">${resultControl}</div><div class="bet-profit bet-number num ${profitClass(profit)}" title="Profit / Verlust" aria-label="Profit / Verlust ${b.status==='pending'?'ausstehend':esc(money(profit,true))}">${b.status==='pending'?'—':money(profit,true)}${Number.isSafeInteger(b.profitOverrideCents)?'<span class="manual-marker" title="Manuell eingetragener Nettoprofit">*</span>':''}</div><div class="bet-actions"><button class="icon-btn" data-action="edit" data-id="${esc(b.id)}" title="Bearbeiten" aria-label="${esc(b.event)} bearbeiten">${icon('edit')}</button><button class="icon-btn delete" data-action="delete" data-id="${esc(b.id)}" title="Löschen" aria-label="${esc(b.event)} löschen">${icon('trash')}</button><button class="icon-btn tip-export" data-action="tip-image" data-id="${esc(b.id)}" title="${b.status==='pending'?'Tippbild speichern':'Ergebnisbild speichern'}" aria-label="${esc(b.event)}: ${I18n.t(b.status==='pending'?'Tippbild speichern':'Ergebnisbild speichern')}" aria-busy="${tipExportBusy}" ${tipExportBusy?'disabled':''}>${icon('share')}</button></div></article>`;
    if(combo) html += comboDetails(b)+'</div>';
    }
    if(last) html += '</section>';
    if(selected.length>pageLimit) html += `<div class="load-more"><button class="btn ghost" data-action="more">Weitere Wetten laden (${display.length} / ${selected.length})</button></div>`;
    $('bets-list').innerHTML=html;
    $('list-summary').textContent=`${selected.length} Wetten angezeigt · ${money(s.profit,true)}${isDemo?' · DEMO':''}`;
  }
  let stakeFavoritesDraft=[];
  const stakeFavorites = () => active().stakePresetsCents ?? Core.defaultStakePresetsCents;
  const stakeInput = cents => (cents/100).toFixed(2).replace('.',I18n.decimalSeparator());
  function renderStakeFavorites() {
    $('stake-favorites-list').innerHTML=stakeFavoritesDraft.map((value,index)=>`<div class="stake-favorite-row"><label class="sr-only" for="stake-favorite-${index}">${I18n.t('Betrag')} ${index+1}</label><input id="stake-favorite-${index}" data-stake-favorite="${index}" type="text" inputmode="decimal" maxlength="12" value="${esc(value)}"><span class="stake-favorite-currency" data-user-text>${I18n.currency}</span><button class="icon-btn" data-action="stake-favorite-up" data-index="${index}" aria-label="Nach oben" ${index===0?'disabled':''}>↑</button><button class="icon-btn" data-action="stake-favorite-down" data-index="${index}" aria-label="Nach unten" ${index===stakeFavoritesDraft.length-1?'disabled':''}>↓</button><button class="icon-btn" data-action="stake-favorite-remove" data-index="${index}" aria-label="Betrag entfernen">${icon('trash')}</button></div>`).join('');
    $('stake-favorites-empty').classList.toggle('hidden',stakeFavoritesDraft.length!==0);
    document.querySelector('[data-action="stake-favorite-add"]').disabled=saving||stakeFavoritesDraft.length>=12;
  }
  function stakeFavoritesError(message='') {
    $('stake-favorites-error').textContent=I18n.t(message);$('stake-favorites-error').classList.toggle('hidden',!message);
  }
  function renderStakeFavoritesSummary() {
    const values=stakeFavorites();
    $('stake-favorites-summary').innerHTML=values.length?values.map(cents=>`<span data-user-text>${esc(I18n.money(cents).replace(/([.,])00(?=\D|$)/,''))}</span>`).join(''):'<span class="favorites-none">'+esc(I18n.t('Keine Schnellbeträge'))+'</span>';
  }
  function setStakeFavoritesEditing(editing) {
    $('stake-favorites-editor').classList.toggle('hidden',!editing);
    $('stake-favorites-summary').classList.toggle('hidden',editing);
    $('stake-favorites-toggle').setAttribute('aria-expanded',String(editing));
    $('stake-favorites-toggle-label').textContent=I18n.t(editing?'Abbrechen':'Bearbeiten');
    if(editing&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)$('stake-favorites-editor').animate?.([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  function resetStakeFavorites() {stakeFavoritesDraft=stakeFavorites().map(stakeInput);stakeFavoritesError();renderStakeFavorites();renderStakeFavoritesSummary();setStakeFavoritesEditing(false);}

  async function saveStakeFavorites() {
    const values=stakeFavoritesDraft.map(value=>Core.decimal(value));
    if(!Core.validStakePresets(values)){stakeFavoritesError('Bitte bis zu 12 verschiedene Beträge zwischen 0,01 und 1.000.000 mit höchstens zwei Nachkommastellen eingeben.');return;}
    if(await commit({...active(),stakePresetsCents:values})){resetStakeFavorites();$('stake-favorites-toggle').focus({preventScroll:true});toast('Einsatzfavoriten gespeichert');}
    else stakeFavoritesError('Favoriten konnten nicht gespeichert werden. Deine bisherigen Beträge bleiben erhalten.');
  }
  $('stake-favorites-list').addEventListener('input',event=>{const index=event.target.dataset.stakeFavorite;if(index!==undefined&&!saving){stakeFavoritesDraft[Number(index)]=event.target.value;stakeFavoritesError();}});
  function renderCurrency() {
    const select=$('settings-currency');
    if(!select.options.length)select.innerHTML=Core.currencies.map(item=>`<option value="${item.code}">${item.code} · ${esc(item.label)}</option>`).join('');
    select.value=I18n.currency;
    document.querySelector('label[for="bet-stake"]').textContent=I18n.t('Einsatz')+' ('+I18n.currency+')';
    const presets=stakeFavorites();
    $('stake-presets').innerHTML=presets.map(cents=>`<button type="button" data-stake="${cents/100}">${esc(I18n.money(cents).replace(/([.,])00(?=\D|$)/,''))}</button>`).join('');
    $('stake-presets').classList.toggle('hidden',presets.length===0);
    document.querySelectorAll('.stake-favorite-currency').forEach(node=>node.textContent=I18n.currency);
    renderStakeFavoritesSummary();
    $('calendar-currency-note').textContent=I18n.t('Wähle einen Tag, um seine Wetten zu sehen.')+' '+I18n.t('Währung:')+' '+I18n.currency+' · '+I18n.t('Zuordnung nach Datum.');
  }
  $('settings-currency').addEventListener('change',async()=>{
    const currency=$('settings-currency').value;
    if(!saving&&Core.isCurrency(currency)&&currency!==(active().currency||'EUR'))await commit({...active(),currency});
    $('settings-currency').value=active().currency||'EUR';
  });
  function render() {
    I18n.setCurrency(active().currency||'EUR');
    const changedLanguage=I18n.setLanguage(active().language||'de');
    const monthFormat=new Intl.DateTimeFormat(I18n.locale(),{month:'long'}),shortFormat=new Intl.DateTimeFormat(I18n.locale(),{month:'short'});
    months=Array.from({length:12},(_,i)=>monthFormat.format(new Date(2026,i,15)));
    shortMonths=Array.from({length:12},(_,i)=>shortFormat.format(new Date(2026,i,15)));
    document.title=I18n.t('AURUM - Dein privates Wettjournal');
    if(changedLanguage&&native?.setLanguage)Promise.resolve(native.setLanguage(I18n.language)).catch(()=>{});
    applyTheme(); renderCurrency(); renderCalendar(); renderList();
    if(!$('bet-editor').classList.contains('hidden'))preview();
    $('demo-banner').classList.toggle('hidden',!isDemo);
    studio?.refresh();
    document.querySelectorAll('.demo-toggle').forEach(button => {button.textContent=isDemo?'Demo verlassen':'Demo ansehen';button.dataset.action=isDemo?'demo-exit':'demo';});
    if(isDemo) $('save-badge').innerHTML='<span class="gold">Demo · nicht gespeichert</span>';
    else if(saving)$('save-badge').innerHTML='<span class="gold">Wird gespeichert …</span>';
    else if(!corrupt && $('storage-error').classList.contains('hidden')) $('save-badge').innerHTML='<i class="save-dot"></i><span>In Datendatei gespeichert</span>';
    try {const stamp=native?lastBackupAt:localStorage.getItem(BACKUP_AT);$('backup-note').textContent=stamp?'Letzte zusätzliche JSON-Sicherung: '+new Date(stamp).toLocaleString(I18n.locale()):'Noch keine zusätzliche JSON-Sicherung gespeichert.';} catch {}
    I18n.localize();SelectMenus.refresh();UIChrome.refresh();
  }
  function initEventDraft(record) {
    const parts=record?Core.eventParts(record):{kind:'match',home:'',away:''};
    return {kind:parts.kind,home:parts.home||'',away:parts.away||'',player:parts.kind==='player'?(record?.event||''):'',dirty:!record,original:record?{event:record.event,...(record.eventType?{eventType:record.eventType,...(record.eventType==='match'?{homeTeam:record.homeTeam,awayTeam:record.awayTeam}:{})}:{})}:null};
  }
  function draftSubject(draft) {
    if(!draft.dirty&&draft.original)return {...draft.original};
    if(draft.kind==='player')return {event:draft.player.trim(),eventType:'player'};
    const homeTeam=draft.home.trim(),awayTeam=draft.away.trim();
    return {event:homeTeam&&awayTeam?homeTeam+' - '+awayTeam:'',eventType:'match',homeTeam,awayTeam};
  }
  function renderEventInputs() {
    if(!eventDraft)return;
    const combo=$('bet-type').value==='combo',match=eventDraft.kind==='match',unassigned=!!eventDraft.original&&!eventDraft.original.eventType&&!eventDraft.dirty&&!match;
    $('bet-home-team').value=eventDraft.home;$('bet-away-team').value=eventDraft.away;
    $('bet-editor').querySelector('.entry-event-kind').classList.toggle('hidden',combo);
    $('bet-editor').querySelector('.entry-teams').classList.toggle('hidden',combo||!match);
    $('bet-editor').querySelector('.entry-match').classList.toggle('hidden',!combo&&match);
    $('bet-event-label').textContent=combo?'Scheinname':unassigned?'Spieler / Match':'Spieler';
    $('bet-event').placeholder=combo?'z. B. Abend-Kombi (sonst automatisch benannt)':'z. B. Tatum';
    $('bet-event').value=combo?comboNameDraft:match?draftSubject(eventDraft).event:eventDraft.player;
    document.querySelectorAll('[data-event-kind]').forEach(n=>n.setAttribute('aria-pressed',String(!unassigned&&n.dataset.eventKind===eventDraft.kind)));
    I18n.localize($('bet-editor'));
  }
  function prepareLeg(record,isNew=false) {
    return {...record,eventDraft:initEventDraft(isNew?null:record)};
  }
  function legFromDraft(leg) {
    const base={...leg};delete base.eventType;delete base.homeTeam;delete base.awayTeam;delete base.eventDraft;
    return {...base,...draftSubject(leg.eventDraft)};
  }
  document.addEventListener('click',event=>{
    const mode=event.target.closest('[data-event-kind]');
    if(mode&&!saving){switchSingleKind(mode.dataset.eventKind);return;}
    const legMode=event.target.closest('[data-leg-kind]');
    if(legMode&&!saving){const leg=editorLegs.find(l=>l.id===legMode.closest('[data-leg-id]').dataset.legId);if(leg)switchLegKind(leg,legMode.dataset.legKind);}
  });
  for(const [name,key] of [['bet-home-team','home'],['bet-away-team','away']])$(name).addEventListener('input',()=>{eventDraft[key]=$(name).value;eventDraft.dirty=true;$('bet-event').value=draftSubject(eventDraft).event;});
  $('bet-event').addEventListener('input',()=>{if($('bet-type').value==='combo')comboNameDraft=$('bet-event').value;else if(eventDraft?.kind==='player'){eventDraft.player=$('bet-event').value;eventDraft.dirty=true;}});
  function blankLeg() {
    const sport=editorLegs.at(-1)?.sport||'Fußball',market=Core.marketForSport(sport,'','match'),side=market==='Sieger'?'none':'over';
    return prepareLeg({id:id(),event:'',choice:'',sport,market,side,line:'',odds:'',status:'pending',selection:Core.pickSelection(market,side,'','')},true);
  }
  function draftSelection(leg) {
    return Core.pickSelection(leg.market,leg.side,leg.line,leg.choice);
  }
  function renderLegs() {
    $('combo-legs').innerHTML = editorLegs.map((leg,index)=>{
      const straight=leg.market==='Sieger'||leg.market==='Handicap',draft=leg.eventDraft,unassigned=!!draft.original&&!draft.original.eventType&&!draft.dirty&&draft.kind==='player';
      const field=(name,label,content)=>`<div class="leg-field leg-${name}${name==='choice'&&!straight||name==='side'&&straight||name==='line'&&leg.market==='Sieger'?' hidden':''}"><label for="leg-${esc(leg.id)}-${name}">${label}</label>${content}</div>`;
      const input=(name,placeholder='')=>`<input id="leg-${esc(leg.id)}-${name}" data-leg-field="${name}" value="${esc(leg[name]??'')}" ${['event','choice'].includes(name)?'maxlength="180" autocomplete="off"':'inputmode="decimal" maxlength="14"'} placeholder="${placeholder}" ${name==='line'&&leg.market==='Sieger'?'disabled':''}>`;
      const select=(name,options)=>`<select id="leg-${esc(leg.id)}-${name}" data-leg-field="${name}">${options.map(([value,label,disabled])=>`<option ${disabled?'disabled ':''}value="${esc(value)}" ${(name==='sport'?Core.sportLabel(leg[name]):leg[name])===value?'selected':''}>${esc(label)}</option>`).join('')}</select>`;
      return `<section class="leg-editor${leg.market==='Handicap'?' is-handicap':''}${leg.market==='Sieger'?' is-straight':''}${draft.kind==='player'?' is-player':''}" data-leg-id="${esc(leg.id)}" aria-label="Tipp ${index+1}"><div class="leg-editor-head"><strong>Tipp ${index+1}</strong><button type="button" class="icon-btn" data-action="leg-remove" data-leg="${esc(leg.id)}" aria-label="Tipp ${index+1} entfernen" ${editorLegs.length<=2?'disabled':''}>${icon('trash')}</button></div><div class="leg-grid">`+
        `<div class="leg-field leg-kind"><label>Wettbezug</label><div class="segmented" role="group" aria-label="Wettbezug"><button type="button" data-leg-kind="match" aria-pressed="${!unassigned&&draft.kind==='match'}">Spielwette</button><button type="button" data-leg-kind="player" aria-pressed="${!unassigned&&draft.kind==='player'}">Spielerwette</button></div></div>`+
        field('sport','Sportart',select('sport',Core.sportOptions.map(s=>[s,s])))+
        `<div class="leg-field leg-teams${draft.kind==='match'?'':' hidden'}"><div><label for="leg-${esc(leg.id)}-home">Heimmannschaft</label><input id="leg-${esc(leg.id)}-home" data-leg-field="home" maxlength="176" autocomplete="off" placeholder="z. B. Hertha BSC" value="${esc(draft.home)}"></div><span class="teams-dash" aria-hidden="true">-</span><div><label for="leg-${esc(leg.id)}-away">Auswärtsmannschaft</label><input id="leg-${esc(leg.id)}-away" data-leg-field="away" maxlength="176" autocomplete="off" placeholder="z. B. Bayern München" value="${esc(draft.away)}"></div></div>`+
        `<div class="leg-field leg-event${draft.kind==='player'?'':' hidden'}"><label for="leg-${esc(leg.id)}-event">${unassigned?'Spieler / Match':'Spieler'}</label>${input('event','z. B. Tatum')}</div>`+
        field('market','Wettmarkt',select('market',editorMarkets(leg.sport,draft,leg.market,!!editorSource&&!leg.selectionDirty).map(({value,legacy})=>[value,legacy?I18n.t('Bisheriger Eintrag')+': '+Core.marketLabel(value):Core.marketLabel(value),!!legacy])))+
        field('choice','Dein Tipp',input('choice',draft.kind==='player'?'Über/Unter X':leg.market==='Handicap'?'z. B. Hertha BSC (Linie separat)':'z. B. Hertha BSC oder Unentschieden'))+
        (!marketsFor(leg.sport,marketKind(draft)).length?'<div class="leg-field leg-market-help field-help">Wähle für Spielerwetten eine konkrete Sportart.</div>':'')+
        field('side',draft.kind==='player'?'Dein Tipp':'Richtung',select('side',(leg.market==='Sieger'||leg.market==='Handicap'?[['none','Keine']]:[['over','▲ Über'],['under','▼ Unter']])) )+
        field('line','Linie',input('line',leg.market==='Sieger'?'—':'z. B. 2,5'))+
        field('odds','Einzelquote',input('odds','1,35'))+
        field('status','Ergebnis',select('status',Core.statuses.map(status=>[status,labels[status]])))+
        '</div></section>';
    }).join('');
    const add=$('combo-editor').querySelector('[data-action="leg-add"]');add.disabled=editorLegs.length>=Core.maxLegs;
  }
  function setEditorType(type) {
    if($('bet-type').value==='combo')comboNameDraft=$('bet-event').value;
    $('bet-type').value=type==='combo'?'combo':'single';const combo=$('bet-type').value==='combo';
    $('bet-editor').classList.toggle('is-combo-editor',combo);
    document.querySelectorAll('.single-only').forEach(node=>node.classList.toggle('hidden',combo));
    document.querySelectorAll('.combo-only').forEach(node=>node.classList.toggle('hidden',!combo));
    $('combo-editor').classList.toggle('hidden',!combo);
    document.querySelectorAll('[data-bet-type]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.betType===$('bet-type').value)));
    $('bet-event-label').textContent=combo?'Scheinname':'Spieler / Match';
    $('bet-event').placeholder=combo?'z. B. Abend-Kombi (sonst automatisch benannt)':'z. B. Tatum oder Hertha BSC - Bayern München';
    $('bet-odds-label').textContent=combo?'Gesamtquote':'Quote';
    $('bet-odds').disabled=combo&&$('combo-odds-mode').value==='auto';
    if(combo && editorLegs.length<2) {editorLegs=[blankLeg(),blankLeg()];renderLegs();}
    if(!combo) {document.querySelectorAll('[data-form-status]').forEach(button=>button.disabled=false);applyMarketRules();}
    renderEventInputs();preview();
  }
  function comboEditorPrecision() {
    // Retain historical 4-decimal slips unless their quote factors are edited.
    if(!$('bet-id').value||editorSource?.type!=='combo'||editorSource.oddsMode!=='auto')return 2;
    if(editorSource.oddsPrecision===2)return 2;
    const unchanged=editorLegs.length===editorSource.legs.length&&editorLegs.every(leg=>{
      const before=editorSource.legs.find(item=>item.id===leg.id);
      return before&&Core.decimal(before.odds,4)===Core.decimal(leg.odds,4);
    });
    return unchanged?4:2;
  }
  function comboQuoteText(value,precision) {
    return I18n.number(Number(value),{minimumFractionDigits:2,maximumFractionDigits:precision,useGrouping:false});
  }
  function comboFromEditor(forPreview=false) {
    const cashout=$('combo-settlement').value==='cashout';
    const rawManual=$('bet-profit-override').value.trim();
    const manual=rawManual?Core.signedDecimal(rawManual):null;
    if(rawManual && manual===null) throw new Error('Bitte einen gültigen Cashout-Nettoprofit eingeben.');
    for(const leg of editorLegs) {
      const existing=editorSource?.type==='combo'&&editorSource.legs.find(item=>item.id===leg.id);
      if((!existing||leg.selectionDirty)&&!marketsFor(leg.sport,marketKind(leg.eventDraft)).includes(leg.market))throw new Error('Bitte einen passenden Wettmarkt für jeden Tipp auswählen.');
      if(['Sieger','Handicap'].includes(leg.market)&&(!existing||leg.selectionDirty)&&!Core.chosenTip({...leg,selection:draftSelection(leg)}))throw new Error('Bitte bei jedem 1x2-/Handicap-Tipp die konkrete Auswahl eintragen.');
    }
    return Core.validateBet({type:'combo',id:$('bet-id').value||'draft_combo',date:$('bet-date').value||(forPreview?today:''),
      event:$('bet-event').value,stakeCents:Core.decimal($('bet-stake').value)||(forPreview?1:null),
      legs:editorLegs.map(leg=>({...legFromDraft(leg),line:String(leg.line).replace(',','.'),odds:leg.odds})),
      oddsPrecision:comboEditorPrecision(),oddsMode:$('combo-odds-mode').value,manualOdds:$('combo-odds-mode').value==='manual'?$('bet-odds').value:'',
      settlementMode:$('combo-settlement').value,status:$('bet-status').value,profitOverrideCents:cashout?manual:null,
      notes:editorSource?.notes||'',bookmaker:editorSource?.bookmaker||'',createdAt:editorSource?.createdAt||new Date().toISOString()});
  }
  function previewCombo() {
    const cashout=$('combo-settlement').value==='cashout',automatic=$('combo-odds-mode').value==='auto';
    $('bet-odds').disabled=automatic;
    $('bet-profit-override').disabled=!cashout;
    if(!cashout) $('bet-profit-override').value='';
    if(cashout&&!['won','lost'].includes($('bet-status').value)) $('bet-status').value='won';
    document.querySelectorAll('[data-form-status]').forEach(button=>{button.disabled=!cashout||!['won','lost'].includes(button.dataset.formStatus);button.setAttribute('aria-pressed',String(button.dataset.formStatus===$('bet-status').value));});
    // Quote preview requires only valid active quote factors. Incomplete match,
    // market, line, stake and cashout fields must not erase a valid total quote.
    let quoteError=null;
    if(automatic) {
      try { $('bet-odds').value=comboQuoteText(Core.comboOdds(editorLegs,'auto','',comboEditorPrecision()),comboEditorPrecision()); }
      catch(error){quoteError=error;$('bet-odds').value='';}
    }
    try {
      const combo=comboFromEditor(true);
      if(!cashout) $('bet-status').value=combo.status;
      document.querySelectorAll('[data-form-status]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.formStatus===$('bet-status').value)));
      const done=combo.legs.filter(leg=>leg.status!=='pending').length;
      const voidManual=combo.oddsMode==='manual'&&combo.legs.some(leg=>leg.status==='void');
      $('combo-summary').textContent=`${done}/${combo.legs.length} entschieden · ${labels[combo.status]}${voidManual?' · Storno: Buchmacher-Gesamtquote prüfen.':''}`;
      $('preview-label').textContent=cashout?'Cashout · Nettoprofit':combo.status==='pending'?'Möglicher Nettogewinn':'Realisierter Profit / Verlust';
      const result=Core.profit({...combo,status:combo.status==='pending'?'won':combo.status});
      $('preview-profit').textContent=Core.decimal($('bet-stake').value)>0?money(result,true):'—';$('preview-profit').className='num '+profitClass(result);
    } catch(error) {
      $('combo-summary').textContent=(quoteError||error).message;
      $('preview-profit').textContent='—';$('preview-profit').className='num';
    }
  }
  document.addEventListener('input',event=>{
    const node=event.target.closest('[data-leg-field]');if(!node||node.tagName==='SELECT')return;
    const leg=editorLegs.find(l=>l.id===node.closest('[data-leg-id]').dataset.legId);if(!leg)return;
    const subjectField=node.dataset.legField;
    if(['home','away','event'].includes(subjectField)){leg.eventDraft[subjectField==='event'?'player':subjectField]=node.value;leg.eventDraft.dirty=true;leg.event=draftSubject(leg.eventDraft).event;}else leg[subjectField]=node.value;
    if(['line','choice'].includes(node.dataset.legField)){leg.selectionDirty=true;leg.selection=draftSelection(leg);}
    preview();
  });
  document.addEventListener('change',event=>{
    const node=event.target.closest('select[data-leg-field]');if(!node)return;
    const leg=editorLegs.find(l=>l.id===node.closest('[data-leg-id]').dataset.legId);if(!leg)return;
    const field=node.dataset.legField,previousMarket=leg.market;leg[field]=node.value;
    if(field==='sport'){
      leg.market=Core.marketForSport(leg.sport,previousMarket,marketKind(leg.eventDraft));
      if(leg.market!==previousMarket){
        leg.choice='';leg.line='';leg.side=leg.market==='Sieger'||leg.market==='Handicap'?'none':'over';
        leg.selectionDirty=true;leg.selection=draftSelection(leg);
      }
      renderLegs();
    }else if(field==='market'){
      leg.side=leg.market==='Sieger'||leg.market==='Handicap'?'none':'over';leg.line='';leg.selectionDirty=true;leg.selection=draftSelection(leg);renderLegs();
    } else if(field==='side'){leg.selectionDirty=true;leg.selection=draftSelection(leg);}
    preview();
  });
  for(const name of ['combo-odds-mode','combo-settlement']) $(name).addEventListener('change',preview);

  function openBet(betId) {
    const b = betId ? bets().find(b=>b.id===betId) : null;
    if(betId&&!b) return;
    const useModal=!!b;
    const returnPosition=useModal?{x:window.scrollX||0,y:window.scrollY||0,focus:document.activeElement,id:b.id}:null;
    if(editorModal)closeEditor();
    editorModal=useModal;editorReturn=returnPosition;
    $('bet-form').reset(); $('bet-id').value=b?b.id:'';
    editorSource=b; editorSelectionDirty=!b;editorSportDirty=false;eventDraft=initEventDraft(b?.type==='combo'?null:b);comboNameDraft=b?.type==='combo'?b.event:'';
    editorLegs=b?.type==='combo'?b.legs.map(leg=>prepareLeg({...leg,choice:Core.chosenTip(leg),id:leg.id,status:leg.status})):[];
    $('combo-odds-mode').value=b?.type==='combo'?b.oddsMode:'auto';
    $('combo-settlement').value=b?.type==='combo'?b.settlementMode:'auto';
    $('bet-date').value=b?b.date:(view.day||today);
    $('bet-sport').value=b?.type==='combo'?editableSport(b.legs[0]?.sport):editableSport(b?.sport||'Fußball'); $('bet-event').value=b?.event||''; $('bet-selection').value=b?.selection||'';
    $('bet-stake').value=b?(b.stakeCents/100).toFixed(2).replace('.',I18n.decimalSeparator()):Number.isSafeInteger(active().defaultStakeCents)?(active().defaultStakeCents/100).toFixed(2).replace('.',I18n.decimalSeparator()):''; $('bet-odds').value=b?String(b.type==='combo'&&b.oddsMode==='manual'?b.manualOdds:b.odds).replace('.',I18n.decimalSeparator()):'';
    $('bet-status').value=b?.status||'pending';
    configureMarkets($('bet-sport').value,b?.market||'',!!b);
    $('bet-pick').value=b?Core.chosenTip({...b,market:b.market||$('bet-market').value}):'';
    $('bet-side').value=b?.side||'none'; $('bet-line').value=String(b?.line||'').replace('.',I18n.decimalSeparator());
    $('bet-profit-override').value=Number.isSafeInteger(b?.profitOverrideCents)?(b.profitOverrideCents/100).toFixed(2).replace('.',I18n.decimalSeparator()):'';
    applyMarketRules(!b);
    $('form-error').textContent=''; $('modal-delete').classList.toggle('hidden',!b);
    $('bet-editor-title').textContent=b?'Wette bearbeiten':'Neue Wette';
    if(!b) structuredSelection();
    renderLegs();setEditorType(b?.type==='combo'?'combo':'single');
    $('bet-editor').querySelector('.entry-body').scrollTop=0;
    if(useModal) {
      $('bet-edit-host').append($('bet-editor'));$('bet-editor').classList.remove('hidden');
      document.body.classList.add('has-edit-dialog');$('bet-edit-dialog').showModal();
      $('bet-date').focus({preventScroll:true});
      window.scrollTo({left:returnPosition.x,top:returnPosition.y,behavior:'instant'});
    } else {
      $('inline-editor-host').append($('bet-editor'));showView('tracker');$('bet-editor').classList.remove('hidden');
      $('bet-editor').scrollIntoView({behavior:scrollBehavior(),block:'start'});
      const openingFocus=document.activeElement;
      setTimeout(()=>{if(!editorModal&&!$('bet-editor').classList.contains('hidden')&&document.activeElement===openingFocus)$('bet-date').focus({preventScroll:true});},50);
    }
  }
  function preview() {
    if($('bet-type').value==='combo')return previewCombo();
    document.querySelectorAll('[data-form-status]').forEach(button=>button.disabled=false);
    const stake=Core.decimal($('bet-stake').value), odds=Core.decimal($('bet-odds').value,4), status=$('bet-status').value;
    document.querySelectorAll('[data-form-status]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.formStatus===status)));
    document.querySelectorAll('[data-form-side]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.formSide===$('bet-side').value)));
    const editableProfit=['won','lost'].includes(status); $('bet-profit-override').disabled=!editableProfit;
    if(!editableProfit) $('bet-profit-override').value='';
    const override=$('bet-profit-override').value.trim(),manual=override?Core.signedDecimal(override):null;
    $('preview-label').textContent=override?'Manuell eingetragener Nettoprofit':status==='pending'?'Möglicher Nettogewinn':status==='void'?'Netto · Einsatz wird zurückgezahlt':'Realisierter Profit / Verlust';
    const result=stake!==null && stake>0 && odds!==null && odds>=10000 && odds<=10000000 && (!override||manual!==null) ? Core.profit({stakeCents:stake,odds:String(odds/10000),status:status==='pending'?'won':status,profitOverrideCents:manual}) : null;
    $('preview-profit').textContent=result===null?'—':money(result,true); $('preview-profit').className='num '+(result===null?'':profitClass(result));
  }
  function structuredSelection() {
    editorSelectionDirty=true;
    const market=$('bet-market').value.trim(),line=$('bet-line').value.trim(),side=$('bet-side').value;
    if(market || line) $('bet-selection').value=Core.pickSelection(market,side,line,$('bet-pick').value);
    preview();
  }
  $('bet-form').addEventListener('submit',async event => {
    event.preventDefault();
    $('form-error').textContent='';
    try {
      const editId=$('bet-id').value, existing=bets().find(b=>b.id===editId),wasModal=editorModal;
      let b;
      if($('bet-type').value==='combo') {
        b=comboFromEditor();b.id=editId||id();b.createdAt=existing?.createdAt||new Date().toISOString();
      } else {
        const keepSelection=editorSource&&!editorSelectionDirty&&editorSource.type!=='combo';
        if(!keepSelection) {
          if(!marketsFor($('bet-sport').value,marketKind(eventDraft)).includes($('bet-market').value))throw new Error('Bitte einen passenden Wettmarkt auswählen.');
          if($('bet-market').value!=='Sieger'&&!$('bet-line').value.trim())throw new Error('Bitte eine Linie für diesen Wettmarkt eingeben.');
          if(['Sieger','Handicap'].includes($('bet-market').value)&&!Core.chosenTip({market:$('bet-market').value,line:$('bet-line').value,selection:Core.pickSelection($('bet-market').value,'none',$('bet-line').value,$('bet-pick').value)}))throw new Error('Bitte bei \"Dein Tipp\" ein Team oder eine konkrete Auswahl eintragen.');
          structuredSelection();
        }
        const override=$('bet-profit-override').value.trim();
        const manual=override?Core.signedDecimal(override):null;
        if(override&&manual===null)throw new Error('Bitte den manuellen Nettoprofit als Betrag mit maximal 2 Nachkommastellen eingeben.');
        b=Core.validateBet({id:editId||id(),date:$('bet-date').value,sport:editorSource&&editorSource.type!=='combo'&&!editorSportDirty?editorSource.sport:$('bet-sport').value,...draftSubject(eventDraft),selection:$('bet-selection').value,
          stakeCents:Core.decimal($('bet-stake').value),odds:$('bet-odds').value,status:$('bet-status').value,bookmaker:editorSource?.bookmaker||'',notes:editorSource?.notes||'',
          market:keepSelection?editorSource.market||'':$('bet-market').value,side:keepSelection?editorSource.side||'none':$('bet-side').value,
          line:keepSelection?editorSource.line||'':$('bet-line').value,profitOverrideCents:manual,createdAt:existing?.createdAt||new Date().toISOString()});
        if(existing?.type==='combo'&&!await confirmAction('Kombi in Einzelwette umwandeln?','Die einzelnen Tipps werden aus diesem Schein entfernt. Eine Sicherung des bisherigen Stands bleibt erhalten.'))return;
      }
      const nextBets=existing?bets().map(item=>item.id===b.id?b:item):[...bets(),b];
      const nextView={year:Number(b.date.slice(0,4)),month:Number(b.date.slice(5,7))-1,day:null};
      if(await commit({...active(),bets:nextBets})) {if(!wasModal){view=nextView;pageLimit=100;render();}closeEditor();toast(existing?'Wette aktualisiert.':'Wette eingetragen.');}
      else showFormError('Die Wette konnte nicht gespeichert werden. Bitte den Speicherhinweis beachten.');
    } catch(error) {showFormError(error.message);}
  });
  function showFormError(message) {
    $('form-error').textContent=message;
    if(editorModal){const body=$('bet-editor').querySelector('.entry-body');body.scrollTop=body.scrollHeight;}
  }
  for(const name of ['bet-stake','bet-odds','bet-status','bet-profit-override']) $(name).addEventListener('input',preview);
  $('bet-line').addEventListener('input',structuredSelection);
  $('bet-pick').addEventListener('input',structuredSelection);
  $('bet-market').addEventListener('change',()=>{applyMarketRules(true);structuredSelection();});
  $('bet-sport').addEventListener('change',()=>{
    if($('bet-type').value==='combo'){preview();return;}
    editorSportDirty=true;
    const previousMarket=$('bet-market').value;
    configureMarkets($('bet-sport').value,previousMarket);
    const changedMarket=$('bet-market').value!==previousMarket;
    if(changedMarket){$('bet-line').value='';$('bet-pick').value='';}
    applyMarketRules(changedMarket);
    if(changedMarket)structuredSelection();else preview();
  });
  async function settleBet(betId,value) {
    if(!Core.statuses.includes(value))return;
    const previous=bets().find(b=>b.id===betId),wasDemo=isDemo;if(!previous || previous.type === 'combo' || previous.status !== 'pending' || value === 'pending')return;
    if(await commit({...active(),bets:bets().map(b=>b.id===betId?{...b,status:value,profitOverrideCents:null}:b)})) {
      syncEditorResult(betId,value,null);
      toast(`Ergebnis gespeichert: ${labels[value]}.`,async()=>{
        if(wasDemo!==isDemo)return toast('Bitte zuerst zum gleichen Journal zurückkehren.');
        const current=bets().find(b=>b.id===betId);if(!current)return;
        if(await commit({...active(),bets:bets().map(b=>b.id===betId?{...b,status:previous.status,profitOverrideCents:previous.profitOverrideCents??null}:b)}))syncEditorResult(betId,previous.status,previous.profitOverrideCents??null);
      });
    }else renderList();
  }
  function syncEditorResult(betId,status,manual) {
    if($('bet-editor').classList.contains('hidden')||$('bet-id').value!==betId)return;
    $('bet-status').value=status;
    $('bet-profit-override').value=Number.isSafeInteger(manual)?(manual/100).toFixed(2).replace('.',I18n.decimalSeparator()):'';
    if(editorSource)editorSource={...editorSource,status,profitOverrideCents:manual};
    preview();
  }
  function confirmAction(title,message,importMode=false) {
    $('confirm-title').textContent=title;$('confirm-message').textContent=message;
    $('import-options').classList.toggle('hidden',!importMode);$('import-mode').value='merge';
    $('confirm-ok').textContent=importMode?'Backup hochladen':title.includes('löschen')?'Löschen':'Bestätigen';
    $('confirm-dialog').showModal();return new Promise(resolve=>{confirmResolve=resolve;});
  }
  function finishConfirm(value) {const resolve=confirmResolve;confirmResolve=null;$('confirm-dialog').close();resolve?.(value);}
  $('confirm-ok').addEventListener('click',()=>finishConfirm(true));$('confirm-cancel').addEventListener('click',()=>finishConfirm(false));
  $('confirm-dialog').addEventListener('cancel',event=>{event.preventDefault();finishConfirm(false);});
  async function deleteBet(betId) {
    const b=bets().find(b=>b.id===betId);if(!b)return;
    if(!await confirmAction('Wette löschen?',`${b.event}\n${b.selection}\n\nDiese Wette wird aus deiner Bilanz entfernt.`))return;
    const wasDemo=isDemo;
    if(await commit({...active(),bets:bets().filter(item=>item.id!==betId)})) {
      if($('bet-id').value===betId)closeEditor();
      toast('Wette gelöscht.',async()=>{if(wasDemo!==isDemo)return toast('Bitte zuerst zum gleichen Journal zurückkehren.');if(!bets().some(item=>item.id===b.id))await commit({...active(),bets:[...bets(),b]});});
    }
  }
  function monthMove(delta) {
    const date=new Date(view.year,view.month+delta,1);if(date.getFullYear()<1900||date.getFullYear()>2200)return;
    view={year:date.getFullYear(),month:date.getMonth(),day:null};pageLimit=100;render();
  }
  function makeDemo() {
    const items=[],year=Number(today.slice(0,4)),month=Number(today.slice(5,7))-1;
    const examples=[['NBA','Tatum · Boston – Denver','Über 24,5 Punkte'],['Fußball','Hertha BSC - Bayern München','Hertha BSC gewinnt'],['Eishockey','Edmonton – Vancouver','Edmonton gewinnt inkl. Verlängerung'],['Handball','Kiel – Flensburg','Kiel gewinnt'],['NBA','Tatum · Boston – Dallas','Über 7,5 Assists'],['NBA','Tatum · Boston – Miami','Über 9,5 Rebounds']];
    const last=Math.min(Number(today.slice(8,10)),12);
    for(let d=1;d<=last;d++)for(let n=0;n<3+(d%3);n++) {
      const e=examples[(d+n)%examples.length],stake=[2500,5000,3500,2000][(d+n)%4];
      const status=d===last&&n>1?'pending':(d===3||d===6?(n===0?'won':'lost'):(n===3?'lost':'won'));
      items.push(Core.validateBet({id:`demo_${d}_${n}`,date:`${year}-${pad(month+1)}-${pad(d)}`,sport:e[0],event:e[1],selection:e[2],stakeCents:stake,odds:['1.35','1.65','1.85','1.40'][(d+n)%4],status,bookmaker:'Stake.com',notes:'Beispielwette – keine Wett-Empfehlung.',createdAt:`2026-01-01T10:${pad(d)}:${pad(n)}Z`}));
    }
    for(let m=0;m<month;m++)for(let n=0;n<4;n++)items.push(Core.validateBet({id:`demo_month_${m}_${n}`,date:`${year}-${pad(m+1)}-12`,sport:'Fußball',event:'Beispiel · Monatsrückblick',selection:'Heimsieg',stakeCents:5000,odds:'1.85',status:n===3&&m%3===0?'lost':'won',bookmaker:'Stake.com',notes:'Beispieldaten',createdAt:'2026-01-01T10:00:00Z'}));
    items.push(Core.validateBet({type:'combo',oddsPrecision:2,id:'demo_combo',date:today,event:'Demo-Kombi · Abendspiele',stakeCents:2500,oddsMode:'auto',settlementMode:'auto',notes:'Beispieldaten · keine Empfehlung',legs:[
      {id:'demo_combo_a',sport:'Fußball',event:'Hertha BSC - Bayern München',market:'Sieger',selection:'Hertha BSC',side:'none',line:'',odds:'1.35',status:'won'},
      {id:'demo_combo_b',sport:'NBA',event:'Tatum',market:'Punkte',selection:'Über 15,5 Punkte',side:'over',line:'15.5',odds:'1.65',status:'pending'}
    ]}));
    return {...blank(),bets:items,accent:state.accent,language:state.language,currency:state.currency||'EUR',...(state.stakePresetsCents!==undefined?{stakePresetsCents:[...state.stakePresetsCents]}:{})};
  }
  function demoEnter() {
    if(isDemo)return;
    if($('settings-dialog').open)$('settings-dialog').close();
    closeEditor();isDemo=true;demoState=makeDemo();view={year:Number(today.slice(0,4)),month:Number(today.slice(5,7))-1,day:null};resetFilters(false);render();window.scrollTo({top:0,behavior:scrollBehavior()});
  }
  function demoExit() {closeEditor();isDemo=false;demoState=null;resetFilters(false);render();toast('Dein eigenes Journal ist wieder geöffnet.');}
  function resetFilters(doRender=true) {$('search').value='';$('filter-status').value='all';$('filter-sport').value='all';$('filter-scope').value='all';$('filter-from').value='';$('filter-to').value='';view.day=null;pageLimit=100;if(doRender)render();}
  async function download(blob,name) {
    if(native){
      const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
      for(let offset=0;offset<bytes.length;offset+=32768)binary+=String.fromCharCode(...bytes.subarray(offset,offset+32768));
      const result=await native.exportFile(name,btoa(binary));return result.saved;
    }
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return true;
  }
  async function exportTipImage(betId) {
    if(tipExportBusy||saving)return;
    const source=bets().find(b=>b.id===betId);if(!source)return;
    setTipImageBusy(true);
    try {
      const model=tipImageSnapshot(source),canvas=await renderTipImage(model);
      await saveTipImage(canvas,model,source.id);
    } catch(error) {toast(I18n.t('Bildexport fehlgeschlagen:')+' '+I18n.t(String(error?.message||error)));}
    finally {setTipImageBusy(false);}
  }
  function tipImageSnapshot(source) {
    const current=active();
    return AurumTipCards.snapshot(source,{describe:betPresentation,translate:I18n.t,language:current.language,currency:current.currency,accent:Core.themes.find(theme=>theme.id===current.accent)?.color,demo:isDemo});
  }
  async function renderTipImage(model) {
    if(document.fonts?.ready)await document.fonts.ready;
    await AurumTipCards.ready();
    return AurumTipCards.paint(document.createElement('canvas'),model);
  }
  async function saveTipImage(canvas,model,betId) {
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Bild konnte nicht erstellt werden.')),'image/png'));
    const name=`AURUM_${model.status==='pending'?'Tipp':'Ergebnis'}${model.demo?'_DEMO':''}_${model.date}_${betId}.png`;
    const saved=await download(blob,name);toast(saved?'PNG gespeichert.':'Export abgebrochen.');
  }
  let tipPreview=null;
  function setTipImageBusy(busy) {
    tipExportBusy=busy;
    document.querySelectorAll('[data-action="tip-image"]').forEach(button=>{button.disabled=busy||saving;button.setAttribute('aria-busy',String(busy));});
    $('tip-preview-download').disabled=busy||saving||!tipPreview?.canvas;
    $('tip-preview-download').setAttribute('aria-busy',String(busy));
  }
  function restoreTipPreview() {
    if($('tip-preview-dialog').open)return;
    const previous=tipPreview;tipPreview=null;
    $('tip-preview-stage').replaceChildren();$('tip-preview-size').textContent='';
    $('tip-preview-download').disabled=true;
    if(previous){
      const focus=previous.focus?.isConnected?previous.focus:Array.from(document.querySelectorAll('.bet-title')).find(button=>button.dataset.id===previous.id);
      focus?.focus({preventScroll:true});
      window.scrollTo({left:previous.x,top:previous.y,behavior:'instant'});
    }
  }
  function closeTipPreview() {
    if($('tip-preview-dialog').open)$('tip-preview-dialog').close();
    restoreTipPreview();
  }
  async function paintTipPreview(state) {
    const status=$('tip-preview-status'),retry=$('tip-preview-retry');
    status.textContent=I18n.t('Bild wird vorbereitet …');status.classList.remove('hidden');
    retry.classList.add('hidden');$('tip-preview-stage').setAttribute('aria-busy','true');
    try {
      const canvas=await renderTipImage(state.model);
      if(tipPreview!==state||!$('tip-preview-dialog').open)return;
      canvas.setAttribute('role','img');
      canvas.setAttribute('data-user-text','');
      canvas.setAttribute('aria-label',[state.model.event,dateLabel(state.model.date),I18n.t(labels[state.model.status]),...state.model.parts.map(part=>[part.event,part.market,part.selection,I18n.t('Quote')+' '+part.odds].join(' · ')),I18n.t('Einsatz')+' '+money(state.model.stakeCents),...(state.model.status==='pending'?[]:[I18n.t('Profit / Verlust')+' '+money(state.model.profitCents,true)])].join(' · '));
      state.canvas=canvas;$('tip-preview-stage').replaceChildren(canvas);
      status.classList.add('hidden');$('tip-preview-size').textContent=`PNG · ${canvas.width} × ${canvas.height}`;
      $('tip-preview-download').disabled=tipExportBusy||saving;
    } catch(error) {
      if(tipPreview!==state||!$('tip-preview-dialog').open)return;
      status.textContent=I18n.t('Bildexport fehlgeschlagen:')+' '+I18n.t(String(error?.message||error));
      retry.classList.remove('hidden');
    } finally {if(tipPreview===state)$('tip-preview-stage').setAttribute('aria-busy','false');}
  }
  async function openTipPreview(betId,trigger) {
    if(saving||$('tip-preview-dialog').open)return;
    const source=bets().find(b=>b.id===betId);if(!source)return;
    let model;
    try{model=tipImageSnapshot(source);}catch(error){toast(I18n.t('Bildexport fehlgeschlagen:')+' '+I18n.t(String(error?.message||error)));return;}
    const state={id:betId,model,canvas:null,x:window.scrollX||0,y:window.scrollY||0,focus:trigger||document.activeElement};
    tipPreview=state;$('tip-preview-event').textContent=model.event;
    $('tip-preview-size').textContent='';$('tip-preview-stage').replaceChildren();$('tip-preview-download').disabled=true;
    $('tip-preview-dialog').showModal();
    await paintTipPreview(state);
  }
  async function downloadTipPreview() {
    const state=tipPreview;
    if(!state?.canvas||tipExportBusy||saving)return;
    setTipImageBusy(true);
    try{await saveTipImage(state.canvas,state.model,state.id);}
    catch(error){toast(I18n.t('Bildexport fehlgeschlagen:')+' '+I18n.t(String(error?.message||error)));}
    finally{setTipImageBusy(false);}
  }
  $('tip-preview-dialog').addEventListener('cancel',event=>{event.preventDefault();closeTipPreview();});
  $('tip-preview-dialog').addEventListener('close',restoreTipPreview);
  $('tip-preview-dialog').addEventListener('click',event=>{
    if(event.target!==$('tip-preview-dialog'))return;
    const rect=event.currentTarget.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeTipPreview();
  });
  function filename(extension,all=false) {return `AURUM${isDemo?'_DEMO':''}_${all?'alle_Wetten':prefix()}.${extension}`;}
  async function backup() {
    try{
      const saved=await download(new Blob([JSON.stringify({...active(),demo:isDemo,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}),`AURUM${isDemo?'_DEMO':''}_Sicherung_${today}.json`);
      if(!saved)return toast('Sicherung abgebrochen.');
      if(!isDemo){if(native)lastBackupAt=await native.noteBackup();else{try{localStorage.setItem(BACKUP_AT,new Date().toISOString());}catch{}}render();}
      toast(isDemo?'Demo-Sicherung gespeichert.':'JSON-Sicherung gespeichert.');
    }catch(error){toast('Sicherung nicht gespeichert: '+String(error?.message||error));}
  }
  $('import-file').addEventListener('change',async event=>{
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    try {
      if(file.size>20*1024*1024)throw new Error('Die Sicherung ist größer als 20 MB.');
      const raw=JSON.parse(await file.text()),incoming=Core.validateBackup(raw),currentIds=new Set(bets().map(b=>b.id));
      const conflicts=incoming.bets.filter(b=>currentIds.has(b.id)).length;
      const message=I18n.t(`${incoming.bets.length} Wetten in dieser Datei. ${conflicts} IDs sind bereits vorhanden.`)+'\n\n'+I18n.t('Währung:')+' '+incoming.currency+' · '+I18n.t('Aktuelles Journal:')+' '+(active().currency||'EUR')+'\n\n'+(raw.demo?I18n.t('Achtung: Diese Datei enthält DEMO-Beispieldaten.')+'\n\n':'')+I18n.t('Beim Zusammenführen bleiben bestehende Wetten unverändert. „Wiederherstellen“ ersetzt dein Journal. Der vorherige Stand bleibt lokal als Rettungskopie erhalten.');
      if(!await confirmAction('Backup hochladen',message,true))return;
      const replace=$('import-mode').value==='replace';
      if(!replace&&bets().length&&incoming.currency!==(active().currency||'EUR'))throw new Error('Unterschiedliche Währungen lassen sich nicht zusammenführen. Bitte die Sicherung über Wiederherstellen als eigenes Journal übernehmen.');
      const next=replace?incoming:{...active(),currency:bets().length?(active().currency||'EUR'):incoming.currency,bets:[...bets(),...incoming.bets.filter(b=>!currentIds.has(b.id))]};
      if(next.bets.length>50000)throw new Error('Maximal 50.000 Wetten pro Journal werden unterstützt.');
      if(await commit(next,{recover:true})) {$('settings-dialog').close();resetFilters(false);$('filter-scope').value='all';render();toast('Sicherung erfolgreich eingelesen.');}
    }catch(error){toast('Import nicht durchgeführt: '+error.message);}
  });
  async function recovery() {
    try {
      if(isDemo)return toast('Bitte zuerst die Demo verlassen.');
      const raw=native?nativeSnapshot?.recovery:localStorage.getItem(RECOVERY);if(!raw)return toast('Es gibt noch keinen vorherigen Datenstand.');
      const previous=Core.validateBackup(JSON.parse(raw));
      if(await confirmAction('Vorigen Stand wiederherstellen?',`${previous.bets.length} Wetten im vorherigen Stand. Dein aktuelles Journal wird durch diesen Stand ersetzt.`))if(await commit(previous,{recover:true}))toast('Voriger Datenstand wiederhergestellt.');
    }catch(error){toast('Wiederherstellung nicht möglich: '+error.message);}
  }
  async function exportCSV(all=false) {
    try{const selected=all?bets():bets().filter(b=>b.date.startsWith(prefix()));const saved=await download(new Blob([Core.csv([...selected].sort((a,b)=>a.date.localeCompare(b.date)),{language:I18n.language,translate:I18n.t,currency:I18n.currency})],{type:'text/csv;charset=utf-8'}),filename('csv',all));toast(saved?`${selected.length} Wetten als CSV gespeichert.`:'Export abgebrochen.');}
    catch(error){toast('Export nicht gespeichert: '+String(error?.message||error));}
  }

  // Calendar exports are drawn locally at print resolution. No screenshots, CDN or online services.
  function calendarCanvas() {
    const W=1800,margin=80,gap=12,cellW=(W-margin*2-gap*6)/7;
    const offset=(new Date(view.year,view.month,1).getDay()+6)%7,count=new Date(view.year,view.month+1,0).getDate(),rows=Math.ceil((offset+count)/7);
    const cellH=133,gridTop=389,annualTop=gridTop+rows*(cellH+gap)+50,H=annualTop+200;
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d'),accent=(Core.themes.find(theme=>theme.id===active().accent)||Core.themes[0]).color,muted='#9da8b9',green='#57d5a0',red='#f1888d';
    const rr=(x,y,w,h,r,fill,stroke)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}};
    const text=(value,x,y,size=20,color='#f2f4f8',weight=400,align='left')=>{c.font=`${weight} ${size}px "Segoe UI", Arial, sans-serif`;c.fillStyle=color;c.textAlign=align;c.fillText(I18n.t(value),x,y);};
    const fit=(value,max,size)=>{c.font=`600 ${size}px "Segoe UI", Arial, sans-serif`;while(c.measureText(value).width>max&&size>13){size--;c.font=`600 ${size}px "Segoe UI", Arial, sans-serif`;}return size;};
    const color=p=>p>0?green:p<0?red:'#f2f4f8';
    c.fillStyle='#0b0d11';c.fillRect(0,0,W,H);
    rr(margin,44,43,43,11,accent+'18',accent+'44');text('A',margin+21.5,75,27,accent,600,'center');
    text('A U R U M',margin+60,67,22,'#f2f4f8',600);text('DEIN WETTJOURNAL',margin+61,88,10,muted,500);
    text(isDemo?'DEMO · BEISPIELDATEN':'DEINE MONATSBILANZ',W-margin,72,16,accent,500,'right');
    text(monthName(),margin,160,43,'#f2f4f8',600);text('Jede Wette an einem Ort. Jeder Tag im Blick.',margin,197,18,muted);
    const s=Core.monthStats(bets(),prefix()),boxW=(W-margin*2-32)/3;
    const metric=(index,label,value,tint='#f2f4f8',sub='')=>{const x=margin+index*(boxW+16);rr(x,230,boxW,109,12,'#141922','#2b3341');text(label,x+23,262,13,muted,500);text(value,x+23,307,31,tint,600);if(sub)text(sub,x+boxW-22,306,14,muted,400,'right');};
    metric(0,'MONATSPROFIT',money(s.profit,true),color(s.profit));metric(1,'GEWINNTAGE',`${s.winningDays} / ${s.decidedDays}`,'#f2f4f8');metric(2,'BILANZ · W–L–P',`${s.won} – ${s.lost} – ${s.pending}`,'#f2f4f8',s.void?`${s.void} storniert`:'');
    ['MONTAG','DIENSTAG','MITTWOCH','DONNERSTAG','FREITAG','SAMSTAG','SONNTAG'].forEach((day,index)=>text(day,margin+index*(cellW+gap)+cellW/2,gridTop-17,12,muted,500,'center'));
    const daily=Core.days(bets());
    for(let day=1;day<=count;day++) {
      const idx=offset+day-1,x=margin+(idx%7)*(cellW+gap),y=gridTop+Math.floor(idx/7)*(cellH+gap),date=prefix()+'-'+pad(day),d=daily[date];
      const bg=d?.profit>0?'#142b23':d?.profit<0?'#2d1d23':d?.pending?'#242117':'#11161e';
      const border=date===today?accent:d?.profit>0?'#315548':d?.profit<0?'#613d47':'#2b3341';
      rr(x,y,cellW,cellH,10,bg,border);text(String(day),x+16,y+27,15,date===today?accent:muted,500);
      if(date===today)text('HEUTE',x+cellW-14,y+27,10,accent,600,'right');
      if(d) {
        const decided=d.won+d.lost>0,label=decided?money(d.profit,true):d.pending?`${d.pending} offen`:money(0);
        text(label,x+16,y+77,fit(label,cellW-30,26),decided?color(d.profit):d.pending?accent:'#f2f4f8',600);
        text(`${d.won}W · ${d.lost}L · ${d.pending}P${d.void?' · '+d.void+'S':''}`,x+16,y+105,13,muted);
      }else text('—',x+16,y+80,24,'#465367');
    }
    const yStats=Core.stats(bets().filter(b=>b.date.startsWith(view.year+'-')));
    text('JAHRESÜBERSICHT '+view.year,margin,annualTop,14,muted,600);
    text('Jahresprofit '+money(yStats.profit,true),W-margin,annualTop,22,color(yStats.profit),600,'right');
    const smallGap=8,smallW=(W-margin*2-11*smallGap)/12;
    for(let index=0;index<12;index++) {
      const m=Core.monthStats(bets(),`${view.year}-${pad(index+1)}`),x=margin+index*(smallW+smallGap),y=annualTop+20;
      rr(x,y,smallW,84,8,index===view.month?accent+'18':'#141922',index===view.month?accent:'#2b3341');text(shortMonths[index].toLocaleUpperCase(I18n.locale()),x+11,y+23,11,muted,500);
      const label=m.total?money(m.profit,true):'—';text(label,x+11,y+50,fit(label,smallW-20,16),color(m.profit),600);if(m.total)text(`${m.won}W · ${m.lost}L · ${m.pending}P`,x+11,y+69,9,muted);
    }
    text(I18n.t('Gewinn / Verlust nach Bilanzdatum')+' · '+I18n.currency+' · '+I18n.t('P = ausstehend · S = storniert'),margin,H-37,12,muted);
    text((isDemo?'DEMO · ':'')+'AURUM · '+new Date().toLocaleDateString(I18n.locale()),W-margin,H-37,12,muted,400,'right');
    return canvas;
  }
  function canvasBlob(canvas,type='image/png',quality) {return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Bild konnte nicht erstellt werden.')),type,quality));}
  function makePDF(jpeg,width,height) {
    const encode=text=>new TextEncoder().encode(text),parts=[],offsets=[0];let length=0;
    const append=part=>{const data=typeof part==='string'?encode(part):part;parts.push(data);length+=data.length;};
    const pageW=841.89,pageH=595.28,scale=Math.min((pageW-32)/width,(pageH-32)/height),w=width*scale,h=height*scale,x=(pageW-w)/2,y=(pageH-h)/2;
    append('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const object=(n,body)=>{offsets[n]=length;append(`${n} 0 obj\n`);append(body);append('\nendobj\n');};
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    offsets[4]=length;append(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);append(jpeg);append('\nendstream\nendobj\n');
    const commands=`q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} cm /Im0 Do Q\n`;
    object(5,`<< /Length ${encode(commands).length} >>\nstream\n${commands}endstream`);
    const xref=length;append('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)append(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    append(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);return new Blob(parts,{type:'application/pdf'});
  }
  async function exportCalendar(type) {
    const button=document.querySelector(`[data-action="export-${type}"]`);button.disabled=true;
    try {
      const canvas=calendarCanvas();
      let saved;
      if(type==='png')saved=await download(await canvasBlob(canvas),filename('png'));
      else {const jpeg=await canvasBlob(canvas,'image/jpeg',.97);saved=await download(makePDF(new Uint8Array(await jpeg.arrayBuffer()),canvas.width,canvas.height),filename('pdf'));}
      toast(saved?`${monthName()} als ${type.toUpperCase()} gespeichert.`:'Export abgebrochen.');
    }catch(error){toast('Export fehlgeschlagen: '+error.message);}finally{button.disabled=false;}
  }
  document.addEventListener('click',async event=>{
    const close=event.target.closest('[data-close]');if(close){$(close.dataset.close).close();return;}
    const button=event.target.closest('[data-action]');if(!button)return;
    if(saving){event.preventDefault();return;}
    const action=button.dataset.action;
    if(action.startsWith('theme-')){const accent=action.slice(6);if(accent!==active().accent&&Core.themes.some(theme=>theme.id===accent))await commit({...active(),accent});return;}
    if(action==='language-de'||action==='language-en'){if(action.slice(9)!==(active().language||'de'))await commit({...active(),language:action.slice(9)});return;}
    switch(action) {
      case 'profit-chart':openProfitChart();break;
      case 'profit-close':closeProfitChart();break;
      case 'profit-reset':resetProfitRange();break;
      case 'view-analysis':event.preventDefault();showView('analysis');window.scrollTo({top:0,behavior:scrollBehavior()});break;
      case 'view-calendar':event.preventDefault();showView('calendar');window.scrollTo({top:0,behavior:scrollBehavior()});break;
      case 'view-tracker':event.preventDefault();showView('tracker');window.scrollTo({top:0,behavior:scrollBehavior()});break;
      case 'view-bets':event.preventDefault();showView('tracker');$('bets-section').scrollIntoView({behavior:scrollBehavior()});break;
      case 'editor-close':closeEditor();break;
      case 'add':openBet();break;
      case 'edit':openBet(button.dataset.id);break;
      case 'tip-image':await exportTipImage(button.dataset.id);break;
      case 'tip-preview':await openTipPreview(button.dataset.id,button);break;
      case 'tip-preview-close':closeTipPreview();break;
      case 'tip-preview-download':await downloadTipPreview();break;
      case 'tip-preview-retry':if(tipPreview)await paintTipPreview(tipPreview);break;
      case 'leg-add':if(editorLegs.length<Core.maxLegs){editorLegs.push(blankLeg());renderLegs();preview();}break;
      case 'leg-remove':if(editorLegs.length>2){editorLegs=editorLegs.filter(leg=>leg.id!==button.dataset.leg);renderLegs();preview();}break;
      case 'combo-toggle':if(expandedCombos.has(button.dataset.id))expandedCombos.delete(button.dataset.id);else expandedCombos.add(button.dataset.id);renderList();break;
      case 'leg-settle':await settleLeg(button.dataset.id,button.dataset.leg,button.dataset.result);break;
      case 'settle-won':await settleBet(button.dataset.id,'won');break;
      case 'settle-lost':await settleBet(button.dataset.id,'lost');break;
      case 'settle-void':await settleBet(button.dataset.id,'void');break;
      case 'delete':await deleteBet(button.dataset.id);break;
      case 'delete-current':await deleteBet($('bet-id').value);break;
      case 'month-prev':monthMove(-1);break;case 'month-next':monthMove(1);break;
      case 'month':view.month=Number(button.dataset.month);view.day=null;pageLimit=100;render();break;
      case 'year-prev':if(view.year>1900){view.year--;view.day=null;render();}break;
      case 'year-next':if(view.year<2200){view.year++;view.day=null;render();}break;
      case 'today':view={year:Number(today.slice(0,4)),month:Number(today.slice(5,7))-1,day:null};render();break;
      case 'day':view.day=button.dataset.date;$('filter-scope').value='month';pageLimit=100;render();showView('tracker');$('bets-section').scrollIntoView({behavior:scrollBehavior()});break;
      case 'clear-day':removeActiveFilter('day');break;
      case 'remove-filter':removeActiveFilter(button.dataset.filter);break;
      case 'reset-filters':resetFilters();break;
      case 'more':pageLimit+=100;renderList();break;
      case 'settings':render();resetStakeFavorites();$('settings-dialog').showModal();themeCarousel.reset();break;
      case 'stake-favorites-toggle':if($('stake-favorites-editor').classList.contains('hidden')){setStakeFavoritesEditing(true);}else{resetStakeFavorites();}break;
      case 'stake-favorite-add':if(stakeFavoritesDraft.length<12){stakeFavoritesDraft.push('');stakeFavoritesError();renderStakeFavorites();$('stake-favorite-'+(stakeFavoritesDraft.length-1)).focus();}break;
      case 'stake-favorites-defaults':stakeFavoritesDraft=Core.defaultStakePresetsCents.map(stakeInput);stakeFavoritesError();renderStakeFavorites();break;
      case 'stake-favorite-up':case 'stake-favorite-down':{const index=Number(button.dataset.index),to=index+(action==='stake-favorite-up'?-1:1);if(index>=0&&to>=0&&to<stakeFavoritesDraft.length){[stakeFavoritesDraft[index],stakeFavoritesDraft[to]]=[stakeFavoritesDraft[to],stakeFavoritesDraft[index]];renderStakeFavorites();document.querySelector(`[data-action="${action}"][data-index="${to}"]`)?.focus();}break;}
      case 'stake-favorite-remove':stakeFavoritesDraft.splice(Number(button.dataset.index),1);stakeFavoritesError();renderStakeFavorites();break;
      case 'stake-favorites-save':await saveStakeFavorites();break;
      case 'help':$('help-dialog').showModal();break;
      case 'backup':await backup();break;
      case 'import':$('import-file').click();break;
      case 'data-folder':if(native){try{await native.openFolder();}catch(error){toast(String(error?.message||error));}}break;
      case 'recovery':await recovery();break;
      case 'export-csv':await exportCSV();break;case 'export-all-csv':await exportCSV(true);break;
      case 'export-png':await exportCalendar('png');break;case 'export-pdf':await exportCalendar('pdf');break;
      case 'demo':demoEnter();break;case 'demo-exit':demoExit();break;
      case 'toast-undo':if(toastAction){const undo=toastAction;toastAction=null;$('toast').classList.add('hidden');await undo();}break;
    }
  });
  document.addEventListener('click',event=>{
    const type=event.target.closest('[data-bet-type]');
    if(type) {setEditorType(type.dataset.betType);return;}
    const status=event.target.closest('[data-form-status]');
    if(status){$('bet-status').value=status.dataset.formStatus;preview();}
    const side=event.target.closest('[data-form-side]');
    if(side){$('bet-side').value=side.dataset.formSide;structuredSelection();}
    const amount=event.target.closest('[data-stake]');
    if(amount){$('bet-stake').value=Number(amount.dataset.stake).toFixed(2).replace('.',I18n.decimalSeparator());preview();}
  });
  for(const name of ['search','filter-status','filter-sport','filter-scope','filter-from','filter-to']) $(name).addEventListener(name==='search'?'input':'change',()=>{
    if(name==='search'&&effectiveSearch()===lastRenderedSearch){renderFilterReset();return;}
    pageLimit=100;
    if(['filter-scope','filter-from','filter-to'].includes(name))view.day=null;
    if(name==='filter-scope'&&$('filter-scope').value==='custom'){
      if(!$('filter-from').value)$('filter-from').value=today.slice(0,7)+'-01';
      if(!$('filter-to').value)$('filter-to').value=today;
    }
    renderList();
  });
  document.querySelectorAll('.navigation a').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.navigation a').forEach(item=>item.classList.remove('active'));link.classList.add('active');}));
  // Propagate edits between windows rather than silently overwriting another tab.
  window.addEventListener('storage',event=>{
    if(native||event.key!==STORE||isDemo)return;
    if(!$('bet-editor').classList.contains('hidden')){showStorageError('Die Daten wurden in einem anderen Fenster geändert. Bitte dieses Formular schließen und die Anwendung neu laden, bevor du weiterarbeitest.');corrupt=true;return;}
    try{state=event.newValue?Core.validateBackup(JSON.parse(event.newValue)):blank();render();toast('Journal aus einem anderen Fenster aktualisiert.');}catch{corrupt=true;showStorageError('Ein anderer Datenstand konnte nicht geladen werden. Bitte die Sicherung prüfen.');}
  });
  window.addEventListener('beforeunload',event=>{if(saving){event.preventDefault();event.returnValue='';}});
  const onboarding=Onboarding.create({Core,I18n,getState:active,save:options=>commit({...active(),...options}),restore:render,onStart:openBet,onDemo:demoEnter});
  analysisUI=Analysis.create({native,icon,toast});
  studio=AurumStudio.create({getState:active,download,toast,today,prefix,isDemo:()=>isDemo});
  UIChrome.configure({toast});hydrateIcons();render();showView('tracker');
  if(firstLaunch&&!corrupt)onboarding.open();
  if(native&&nativeSnapshot){const element=$('native-data-path');if(element)element.textContent=nativeSnapshot.file;}
})();
