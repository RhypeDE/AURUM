/* Curated UI translations. Stored enums and user-authored text stay untouched. */
const I18n=(()=>{
  const english=/*__ENGLISH_CATALOG__*/{};
  let language='de',currency='EUR';
  const originals=new WeakMap(),attributes=new WeakMap();
  const userContent='.bet-title,.bet-desc,.chosen-pick:not(.pick-missing),.combo-leg-main,.analysis-domain,#analysis-url,#native-data-path,code,input,textarea,[data-user-text]';
  const patterns=/*__ENGLISH_PATTERNS__*/[];
  const compiled=patterns.map(([pattern,replacement])=>[new RegExp(pattern,'u'),replacement]);
  function t(value,depth=0) {
    const source=String(value??'');if(language!=='en')return source;
    const key=source.trim();let result=english[key];
    if(result===undefined)for(const [pattern,replacement] of compiled){if(pattern.test(key)){result=key.replace(pattern,replacement);break;}}
    if(result===undefined&&depth<3&&key.includes(' · '))result=key.split(' · ').map(part=>t(part,depth+1)).join(' · ');
    if(result===undefined&&depth<3) {
      const prefix=Object.keys(english).filter(k=>k.endsWith(': ')&&key.startsWith(k)).sort((a,b)=>b.length-a.length)[0];
      if(prefix)result=english[prefix]+t(key.slice(prefix.length),depth+1);
    }
    if(result!==undefined&&/^(Over|Under)\s/.test(result)) {
      result=result.replace(/^(Over|Under) ([+−-]?\d+),(\d+)/,'$1 $2.$3');
      result=result.replace(/^(Over|Under) ([+−-]?\d+(?:[.,]\d+)?) (.+)$/, (all,side,line,market)=>side+' '+line+' '+(english[market]||market));
    }
    return result===undefined?source:source.slice(0,source.indexOf(key))+result+source.slice(source.indexOf(key)+key.length);
  }
  function textNode(node) {
    const parent=node.parentElement;
    if(!parent||parent.closest('script,style,svg,.chart-date,.chart-grid,.stat-value-previous')||parent.closest(userContent))return;
    const current=node.data,old=originals.get(node);
    const source=old&&current===old.last?old.source:current;
    const next=t(source);originals.set(node,{source,last:next});
    if(next!==current)node.data=next;
  }
  function element(node) {
    if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.setAttribute('value',node.textContent);
    // Accessible action labels may contain an event name; translate only known
    // prefixes/suffixes, never the interpolated user name.
    if(node.closest('#native-data-path,#analysis-url,code,[data-user-text]'))return;
    let remembered=attributes.get(node);if(!remembered){remembered={};attributes.set(node,remembered);}
    for(const name of ['title','data-tooltip','placeholder','aria-label','aria-valuetext'])if(node.hasAttribute(name)) {
      if(['title','data-tooltip'].includes(name)&&node.matches('.bet-desc,.bet-pick'))continue;
      if(name==='aria-label'&&node.matches('.bet-row'))continue;
      const current=node.getAttribute(name),old=remembered[name],source=old&&current===old.last?old.source:current;
      const next=t(source);remembered[name]={source,last:next};if(current!==next)node.setAttribute(name,next);
    }
  }
  function localize(root=document) {
    if(root.nodeType===3){textNode(root);return;}
    if(root.nodeType===1)element(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){const node=walker.currentNode;if(node.nodeType===3)textNode(node);else element(node);}
  }
  const observer=new MutationObserver(records=>{
    const roots=new Set();for(const record of records){
      if(record.type==='characterData')roots.add(record.target);
      else if(record.type==='attributes')element(record.target);
      else record.addedNodes.forEach(node=>roots.add(node));
    }
    roots.forEach(localize);
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','data-tooltip','placeholder','aria-label','aria-valuetext']});
  const locale=()=>language==='en'?'en-GB':'de-DE';
  function setLanguage(next){const changed=language!==(next==='en'?'en':'de');language=next==='en'?'en':'de';document.documentElement.lang=language;if(changed)localize();return changed;}
  function originalAttribute(node,name){const current=node.getAttribute(name),old=attributes.get(node)?.[name];return old&&current===old.last?old.source:current;}
  return {originalAttribute,t,localize,setLanguage,get language(){return language;},locale,
    setCurrency(next){const selected=Core.isCurrency(next)?next:'EUR',changed=currency!==selected;currency=selected;return changed;},
    get currency(){return currency;},
    number:(value,options={})=>new Intl.NumberFormat(locale(),options).format(value),
    money:(cents,signed=false)=>(signed&&cents>0?'+':'')+new Intl.NumberFormat(locale(),{style:'currency',currency}).format(cents/100),
    decimalSeparator:()=>language==='en'?'.':',',
    english,patterns
  };
})();
