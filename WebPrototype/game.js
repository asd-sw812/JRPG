(function(root) {
'use strict';
const START=960, END=1200, DAY_LIMIT=365;
const MAP=[
  "#######################",
  "#...f..#.#...e.#......#",
  "#.##.#.#.#.....#.##...#",
  "#......#.###q###.....##",
  "#......i.......#......#",
  "#......#..##...#..o.v.#",
  "#s..n..#....m..g......#",
  "#....#.#.......####h###",
  "#..#.r.#...j.#.#......#",
  "#..#...d.....#.#.#.b.c#",
  "#......#.......#.#....#",
  "#......#.......#...#.t#",
  "#######################"
];
const MARKS={f:'동료 보물함',e:'격리실 엘리트',i:'얼음 통로',b:'심층 보스',c:'침식 핵',r:'서쪽 배전판',d:'동측 복도 문',n:'일반 적',m:'과학실 일반 적',o:'동관 일반 적',t:'2층 계단',s:'출입구',j:'과학실 제어 단말',q:'격리실 문',g:'동관 방화문',v:'동관 격리 장치',h:'심층 차단문'};
const ALLIES=[
 {name:'주인공',role:'균형',hp:105,atk:22,spd:100,skill:'불'},
 {name:'화염 동료',role:'화염 · 해빙',hp:84,atk:24,spd:106,skill:'불',days:[0,1,3,5]},
 {name:'엄호 동료',role:'높은 체력 · 엄호',hp:115,atk:21,spd:90,skill:'',days:[1,2,4,6]},
 {name:'전격 동료',role:'번개 · 빠른 행동',hp:89,atk:26,spd:113,skill:'번개',days:[0,2,3,6]},
 {name:'해원',role:'번개 · 선제형',hp:72,atk:20,spd:126,skill:'번개',days:[1,3,4,6]},
 {name:'도윤',role:'강타 · 느린 중화력',hp:98,atk:31,spd:78,skill:'강타',days:[0,2,4,5]},
 {name:'서린',role:'회복 · 높은 행동 빈도',hp:79,atk:16,spd:112,skill:'치유',days:[1,2,5,6]},
 {name:'유진',role:'화염 · 공격형',hp:76,atk:28,spd:103,skill:'불',days:[0,3,4,6]},
 {name:'가람',role:'강타 · 높은 내구',hp:126,atk:19,spd:82,skill:'강타',days:[1,2,4,5]},
 {name:'지우',role:'회복 · 균형',hp:102,atk:20,spd:99,skill:'치유',days:[0,2,3,5]}
];
const COUNT=ALLIES.length-1, ENEMY=100, MAX_ACTIVE=3;
const CONTACT_WEEKDAYS=['일','월','화','수','목','금','토'];
const SCHOOL_MAP=[
 '#################',
 '##0##1##2##3##4##',
 '#...............#',
 '###5##6##7##8####',
 '#################'
];
const SCHOOL_ROOMS=[
 {name:'도서관',short:'도서관',greeting:'도서관 구석이 제일 조용해. 오늘은 뭐 읽어?'},
 {name:'체육관',short:'체육',greeting:'마침 쉬는 중이야. 같이 한 바퀴 돌래?'},
 {name:'음악실',short:'음악',greeting:'안에서 소리 들렸어? 아직 맞춰 보는 중이야.'},
 {name:'과학실',short:'과학',greeting:'이 실험 결과, 생각보다 흥미롭지 않아?'},
 {name:'미술실',short:'미술',greeting:'오늘은 스케치만 할 생각이었어. 구경할래?'},
 {name:'학생회실',short:'학생회',greeting:'잠깐만, 이 일정을 정리하면 시간 있어.'},
 {name:'보건실',short:'보건',greeting:'여기 온 거 보니 어디 다친 건 아니지?'},
 {name:'교실',short:'교실',greeting:'오늘 수업 끝나고 좀 남았어. 같이 갈래?'},
 {name:'옥상 출입구',short:'옥상',greeting:'문 앞이라 그런지 여긴 바람이 잘 통해.'}
];
const SCHOOL_START=[1,2];
function schoolAt(x,y){return SCHOOL_MAP[y]?.[x]||'#';}
function schoolIndex(x,y){const mark=schoolAt(x,y);return /^[0-8]$/.test(mark)?Number(mark):-1;}
function schoolLocation(s){const i=schoolIndex(s.schoolX,s.schoolY);return i<0?'복도':SCHOOL_ROOMS[i].name;}
function localContact(s){if(s.phase!=='day')return -1;const i=schoolIndex(s.schoolX,s.schoolY);return present(s,i)?i:-1;}
function walkSchool(s,dx,dy){
 if(s.phase!=='day'||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
 const x=s.schoolX+dx,y=s.schoolY+dy;
 if(schoolAt(x,y)==='#'){s.message='벽입니다.';return false;}
 s.schoolX=x;s.schoolY=y;
 const i=schoolIndex(x,y);
 s.message=i<0?'복도입니다. 지도에서 오늘 머무는 곳을 확인하세요.':present(s,i)?ALLIES[i+1].name+'이(가) 있습니다. E 또는 대화 버튼으로 말을 걸어보세요.':'오늘 '+ALLIES[i+1].name+'의 '+SCHOOL_ROOMS[i].name+' 일정은 없습니다. 다음 방문: '+nextVisit(s,i);
 return true;
}
function visitSchool(s,i){
 if(s.phase!=='day'||!Number.isInteger(i)||i<-1||i>=COUNT)return false;
 if(i===-1){[s.schoolX,s.schoolY]=SCHOOL_START;s.message='학교 중앙 복도. 장소를 선택하세요.';return true;}
 const y=SCHOOL_MAP.findIndex(row=>row.includes(String(i))),x=SCHOOL_MAP[y].indexOf(String(i));
 s.schoolX=x;s.schoolY=y;
 s.message=SCHOOL_ROOMS[i].name+' 도착. '+(present(s,i)?ALLIES[i+1].name+'이(가) 있습니다. 대화를 시작하세요.':'오늘은 부재 중입니다. 다음 방문: '+nextVisit(s,i));
 return true;
}
function greet(s,i){
 if(!Number.isInteger(i)||i<0||localContact(s)!==i){s.message='대화하려면 오늘의 동료를 그 장소에서 직접 만나야 합니다.';return false;}
 s.greetedToday[i]=true;s.message=ALLIES[i+1].name+': “'+SCHOOL_ROOMS[i].greeting+'”';
 return true;
}
const GODS=[{name:'지식',skill:'전격',base:'분석 (+1 공격)'},{name:'전쟁',skill:'강타',base:'수련 (+1 공격)'},{name:'생명',skill:'응급 치유',base:'활력 (+1 공격)'}];
const FOES={
 n:{name:'복도 그림자',hp:51,atk:11,spd:74,weak:'번개',parts:[{name:'몸통',hp:51},{name:'팔',hp:18}],xp:12,cost:20},
 m:{name:'과학실 잔향',hp:58,atk:12,spd:81,weak:'불',parts:[{name:'몸통',hp:58},{name:'팔',hp:18}],xp:14,cost:25},
 o:{name:'동관 순찰체',hp:66,atk:13,spd:86,weak:'번개',parts:[{name:'몸통',hp:66},{name:'다리',hp:19}],xp:16,cost:25},
 e:{name:'과학실 감시자',hp:83,atk:14,spd:87,weak:'불',parts:[{name:'몸통',hp:83},{name:'팔',hp:21},{name:'다리',hp:19}],xp:20,cost:45},
 b:{name:'뒤틀린 교사',hp:116,atk:19,spd:94,weak:'불',parts:[{name:'몸통',hp:116},{name:'팔',hp:28},{name:'다리',hp:25}],xp:30,cost:55}
};
const arrayOf=value=>Array(COUNT).fill(value);
const regularMarks={n:'normal',m:'labNormal',o:'eastNormal'};
function fresh(){
 return {version:3,day:0,phase:'day',minutes:START,ap:4,study:0,fitness:0,money:0,bonds:arrayOf(0),metToday:arrayOf(false),greetedToday:arrayOf(false),schoolX:SCHOOL_START[0],schoolY:SCHOOL_START[1],recruited:arrayOf(false),party:arrayOf(false),connections:[0,0,0],contracts:[false,false,false],shards:0,xp:0,allyXp:arrayOf(0),points:0,spent:0,missions:arrayOf(false),health:ALLIES.map(a=>a.hp),power:false,ice:false,treasure:false,relay:false,seal:false,elite:false,boss:false,core:false,complete:false,normal:false,labNormal:false,eastNormal:false,x:1,y:6,battle:null,message:'지도에서 학교를 둘러보고, 동료를 만나거나 16:00에 침식을 시작하세요.'};
}
const lvl=s=>1+Math.floor(s.xp/24);
const date=s=>new Date(Date.UTC(2026,2,1+s.day));
const weekend=s=>[0,6].includes(date(s).getUTCDay());
const weekday=s=>CONTACT_WEEKDAYS[date(s).getUTCDay()];
const present=(s,i)=>Number.isInteger(i)&&i>=0&&i<COUNT&&ALLIES[i+1].days.includes(date(s).getUTCDay());
const nextVisit=(s,i)=>{for(let step=1;step<=7;step++){const d=date({day:s.day+step});if(ALLIES[i+1].days.includes(d.getUTCDay()))return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+'('+CONTACT_WEEKDAYS[d.getUTCDay()]+')';}return '미정';};
const partyCount=s=>s.party.filter(Boolean).length;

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
 if(kind==='bond'){
   if(!present(s,i)){s.message='오늘은 해당 동료를 만날 수 없습니다.';return;}
   if(localContact(s)!==i){s.message='교류하려면 동료의 장소로 직접 가야 합니다.';return;}
   if(!s.greetedToday[i]){s.message='먼저 무료 대화로 인사를 나누세요.';return;}

   if(s.metToday[i]){s.message='오늘 이미 교류했습니다.';return;}
   if(!spend(s,'교류: 인연 +1',1))return;
   s.metToday[i]=true;s.bonds[i]++;
   if(s.contracts[2])s.connections[2]++;
   if(s.bonds[i]===2){s.recruited[i]=true;s.party[i]=partyCount(s)<MAX_ACTIVE;s.message=ALLIES[i+1].name+' 영입'+(s.party[i]?' 및 편성':' (대기)');}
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
 if(!s.party[i]&&partyCount(s)>=MAX_ACTIVE){s.message='동료 슬롯은 3개입니다. 기존 동료 한 명을 먼저 해제하세요.';return false;}
 s.party[i]=!s.party[i];s.message=ALLIES[i+1].name+' 편성 '+(s.party[i]?'완료':'해제');return true;
}
function enter(s){
 if(s.phase!=='day'||s.complete||s.day>=DAY_LIMIT)return false;
 Object.assign(s,{phase:'field',minutes:START,x:1,y:6,message:'서쪽 일반 복도부터 탐색하세요. 배전판이나 화염 동료로 동쪽 통로를 여세요.'});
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
 s.phase='day';s.ap=4;s.minutes=START;s.metToday=arrayOf(false);s.greetedToday=arrayOf(false);[s.schoolX,s.schoolY]=SCHOOL_START;Object.values(regularMarks).forEach(k=>s[k]=false);
 let jobs=0;
 s.missions=s.missions.map((pending,i)=>{if(pending){s.allyXp[i]+=8;jobs++;}return false;});
 s.health=ALLIES.map((_,i)=>maxHP(s,i));
 s.message=(weekend(s)?'주말: 수업 없음.':'수업 자동 진행 (0 AP).')+(jobs?' 의뢰 '+jobs+'건 완료.':'');
 return true;
}
function at(x,y){return MAP[y]?.[x]||'#';}
function area(x,y){
 if(x<=7)return '서쪽 · 일반 교실';
 if(x<=15)return y<=3&&x>=10?'과학관 · 격리실':'중앙 · 과학실 복도';
 return y>=7?'동관 · 심층 격리구역':'동관 · 연결 복도';
}
function closed(s,t){return (t==='i'&&!s.ice)||(t==='d'&&!s.power)||((t==='g'||t==='q')&&!s.relay)||(t==='h'&&!s.seal)||(t==='t'&&!s.core);}
function cleared(s,t){return !!(regularMarks[t]&&s[regularMarks[t]]||(t==='e'&&s.elite)||(t==='b'&&s.boss)||(t==='c'&&s.core)||(t==='f'&&s.treasure)||(t==='r'&&s.power)||(t==='j'&&s.relay)||(t==='v'&&s.seal));}
function walk(s,dx,dy){
 if(s.phase!=='field'||Math.abs(dx)+Math.abs(dy)!==1)return false;
 const x=s.x+dx,y=s.y+dy,t=at(x,y);
 if(t==='#'){s.message='벽입니다.';return false;}
 if(closed(s,t)){s.message=MARKS[t]+': 막힌 길입니다.';return false;}
 s.x=x;s.y=y;
 if(FOES[t]&&!cleared(s,t))startBattle(s,t);
 else if(t==='t'&&s.core){s.complete=true;returnNight(s,'본관 1층 공략 성공. 2층 계단 도달!');}
 else if(t!=='s'&&t!=='.')s.message=MARKS[t]+' 근처입니다. 조사: E';
 return true;
}
function interact(s,x,y){
 if(s.phase!=='field'||Math.abs(x-s.x)+Math.abs(y-s.y)>1)return false;
 const t=at(x,y);
 if(t==='r'&&!s.power){s.power=true;s.message='배전판 작동: 동측 복도 문 개방 (35분).';tick(s,35);return true;}
 if(t==='j'&&!s.relay){s.relay=true;s.message='제어 단말 연결: 동관 방화문과 선택 격리실 개방 (20분).';tick(s,20);return true;}
 if(t==='v'&&!s.seal){s.seal=true;s.message='격리 장치 해제: 심층 차단문 개방 (20분).';tick(s,20);return true;}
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
 else if(t==='d'&&!s.power)s.message='서쪽 배전판을 작동시키면 문이 열립니다.';
 else if((t==='g'||t==='q')&&!s.relay)s.message='과학실 제어 단말을 연결하면 문이 열립니다.';
 else if(t==='h'&&!s.seal)s.message='동관 격리 장치를 해제해야 합니다.';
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
 const foe=FOES[kind], party=ALLIES.map((a,i)=>({id:i,name:a.name,hp:s.health[i],max:maxHP(s,i),atk:a.atk+(i===0?s.fitness+s.spent+s.connections.filter(v=>v>0).length+2*(lvl(s)-1):Math.floor(s.allyXp[i-1]/24)*2),spd:a.spd,skill:a.skill,gauge:10000,guard:null})).filter(a=>a.id===0||s.party[a.id-1]);
 s.phase='battle';
 s.battle={kind,party,foe:{id:ENEMY,name:foe.name,hp:foe.hp,max:foe.hp,atk:foe.atk,spd:foe.spd,gauge:10000},parts:foe.parts.map(p=>({...p,max:p.hp})),weak:foe.weak,av:0,current:null,extra:false,head:true,log:[]};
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
   if(b.current!==ENEMY){step.current.guard=null;return;}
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
 const b=s.battle;if(s.phase!=='battle'||!b||b.current===ENEMY)return false;
 const a=b.party.find(p=>p.id===b.current);if(!a||a.hp<=0)return false;
 if(kind==='머리'||kind==='몸통 방어'){
   a.guard=kind==='머리'?'머리':'몸통';feed(b,a.name+' '+a.guard+' 방어');
 } else if(kind==='치유'){
   if(a.skill!=='치유'&&!(a.id===0&&s.connections[2]>=5))return false;
   a.hp=Math.min(a.max,a.hp+24);feed(b,a.name+' 응급 치유');
 } else {
   if(!['공격','불','번개','강타','합동'].includes(kind))return false;
   if(kind==='불'&&a.skill!=='불'||kind==='번개'&&!(a.skill==='번개'||a.id===0&&s.connections[0]>=5)||kind==='강타'&&!(a.skill==='강타'||a.id===0&&s.connections[1]>=5)||kind==='합동'&&!(a.id===0&&s.party.some((p,j)=>p&&s.bonds[j]>=3)))return false;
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
 if(regularMarks[b.kind])s[regularMarks[b.kind]]=true;
 if(b.kind==='e'){s.elite=true;s.shards+=5;}
 if(b.kind==='b')s.boss=true;
 s.message=foe.name+' 처치: XP '+foe.xp+(b.kind==='e'?', 연결도 재화 +5':b.kind==='b'?', 핵이 출현했습니다.':'');
 tick(s,foe.cost);
}
function stat(s){if(s.phase==='day'&&s.points>0){s.points--;s.spent++;s.message='공격 +1';return true;}return false;}
function restore(data){
 if(!data||![1,2,3].includes(data.version)||!['day','field','night','ended'].includes(data.phase)||data.battle||!Number.isInteger(data.day)||data.day<0||data.day>DAY_LIMIT)return null;
 const blank=fresh(), old=data.version===1;
 const rosterKeys=['bonds','party','health','recruited','missions','allyXp'];
 if(old) {
   if(!rosterKeys.every(k=>Array.isArray(data[k])&&data[k].length===(k==='health'?4:3)))return null;
 } else if(![...rosterKeys,'metToday'].every(k=>Array.isArray(data[k])&&data[k].length===(k==='health'?COUNT+1:COUNT)))return null;
 if(!['connections','contracts'].every(k=>Array.isArray(data[k])&&data[k].length===3))return null;
 const result={...blank,...data,version:3,battle:null};
 if(data.version===3){
   if(!Array.isArray(data.greetedToday)||data.greetedToday.length!==COUNT||!Number.isInteger(data.schoolX)||!Number.isInteger(data.schoolY)||schoolAt(data.schoolX,data.schoolY)==='#')return null;
 }else{result.greetedToday=blank.greetedToday;[result.schoolX,result.schoolY]=SCHOOL_START;}
 if(old){
   for(const k of rosterKeys)result[k]=blank[k].map((value,i)=>data[k][i]??value);
   // The old floor's coordinates no longer correspond to the redesigned school.
   result.x=1;result.y=6;
   if(result.boss||result.core){result.relay=true;result.seal=true;}
 }
 return result;
}
root.JRPG={START,END,MAP,MARKS,ALLIES,GODS,FOES,COUNT,MAX_ACTIVE,SCHOOL_MAP,SCHOOL_ROOMS,schoolAt,schoolIndex,schoolLocation,localContact,walkSchool,visitSchool,greet,fresh,lvl,date,weekend,weekday,present,nextVisit,partyCount,timestamp,maxHP,activity,invest,dispatch,toggleParty,enter,returnNight,tick,next,at,area,closed,cleared,walk,interact,gaugeAdvance,startBattle,attack,stat,restore};
if(typeof module!=='undefined')module.exports=root.JRPG;
})(typeof globalThis!=='undefined'?globalThis:this);
