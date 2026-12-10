const assert=require('node:assert/strict');
const {boot,until,legacy}=require('./ui_test.cjs');
const Core=require('./ui/core.js');

async function main(){
  const single={...legacy,id:'single',market:'Sieger',selection:'Schalke',event:'Hertha - Schalke'};
  const oldNBA={...legacy,id:'oldNBA',sport:'NBA',market:'PRA',side:'under',line:'25.5',selection:'Unter 25,5 PRA'};
  const combo=Core.validateBet({...legacy,id:'combo',type:'combo',legs:[
    {id:'one',event:'Hertha - Schalke',sport:'Fußball',market:'Sieger',side:'none',line:'',selection:'Schalke',odds:'1.4',status:'pending'},
    {id:'two',event:'Unter den Toren',sport:'Eishockey',market:'Gesamttore',side:'under',line:'5.5',selection:'Unter 5,5 Gesamttore',odds:'1.5',status:'pending'}
  ],oddsMode:'auto',settlementMode:'auto'});
  const disk={data:JSON.stringify({app:'AURUM',version:3,bets:[single,oldNBA,combo],accent:'gold'}),revision:'1'};
  const app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);
  const save=async()=>{app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#form-error').textContent,'');};
  const close=()=>app.click('#bet-editor [data-action="editor-close"]');
  const edit=id=>app.click('.bet-row[data-id="'+id+'"] .bet-actions [data-action="edit"]');
  const read=id=>app.saved().bets.find(b=>b.id===id);

  // A new 1x2 pick survives a compatible sport switch and persists after save.
  app.click('.tracker-actions [data-action="add"]');app.fill('#bet-event','Neue - Partie');app.fill('#bet-pick','Auswaertsteam');app.fill('#bet-date','2026-12-08');app.fill('#bet-stake','25');app.fill('#bet-odds','1,4');
  app.change('#bet-sport','Handball');assert.equal(app.$('#bet-pick').value,'Auswaertsteam');assert.equal(app.$('#bet-selection').value,'Auswaertsteam');
  await save();const added=app.saved().bets.find(b=>b.event==='Neue - Partie');assert.equal(added.sport,'Handball');assert.equal(added.selection,'Auswaertsteam');

  // Existing concrete choices and hidden raw selections also survive an edit.
  edit('single');app.change('#bet-sport','Basketball');assert.equal(app.$('#bet-market').value,'Sieger');assert.equal(app.$('#bet-pick').value,'Schalke');await save();assert.equal(read('single').sport,'Basketball');assert.equal(read('single').selection,'Schalke');
  edit('single');app.change('#bet-market','Handicap');app.fill('#bet-pick','Schalke');app.fill('#bet-line','-2,5');app.change('#bet-sport','Tennis');assert.equal(app.$('#bet-line').value,'-2,5');assert.equal(app.$('#bet-pick').value,'Schalke');assert.equal(app.$('#bet-side').value,'none');await save();assert.equal(read('single').selection,'Schalke -2,5');assert.equal(read('single').line,'-2.5');

  // Same goals market: preserve UNDER, numeric line and original quote/stake.
  edit('single');app.change('#bet-sport','Fußball');app.change('#bet-market','Gesamttore');app.fill('#bet-line','2,5');app.click('[data-form-side="under"]');
  app.change('#bet-sport','Eishockey');app.change('#bet-sport','Handball');assert.equal(app.$('#bet-market').value,'Gesamttore');assert.equal(app.$('#bet-line').value,'2,5');assert.equal(app.$('#bet-side').value,'under');await save();assert.equal(read('single').selection,'Unter 2,5 Gesamttore');assert.equal(read('single').odds,'1.35');assert.equal(read('single').stakeCents,2500);

  // Changed measurement/market: clear only pick-specific data, keep the match.
  edit('single');app.change('#bet-sport','Basketball');assert.equal(app.$('#bet-market').value,'Punkte');assert.equal(app.$('#bet-line').value,'');assert.equal(app.$('#bet-pick').value,'');assert.equal(app.$('#bet-side').value,'over');assert.equal(app.$('#bet-event').value,'Hertha - Schalke');close();assert.equal(read('single').sport,'Handball');
  edit('oldNBA');app.change('#bet-sport','Basketball');assert.equal(app.$('#bet-market').selectedOptions[0].textContent,'PAR');assert.equal(app.$('#bet-side').value,'under');assert.equal(app.$('#bet-line').value,'25,5');await save();assert.equal(read('oldNBA').selection,'Unter 25,5 PRA');
  edit('oldNBA');app.change('#bet-sport','Fußball');assert.equal(app.$('#bet-market').value,'Sieger');assert.equal(app.$('#bet-side').value,'none');assert.equal(app.$('#bet-line').value,'');assert.equal(app.$('#bet-pick').value,'');app.click('#bet-form button[type=submit]');assert.match(app.$('#form-error').textContent,/konkrete Auswahl/);app.fill('#bet-pick','Heimteam');await save();assert.equal(read('oldNBA').selection,'Heimteam');assert.equal(read('oldNBA').market,'Sieger');

  // Combo legs use the same compatible-market rule, in both edit and add.
  edit('combo');const field=(id,name)=>'#leg-'+id+'-'+name;
  app.change(field('one','sport'),'Basketball');assert.equal(app.$(field('one','market')).value,'Sieger');assert.equal(app.$(field('one','choice')).value,'Schalke');
  app.change(field('two','sport'),'Fußball');assert.equal(app.$(field('two','market')).value,'Gesamttore');assert.equal(app.$(field('two','line')).value,'5.5');assert.equal(app.$(field('two','side')).value,'under');await save();assert.equal(read('combo').legs[0].selection,'Schalke');assert.equal(read('combo').legs[1].selection,'Unter 5,5 Gesamttore');assert.equal(read('combo').odds,'2.1');
  edit('combo');app.change(field('two','sport'),'Basketball');assert.equal(app.$(field('two','market')).value,'Punkte');assert.equal(app.$(field('two','line')).value,'');assert.equal(app.$(field('two','choice')).value,'');assert.equal(app.$(field('two','side')).value,'over');assert.equal(app.$(field('two','event')).value,'Unter den Toren');assert.equal(app.$(field('two','odds')).value,'1.5');close();assert.equal(read('combo').legs[1].sport,'Fußball');
  app.click('.tracker-actions [data-action="add"]');app.click('[data-bet-type="combo"]');
  const id=app.$('.leg-editor').dataset.legId;app.fill(field(id,'choice'),'Mein Tipp');app.fill(field(id,'event'),'Neue Kombi - Partie');app.change(field(id,'sport'),'Tennis');assert.equal(app.$(field(id,'choice')).value,'Mein Tipp');assert.equal(app.$(field(id,'market')).value,'Sieger');close();
  assert.equal(app.errors.length,0,app.errors.join('\n'));app.dom.window.close();
  console.log('PASS: new/edit single and combo sport switches preserve compatible picks, under/over and lines; incompatible markets reset pick data; save/reopen, raw NBA selections and cancel remain safe.');
}
main().catch(error=>{console.error(error);process.exit(1);});
