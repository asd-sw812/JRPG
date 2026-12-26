'use strict';
const assert=require('node:assert/strict'), G=require('./game.js');
let count=0;
function test(name,fn){fn();console.log('PASS '+name);count++;}
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function locate(mark){for(const [y,row] of G.MAP.entries()){const x=row.indexOf(mark);if(x>=0)return [x,y];}throw Error(mark);}
function route(s,mark,adjacent=false){
 const [tx,ty]=locate(mark), queue=[[s.x,s.y,[]]], seen=new Set();
 while(queue.length){
   const [x,y,path]=queue.shift(), k=x+','+y;
   if(seen.has(k))continue;
   seen.add(k);
   const distance=Math.abs(x-tx)+Math.abs(y-ty);
   if(distance<=(adjacent?1:0)){
     for(const d of path)assert(G.walk(s,...d));
     return [tx,ty];
   }
   for(const [dx,dy] of dirs){
     const X=x+dx,Y=y+dy,t=G.at(X,Y);
     if(t==='#'||G.closed(s,t)||G.FOES[t]&&!G.cleared(s,t)&&t!==mark)continue;
     queue.push([X,Y,[...path,[dx,dy]]]);
   }
 }
 return null;
}
function solve(s,mark){const coord=route(s,mark,true);assert(coord,mark+' inaccessible');assert(G.interact(s,...coord));}
function win(s){for(let i=0;i<50&&s.phase==='battle';i++){const b=s.battle,a=b.party.find(a=>a.id===b.current);G.attack(s,a.skill===b.weak?a.skill:'공격',0);}assert.equal(s.phase,'field');}
function findRoom(s,i){
 const row=G.SCHOOL_MAP.findIndex(y=>y.includes(String(i))), col=G.SCHOOL_MAP[row].indexOf(String(i));
 while(s.schoolY!==2)assert(G.walkSchool(s,0,Math.sign(2-s.schoolY)));
 while(s.schoolX!==col)assert(G.walkSchool(s,Math.sign(col-s.schoolX),0));
 while(s.schoolY!==row)assert(G.walkSchool(s,0,Math.sign(row-s.schoolY)));
 assert.equal(G.schoolLocation(s),G.SCHOOL_ROOMS[i].name);
}
function bond(s,i){findRoom(s,i);assert(G.greet(s,i));G.activity(s,'bond',i);}
function recruit(s,i){assert(G.present(s,i));bond(s,i);G.enter(s);G.returnNight(s,'귀환');while(G.next(s)){if(G.present(s,i)){bond(s,i);break;}G.enter(s);G.returnNight(s,'귀환');}assert(s.recruited[i]);}
test('AP cap, weekend work, saving',()=>{
 const s=G.fresh();assert.equal(G.weekend(s),true);
 G.activity(s,'parttime');assert.equal(s.money,2000);assert.equal(s.ap,2);
 G.activity(s,'study');G.activity(s,'study');G.activity(s,'training');
 assert.equal(s.ap,0);assert.equal(s.study,2);assert.equal(s.fitness,0);
 const copy=G.restore(JSON.parse(JSON.stringify(s)));assert.equal(copy.ap,0);
});
test('10 total, day-dependent schedules and one meeting per day',()=>{
 const s=G.fresh();assert.equal(G.ALLIES.length,10);assert.equal(s.party.length,9);
 const sun=s.bonds.map((_,i)=>G.present(s,i));assert.equal(sun[0],true);assert.equal(sun[1],false);assert.equal(G.nextVisit(s,1),'3/2(월)');
 G.activity(s,'bond',1);assert.equal(s.ap,4);
 assert(!G.greet(s,0));G.activity(s,'bond',0);assert.equal(s.ap,4);
 findRoom(s,0);G.activity(s,'bond',0);assert.equal(s.ap,4);
 assert(G.greet(s,0));assert.equal(s.ap,4);assert.equal(s.bonds[0],0);
 G.activity(s,'bond',0);G.activity(s,'bond',0);
 assert.equal(s.ap,3);assert.equal(s.bonds[0],1);assert(!s.party[0]);
 G.enter(s);G.returnNight(s,'귀환');G.next(s);
 assert.notDeepEqual(s.bonds.map((_,i)=>G.present(s,i)),sun);
 assert.equal(s.schoolX,1);assert.equal(s.schoolY,2);assert(!s.greetedToday[0]);
 bond(s,0);assert.equal(s.bonds[0],2);assert(s.party[0]);
});
test('party max four including hero and no enemy/last ally ID collision',()=>{
 const s=G.fresh();s.recruited.fill(true);
 assert(G.toggleParty(s,0));assert(G.toggleParty(s,1));assert(G.toggleParty(s,8));assert(!G.toggleParty(s,2));
 assert.equal(G.partyCount(s),3);G.enter(s);G.startBattle(s,'n');
 assert.equal(s.battle.party.length,4);assert.notEqual(s.battle.foe.id,s.battle.party[3].id);
 assert(G.ALLIES.some(x=>x.skill==='치유'));
});
test('AV selects by gauge divided by speed',()=>{
 const a={id:0,gauge:10000,spd:100,hp:1},b={id:1,gauge:10000,spd:200,hp:1};
 const step=G.gaugeAdvance([a,b]);assert.equal(step.current.id,1);assert.equal(step.av,50);assert.equal(a.gauge,5000);
});
test('expanded floor: early normals, gated elite and boss, core and stairs',()=>{
 const s=G.fresh();assert.equal(G.MAP.length,13);assert.equal(G.MAP[0].length,23);
 assert(G.enter(s));assert.equal(s.minutes,960);
 assert(route(s,'n'));assert.equal(s.battle.kind,'n');win(s);assert(s.normal);
 assert.equal(route(s,'e'),null);assert.equal(route(s,'b'),null);solve(s,'r');assert.equal(s.minutes,1015);
 assert(route(s,'m'));assert.equal(s.battle.kind,'m');win(s);assert(s.labNormal);
 assert.equal(route(s,'e'),null);solve(s,'j');assert.equal(route(s,'b'),null);
 assert(route(s,'e'));assert.equal(s.battle.kind,'e');assert(G.attack(s,'불',1));assert.equal(s.battle.parts[1].hp,0);assert(s.battle.extra);
 win(s);assert(s.elite);assert.equal(s.shards,5);
 // Save the optional third normal for another route, as five fights exceed the day's budget.
 solve(s,'v');assert(route(s,'b'));assert.equal(s.battle.kind,'b');win(s);assert(s.boss);
 solve(s,'c');assert(s.core);assert(route(s,'t'));assert(s.complete);assert.equal(s.phase,'night');
});
test('companion path bypasses first puzzle; no elite required; unlocks persist',()=>{
 const s=G.fresh();recruit(s,0);
 G.enter(s);solve(s,'i');assert.equal(s.minutes,970);assert(!s.power);
 solve(s,'j');assert(s.relay);assert(!s.elite);solve(s,'v');
 assert(G.tick(s,400));assert.equal(s.phase,'night');assert.equal(s.minutes,1200);
 assert(G.next(s));assert.equal(s.ap,4);assert(s.ice&&s.relay&&s.seal);
 G.enter(s);assert(route(s,'b'));win(s);solve(s,'c');assert(route(s,'t'));assert(s.complete&&!s.elite);
});
test('weakness one extra action per turn, matching guard reduces damage',()=>{
 const s=G.fresh();G.enter(s);G.startBattle(s,'b');
 assert(G.attack(s,'불',0));assert(s.battle.extra);assert.equal(s.battle.av,100);
 assert(G.attack(s,'불',0));assert(!s.battle.extra);assert(s.battle.av>100);
 const z=G.fresh();G.enter(z);G.startBattle(z,'b');G.attack(z,'머리',0);
 assert.equal(z.battle.party[0].hp,105-Math.round(19*.3));
});
test('investments reach threshold and a benched ally completes a mission',()=>{
 const s=G.fresh();recruit(s,0);s.shards=5;
 assert(G.invest(s,0));for(let i=0;i<5;i++)assert(G.invest(s,0));
 assert.equal(s.connections[0],5);assert.equal(s.shards,0);
 assert(G.toggleParty(s,0));assert(G.dispatch(s,0));
 G.enter(s);G.returnNight(s,'귀환');G.next(s);assert.equal(s.allyXp[0],8);
});
test('old save migrates roster and field entrance without losing completion flags',()=>{
 const s=G.fresh();Object.assign(s,{version:1,phase:'field',x:10,y:3,ap:2,power:true,boss:true,core:true});
 for(const k of ['bonds','party','recruited','missions','allyXp','health'])s[k]=s[k].slice(0,k==='health'?4:3);
 s.bonds[0]=4;s.party[0]=s.recruited[0]=true;s.health[0]=54;
 const n=G.restore(JSON.parse(JSON.stringify(s)));
 assert.equal(n.version,3);assert.equal(n.x,1);assert.equal(n.y,6);assert.equal(n.ap,2);assert.equal(n.bonds.length,9);
 assert.equal(n.bonds[0],4);assert.equal(n.health[0],54);assert(n.party[0]);assert(n.core&&n.power&&n.seal&&n.relay);
});
test('nine fixed school spots reachable, absent companion refuses contact',()=>{
 const s=G.fresh();
 assert.equal(new Set(G.SCHOOL_ROOMS.map(x=>x.name)).size,9);
 for(let i=0;i<G.COUNT;i++){
   assert.equal(G.SCHOOL_MAP.join('').split(String(i)).length,2);
   findRoom(s,i);
   assert.equal(G.localContact(s),G.present(s,i)?i:-1);
   assert.equal(G.greet(s,i),G.present(s,i));
 }
 assert.equal(s.ap,4);assert(!G.walkSchool(s,2,0));
});
test('v2 field coordinates preserved and v3 daytime room/greeting round-trips',()=>{
 const old=G.fresh();Object.assign(old,{version:2,phase:'field',x:17,y:6,relay:true});
 delete old.greetedToday;delete old.schoolX;delete old.schoolY;
 const migrated=G.restore(old);
 assert.equal(migrated.x,17);assert.equal(migrated.y,6);assert(migrated.relay);
 const s=G.fresh();findRoom(s,0);G.greet(s,0);
 const copy=G.restore(JSON.parse(JSON.stringify(s)));
 assert.equal(G.localContact(copy),0);assert(copy.greetedToday[0]);assert.equal(copy.ap,4);
});
console.log(count+' tests passed');
