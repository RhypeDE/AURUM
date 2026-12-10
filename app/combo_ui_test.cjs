const assert=require('node:assert/strict');const Core=require('./ui/core.js');const {boot,until,delay,legacy}=require('./ui_test.cjs');
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:1,accent:'blue',bets:[legacy]}),revision:'1'};
 let app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);
 const query=()=>app.saved().bets.find(b=>b.type==='combo');
 const save=async()=>{app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#form-error').textContent,'');};
 const edit=()=>app.click('.bet-row[data-id="'+query().id+'"] .bet-actions [data-action="edit"]');
 app.click('.tracker-actions [data-action="add"]');app.click('[data-bet-type="combo"]');
 assert.equal(app.d.querySelectorAll('.leg-editor').length,2);assert.equal(app.$('[data-action="leg-remove"]').disabled,true);
 app.click('[data-action="leg-add"]');assert.equal(app.d.querySelectorAll('.leg-editor').length,3);app.d.querySelectorAll('[data-action="leg-remove"]')[2].click();assert.equal(app.d.querySelectorAll('.leg-editor').length,2);
 app.fill('#bet-event','Abend-Kombi');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','10');
 let ids=Array.from(app.d.querySelectorAll('.leg-editor'),node=>node.dataset.legId);
 const field=(i,name)=>'#leg-'+ids[i]+'-'+name;
 app.fill(field(0,'event'),'Bayern - Gegner');app.fill(field(0,'choice'),'Bayern');app.fill(field(0,'odds'),'1,5');app.fill(field(1,'event'),'Jokić');app.change(field(1,'sport'),'Basketball');assert.equal(app.$(field(1,'market')).value,'Punkte');app.change(field(1,'market'),'Punkte');app.fill(field(1,'line'),'10,5');app.fill(field(1,'odds'),'2');
 assert.equal(app.$('#bet-odds').disabled,true);assert.equal(app.$('#bet-odds').value,'3,00');
 app.click('#bet-form button[type=submit]');assert.equal(app.$('#bet-editor').classList.contains('hidden'),false);await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#form-error').textContent,'');
 assert.equal(app.saved().version,Core.schemaVersion);assert.equal(app.saved().bets.length,2);assert.equal(query().legs.length,2);assert.equal(query().stakeCents,1000);assert.equal(Core.stats(app.saved().bets).stake,3500);assert.equal(query().status,'pending');
 const parent=query().id;app.click('.bet-row[data-id="'+parent+'"] .combo-expand');assert.ok(app.$('#combo-details-'+parent+' .combo-leg-row'));assert.equal(app.$('.bet-row[data-id="'+parent+'"] .quick-results'),null);
 const settle=(index,result)=>app.click('[data-action="leg-settle"][data-id="'+parent+'"][data-leg="'+ids[index]+'"][data-result="'+result+'"]');
 // A failed native write leaves both the stored slip and open editor intact.
 app.fail(true);const before=disk.data;settle(0,'won');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(disk.data,before);assert.equal(query().legs[0].status,'pending');app.fail(false);
 edit();app.fill('#bet-event','Kombi mit Entwurf');app.change(field(1,'status'),'void');settle(0,'won');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(query().status,'pending');assert.equal(app.$(field(0,'status')).value,'won');assert.equal(app.$('#bet-event').value,'Kombi mit Entwurf');assert.equal(app.$(field(1,'status')).value,'void');app.change(field(1,'status'),'pending');await save();assert.equal(query().event,'Kombi mit Entwurf');assert.equal(query().legs[0].status,'won');
 settle(1,'void');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(query().status,'won');assert.equal(query().odds,'1.5');assert.equal(Core.profit(query()),500);assert.equal(Core.stats(app.saved().bets).total,2);
 app.click('[data-action="toast-undo"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(query().status,'pending');assert.equal(query().odds,'3');assert.equal(query().legs[0].status,'won');
 settle(1,'void');await until(()=>!app.d.body.classList.contains('is-saving'));
 edit();app.change('#combo-odds-mode','manual');app.fill('#bet-odds','1,65');await save();assert.equal(query().oddsMode,'manual');assert.equal(query().odds,'1.65');assert.equal(Core.profit(query()),650);assert.match(app.$('#combo-details-'+parent).textContent,/Gesamtquote/);
 // Manual closure keeps the result/profit independent of still pending tips.
 edit();app.change(field(1,'status'),'pending');app.change('#combo-settlement','cashout');app.click('[data-form-status="lost"]');app.fill('#bet-profit-override','-2');await save();assert.equal(query().settlementMode,'cashout');assert.equal(query().status,'lost');assert.equal(Core.profit(query()),-200);assert.equal(app.$('#combo-details-'+parent+' [data-action="leg-settle"]'),null);
 assert.equal(app.$('[data-action="duplicate"]'),null);
 // Create another independent slip through the new-entry form for manual-void coverage.
 app.click('.tracker-actions [data-action="add"]');app.click('[data-bet-type="combo"]');app.fill('#bet-event','Zweite Kombi');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','10');
 const fresh=Array.from(app.d.querySelectorAll('.leg-editor'),node=>node.dataset.legId),nf=(i,name)=>'#leg-'+fresh[i]+'-'+name;
 app.fill(nf(0,'event'),'Bayern - Gegner');app.fill(nf(0,'choice'),'Bayern');app.fill(nf(0,'odds'),'1,5');app.fill(nf(1,'event'),'Jokić');app.change(nf(1,'sport'),'Basketball');app.change(nf(1,'market'),'Punkte');app.fill(nf(1,'line'),'10,5');app.fill(nf(1,'odds'),'2');app.change('#combo-odds-mode','manual');app.fill('#bet-odds','1,65');
 await save();assert.equal(app.saved().bets.length,3);const copy=app.saved().bets.find(b=>b.type==='combo'&&b.id!==parent);assert.ok(copy);assert.ok(copy.legs.every(l=>!ids.includes(l.id)));assert.equal(copy.status,'pending');assert.equal(copy.profitOverrideCents,null);
 // A void in manual-quote mode opens an unsaved draft for bookie-quote review.
 app.click('.bet-row[data-id="'+copy.id+'"] .combo-expand');app.click('.bet-row[data-id="'+copy.id+'"] .bet-actions [data-action="edit"]');app.fill('#bet-event','Mein offener Entwurf');const beforeVoid=disk.data;
 app.click('[data-action="leg-settle"][data-id="'+copy.id+'"][data-leg="'+copy.legs[0].id+'"][data-result="void"]');
 assert.equal(disk.data,beforeVoid);assert.equal(app.$('#bet-editor').classList.contains('hidden'),false);assert.equal(app.$('#bet-event').value,'Mein offener Entwurf');
 assert.equal(app.$('#leg-'+copy.legs[0].id+'-status').value,'void');app.fill('#bet-odds','1,25');await save();
 assert.equal(app.saved().bets.find(b=>b.id===copy.id).manualOdds,'1.25');assert.equal(app.saved().bets.find(b=>b.id===copy.id).legs[0].status,'void');
 app.change('#filter-sport','Basketball');assert.equal(app.d.querySelectorAll('.combo-ticket').length,2);app.fill('#search','Jokić');assert.equal(app.d.querySelectorAll('.combo-ticket').length,2);
 assert.equal(app.reads(),0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.saved().bets.length,3);assert.equal(app.saved().bets.find(b=>b.id===parent).profitOverrideCents,-200);assert.equal(app.saved().bets.find(b=>b.id===parent).legs[1].event,'Jokić');assert.equal(app.saved().bets.find(b=>b.id===legacy.id).selection,legacy.selection);
 assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 // All-void and early-loss handling through the actual quick controls.
 const base={type:'combo',id:'outcomes',date:'2026-12-08',stakeCents:1000,legs:ids.map((id,i)=>({id,event:'Match '+i,sport:'Fußball',market:'Sieger',selection:'Sieger',side:'none',line:'',odds:'1.5',status:'pending'})),oddsMode:'auto',settlementMode:'auto'};
 for(const outcome of ['void','lost']){
  const d={data:JSON.stringify({app:'AURUM',version:2,accent:'gold',bets:[Core.validateBet(base)]}),revision:'1'};app=boot(d);await until(()=>app.$('#global-stats').children.length===5);app.click('.combo-expand');app.click('[data-action="leg-settle"][data-leg="'+ids[0]+'"][data-result="'+outcome+'"]');await until(()=>!app.d.body.classList.contains('is-saving'));
  if(outcome==='lost'){assert.equal(app.saved().bets[0].status,'lost');assert.equal(Core.profit(app.saved().bets[0]),-1000);assert.equal(app.saved().bets[0].legs[1].status,'pending');app.click('[data-action="leg-settle"][data-leg="'+ids[1]+'"][data-result="won"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].status,'lost');assert.equal(Core.profit(app.saved().bets[0]),-1000);}
  else{assert.equal(app.saved().bets[0].status,'pending');app.click('[data-action="leg-settle"][data-leg="'+ids[1]+'"][data-result="void"]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].status,'void');assert.equal(Core.profit(app.saved().bets[0]),0);assert.equal(app.saved().bets[0].odds,'1');}
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 }
 console.log('PASS: combo form, add/remove, mixed sports, native ACK/failure, expansion, leg settlement/undo, editor synchronization, manual quote, cashout, independent entry, search, restart, all-void refund and early loss.');
}
main().catch(error=>{console.error(error);process.exit(1);});
