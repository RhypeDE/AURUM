/* Local SVG chart; full daily data remains available to pointer and keyboard. */
const ProfitChart=(()=>{
  const dayMS=86400000;
  const time=date=>Date.parse(date+'T00:00:00Z');
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function create({root,Core,money}) {
    const get=id=>root.querySelector('#profit-chart-'+id),svg=get('svg'),stage=root.querySelector('.profit-chart-stage'),tooltip=get('tooltip');
    let dateFormat=new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    let shortDate=new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit',timeZone:'UTC'});
    let axisMoney=new Intl.NumberFormat('de-DE',{style:'currency',currency:I18n.currency,notation:'compact',maximumFractionDigits:1});
    let points=[],geometry=null,activeIndex=-1,focused=false,hovering=false,signature='';
    const dateText=date=>dateFormat.format(new Date(time(date)));
    function hide(){tooltip.classList.add('hidden');svg.querySelector('.chart-probe')?.setAttribute('visibility','hidden');}
    function show(index) {
      if(!geometry||!points.length)return;
      activeIndex=Math.max(0,Math.min(points.length-1,index));
      const p=points[activeIndex],x=geometry.x(p.time),y=geometry.y(p.total),probe=svg.querySelector('.chart-probe');
      if(!probe)return;
      probe.setAttribute('visibility','visible');
      const line=probe.querySelector('line');line.setAttribute('x1',x);line.setAttribute('x2',x);
      const circle=probe.querySelector('circle');circle.setAttribute('cx',x);circle.setAttribute('cy',y);
      circle.setAttribute('stroke',p.total>0?'var(--green)':p.total<0?'var(--red)':'var(--accent)');
      get('tooltip-date').textContent=p.start?'Startwert · '+dateText(p.date):dateText(p.date);
      const total=get('tooltip-total');total.textContent=money(p.total,true);total.className='num '+(p.total>0?'positive':p.total<0?'negative':'');
      get('tooltip-day').textContent=p.start?'Beginn des gewählten Verlaufs':`Tagesprofit ${money(p.profit,true)} · ${p.won}W / ${p.lost}L`;
      tooltip.classList.remove('hidden');
      const width=tooltip.offsetWidth||220;
      tooltip.style.left=Math.max(8,Math.min(geometry.width-width-8,x-width/2))+'px';
      tooltip.style.top=Math.max(8,Math.min(geometry.height-100,y-94))+'px';
      svg.setAttribute('aria-valuenow',activeIndex);
      svg.setAttribute('aria-valuetext',`${p.start?'Startwert, ':''}${dateText(p.date)}, kumulierter Profit ${money(p.total,true)}${p.start?'':', Tagesprofit '+money(p.profit,true)}`);
    }
    function reducedPath(data,width) {
      // Preserve peaks/troughs when a large journal exceeds the display pixels.
      const bucket=Math.max(1,Math.ceil(data.length/Math.max(100,Math.floor(width/3))));
      if(bucket===1)return data;
      const sampled=[];
      for(let i=0;i<data.length;i+=bucket) {
        const end=Math.min(data.length-1,i+bucket-1);let low=i,high=i;
        for(let j=i+1;j<=end;j++){if(data[j].total<data[low].total)low=j;if(data[j].total>data[high].total)high=j;}
        [...new Set([i,low,high,end])].sort((a,b)=>a-b).forEach(j=>sampled.push(data[j]));
      }
      return sampled;
    }
    function paint() {
      hide();
      if(!points.length){svg.innerHTML='';geometry=null;return;}
      const width=Math.max(280,stage.clientWidth||900),height=Math.max(180,stage.clientHeight||236);
      let low=Math.min(0,...points.map(p=>p.total)),high=Math.max(0,...points.map(p=>p.total));
      const padding=(high-low||200)*.12;low-=padding;high+=padding;
      const ticks=Array.from({length:4},(_,i)=>high-(high-low)*i/3);
      const labels=ticks.map(value=>axisMoney.format(value/100));
      const left=Math.max(62,...labels.map(label=>label.length*6+14)),right=18,top=18,bottom=height-34;
      const start=points[0].time,end=points[points.length-1].time;
      const x=value=>left+(value-start)/(end-start||dayMS)*(width-left-right),y=value=>top+(high-value)/(high-low)*(bottom-top);
      geometry={x,y,width,height,left,right,start,end};
      svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      const zero=y(0),zeroOffset=(zero-top)/(bottom-top)*100;
      const path=reducedPath(points,width).map((p,i)=>`${i?'L':'M'}${x(p.time).toFixed(2)},${y(p.total).toFixed(2)}`).join(' ');
      const fill=path+` L${x(end).toFixed(2)},${zero.toFixed(2)} L${left},${zero.toFixed(2)} Z`;
      const neutral=points.every(p=>p.total===0);
      const grid=ticks.map((value,i)=>`<g class="chart-grid"><line x1="${left}" x2="${width-right}" y1="${y(value)}" y2="${y(value)}"/><text x="${left-12}" y="${y(value)+4}" text-anchor="end">${esc(labels[i])}</text></g>`).join('');
      const axisTimes=[start,...(width>520?[(start+end)/2]:[]),end];
      const axis=axisTimes.map((value,i)=>`<text class="chart-date" x="${x(value)}" y="${height-7}" text-anchor="${i===0?'start':i===axisTimes.length-1?'end':'middle'}">${esc(shortDate.format(new Date(i===axisTimes.length-1?time(points[points.length-1].date):value)))}</text>`).join('');
      svg.innerHTML=`<defs><linearGradient id="chart-stroke" x1="0" x2="0" y1="${top}" y2="${bottom}" gradientUnits="userSpaceOnUse"><stop offset="${zeroOffset}%" stop-color="var(--green)"/><stop offset="${zeroOffset}%" stop-color="var(--red)"/></linearGradient><linearGradient id="chart-fill" x1="0" x2="0" y1="${top}" y2="${bottom}" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="var(--green)" stop-opacity=".2"/><stop offset="${zeroOffset}%" stop-color="var(--green)" stop-opacity=".02"/><stop offset="${zeroOffset}%" stop-color="var(--red)" stop-opacity=".02"/><stop offset="100%" stop-color="var(--red)" stop-opacity=".2"/></linearGradient></defs>${grid}<line class="chart-zero" x1="${left}" x2="${width-right}" y1="${zero}" y2="${zero}"/><path class="chart-area" d="${fill}" fill="url(#chart-fill)"/><path class="chart-line" d="${path}" stroke="${neutral?'var(--accent)':'url(#chart-stroke)'}"/>${axis}<g class="chart-probe" visibility="hidden" pointer-events="none"><line y1="${top}" y2="${bottom}"/><circle r="4.5" fill="var(--panel)" stroke-width="2.5"/></g>`;
      if(focused)show(activeIndex<0?points.length-1:activeIndex);
    }
    function pointer(event) {
      if(!geometry)return;
      hovering=true;
      const rect=svg.getBoundingClientRect();
      const px=(event.clientX-rect.left)*geometry.width/(rect.width||geometry.width);
      const target=geometry.start+(Math.max(geometry.left,Math.min(geometry.width-geometry.right,px))-geometry.left)/(geometry.width-geometry.left-geometry.right)*(geometry.end-geometry.start);
      let lo=0,hi=points.length-1;
      while(lo<hi){const mid=Math.floor((lo+hi)/2);if(points[mid].time<target)lo=mid+1;else hi=mid;}
      const index=lo>0&&target-points[lo-1].time<points[lo].time-target?lo-1:lo;
      show(index);
    }
    svg.addEventListener('pointermove',pointer);svg.addEventListener('pointerdown',pointer);
    svg.addEventListener('pointerleave',()=>{hovering=false;if(!focused)hide();});
    svg.addEventListener('pointercancel',()=>{hovering=false;if(!focused)hide();});
    svg.addEventListener('focus',()=>{focused=true;show(activeIndex<0?points.length-1:activeIndex);});
    svg.addEventListener('blur',()=>{focused=false;if(!hovering)hide();});
    svg.addEventListener('keydown',event=>{
      if(!points.length)return;
      const next=event.key==='Home'?0:event.key==='End'?points.length-1:event.key==='ArrowLeft'?Math.max(0,activeIndex-1):event.key==='ArrowRight'?Math.min(points.length-1,activeIndex+1):null;
      if(next!==null){event.preventDefault();show(next);}else if(event.key==='Escape'){hide();}
    });
    if(window.ResizeObserver)new ResizeObserver(()=>paint()).observe(stage);
    else window.addEventListener('resize',paint);
    return {
      render(bets,range,label) {
        dateFormat=new Intl.DateTimeFormat(I18n.locale(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
        shortDate=new Intl.DateTimeFormat(I18n.locale(),{day:'2-digit',month:'2-digit',year:'2-digit',timeZone:'UTC'});
        axisMoney=new Intl.NumberFormat(I18n.locale(),{style:'currency',currency:I18n.currency,notation:'compact',maximumFractionDigits:1});
        const series=Core.profitSeries(bets),total=series.length?series[series.length-1].total:0;
        get('period').textContent=label;
        get('note').textContent=I18n.t('Kumuliert ab')+' '+money(0)+' · '+I18n.t('nach eingetragenem Datum · offene Wetten zählen nach Abrechnung.');
        get('total').textContent=money(total,true);get('total').className='num '+(total>0?'positive':total<0?'negative':'');
        get('empty').classList.toggle('hidden',series.length>0);svg.classList.toggle('hidden',!series.length);
        const nextSignature=JSON.stringify([series,range.from,range.to,range.error,I18n.language,I18n.currency]);
        if(nextSignature===signature)return;
        signature=nextSignature;activeIndex=-1;hovering=false;
        points=series.length?[{date:range.from||series[0].date,time:time(range.from||series[0].date),total:0,profit:0,won:0,lost:0,start:true},...series.map(day=>({...day,time:time(day.date)+dayMS}))]:[];
        svg.setAttribute('aria-valuemax',Math.max(0,points.length-1));svg.setAttribute('aria-valuenow',Math.max(0,points.length-1));
        svg.setAttribute('aria-valuetext',series.length?`Kumulierter Profit ${money(total,true)}. Mit den Pfeiltasten Tage auswählen.`:'Keine abgerechneten Wetten.');
        paint();
      },
      clearInteraction(){focused=false;hovering=false;activeIndex=-1;hide();},
      resize:paint
    };
  }
  return {create};
})();
