'use strict';
const assert=require('node:assert/strict'), G=require('./game.js');
let count=0;
function test(name,fn){fn();console.log('PASS '+name);count++;}
function go(s,path){for(const key of path){const d={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}[key];assert.equal(G.walk(s,...d),true,'walk '+key+' @ '+s.x+','+s.y);}}
function win(s){for(let i=0;i<35&&s.phase==='battle';i++){const b=s.battle;G.attack(s,b.weak==='불'&&[0,1].includes(b.current)?'불':'공격',0);}assert.equal(s.phase,'field');}
test('AP cap, weekend work, saving',()=>{
 const s=G.fresh();
 assert.equal(G.weekend(s),true);
 G.activity(s,'parttime');assert.equal(s.money,2000);assert.equal(s.ap,2);
 G.activity(s,'study');G.activity(s,'study');G.activity(s,'training');
 assert.equal(s.ap,0);assert.equal(s.study,2);assert.equal(s.fitness,0);
 const copy=G.restore(JSON.parse(JSON.stringify(s)));assert.equal(copy.ap,0);
});
test('AV selects by gauge divided by speed',()=>{
 const a={id:0,gauge:10000,spd:100,hp:1},b={id:1,gauge:10000,spd:200,hp:1};
 const step=G.gaugeAdvance([a,b]);assert.equal(step.current.id,1);assert.equal(step.av,50);assert.equal(a.gauge,5000);
});
test('mandatory route, time only on actions, +5 elite currency, core and stairs',()=>{
 const s=G.fresh();assert(G.enter(s));assert.equal(s.minutes,960);
 go(s,'RRR');assert(!G.interact(s,5,3));assert(G.interact(s,4,4));
 assert.equal(s.minutes,995);
 go(s,'DDRRR');go(s,'UUUURR');
 assert.equal(s.phase,'battle');assert.equal(s.battle.kind,'e');
 assert(G.attack(s,'불',1));assert.equal(s.battle.parts[1].hp,0);assert.equal(s.battle.extra,true);
 win(s);assert.equal(s.elite,true);assert.equal(s.shards,5);
 go(s,'DD');assert.equal(s.battle.kind,'b');win(s);assert(s.boss);
 go(s,'R');assert(G.interact(s,11,3));assert(s.core);
 go(s,'RDD');assert(s.complete);assert.equal(s.phase,'night');
});
test('companion shortcut is faster and persists after a forced return',()=>{
 const s=G.fresh();G.activity(s,'bond',0);G.activity(s,'bond',0);
 assert(s.party[0]);assert.equal(s.ap,2);
 G.enter(s);go(s,'RRR');assert(G.interact(s,5,3));assert.equal(s.minutes,970);
 assert(G.tick(s,230));assert.equal(s.phase,'night');assert.equal(s.minutes,1200);
 assert(G.next(s));assert.equal(s.ap,4);assert(s.ice);
 assert(G.enter(s));go(s,'RRRR');assert.equal(s.x,5);
});
test('weakness only grants one extra action per scheduled turn',()=>{
 const s=G.fresh();G.enter(s);G.startBattle(s,'b');
 assert(G.attack(s,'불',0));assert(s.battle.extra);assert.equal(s.battle.av,100);
 assert(G.attack(s,'불',0));assert(!s.battle.extra);assert(s.battle.av>100);
});
test('matching targeted guard reduces forecast hit',()=>{
 const s=G.fresh();G.enter(s);G.startBattle(s,'b');G.attack(s,'머리',0);
 assert.equal(s.battle.party[0].hp,105-Math.round(19*.3));
});
test('investments reach threshold, a benched ally completes a mission',()=>{
 const s=G.fresh();s.shards=5;
 assert(G.invest(s,0));for(let i=0;i<5;i++)assert(G.invest(s,0));
 assert.equal(s.connections[0],5);assert.equal(s.shards,0);
 G.activity(s,'bond',1);G.activity(s,'bond',1);assert(G.toggleParty(s,1));assert(G.dispatch(s,1));
 G.enter(s);G.returnNight(s,'귀환');G.next(s);assert.equal(s.allyXp[1],8);
});
console.log(count+' tests passed');
