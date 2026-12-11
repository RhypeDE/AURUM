/* Preview is read-only and uses the same canvas and native PNG save path. */
const A=require('node:assert/strict'),Core=require('./ui/core.js');
const {boot,until,delay}=require('./ui_test.cjs');
const single=(id,status='pending')=>Core.validateBet({id,date:'2026-12-10',sport:'Fußball',event:'Hertha BSC - Bayern München',eventType:'match',homeTeam:'Hertha BSC',awayTeam:'Bayern München',market:'Sieger',selection:'Hertha BSC',side:'none',line:'',odds:'1.4',stakeCents:2500,status});
const player=Core.validateBet({...single('player'),sport:'Basketball',event:'Tatum',eventType:'player',homeTeam:undefined,awayTeam:undefined,market:'PRA',selection:'Über 35,5 PAR',side:'over',line:'35.5'});
const combo=Core.validateBet({id:'combo',date:'2026-12-10',type:'combo',stakeCents:5000,oddsPrecision:2,legs:Array.from({length:20},(_,i)=>({...player,id:'leg'+i,event:'Player '+i}))});
(async()=>{
 let fontRelease,delayFont=false,failFont=false,mode='ok',release,calls=0,nullBlob=false;
 const records=[single('pending'),single('won','won'),single('lost','lost'),single('void','void'),player,combo,Core.validateBet({...single('missing'),selection:'Sieger'})];
 const disk={data:JSON.stringify({app:'AURUM',version:5,currency:'EUR',language:'de',accent:'gold',bets:records}),revision:'1'},before=disk.data,positions=[];
 const app=boot(disk,{beforeParse(w){
  w.scrollTo=p=>positions.push(p);
  Object.defineProperty(w.document,'fonts',{value:{ready:Promise.resolve(),load:async()=>{if(delayFont)await new Promise(r=>fontRelease=r);if(failFont)throw Error('Export-Schrift konnte nicht geladen werden.');return [{}];}}});
  const contexts=new WeakMap();
  w.HTMLCanvasElement.prototype.getContext=function(){if(!contexts.has(this))contexts.set(this,new Proxy({draws:[],measureText:s=>({width:String(s).length*20}),fillText(s){this.draws.push(String(s));}},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}}));return contexts.get(this);};
  w.HTMLCanvasElement.prototype.toBlob=function(cb){cb(nullBlob?null:new Blob([JSON.stringify({kind:this.dataset.kind,profit:this.dataset.profit,width:this.width,height:this.height,draws:this.getContext('2d').draws})]));};
  w.aurumDesktop.exportFile=async(name,data)=>{calls++;if(mode==='hold')await new Promise(r=>release=r);if(mode==='fail')throw Error('Disk unavailable');if(mode==='cancel')return{saved:false};app.exports.push({name,data:Buffer.from(data,'base64')});return{saved:true};};
 }});
 await until(()=>app.$('#global-stats').children.length===5);
 const title=id=>`.bet-title[data-id="${id}"]`,dialog=()=>app.$('#tip-preview-dialog');
 const open=async id=>{app.$(title(id)).focus();app.click(title(id));A.equal(dialog().open,true);await until(()=>app.$('#tip-preview-stage canvas'));};
 const close=()=>app.click('[data-action="tip-preview-close"]');
 A.equal(app.$(title('pending')).dataset.action,'tip-preview');A.equal(app.$(title('pending')).getAttribute('aria-haspopup'),'dialog');
 for(const id of ['pending','won','lost','void','player','combo']){
  await open(id);const canvas=app.$('#tip-preview-stage canvas');
  A.equal(canvas.width,1200);A.equal(canvas.dataset.kind,id==='pending'||id==='player'||id==='combo'?'tip':'result');
  A.equal(app.$('#bet-edit-dialog').open,false);A.equal(app.$('#tip-preview-download').disabled,false);
  A.equal(canvas.dataset.profit,id==='won'?'1000':id==='lost'?'-2500':'0');
  const n=app.exports.length;app.click('#tip-preview-download');await until(()=>app.exports.length===n+1&&!app.$('#tip-preview-download').disabled);
  const exported=app.exports.at(-1);A.ok(exported.name.endsWith('_'+id+'.png'));
  A.equal(JSON.parse(exported.data.toString()).height,canvas.height);
  close();A.equal(dialog().open,false);A.equal(app.d.activeElement,app.$(title(id)));A.equal(app.$('#tip-preview-stage').childElementCount,0);
  app.click(`.bet-actions [data-action="tip-image"][data-id="${id}"]`);await until(()=>app.exports.length===n+2&&!app.$('.tip-export').disabled);
  A.deepEqual(app.exports.at(-1),exported,'Preview/download must equal direct share PNG');
 }
 A.ok(app.$('[data-action="combo-toggle"][data-id="combo"]'));
 app.click('[data-action="combo-toggle"][data-id="combo"]');A.equal(app.$('#combo-details-combo').hidden,false);
 await open('pending');mode='hold';const count=calls;app.click('#tip-preview-download');await until(()=>calls===count+1);app.click('#tip-preview-download');A.equal(calls,count+1);close();await open('player');A.equal(app.$('#tip-preview-download').disabled,true);release();await until(()=>!app.$('#tip-preview-download').disabled);close();
 mode='cancel';await open('pending');app.click('#tip-preview-download');await until(()=>!app.$('#tip-preview-download').disabled);A.match(app.$('#toast').textContent,/abgebrochen/);A.equal(dialog().open,true);
 mode='fail';app.click('#tip-preview-download');await until(()=>!app.$('#tip-preview-download').disabled);A.match(app.$('#toast').textContent,/Disk unavailable/);
 mode='ok';nullBlob=true;app.click('#tip-preview-download');await until(()=>!app.$('#tip-preview-download').disabled);A.match(app.$('#toast').textContent,/nicht erstellt/);nullBlob=false;
 dialog().dispatchEvent(new app.w.Event('cancel',{cancelable:true}));A.equal(dialog().open,false);A.equal(app.d.activeElement,app.$(title('pending')));
 await open('pending');dialog().dispatchEvent(new app.w.MouseEvent('click',{bubbles:true,clientX:-1,clientY:-1}));A.equal(dialog().open,false);
 app.click(title('missing'));A.equal(dialog().open,false);A.match(app.$('#toast').textContent,/konkrete Wettauswahl/);
 app.click('.bet-actions [data-action="edit"][data-id="pending"]');A.equal(app.$('#bet-edit-dialog').open,true);app.click('#bet-editor [data-action="editor-close"]');
 A.equal(disk.data,before);A.equal(app.writes(),0);A.ok(positions.length>5);A.deepEqual(app.errors,[]);
 app.click('#language-en');await until(()=>app.saved().language==='en');await open('player');await delay(5);A.equal(app.$('#tip-preview-title').textContent,'Bet slip preview');A.match(app.$('#tip-preview-download').textContent,/Download PNG/);A.equal(app.$('#tip-preview-event').textContent,'Tatum');A.match(app.$('#tip-preview-stage canvas').getAttribute('aria-label'),/Over 35.5/);close();
 app.w.close();
 // Delayed/failed font load cannot revive a closed preview; retry recovers.
 delayFont=true;failFont=true;
 const slow=boot({data:before,revision:'1'},{beforeParse(w){Object.defineProperty(w.document,'fonts',{value:{ready:Promise.resolve(),load:async()=>{if(delayFont)await new Promise(r=>fontRelease=r);if(failFont)throw Error('Export-Schrift konnte nicht geladen werden.');return [{}];}}});w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:s=>({width:String(s).length*20})},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}});}});
 await until(()=>slow.$('#global-stats').children.length===5);slow.click(title('pending'));await until(()=>fontRelease);slow.click('[data-action="tip-preview-close"]');fontRelease();await delay(20);A.equal(slow.$('#tip-preview-dialog').open,false);A.equal(slow.$('#tip-preview-stage').childElementCount,0);
 delayFont=false;slow.click(title('pending'));await until(()=>!slow.$('#tip-preview-retry').classList.contains('hidden'));A.equal(slow.$('#tip-preview-download').disabled,true);failFont=false;slow.click('#tip-preview-retry');await until(()=>slow.$('#tip-preview-stage canvas'));A.equal(slow.$('#tip-preview-download').disabled,false);A.equal(slow.writes(),0);A.deepEqual(slow.errors,[]);slow.w.close();
 console.log('PASS: name opens read-only exact PNG preview; four outcomes, player, full 20-leg combo, native download success/cancel/failure, busy races, retry/stale load, edit/expand retained, focus/scroll and DE/EN.');
})().catch(error=>{console.error(error);process.exit(1);});
