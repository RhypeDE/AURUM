(()=>{
  const token=/*__SESSION_TOKEN__*/"";
  let revision='',catalogRevision='',requestSequence=0;
  const requests=new Map();
  const call=async(operation,payload='',recover=false)=>{
    const result=await window.aurumRPC(token,operation,payload,revision,recover);
    if(operation==='load'||operation==='save')revision=result.revision;
    return result;
  };
  const analysisResult=event=>{
    const detail=event.detail||{},pending=requests.get(detail.requestId);if(!pending)return;
    const channel=pending.operation==='analysis-close'?'close':pending.operation==='analysis-catalog-save'?'catalog':'open';
    if(event.type!=='aurum-analysis-'+channel+'-result')return;
    clearTimeout(pending.timer);requests.delete(detail.requestId);
    if(detail.error)pending.reject(new Error(detail.error));else{if(pending.operation==='analysis-catalog-save')catalogRevision=detail.result.revision;pending.resolve(detail.result);}
  };
  window.addEventListener('aurum-analysis-open-result',analysisResult);
  window.addEventListener('aurum-analysis-close-result',analysisResult);
  window.addEventListener('aurum-analysis-catalog-result',analysisResult);
  function analysisRequest(operation,payload){
    const requestId='analysis_'+(++requestSequence);
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{requests.delete(requestId);reject(new Error(operation==='analysis-close'?'Tab konnte nicht geschlossen werden. Bitte erneut versuchen.':operation==='analysis-catalog-save'?'Die Analyseliste konnte nicht gespeichert werden. Bitte erneut versuchen.':'Webseitenansicht braucht zu lange. Bitte erneut versuchen oder im Browser öffnen.'));},45000);
      requests.set(requestId,{resolve,reject,timer,operation});
      call(operation,JSON.stringify({...payload,requestId})).catch(error=>{const pending=requests.get(requestId);if(pending){clearTimeout(timer);requests.delete(requestId);reject(error);}});
    });
  }
  const analysisOpen=(site,rect,fresh=false)=>analysisRequest('analysis-open',{site,rect,fresh:!!fresh});
  window.aurumDesktop=Object.freeze({
    clipboardRead:()=>call('clipboard-read'),clipboardWrite:text=>call('clipboard-write',text),
    load:()=>call('load'),save:(data,recover)=>call('save',data,recover),noteBackup:()=>call('noteBackup'),openFolder:()=>call('folder'),
    setLanguage:language=>call('language',language),
    analysisOpen,analysisLayout:rect=>call('analysis-layout',JSON.stringify(rect)),analysisHide:()=>call('analysis-hide'),
    analysisClose:site=>analysisRequest('analysis-close',{site}),
    analysisCatalogLoad:async()=>{const snapshot=await call('analysis-catalog-load');catalogRevision=snapshot.revision;return snapshot;},
    analysisCatalogSave:sites=>analysisRequest('analysis-catalog-save',{sites,expected:catalogRevision}),
    analysisCommand:command=>call('analysis-command',JSON.stringify(command)),analysisExternal:id=>call('analysis-site-external',JSON.stringify(id)),
    exportFile:(name,base64)=>call('export',JSON.stringify({name,base64}))
  });
})();
