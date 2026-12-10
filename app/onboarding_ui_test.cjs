const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
async function main(){
 const disk={data:'',revision:'',recovery:''};let app=boot(disk);await until(()=>app.$('#onboarding-dialog').open);
 assert.equal(app.writes(),0);assert.equal(app.$('#setup-stake'),null);assert.equal(app.$('#setup-currency').value,'EUR');
 assert.ok(app.$('#setup-next').classList.contains('primary'));assert.ok(app.$('#setup-tracker').classList.contains('hidden'));
 app.change('#setup-language','en');app.click('[data-setup-theme="blue"]');app.change('#setup-currency','USD');
 assert.equal(app.$('#onboarding-title').textContent,'Welcome to AURUM');assert.match(app.$('#setup-currency').textContent,/British pound/);
 app.change('#setup-currency','XYZ');app.click('#setup-next');assert.equal(app.$('#setup-guide').classList.contains('hidden'),true);assert.match(app.$('#setup-error').textContent,/supported currency/);
 app.change('#setup-currency','USD');app.click('#setup-next');assert.equal(app.$('#setup-guide').classList.contains('hidden'),false);assert.equal(app.writes(),0);
 assert.ok(app.$('#setup-tracker').classList.contains('primary'));assert.ok(app.$('#setup-next').classList.contains('ghost'));assert.equal(app.$('.setup-footer').lastElementChild.id,'setup-tracker');
 app.click('#setup-back');assert.equal(app.$('#setup-currency').value,'USD');assert.ok(app.$('#setup-next').classList.contains('primary'));app.click('#setup-next');
 app.fail(true);app.click('#setup-tracker');assert.equal(app.$('#onboarding-dialog').getAttribute('aria-busy'),'true');await until(()=>!app.d.body.classList.contains('is-saving'));
 assert.equal(disk.data,'');assert.equal(app.$('#onboarding-dialog').open,true);assert.match(app.$('#setup-error').textContent,/could not be saved/);
 app.fail(false);app.click('#setup-tracker');await until(()=>!app.$('#onboarding-dialog').open);
 assert.equal(app.saved().language,'en');assert.equal(app.saved().accent,'blue');assert.equal(app.saved().currency,'USD');assert.equal(app.saved().version,5);assert.equal(app.saved().bets.length,0);
 assert.ok(app.$('#bet-editor').classList.contains('hidden'),'Tracker is primary and does not open a bet');
 assert.equal(app.$('#page-title').textContent,'AURUM - Your Tracker');
 app.click('.tracker-actions [data-action="add"]');assert.equal(app.$('label[for="bet-stake"]').textContent,'Stake (USD)');assert.equal(app.$('#bet-stake').value,'');
 assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.$('#onboarding-dialog').open,false);assert.equal(app.$('#settings-currency').value,'USD');
 app.click('[data-action="settings"]');assert.equal(app.$('[data-action="setup"]'),null);assert.doesNotMatch(app.$('#settings-dialog').textContent,/Dein Einstieg|Your introduction/);app.change('#settings-currency','CHF');await until(()=>!app.d.body.classList.contains('is-saving'));assert.equal(app.saved().currency,'CHF');app.w.close();
 const old={data:JSON.stringify({app:'AURUM',version:1,accent:'gold',bets:[legacy]}),revision:'1'};
 app=boot(old);await until(()=>app.$('#global-stats').children.length===5);assert.equal(app.$('#onboarding-dialog').open,false);assert.equal(app.writes(),0);assert.equal(app.$('[data-action="setup"]'),null);assert.equal(app.saved().bets[0].stakeCents,2500);app.w.close();
 // First launch still supports preview/cancel and the secondary new-bet/demo actions.
 const cancel={data:'',revision:''};app=boot(cancel);await until(()=>app.$('#onboarding-dialog').open);app.change('#setup-language','en');app.change('#setup-currency','GBP');app.click('[data-onboarding="close"]');await delay(5);assert.equal(app.d.documentElement.lang,'de');assert.equal(app.writes(),0);app.w.close();
 const demo={data:'',revision:''};app=boot(demo);await until(()=>app.$('#onboarding-dialog').open);app.change('#setup-currency','GBP');app.click('#setup-next');app.click('#setup-demo');await until(()=>!app.$('#demo-banner').classList.contains('hidden'));
 assert.equal(app.saved().bets.length,0);assert.equal(app.saved().currency,'GBP');assert.match(app.$('#global-stats').textContent,/£/);app.click('#demo-banner [data-action="demo-exit"]');assert.equal(app.saved().bets.length,0);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot({data:'',revision:''});await until(()=>app.$('#onboarding-dialog').open);app.click('#setup-next');assert.equal(app.$('#setup-next').textContent,'Erste Wette hinzufügen');app.click('#setup-next');await until(()=>!app.$('#onboarding-dialog').open);assert.equal(app.$('#bet-editor').classList.contains('hidden'),false);assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot({data:'broken-json',revision:'1'});await until(()=>!app.$('#storage-error').classList.contains('hidden'));assert.equal(app.$('#onboarding-dialog').open,false);assert.equal(app.writes(),0);app.w.close();
 const pending={data:'',revision:''};app=boot(pending);await until(()=>app.$('#onboarding-dialog').open);app.change('#setup-language','en');app.click('#setup-back');assert.equal(app.writes(),0);assert.equal(app.d.documentElement.lang,'de');app.w.close();
 app=boot(pending);await until(()=>app.$('#onboarding-dialog').open);assert.equal(app.$('#setup-currency').value,'EUR');assert.equal(app.writes(),0);app.w.close();
 console.log('PASS: first-run setup DE/EN, tracker primary/rightmost vs secondary new bet, step-back classes, validation/cancel/ACK/failure/retry, restart, removed settings introduction, old/corrupt journals and demo isolation.');
}
main().catch(error=>{console.error(error);process.exit(1);});
