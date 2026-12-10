const assert=require('node:assert/strict');
const Core=require('./ui/core.js');
const leg=(id,odds,status='won')=>({id,odds,status,event:'Match '+id,selection:'Hertha BSC',sport:'Fußball',market:'Sieger',side:'none',line:''});
const slip=(legs,extra={})=>Core.validateBet({id:'slip',type:'combo',date:'2026-12-08',stakeCents:10000,oddsMode:'auto',settlementMode:'auto',legs,...extra});
for(const [factors,expected] of [[['1.15','1.15'],'1.32'],[['1.125','1'],'1.13'],[['1.2345','1.0004'],'1.23'],[['1.115','1.115','1.115'],'1.39'],[['1.0001','1.0001'],'1']]){
 const legs=factors.map((q,i)=>leg('leg'+i,q));
 assert.equal(Core.comboOdds(legs,'auto','',2),expected);
 const b=slip(legs,{oddsPrecision:2});assert.equal(b.odds,expected);assert.equal(b.oddsPrecision,2);assert.equal(Core.profit(b),Math.round((Number(expected)-1)*10000));
}
const old=slip([leg('a','1.15'),leg('b','1.15')]);assert.equal(old.odds,'1.3225');assert.equal(Core.profit(old),3225);assert.equal(old.oddsPrecision,undefined);
for(const version of [2,3,4]){
 const raw={app:'AURUM',version,currency:'EUR',bets:[old]};const after=Core.validateBackup(raw);assert.equal(after.version,5);assert.deepEqual(after.bets,[old]);assert.equal(Core.profit(after.bets[0]),3225);
}
const precise=slip([leg('a','1.15'),leg('b','1.15')],{oddsPrecision:2});assert.equal(Core.profit(precise),3200);
assert.deepEqual(Core.validateBackup({app:'AURUM',version:5,currency:'USD',bets:[precise]}).bets,[precise]);
assert.throws(()=>Core.validateBackup({app:'AURUM',version:4,currency:'EUR',bets:[precise]}));
assert.equal(slip([leg('a','1.3333','void'),leg('b','1.125')],{oddsPrecision:2}).odds,'1.13');
assert.equal(slip([leg('a','1.15','void'),leg('b','1.15','void')],{oddsPrecision:2}).odds,'1');
assert.equal(slip([leg('a','1.15'),leg('b','1.15')],{oddsPrecision:2,oddsMode:'manual',manualOdds:'1.3456'}).odds,'1.3456');
assert.equal(Core.profit(slip([leg('a','1.15','pending'),leg('b','1.15','lost')],{oddsPrecision:2})), -10000);
for(const value of ['',null,'0.99','bad','1000.0001'])assert.throws(()=>Core.comboOdds([leg('a',value),leg('b','1.15')],'auto','',2));
for(const precision of [0,1,3,'2',-2])assert.throws(()=>slip([leg('a','1.15'),leg('b','1.15')],{oddsPrecision:precision}));
console.log('PASS: exact two-decimal rounding once, half-up and double-round boundary, persisted rule, void/lost/manual handling and historical profits preserved.');
