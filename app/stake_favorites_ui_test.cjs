const assert=require('node:assert/strict');
const {boot,until,delay,legacy}=require('./ui_test.cjs');
const Core=require('./ui/core.js');
const fs=require('node:fs'),path=require('node:path');
const version=fs.readFileSync(path.join(__dirname,'main_windows.go'),'utf8').match(/const Version = "([^"]+)"/)[1];
const disk={data:JSON.stringify({app:'AURUM',version:5,currency:'EUR',bets:[legacy],accent:'blue'}),revision:'1'};
const action=name=>'[data-action="'+name+'"]';
const buttons=app=>Array.from(app.d.querySelectorAll('#stake-presets [data-stake]'),b=>Number(b.dataset.stake));
const idle=app=>until(()=>!app.d.body.classList.contains('is-saving'));
async function main(){
 for(const bad of [null,{},'5',[0],[-1],[1.5],[100000001],[500,500],Array.from({length:13},(_,i)=>i+1)])assert.throws(()=>Core.validateBackup({...JSON.parse(disk.data),stakePresetsCents:bad}),/Einsatzfavoriten/);
 assert.deepEqual(Core.validateBackup({...JSON.parse(disk.data),stakePresetsCents:[]}).stakePresetsCents,[]);
 let app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.deepEqual(buttons(app),[5,10,15,20,25,50,100,250,500]);assert.equal(app.writes(),0);
 app.click('.tracker-actions '+action('add'));app.fill('#bet-event','Entwurf bleibt');app.fill('#bet-pick','Hertha BSC');app.fill('#bet-odds','1,35');app.fill('#bet-stake','25');
 app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));assert.equal(app.$('#stake-favorite-0').value,'5,00');app.fill('#stake-favorite-0','7,50');
 app.click('[data-close="settings-dialog"]');assert.equal(app.writes(),0);assert.equal(buttons(app)[0],5);
 app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));assert.equal(app.$('#stake-favorite-0').value,'5,00');
 // Build a custom ordered row, including cents and larger amounts, without writing the bet draft.
 while(app.$('#stake-favorites-list').children.length)app.click(action('stake-favorite-remove'));
 assert.equal(app.$('#stake-favorites-empty').classList.contains('hidden'),false);
 for(const value of ['7,50','12','30']){app.click(action('stake-favorite-add'));app.fill('#stake-favorite-'+(app.$('#stake-favorites-list').children.length-1),value);}
 app.click('[data-action="stake-favorite-up"][data-index="2"]');
 app.click(action('stake-favorites-save'));assert.deepEqual(buttons(app),[5,10,15,20,25,50,100,250,500],'No optimistic save');await idle(app);
 assert.deepEqual(app.saved().stakePresetsCents,[750,3000,1200]);assert.deepEqual(buttons(app),[7.5,30,12]);assert.deepEqual(app.saved().bets,[Core.validateBet(legacy)]);
 assert.equal(app.$('#bet-event').value,'Entwurf bleibt');assert.equal(app.$('#bet-stake').value,'25');app.click('[data-close="settings-dialog"]');app.click('[data-stake="7.5"]');assert.equal(app.$('#bet-stake').value,'7,50');
 app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));app.fill('#stake-favorite-1','7,50');const before=app.writes();app.click(action('stake-favorites-save'));await delay(10);assert.equal(app.writes(),before);assert.equal(app.$('#stake-favorites-error').classList.contains('hidden'),false);
 app.fill('#stake-favorite-1','40');app.fail(true);app.click(action('stake-favorites-save'));await idle(app);assert.deepEqual(buttons(app),[7.5,30,12]);assert.deepEqual(app.saved().stakePresetsCents,[750,3000,1200]);assert.match(app.$('#stake-favorites-error').textContent,/nicht gespeichert/);app.fail(false);
 app.click(action('stake-favorites-save'));await idle(app);assert.deepEqual(buttons(app),[7.5,40,12]);
 app.click('#settings-dialog '+action('backup'));await until(()=>app.exports.length===1);assert.deepEqual(JSON.parse(app.exports[0].data.toString()).stakePresetsCents,[750,4000,1200]);
 assert.ok(app.$('.about-meta').textContent.includes('v'+version));assert.match(app.$('.about-meta').textContent,/Öffentliche Beta/);app.$('.about-changelog').open=true;assert.match(app.$('.about-changelog').textContent,/Wettschein-Vorschau/);
 app.click('[data-close="settings-dialog"]');app.click('#language-en');await idle(app);app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));await delay(5);assert.equal(app.$('.about-section h3').textContent,'About AURUM');assert.match(app.$('.about-meta').textContent,/Public beta/);assert.match(app.$('.about-changelog').textContent,/Preview a slip/);
 app.change('#settings-currency','USD');await idle(app);assert.deepEqual(buttons(app),[7.5,40,12]);assert.match(app.$('[data-stake="7.5"]').textContent,/7\.50/);assert.equal(app.$('.stake-favorite-currency').textContent,'USD');
 app.click('[data-close="settings-dialog"]');app.click('#bet-editor '+action('editor-close'));assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();
 app=boot(disk);await until(()=>app.$('#global-stats').children.length===5);assert.deepEqual(buttons(app),[7.5,40,12]);app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));
 // Empty row remains empty after restart; twelve is the deliberate UI bound.
 while(app.$('#stake-favorites-list').children.length)app.click(action('stake-favorite-remove'));app.click(action('stake-favorites-save'));await idle(app);assert.deepEqual(buttons(app),[]);assert.ok(app.$('#stake-presets').classList.contains('hidden'));
 app.click(action('stake-favorites-toggle'));for(let i=0;i<12;i++){app.click(action('stake-favorite-add'));app.fill('#stake-favorite-'+i,String(i+1));}assert.equal(app.$(action('stake-favorite-add')).disabled,true);
 app.click(action('stake-favorites-defaults'));assert.equal(app.writes(),1,'Reset is a draft');app.click(action('stake-favorites-save'));await idle(app);assert.deepEqual(buttons(app),[5,10,15,20,25,50,100,250,500]);assert.deepEqual(app.saved().bets,[Core.validateBet(legacy)]);
 const real=disk.data,writes=app.writes();app.click('#settings-dialog '+action('demo'));app.click(action('settings'));assert.equal(app.$('#stake-favorites-editor').classList.contains('hidden'),true);app.click(action('stake-favorites-toggle'));app.fill('#stake-favorite-0','6');app.click(action('stake-favorites-save'));await delay(5);assert.equal(disk.data,real);assert.equal(app.writes(),writes);assert.equal(buttons(app)[0],6);app.click('[data-close="settings-dialog"]');app.click('#demo-banner '+action('demo-exit'));assert.equal(buttons(app)[0],5);
 assert.equal(app.errors.length,0,app.errors.join('\n'));app.w.close();console.log('PASS: personal stake row, cents/order/empty/12 cap, save ACK/failure/cancel, DE/EN/currency, unchanged drafts/bets, backup/restart/demo isolation and About version/changelog.');
}
main().catch(e=>{console.error(e);process.exit(1);});
