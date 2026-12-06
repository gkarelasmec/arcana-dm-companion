const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/legacy/arcana-engine.js','utf8');
// The rules the app runs: since step 3 of the Vue migration, all but mode13 live in src/domain and the engine imports
// them under the names below. mode13 is still in the engine; it is loaded from its line and given the moved clock rule.
let a;
before(async()=>{
 const clock=await import('../src/domain/sessionClock.js');
 const combat=await import('../src/domain/combat.js');
 const sheet=await import('../src/domain/characterSheet.js');
 const matches=source.split('\n').filter(l=>l.startsWith('function mode13('));assert.equal(matches.length,1,'mode13');
 const ctx=vm.createContext({clockTick13:clock.advanceSessionClock,log13:()=>{}});
 vm.runInContext(matches[0]+'\nthis.mode13=mode13',ctx);
 a={sorted18:combat.sortByInitiative,nextCombat21:combat.findNextCombatant,resetTurn23:combat.resetTurnEconomy,advanceTurn24:combat.advanceTurn,damageCalc23:combat.applyHitPointChange,mergePools25:sheet.mergeSlotPools,mergeSheet25:sheet.mergeImportedSheet,clockTick13:clock.advanceSessionClock,timeView13:clock.sessionClockTotals,mode13:ctx.mode13};
});
const plain=x=>JSON.parse(JSON.stringify(x));
test('temporary hit points absorb damage, healing leaves temporary HP unchanged',()=>{
 assert.deepEqual(plain(a.damageCalc23({hp:12,maxHP:20,temp:10},7,true)),{hp:12,temp:3});
 assert.deepEqual(plain(a.damageCalc23({hp:12,maxHP:20,temp:10},15,true)),{hp:7,temp:0});
 assert.deepEqual(plain(a.damageCalc23({hp:12,maxHP:20,temp:10},20,false)),{hp:20,temp:10});
});
test('only next personal turn refreshes turn resources; other resources retained',()=>{
 const e=()=>({action:true,bonus:true,reaction:true,moved:20});
 const c={round:1,turn:'a',units:[{id:'a',initiative:20,hp:9,temp:4,economy23:e(),lastTurnRound24:1},{id:'b',initiative:12,hp:7,temp:3,economy23:e()}]};
 a.advanceTurn24(c,a.nextCombat21(c));assert.equal(c.turn,'b');assert.equal(c.units[0].economy23.reaction,true);assert.deepEqual(plain(c.units[1].economy23),{action:false,bonus:false,reaction:false,moved:0});
 a.advanceTurn24(c,a.nextCombat21(c));assert.equal(c.round,2);assert.equal(c.turn,'a');assert.equal(c.units[0].economy23.reaction,false);assert.equal(c.units[0].hp,9);assert.equal(c.units[0].temp,4);
});
test('auto sheet merge preserves used slots and existing spell list',()=>{
 const old={speed:30,spells:[{name:'Shield',level:1}],slots:[{kind:'Spell',level:1,total:2,used:1}]};
 const incoming={speed:25,spells:[{name:'Light',level:0}],slots:[{kind:'Spell',level:1,total:2,used:0},{kind:'Pact',level:2,total:2,used:0}]};
 const out=a.mergeSheet25(old,incoming);assert.equal(out.speed,30);assert.equal(out.slots[0].used,1);assert.equal(out.slots.length,2);assert.equal(out.spells[0].name,'Shield');
});
test('clock separates break time and excludes suspended time',()=>{
 const l={scene:'sceneA',clock:{mode:'running',anchor:0,checkpoint:0,active:0,breakMs:0,scenes:{},breaks:[]}};
 a.mode13(l,'break',10000);a.mode13(l,'running',15000);a.mode13(l,'suspended',25000);
 assert.deepEqual(plain(a.timeView13(l,100000)),{active:20000,breakMs:5000,scene:20000});assert.equal(l.clock.breaks[0].ms,5000);
});
