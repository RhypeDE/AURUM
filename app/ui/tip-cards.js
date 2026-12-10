/* Per-bet PNG cards. Read-only snapshots; financial values come from Core. */
const AurumTipCards=(()=>{
 const words=['Tipp','Ergebnis','Ausstehend','Gewonnen','Verloren','Storniert','Datum','Quote','Gesamtquote','Einsatz','Nettoprofit','Nettoverlust','Profit / Verlust','Kombiwette','Tipps','Auswahl','Cashout','Manuell eingetragener Nettoprofit','DEMO · BEISPIELDATEN','Offener Tipp','Erfasst in AURUM','Bild konnte nicht erstellt werden.','Bitte die konkrete Wettauswahl über Bearbeiten ergänzen.'];
 function snapshot(bet,{describe,translate=s=>s,language='de',currency='EUR',accent='#e5c27c',demo=false}={}){
  if(!bet||!Core.validDate(bet.date)||!Core.statuses.includes(bet.status))throw Error('Ungültiger Wettdatensatz.');
  const combo=bet.type==='combo',labels=Object.fromEntries(words.map(s=>[s,translate(s)]));
  function pick(item){const p=describe(item);if(p.missing)throw Error('Bitte die konkrete Wettauswahl über Bearbeiten ergänzen.');const selection=p.side!=='none'?translate(p.pick):p.pick;const legacyMarket=Core.selectionLabel(item).replace(/^(über|over|unter|under)\s+[+−-]?\d+(?:[.,]\d+)?\s*/i,'').trim();const market=item.market?translate(Core.marketLabel(item.market)):(p.side!=='none'?translate(legacyMarket):(p.subtitle!==p.pick?translate(p.subtitle):''));return Object.freeze({subject:Object.freeze(Core.eventParts(item)),event:String(item.event),selection:String(selection),market:String(market),side:p.side,status:item.status,odds:String(item.odds)});}
  const parts=combo?bet.legs.map(pick):[pick(bet)];
  const model={event:String(bet.event),date:bet.date,status:bet.status,combo,parts:Object.freeze(parts),odds:String(bet.odds),stakeCents:bet.stakeCents,profitCents:Core.profit(bet),manual:Number.isSafeInteger(bet.profitOverrideCents),cashout:bet.settlementMode==='cashout',language:language==='en'?'en':'de',currency:Core.isCurrency(currency)?currency:'EUR',accent:/^#[a-f0-9]{6}$/i.test(accent)?accent:'#e5c27c',demo:!!demo,labels:Object.freeze(labels)};
  return Object.freeze(model);
 }
 function paint(canvas,m){
  const W=1200,pad=80,inner=W-pad*2,settled=m.status!=='pending',green='#74dfb4',red='#f397a4',yellow='#eed18d',white='#f3f5f7',muted='#a3afbf',bg='#0d1015',panel='#171c24',border='#2d3542',statusColor=m.status==='won'?green:m.status==='lost'?red:m.status==='void'?'#b9c9de':m.accent,profitColor=m.profitCents>0?green:m.profitCents<0?red:white;
  const c=canvas.getContext('2d');if(!c)throw Error('Bild konnte nicht erstellt werden.');
  const font='"AURUM Card",sans-serif',locale=m.language==='en'?'en-GB':'de-DE',t=s=>m.labels[s]||s;
  const number=(n,o={})=>new Intl.NumberFormat(locale,o).format(n),money=(n,signed=false)=>(signed&&n>0?'+':'')+new Intl.NumberFormat(locale,{style:'currency',currency:m.currency}).format(n/100),odds=n=>number(Number(n),{minimumFractionDigits:2,maximumFractionDigits:4});
  const setfont=(size,weight=500)=>c.font=`${weight} ${size}px ${font}`;
  const graphemes=s=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(locale,{granularity:'grapheme'}).segment(s),p=>p.segment):Array.from(s);
  function wrap(value,width){const lines=[];let line='';for(const word of String(value).trim().split(/\s+/u)){if(c.measureText(word).width>width){if(line){lines.push(line);line='';}for(const char of graphemes(word)){if(line&&c.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}}else{if(line&&c.measureText(line+' '+word).width>width){lines.push(line);line='';}line+=(line?' ':'')+word;}}if(line)lines.push(line);return lines.length?lines:[''];}
  // Ink bounds, rather than a guessed baseline, keep selection groups visually centered.
  function measured(lines,size,weight){
   setfont(size,weight);const metrics=lines.map(s=>c.measureText(s));
   const ascent=Math.max(...metrics.map(x=>Number.isFinite(x.actualBoundingBoxAscent)?x.actualBoundingBoxAscent:size*.78));
   const descent=Math.max(...metrics.map(x=>Number.isFinite(x.actualBoundingBoxDescent)?x.actualBoundingBoxDescent:size*.22));
   const lineHeight=Math.ceil(size*1.22);
   return {lines,size,weight,ascent,descent,lineHeight,height:ascent+descent+(lines.length-1)*lineHeight};
  }
  function block(value,width,size,min,maxLines,weight=600){let lines;do{setfont(size,weight);lines=wrap(value,width);if(lines.length<=maxLines||size<=min)break;size-=2;}while(true);return measured(lines,size,weight);}
  function fit(value,width,size,min=4,weight=650){
   value=String(value);setfont(size,weight);
   while(size>min&&c.measureText(value).width>width){size=Math.max(min,size-1);setfont(size,weight);}
   // Exceptionally long names still stay complete on one line, without clipping.
   const measuredWidth=c.measureText(value).width;
   if(measuredWidth>width){size*=width/measuredWidth;setfont(size,weight);}
   return size;
  }
  const singleLine=(value,width,size,weight=600)=>measured([String(value).replace(/\s+/gu,' ').trim()],fit(String(value).replace(/\s+/gu,' ').trim(),width,size,4,weight),weight);
  function eventLayout(subject,event,width,size) {
   if(subject?.kind!=='match')return singleLine(event,width,size,700);
   const half=width/2-35;
   const shared=Math.min(fit(subject.home,half,size,4,700),fit(subject.away,half,size,4,700));
   const b=measured([subject.home,subject.away,'-'],shared,700);setfont(shared,700);
   return {...b,pair:true,home:subject.home,away:subject.away,dashWidth:c.measureText('-').width,height:b.ascent+b.descent,lines:[event]};
  }
  const main=m.combo?singleLine(m.event,inner,48,700):eventLayout(m.parts[0].subject,m.event,inner,54),contentX=pad+83,contentW=inner-360;
  const partLayouts=m.parts.map(p=>({p,title:m.combo?eventLayout(p.subject,p.event,inner-166,38):null,pick:block(p.selection,m.combo?contentW-42:inner-126,m.combo?42:58,m.combo?30:38,3,700),market:block(p.market,m.combo?contentW:inner-100,m.combo?28:31,24,2,500)}));
  const pickGroupH=x=>(x.p.market.trim()?x.market.height+16:0)+x.pick.height;
  const rowHeight=x=>Math.max(214,26+x.title.height+24+pickGroupH(x)+32);
  const singlePickH=Math.max(190,partLayouts[0].pick.height+2*((partLayouts[0].p.market.trim()?partLayouts[0].market.height+16:0)+28)),mainH=m.combo?108:128,listH=m.combo?partLayouts.reduce((n,x)=>n+rowHeight(x)+18,0)-18:singlePickH;
  const mainY=settled?610:314,selectionY=mainY+mainH+40,metricsY=selectionY+listH+54,H=Math.ceil(Math.max(settled?1440:1120,metricsY+310));canvas.width=W;canvas.height=H;
  const text=(s,x,y,size,color=white,weight=500,align='left')=>{setfont(size,weight);c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(String(s),x,y);};
  const rect=(x,y,w,h,fill,stroke,r=18)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}};
  const line=(x,y,x2,y2,color=border,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke();};
  function drawBlock(b,x,y,color=white,align='left'){b.lines.forEach((s,i)=>text(s,x,y+b.ascent+i*b.lineHeight,b.size,color,b.weight,align));}
  function drawEvent(b,centerX,y){
   if(!b.pair)return drawBlock(b,centerX,y,white,'center');
   const gap=18,baseline=y+b.ascent;
   text(b.home,centerX-b.dashWidth/2-gap,baseline,b.size,white,700,'right');
   text('-',centerX,baseline,b.size,white,700,'center');
   text(b.away,centerX+b.dashWidth/2+gap,baseline,b.size,white,700,'left');
  }
  function mark(x,y,size,color){c.save();c.translate(x,y);c.scale(size/24,size/24);c.beginPath();c.moveTo(4,18);c.lineTo(12,5);c.lineTo(20,18);c.moveTo(8,13);c.lineTo(16,13);c.moveTo(9,18);c.lineTo(15,18);c.strokeStyle=color;c.lineWidth=1.6;c.lineCap='round';c.lineJoin='round';c.stroke();c.restore();}
  function arrow(side,x,centerY,size=23){if(side==='none')return;c.beginPath();const y=centerY+size/2;if(side==='over'){c.moveTo(x+size/2,y-size);c.lineTo(x+size,y);c.lineTo(x,y);}else{c.moveTo(x,y-size);c.lineTo(x+size,y-size);c.lineTo(x+size/2,y);}c.closePath();c.fillStyle=side==='over'?green:red;c.fill();}
  function centeredPick(x,centerX,top){
   if(x.p.market.trim()){drawBlock(x.market,centerX,top,muted,'center');top+=x.market.height+16;}
   // Include the direction marker in the centered first-line group.
   const offset=x.p.side==='none'?0:19;
   drawBlock(x.pick,centerX+offset,top,m.accent,'center');
   if(offset){setfont(x.pick.size,x.pick.weight);const width=c.measureText(x.pick.lines[0]).width;arrow(x.p.side,centerX+offset-width/2-38,top+(x.pick.ascent+x.pick.descent)/2,24);}
  }
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  if(settled){c.fillStyle=statusColor;c.fillRect(0,0,14,H);rect(34,32,W-66,H-64,bg,border,22);c.fillStyle=m.status==='won'?'#14261f':m.status==='lost'?'#291b24':'#1c2431';c.fillRect(48,180,W-96,342);}
  else{rect(32,32,W-64,H-64,bg,border,22);c.fillStyle=m.accent;c.fillRect(pad,182,68,4);}
  mark(pad-5,79,45,m.accent);text('AURUM',pad+54,113,35,white,650);text(t(settled?'Ergebnis':'Tipp').toLocaleUpperCase(locale),W-pad,109,23,settled?statusColor:muted,600,'right');
  if(settled){
   const status=t({won:'Gewonnen',lost:'Verloren',void:'Storniert'}[m.status]).toLocaleUpperCase(locale);
   text(status,pad+26,256,fit(status,inner-52,57,38),statusColor,650);
   const amount=money(m.profitCents,true);text(amount,pad+22,412,fit(amount,inner-44,143,54),profitColor,650);
   text(t(m.profitCents>0?'Nettoprofit':m.profitCents<0?'Nettoverlust':'Profit / Verlust'),pad+28,472,25,muted,500);
   const info=m.cashout?t('Cashout'):m.manual?t('Manuell eingetragener Nettoprofit'):'';if(info)text(info,W-pad-28,472,fit(info,inner*.58,22,18,500),muted,500,'right');
   text(t('Datum').toLocaleUpperCase(locale),pad,570,20,muted,500);text(new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(new Date(m.date+'T12:00:00Z')),W-pad,571,28,white,550,'right');
  }else{
   text(t('Datum').toLocaleUpperCase(locale),pad,251,20,muted,500);text(new Intl.DateTimeFormat(locale,{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(new Date(m.date+'T12:00:00Z')),W-pad,254,31,white,550,'right');
  }
  drawEvent(main,W/2,mainY+(mainH-main.height)/2);
  if(m.combo){let y=selectionY;partLayouts.forEach((x,i)=>{
   const {p,title}=x,h=rowHeight(x);rect(pad,y,inner,h,panel,border,16);text(String(i+1).padStart(2,'0'),pad+24,y+43,22,muted,550);
   drawEvent(title,W/2,y+26);
   const contentTop=y+26+title.height+24,contentBottom=y+h-24;
   centeredPick(x,W/2,contentTop+(contentBottom-contentTop-pickGroupH(x))/2);
   const value=odds(p.odds),size=fit(value,142,44,20,600),valueBlock=measured([value],size,600);
   text(value,W-pad-28,y+h/2+(valueBlock.ascent-valueBlock.descent)/2,size,white,600,'right');
   if(settled){const letter={won:'W',lost:'L',pending:'P',void:m.language==='en'?'V':'S'}[p.status];text(letter,W-pad-28,y+h-22,20,p.status==='won'?green:p.status==='lost'?red:p.status==='pending'?yellow:muted,650,'right');}
   y+=h+18;
  });}
  else{const x=partLayouts[0];rect(pad,selectionY,inner,listH,panel,border,18);c.fillStyle=m.accent;c.fillRect(pad,selectionY+26,4,listH-52);centeredPick(x,W/2,selectionY+(listH-x.pick.height)/2-(x.p.market.trim()?x.market.height+16:0));}
  line(pad,metricsY,W-pad,metricsY);const cellW=(inner-32)/2;
  text(t(m.combo?'Gesamtquote':'Quote').toLocaleUpperCase(locale),pad,metricsY+56,21,muted,500);text(t('Einsatz').toLocaleUpperCase(locale),pad+cellW+32,metricsY+56,21,muted,500);
  text(odds(m.odds),pad,metricsY+147,fit(odds(m.odds),cellW-20,75,38),white,650);const stake=money(m.stakeCents);text(stake,pad+cellW+32,metricsY+147,fit(stake,cellW-20,65,32),white,650);
  const footer=H-79;line(pad,footer-34,W-pad,footer-34);text(t(m.demo?'DEMO · BEISPIELDATEN':'Erfasst in AURUM'),pad,footer,20,muted,500);text('AURUM',W-pad,footer,22,m.accent,650,'right');
  canvas.dataset.kind=settled?'result':'tip';canvas.dataset.profit=String(m.profitCents);return canvas;
 }
 let readyTask;
 function ready(){
  if(!globalThis.document?.fonts)return Promise.resolve();
  if(!readyTask)readyTask=document.fonts.load('700 54px "AURUM Card"').then(faces=>{if(!faces.length)throw Error('Export-Schrift konnte nicht geladen werden.');}).catch(error=>{readyTask=null;throw error;});
  return readyTask;
 }
 return {snapshot,paint,ready};
})();
if(typeof module!=='undefined')module.exports=AurumTipCards;
