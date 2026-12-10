const assert=require('node:assert/strict');
const Core=require('./ui/core.js');
const options={today:'2026-12-08',year:2026,month:11};
assert.deepEqual(Core.rangeBounds('7d',options),{from:'2026-12-02',to:'2026-12-08',error:''});
assert.deepEqual(Core.rangeBounds('30d',options),{from:'2026-11-09',to:'2026-12-08',error:''});
assert.deepEqual(Core.rangeBounds('year',options),{from:'2026-01-01',to:'2026-12-31',error:''});
assert.deepEqual(Core.rangeBounds('month',{...options,year:2024,month:1}),{from:'2024-02-01',to:'2024-02-29',error:''});
assert.deepEqual(Core.rangeBounds('month',{...options,year:2025,month:1}),{from:'2025-02-01',to:'2025-02-28',error:''});
assert.equal(Core.rangeBounds('7d',{...options,today:'2026-01-03'}).from,'2025-12-28');
assert.equal(Core.rangeBounds('7d',{...options,today:'2026-03-30'}).from,'2026-03-24');
assert.equal(Core.rangeBounds('30d',{...options,today:'2026-11-01'}).from,'2026-10-03');
assert.ok(Core.rangeBounds('custom',{...options,from:'2026-12-10',to:'2026-12-01'}).error);
assert.ok(Core.rangeBounds('custom',{...options,from:'',to:'2026-12-01'}).error);
assert.ok(Core.rangeBounds('custom',{...options,from:'2026-02-30',to:'2026-12-01'}).error);
assert.equal(Core.rangeBounds('custom',{...options,from:'2026-12-01',to:'2026-12-01'}).error,'');
assert.ok(Core.rangeBounds('unknown',options).error);

const bet=(id,date,status,changes={})=>({id,date,status,event:id,sport:'Fußball',market:'Sieger',selection:'Heimteam',stakeCents:1000,odds:'1.5',...changes});
const combo=Core.validateBet({...bet('combo','2026-12-03','pending'),type:'combo',oddsMode:'auto',settlementMode:'auto',legs:[
  {id:'a',event:'A',sport:'Fußball',market:'Sieger',selection:'Heimteam',side:'none',line:'',odds:'1.5',status:'won'},
  {id:'b',event:'B',sport:'Fußball',market:'Sieger',selection:'Gastteam',side:'none',line:'',odds:'2',status:'won'}
]});
const bets=[bet('loss','2026-12-02','lost'),bet('win','2026-12-01','won'),bet('cashout','2026-12-01','lost',{profitOverrideCents:-200}),combo,bet('pending','2026-12-04','pending'),bet('push','2026-12-05','void')];
const before=JSON.stringify(bets),series=Core.profitSeries(bets);
assert.deepEqual(series,[
  {date:'2026-12-01',profit:300,won:1,lost:1,total:300},
  {date:'2026-12-02',profit:-1000,won:0,lost:1,total:-700},
  {date:'2026-12-03',profit:2000,won:1,lost:0,total:1300}
]);
assert.equal(series.at(-1).total,Core.stats(bets).profit);
assert.equal(JSON.stringify(bets),before,'Building a series must not mutate saved bets');
assert.deepEqual(Core.profitSeries([bets[4],bets[5]]),[]);
assert.deepEqual(Core.profitSeries([]),[]);
assert.equal(Core.profitSeries([bet('zero','2026-12-01','won',{profitOverrideCents:0})])[0].total,0);
assert.equal(Core.profitSeries([bet('round','2026-12-01','won',{stakeCents:101,odds:'1.335'})])[0].total,34);
console.log('PASS: inclusive date ranges, year/DST/leap boundaries, invalid dates, exact cumulative cents, cashout, once-per-combo counting and pending/void exclusion.');
