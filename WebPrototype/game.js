(function(root) {
'use strict';
const START=960, END=1200, DAY_LIMIT=365;
const MAP=[
  "#############",
  "#.f..#...e..#",
  "#....#......#",
  "#s...i...b.c#",
  "#...r#......#",
  "#....d..n..t#",
  "#############"
];
const MARKS={ f:'동료 보물함', e:'엘리트', i:'얼음 통로', b:'층 보스', c:'핵', r:'배전판', d:'잠긴 문', n:'일반 적', t:'계단', s:'출입구' };
const ALLIES=[
 {name:'주인공',hp:105,atk:22,spd:100},
 {name:'화염 동료',hp:84,atk:24,spd:106},
 {name:'엄호 동료',hp:115,atk:21,spd:90},
 {name:'전격 동료',hp:89,atk:26,spd:113}
];
const GODS=[{name:'지식',skill:'전격',base:'분석 (+1 공격)'},{name:'전쟁',skill:'강타',base:'수련 (+1 공격)'},{name:'생명',skill:'응급 치유',base:'활력 (+1 공격)'}];
const FOES={
 n:{name:'복도 그림자',hp:51,atk:11,spd:74,weak:'번개',parts:[{name:'몸통',hp:51},{name:'팔',hp:18}],xp:12,cost:25},
 e:{name:'과학실 감시자',hp:83,atk:14,spd:87,weak:'불',parts:[{name:'몸통',hp:83},{name:'팔',hp:21},{name:'다리',hp:19}],xp:20,cost:45},
 b:{name:'뒤틀린 교사',hp:116,atk:19,spd:94,weak:'불',parts:[{name:'몸통',hp:116},{name:'팔',hp:28},{name:'다리',hp:25}],xp:30,cost:55}
};
function fresh(){
 return {version:1,day:0,phase:'day',minutes:START,ap:4,study:0,fitness:0,money:0,bonds:[0,0,0],recruited:[false,false,false],party:[false,false,false],connections:[0,0,0],contracts:[false,false,false],shards:0,xp:0,allyXp:[0,0,0],points:0,spent:0,missions:[false,false,false],health:[105,84,115,89],power:false,ice:false,treasure:false,elite:false,boss:false,core:false,complete:false,normal:false,x:1,y:3,save:null,battle:null,message:'일상 활동을 고른 뒤 16:00에 침식을 시작하세요.'};
}
const lvl=s=>1+Math.floor(s.xp/24);
const date=s=>new Date(Date.UTC(2026,2,1+s.day));
const weekend=s=>[0,6].includes(date(s).getUTCDay());
const timestamp=s=>String(Math.floor(s.minutes/60)).padStart(2,'0')+':'+String(s.minutes%60).padStart(2,'0');
const maxHP=(s,i)=>ALLIES[i].hp+5*(i===0?lvl(s)-1:Math.floor(s.allyXp[i-1]/24));
function spend(s,label,ap){
 if(s.phase==='day'&&s.ap>=ap){s.ap-=ap;s.message=label;return true;}
 s.message='일상에서 남은 AP가 있어야 합니다.';return false;
}
function activity(s,kind,i){
 if(kind==='study'&&spend(s,'공부: 학업 +1',1)){s.study++;if(s.contracts[0])s.connections[0]++;}
 if(kind==='training'&&spend(s,'훈련: 체력 +1',1)){s.fitness++;if(s.contracts[1])s.connections[1]++;}
 if(kind==='parttime'&&weekend(s)&&spend(s,'아르바이트: 2,000원 획득',2))s.money+=2000;
 if(kind==='bond'&&i>=0&&i<3&&spend(s,'교류: 인연 +1',1)){
   s.bonds[i]++;
   if(s.contracts[2])s.connections[2]++;
   if(s.bonds[i]===2){s.recruited[i]=true;s.party[i]=true;s.message=ALLIES[i+1].name+' 영입';}
 }
}
function invest(s,i){
 if(s.phase!=='day'||!Number.isInteger(i)||i<0||i>2)return false;
 if(!s.contracts[i]){s.contracts[i]=true;s.message=GODS[i].name+' 계약';return true;}
 if(s.shards<1){s.message='투자 재화가 부족합니다.';return false;}
 s.shards--;s.connections[i]++;s.message=GODS[i].name+' 연결도 +1';return true;
}
function dispatch(s,i){
 if(s.phase!=='day'||!s.recruited[i]||s.party[i]||s.missions[i])return false;
 s.missions[i]=true;s.message=ALLIES[i+1].name+'에게 의뢰를 맡겼습니다.';return true;
}
function toggleParty(s,i){
 if(s.phase!=='day'||!s.recruited[i]||s.missions[i])return false;
 s.party[i]=!s.party[i];s.message=ALLIES[i+1].name+' 편성 '+(s.party[i]?'완료':'해제');return true;
}
function enter(s){
 if(s.phase!=='day'||s.complete||s.day>=DAY_LIMIT)return false;
 Object.assign(s,{phase:'field',minutes:START,x:1,y:3,message:'자유 이동은 시간을 쓰지 않습니다. 배전판을 찾거나 동료와 얼음을 녹이세요.'});
 return true;
}
function returnNight(s,message){
 s.phase='night';s.battle=null;s.message=message;
}
function tick(s,n){
 const m=s.minutes+n;
 s.minutes=Math.min(m,END);
 if(m>=END){returnNight(s,'20:00 침식 종료. 탐험 기록은 유지됩니다.');return true;}
 return false;
}
function next(s){
 if(s.phase!=='night'||s.complete)return false;
 s.day++;
 if(s.day===DAY_LIMIT){s.phase='ended';s.message='1년의 탐험 기간이 종료되었습니다.';return true;}
 s.phase='day';s.ap=4;s.minutes=START;s.normal=false;s.health=ALLIES.map((_,i)=>maxHP(s,i));
 let jobs=0;
 s.missions=s.missions.map((pending,i)=>{if(pending){s.allyXp[i]+=8;jobs++;}return false;});
 s.message=(weekend(s)?'주말: 수업 없음.':'수업 자동 진행 (0 AP).')+(jobs?' 의뢰 '+jobs+'건 완료.':'');
 return true;
}
function at(x,y){return MAP[y]?.[x]||'#';}
function walk(s,dx,dy){
 if(s.phase!=='field'||Math.abs(dx)+Math.abs(dy)!==1)return false;
 const x=s.x+dx,y=s.y+dy,t=at(x,y);
 if(t==='#'){s.message='벽입니다.';return false;}
 if((t==='i'&&!s.ice)||(t==='d'&&!s.power)||(t==='t'&&!s.core)){s.message='막힌 길입니다. 옆에서 조사하세요.';return false;}
 s.x=x;s.y=y;
 if((t==='n'&&!s.normal)||(t==='e'&&!s.elite)||(t==='b'&&!s.boss)){startBattle(s,t);}
 else if(t==='t'&&s.core){s.complete=true;returnNight(s,'본관 1층 공략 성공. 2층 계단 도달!');}
 else if(t!=='s'&&t!=='.')s.message=MARKS[t]+' 근처입니다. 조사: E';
 return true;
}
function interact(s,x,y){
 if(s.phase!=='field'||Math.abs(x-s.x)+Math.abs(y-s.y)>1)return false;
 const t=at(x,y);
 if(t==='r'&&!s.power){s.power=true;s.message='배전판 해결: 남쪽 문 개방 (35분).';tick(s,35);return true;}
 if(t==='i'&&!s.ice){
   if(!s.party[0]){s.message='화염 동료를 편성하면 열 수 있습니다. 배전판 우회로도 있습니다.';return false;}
   s.ice=true;s.message='얼음 해빙: 지름길 개방 (10분, 자원 소모 없음).';tick(s,10);return true;
 }
 if(t==='f'&&!s.treasure){
   if(!s.party[0]){s.message='화염 동료가 있어야 열 수 있습니다. 필수 보상은 아닙니다.';return false;}
   s.treasure=true;s.money+=3000;s.message='동료 보물함: 3,000원 획득 (10분).';tick(s,10);return true;
 }
 if(t==='c'&&s.boss&&!s.core){s.core=true;s.message='핵 파괴 (15분). 남쪽 2층 계단으로 이동하세요.';tick(s,15);return true;}
 if(t==='c'&&!s.boss)s.message='보스가 쓰러지면 핵이 나타납니다.';
 else if(t==='t'&&!s.core)s.message='핵을 파괴해야 계단이 열립니다.';
 else if(t==='d'&&!s.power)s.message='배전판을 작동시키면 문이 열립니다.';
 else s.message='여기서 더 할 수 있는 일이 없습니다.';
 return false;
}
function gaugeAdvance(subjects){
 const alive=subjects.filter(u=>u.hp>0);
 if(!alive.length)return null;
 alive.sort((a,b)=>a.gauge/a.spd-b.gauge/b.spd||a.id-b.id);
 const av=alive[0].gauge/alive[0].spd;
 alive.forEach(u=>u.gauge=Math.max(0,u.gauge-av*u.spd));
 return {current:alive[0],av};
}
function startBattle(s,kind){
 if(s.phase!=='field'||!FOES[kind])return false;
 const foe=FOES[kind], party=ALLIES.map((a,i)=>({id:i,name:a.name,hp:s.health[i],max:maxHP(s,i),atk:a.atk+(i===0?s.fitness+s.spent+s.connections.filter(v=>v>0).length+2*(lvl(s)-1):Math.floor(s.allyXp[i-1]/24)*2),spd:a.spd,gauge:10000,guard:null})).filter(a=>a.id===0||s.party[a.id-1]);
 s.phase='battle';
 s.battle={kind,party,foe:{id:9,name:foe.name,hp:foe.hp,max:foe.hp,atk:foe.atk,spd:foe.spd,gauge:10000},parts:foe.parts.map(p=>({...p,max:p.hp})),weak:foe.weak,av:0,current:null,extra:false,head:true,log:[]};
 chooseTurn(s);
 return true;
}
function feed(b,msg){b.log.push(msg);if(b.log.length>12)b.log.shift();}
function chooseTurn(s){
 const b=s.battle;
 for(let safety=0;safety<15&&s.phase==='battle';safety++){
   const step=gaugeAdvance([...b.party,b.foe]);
   if(!step)return;
   b.av+=step.av; b.current=step.current.id; b.extra=false;
   if(b.current!==9){step.current.guard=null;return;}
   const live=b.party.filter(p=>p.hp>0);
   const target=live[0], part=b.head?'머리':'몸통', arm=b.parts.find(p=>p.name==='팔');
   const damage=Math.max(1,Math.round(b.foe.atk*(arm&&arm.hp===0?.55:1)*(target.guard===part?.3:1)));
   target.hp=Math.max(0,target.hp-damage);target.guard=null;
   feed(b,b.foe.name+' → '+target.name+' '+part+' '+damage+' 피해');
   b.head=!b.head;b.foe.gauge=10000;
   if(!b.party.some(p=>p.hp>0)){finish(s,false);return;}
 }
}
function attack(s,kind,i){
 const b=s.battle;if(s.phase!=='battle'||!b||b.current===9)return false;
 const a=b.party.find(p=>p.id===b.current);if(!a||a.hp<=0)return false;
 if(kind==='머리'||kind==='몸통 방어'){
   a.guard=kind==='머리'?'머리':'몸통';feed(b,a.name+' '+a.guard+' 방어');
 } else if(kind==='치유'){
   if(a.id!==0||s.connections[2]<5)return false;
   a.hp=Math.min(a.max,a.hp+24);feed(b,a.name+' 응급 치유');
 } else {
   if(!['공격','불','번개','강타','합동'].includes(kind))return false;
   if(kind==='불'&&![0,1].includes(a.id)||kind==='번개'&&!(a.id===3||(a.id===0&&s.connections[0]>=5))||kind==='강타'&&!(a.id===0&&s.connections[1]>=5)||kind==='합동'&&!(a.id===0&&s.party.some((p,j)=>p&&s.bonds[j]>=3)))return false;
   const part=b.parts[i];
   if(!part||part.hp<=0)return false;
   const weak=kind===b.weak;
   const dmg=Math.max(1,Math.round(a.atk*(weak?1.55:kind==='강타'?1.35:kind==='합동'?1.55:1)));
   part.hp=Math.max(0,part.hp-dmg);
   if(i===0)b.foe.hp=part.hp;
   feed(b,a.name+' → '+part.name+' '+dmg+' 피해'+(weak?' (약점)':''));
   if(part.hp===0&&i>0){
     if(part.name==='다리')b.foe.spd=Math.max(1,Math.round(b.foe.spd*.7));
     feed(b,part.name+' 파괴');
   }
   if(b.foe.hp===0){finish(s,true);return true;}
   if(weak&&!b.extra){b.extra=true;feed(b,'약점 적중: 즉시 추가 행동');return true;}
 }
 a.gauge=10000;chooseTurn(s);return true;
}
function finish(s,win){
 const b=s.battle, foe=FOES[b.kind];
 s.phase='field';s.battle=null;
 for(const a of b.party)s.health[a.id]=a.hp;
 if(!win){tick(s,foe.cost);returnNight(s,'전투에서 패배해 강제 귀환했습니다. 기록은 유지됩니다.');return;}
 const old=lvl(s);s.xp+=foe.xp;s.points+=lvl(s)-old;
 s.allyXp=s.allyXp.map((xp,i)=>xp+(s.recruited[i]?(s.party[i]?foe.xp:Math.floor(foe.xp/2)):0));
 // Recover only knocked-out party members after victory so the lead never enters a field encounter with zero HP.
 for(const a of b.party)if(s.health[a.id]===0)s.health[a.id]=1;
 if(b.kind==='n')s.normal=true;
 if(b.kind==='e'){s.elite=true;s.shards+=5;}
 if(b.kind==='b')s.boss=true;
 s.message=foe.name+' 처치: XP '+foe.xp+(b.kind==='e'?', 연결도 재화 +5':b.kind==='b'?', 핵이 출현했습니다.':'');
 tick(s,foe.cost);
}
function stat(s){if(s.phase==='day'&&s.points>0){s.points--;s.spent++;s.message='공격 +1';return true;}return false;}
function restore(data){
 if(!data||data.version!==1||!['day','field','night','ended'].includes(data.phase)||data.battle||!Number.isInteger(data.day)||data.day<0||data.day>DAY_LIMIT||!['bonds','party','health','connections','recruited','contracts','missions','allyXp'].every(k=>Array.isArray(data[k])&&data[k].length===(k==='health'?4:3)))return null;
 return {...fresh(),...data,battle:null};
}
root.JRPG={START,END,MAP,MARKS,ALLIES,GODS,FOES,fresh,lvl,date,weekend,timestamp,maxHP,activity,invest,dispatch,toggleParty,enter,returnNight,tick,next,at,walk,interact,gaugeAdvance,startBattle,attack,stat,restore};
if(typeof module!=='undefined')module.exports=root.JRPG;
})(typeof globalThis!=='undefined'?globalThis:this);
