const assert=require('node:assert/strict');const Core=require('./ui/core.js');const {boot,until,delay}=require('./ui_test.cjs');
async function main(){
 const disk={data:JSON.stringify({app:'AURUM',version:4,currency:'EUR',bets:[]}),revision:'1'};let app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);
 app.click('.tracker-actions [data-action="add"]');app.click('[data-bet-type="combo"]');
 const fields=()=>Array.from(app.d.querySelectorAll('.leg-editor'),n=>n.dataset.legId),f=(i,name)=>'#leg-'+fields()[i]+'-'+name;
 app.fill(f(0,'odds'),'1,15');app.fill(f(1,'odds'),'1,15');
 assert.equal(app.$('#bet-odds').value,'1,32','Total must show before event/pick/stake/date are completed');assert.equal(app.$('#bet-odds').disabled,true);assert.equal(app.writes(),0);app.$(f(1,'odds')).focus();await delay(80);assert.equal(app.d.activeElement,app.$(f(1,'odds')),'Delayed initial focus must not steal an active quote input');
 app.fill('#bet-date','');app.fill('#bet-stake','not a stake');app.fill(f(0,'event'),'');app.fill(f(0,'choice'),'');assert.equal(app.$('#bet-odds').value,'1,32');
 app.fill(f(0,'odds'),'1,25');assert.equal(app.$('#bet-odds').value,'1,44');app.fill(f(0,'odds'),'');assert.equal(app.$('#bet-odds').value,'');
 app.fill(f(0,'odds'),'1,15');app.click('[data-action="leg-add"]');assert.equal(app.$('#bet-odds').value,'');app.fill(f(2,'odds'),'1,15');assert.equal(app.$('#bet-odds').value,'1,52');
 app.change(f(2,'status'),'void');assert.equal(app.$('#bet-odds').value,'1,32');app.d.querySelectorAll('[data-action="leg-remove"]')[2].click();assert.equal(app.$('#bet-odds').value,'1,32');
 app.change(f(0,'sport'),'Basketball');app.change(f(0,'market'),'Punkte');app.fill(f(0,'line'),'');assert.equal(app.$('#bet-odds').value,'1,32','Missing line must not clear a valid quote');
 app.change('#combo-settlement','cashout');app.fill('#bet-profit-override','bad');assert.equal(app.$('#bet-odds').value,'1,32');app.change('#combo-settlement','auto');
 app.change('#combo-odds-mode','manual');app.fill('#bet-odds','1,4567');assert.equal(app.$('#bet-odds').value,'1,4567');app.change('#combo-odds-mode','auto');assert.equal(app.$('#bet-odds').value,'1,32');
 app.click('#language-en');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#bet-odds').value,'1.32');app.click('#language-de');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#bet-odds').value,'1,32');
 app.fill('#bet-date','2026-12-08');app.fill('#bet-event','Two decimal combo');app.fill('#bet-stake','100');
 app.fill(f(0,'event'),'Tatum');app.fill(f(0,'line'),'15,5');app.fill(f(1,'event'),'Hertha BSC - Bayern München');app.fill(f(1,'choice'),'Hertha BSC');
 app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.$('#form-error').textContent,'');
 const record=app.saved().bets[0];assert.equal(record.odds,'1.32');assert.equal(record.oddsPrecision,2);assert.equal(app.saved().version,5);assert.equal(Core.profit({...record,status:'won'}),3200);
 app.click('.bet-actions [data-action="edit"]');assert.equal(app.$('#bet-odds').value,'1,32');app.fill(f(1,'choice'),'');assert.equal(app.$('#bet-odds').value,'1,32');
 app.fill(f(1,'choice'),'Hertha BSC');app.fill(f(1,'odds'),'1,2');assert.equal(app.$('#bet-odds').value,'1,38');
 app.fail(true);app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].odds,'1.32');assert.equal(app.$('#bet-odds').value,'1,38');app.fail(false);
 app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].odds,'1.38');assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.saved().bets[0].odds,'1.38');assert.equal(app.saved().bets[0].oddsPrecision,2);app.w.close();
 // Historical slips retain their 4-decimal calculation until the user edits factors.
 const old=Core.validateBet({type:'combo',id:'old',date:'2026-12-08',stakeCents:10000,oddsMode:'auto',settlementMode:'auto',legs:['a','b'].map(id=>({id,event:'Match '+id,selection:'Hertha BSC',sport:'Fußball',market:'Sieger',side:'none',line:'',odds:'1.15',status:'won'}))});
 const legacy={data:JSON.stringify({app:'AURUM',version:4,currency:'EUR',bets:[old]}),revision:'1'};app=boot(legacy);await until(()=>app.$('#global-stats').children.length===5);
 assert.equal(Core.profit(app.saved().bets[0]),3225);app.click('.bet-actions [data-action="edit"]');assert.equal(app.$('#bet-odds').value,'1,3225');app.fill('#bet-event','Rename only');app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].odds,'1.3225');assert.equal(app.saved().bets[0].oddsPrecision,undefined);
 app.click('.bet-actions [data-action="edit"]');app.fill('#leg-a-odds','1,16');assert.equal(app.$('#bet-odds').value,'1,33');app.click('#bet-form button[type=submit]');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().bets[0].odds,'1.33');assert.equal(app.saved().bets[0].oddsPrecision,2);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 console.log('PASS: quote-only reproduction fixed, partial/invalid fields, live changes/add/remove/void, manual/auto, DE/EN, save ACK/failure/restart, edit dialog and old profit preservation.');
}
main().catch(error=>{console.error(error);process.exit(1);});
