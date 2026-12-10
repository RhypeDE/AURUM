const assert=require('node:assert/strict');const Core=require('./ui/core.js');const {boot,until,legacy}=require('./ui_test.cjs');
async function main(){
 const oldSingle={...legacy,id:'old_single',event:'Hertha – Schalke',market:'Sieger',selection:'Sieger'};
 const oldLeg=id=>({id,event:'Altpartie '+id,sport:'Fußball',market:'Sieger',selection:'Sieger',side:'none',line:'',odds:'1.5',status:'pending'});
 const oldCombo=Core.validateBet({type:'combo',id:'old_combo',event:'Alter Schein',date:'2026-12-08',stakeCents:1000,legs:[oldLeg('old_a'),oldLeg('old_b')],oddsMode:'auto',settlementMode:'auto'});
 const disk={data:JSON.stringify({app:'AURUM',version:2,accent:'blue',bets:[oldSingle,oldCombo]}),revision:'1'};
 let app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);
 const row=id=>app.$('.bet-row[data-id="'+id+'"]');const saved=id=>app.saved().bets.find(b=>b.id===id);
 const save=async()=>{app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#form-error').textContent,'');assert.equal(app.$('#bet-editor').classList.contains('hidden'),true);};
 const edit=id=>app.click('.bet-row[data-id="'+id+'"] .bet-actions [data-action="edit"]');
 assert.equal(app.writes(),0);assert.equal(row('old_single').querySelector('.bet-pick').textContent,'Auswahl fehlt');
 assert.equal(row('old_single').querySelector('.bet-desc').textContent,'1x2');
 app.click('.tracker-actions [data-action="add"]');assert.ok(!app.$('#bet-pick').closest('.entry-pick').classList.contains('hidden'));assert.ok(app.$('.entry-side').classList.contains('hidden'));assert.ok(app.$('.entry-line').classList.contains('hidden'));
 app.fill('#bet-event','Hertha – Schalke');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','25');app.fill('#bet-odds','1,70');app.click('#bet-form button[type=submit]');assert.match(app.$('#form-error').textContent,/Dein Tipp/);assert.equal(app.writes(),0);
 app.fill('#bet-pick','Schalke');await save();let single=app.saved().bets.find(b=>b.event==='Hertha - Schalke'&&b.id!=='old_single');assert.equal(single.selection,'Schalke');assert.equal(single.market,'Sieger');assert.equal(row(single.id).querySelector('.bet-pick').textContent,'Schalke');assert.ok(row(single.id).querySelector('.bet-pick.chosen-pick'));assert.equal(row(single.id).querySelector('.bet-desc').textContent,'1x2');
 edit(single.id);assert.equal(app.$('#bet-pick').value,'Schalke');app.change('#bet-market','Handicap');assert.equal(app.$('#bet-pick').value,'Schalke');app.fill('#bet-line','1,5');await save();assert.equal(saved(single.id).selection,'Schalke +1,5');assert.equal(row(single.id).querySelector('.bet-pick').textContent,'Schalke +1,5');assert.equal(row(single.id).querySelector('.bet-desc').textContent,'Handicap');
 edit(single.id);assert.equal(app.$('#bet-pick').value,'Schalke');app.fill('#bet-pick','Schalke 04');app.fill('#bet-line','-1,25');await save();assert.equal(saved(single.id).selection,'Schalke 04 -1,25');edit(single.id);assert.equal(app.$('#bet-pick').value,'Schalke 04');await save();assert.equal(saved(single.id).selection,'Schalke 04 -1,25');
 app.click('.tracker-actions [data-action="add"]');app.fill('#bet-event','Partie - mit Remis');app.fill('#bet-pick','Unentschieden');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','10');app.fill('#bet-odds','3');await save();assert.ok(app.saved().bets.some(b=>b.selection==='Unentschieden'));
 app.click('.tracker-actions [data-action="add"]');app.click('[data-bet-type="combo"]');app.fill('#bet-event','Auswahl-Kombi');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','10');const ids=Array.from(app.d.querySelectorAll('.leg-editor'),n=>n.dataset.legId);const f=(i,name)=>'#leg-'+ids[i]+'-'+name;
 app.fill(f(0,'event'),'Hertha – Schalke');app.fill(f(0,'choice'),'Hertha');app.fill(f(0,'odds'),'1,6');
 app.fill(f(1,'event'),'Andere - Partie');app.change(f(1,'market'),'Handicap');app.fill(f(1,'choice'),'Schalke');app.fill(f(1,'line'),'1,5');app.fill(f(1,'odds'),'1,6');await save();
 const combo=app.saved().bets.find(b=>b.event==='Auswahl-Kombi');assert.equal(combo.legs[0].selection,'Hertha');assert.equal(combo.legs[1].selection,'Schalke +1,5');assert.equal(combo.odds,'2.56');app.click('.bet-row[data-id="'+combo.id+'"] .combo-expand');const picks=Array.from(app.d.querySelectorAll('#combo-details-'+combo.id+' .bet-pick'),n=>n.textContent);assert.deepEqual(picks,['Hertha','Schalke +1,5']);assert.equal(app.$('#combo-details-'+combo.id+' .combo-leg-main > span').textContent,'1x2');
 edit(combo.id);assert.equal(app.$(f(0,'choice')).value,'Hertha');assert.equal(app.$(f(1,'choice')).value,'Schalke');await save();
 // Historical generic records remain usable until the user can fill them in.
 edit('old_single');app.fill('#bet-odds','1,4');await save();assert.equal(saved('old_single').selection,'Sieger');assert.equal(row('old_single').querySelector('.bet-pick').textContent,'Auswahl fehlt');
 edit('old_single');app.fill('#bet-pick','Hertha');await save();assert.equal(saved('old_single').selection,'Hertha');assert.equal(row('old_single').querySelector('.bet-pick').textContent,'Hertha');
 edit('old_combo');app.fill('#bet-event','Altbestand bleibt nutzbar');await save();assert.ok(saved('old_combo').legs.every(l=>l.selection==='Sieger'));
 edit('old_combo');app.fill('#leg-old_a-choice','Unentschieden');await save();assert.equal(saved('old_combo').legs[0].selection,'Unentschieden');assert.equal(saved('old_combo').legs[1].selection,'Sieger');
 assert.ok(Core.csv(app.saved().bets).includes('Schalke 04 -1,25'));assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(saved(single.id).selection,'Schalke 04 -1,25');edit(single.id);assert.equal(app.$('#bet-pick').value,'Schalke 04');assert.equal(saved(combo.id).legs[1].selection,'Schalke +1,5');assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
 console.log('PASS: required concrete picks, winner/draw, signed handicap, matching single/combo display, backfilling legacy picks, CSV and restart with compatible schema migration.');
}
main().catch(error=>{console.error(error);process.exit(1);});
