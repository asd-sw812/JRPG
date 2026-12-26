'use strict';
const G=JRPG;
let s=G.fresh(), target=0, proposed=-1, guideOpen=false;
const $=id=>document.getElementById(id), view=$('view');
const el=(type,text,cls)=>{const e=document.createElement(type);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const add=(parent,type,text,cls)=>{const e=el(type,text,cls);parent.append(e);return e;};
function button(parent,title,fn,disabled=false,cls='',key=''){
 const b=add(parent,'button',title,cls);
 b.type='button';b.disabled=disabled;
 if(key)b.dataset.control=key;
 b.onclick=()=>{let old=s.battle;fn();if(s.battle!==old)target=0;render(key);};
 return b;
}
function panel(parent,title){
 const r=add(parent,'section',undefined,'panel');add(r,'h2',title);return r;
}
function moveSchool(dx,dy){proposed=-1;return G.walkSchool(s,dx,dy);}
function actSchool(){
 const i=G.localContact(s);
 if(i<0){
   const room=G.schoolIndex(s.schoolX,s.schoolY);
   s.message=room<0?'오늘의 동료가 있는 교실로 직접 이동해 보세요.':'오늘은 이 장소에 동료가 없습니다. 다음 방문: '+G.nextVisit(s,room);
   return;
 }
 if(!s.greetedToday[i]||s.metToday[i]||s.ap<1){G.greet(s,i);return;}
 proposed=i;s.message='교류를 확정하면 1 AP를 쓰고 인연을 올립니다.';
}
function schoolMap(){
 const block=panel(view,'평상시 학교 · '+G.schoolLocation(s));
 add(block,'p','초록 칸에 오늘 만날 수 있는 동료가 있습니다. 방에 들어가 인사를 나눈 뒤 원할 때만 교류하세요.','goal');
 const map=add(block,'div',undefined,'map school-map');
 map.setAttribute('aria-label','평상시 학교 안내도');
 const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 for(const [y,row] of G.SCHOOL_MAP.entries())for(const [x,t] of [...row].entries()){
   if(t==='#'){add(map,'span',undefined,'wall');continue;}
   const i=G.schoolIndex(x,y), you=s.schoolX===x&&s.schoolY===y, present=i>=0&&G.present(s,i), near=Math.abs(s.schoolX-x)+Math.abs(s.schoolY-y)<=1;
   const text=you?'나':i<0?'·':(present&&!s.metToday[i]?'● ':'')+G.SCHOOL_ROOMS[i].short;
   const tile=button(map,text,()=>you?actSchool():moveSchool(x-s.schoolX,y-s.schoolY),!near,you?'player':present?'school-open':i>=0?'school-room':'','school'+x+'_'+y);
   tile.setAttribute('aria-label',(you?'현재 위치, ':'')+(i<0?'복도':G.SCHOOL_ROOMS[i].name+(present?' · '+G.ALLIES[i+1].name+' 있음':' · 부재'))+' '+x+', '+y);
 }
 // Keep the player's part of the corridor in view on narrow screens.
 if(map.clientWidth>0&&map.scrollWidth>map.clientWidth)
   map.scrollLeft=Math.max(0,(s.schoolX+.5)*map.scrollWidth/G.SCHOOL_MAP[0].length-map.clientWidth/2);
 const tools=add(block,'div',undefined,'field-tools'), pad=add(tools,'div',undefined,'pad');
 const direction=(symbol,key)=>button(pad,symbol,()=>moveSchool(...dirs[key]),false,'','school-'+key);
 add(pad,'span');direction('↑','up');add(pad,'span');direction('←','left');
 button(pad,'대화',actSchool,false,'','school-talk');direction('→','right');
 add(pad,'span');direction('↓','down');add(pad,'span');
 add(tools,'p','WASD/방향키, E 대화 · 화면 화살표 또는 인접 칸을 눌러 이동','sub');
 const i=G.localContact(s);
 if(i>=0){
   const chat=add(block,'div',undefined,'local-chat');
   add(chat,'strong',G.ALLIES[i+1].name+' · 인연 '+s.bonds[i]);
   const row=add(chat,'div',undefined,'buttons');
   if(!s.greetedToday[i])button(row,'인사하기 (0 AP)',actSchool,false,'','greet');
   else{
     add(chat,'p','“'+G.SCHOOL_ROOMS[i].greeting+'”','sub');
     if(proposed===i){
       button(row,'교류 확정 (1 AP)',()=>{G.activity(s,'bond',i);proposed=-1;},s.ap<1||s.metToday[i],'lead','bond-confirm');
       button(row,'취소',()=>{proposed=-1;s.message='AP를 쓰지 않았습니다.';},false,'','bond-cancel');
     }else if(s.metToday[i])add(row,'span','오늘 교류 완료','sub');
     else button(row,'교류 제안 (1 AP)',actSchool,s.ap<1,'','bond-propose');
   }
 }
 const row=add(block,'div',undefined,'buttons');
 button(row,'16:00 침식 진입',()=>{proposed=-1;G.enter(s);},false,'lead','enter');
 button(row,guideOpen?'장소·요일 안내 닫기':'장소·요일 안내',()=>{guideOpen=!guideOpen;},false,'','guide');
 if(guideOpen){
   const grid=add(block,'div',undefined,'roster');
   for(const [i,room] of G.SCHOOL_ROOMS.entries()){
     const a=G.ALLIES[i+1], card=add(grid,'div',undefined,'card ally'), today=G.present(s,i);
     add(card,'strong',a.name+' · '+room.name);
     add(card,'p',a.days.map(d=>['일','월','화','수','목','금','토'][d]).join('·')+' · '+a.role,'sub');
     add(card,'p',today?(s.metToday[i]?'오늘 교류 완료':'오늘 있음'):'부재 · 다음 '+G.nextVisit(s,i),today?'ready':'sub');
   }
 }
}
function day(){
 schoolMap();
 const d=panel(view,'일상 활동');
 add(d,'p',G.weekend(s)?'주말에는 수업이 없어요.':'수업은 자동 진행되며 AP를 사용하지 않습니다.','sub');
 const bar=add(d,'div',undefined,'buttons');
 button(bar,'공부 (1 AP)',()=>G.activity(s,'study'),s.ap<1,'','study');
 button(bar,'훈련 (1 AP)',()=>G.activity(s,'training'),s.ap<1,'','training');
 if(G.weekend(s))button(bar,'아르바이트 (2 AP)',()=>G.activity(s,'parttime'),s.ap<2,'','work');
 button(bar,'스탯 포인트로 공격 +1',()=>G.stat(s),s.points===0,'','stat');
 add(d,'p','학업 '+s.study+' · 체력 '+s.fitness+' · '+s.money.toLocaleString('ko-KR')+'원 · 미사용 스탯 포인트 '+s.points);
 const allies=panel(view,'파티 편성 · '+(G.partyCount(s)+1)+'/4');
 add(allies,'p','주인공은 고정 편성. 인연 2에 영입, 인연 3에 합동기 해금.','sub');
 if(!s.recruited.some(Boolean))add(allies,'p','아직 영입한 동료가 없습니다. 학교에서 같은 동료와 다른 날에 두 번 교류해 보세요.','sub');
 s.recruited.forEach((recruited,i)=>{
   if(!recruited)return;
   const card=add(allies,'div',undefined,'card'), a=G.ALLIES[i+1], status=s.missions[i]?'의뢰 중':s.party[i]?'전투 편성':'대기';
   add(card,'strong',a.name+' · 인연 '+s.bonds[i]+' · '+status+' · XP '+s.allyXp[i]);
   const controls=add(card,'div',undefined,'buttons');
   button(controls,s.party[i]?'편성 해제':'편성',()=>G.toggleParty(s,i),s.missions[i]||!s.party[i]&&G.partyCount(s)>=G.MAX_ACTIVE,'','party'+i);
   if(!s.party[i])button(controls,'다음 날 완료 의뢰',()=>G.dispatch(s,i),s.missions[i],'','job'+i);
 });
 const gods=panel(view,'신격 계약 / 연결도');
 add(gods,'p','복수 계약 가능. 재화 '+s.shards+' · 연결도 1: 기초 보너스 / 연결도 5: 전투 능력.','sub');
 G.GODS.forEach((god,i)=>{
   const item=add(gods,'div',undefined,'card');
   add(item,'span',god.name+' · '+s.connections[i]+' / 5 · '+god.base+' · '+god.skill+(s.connections[i]>=5?' 해금':'')+' ','tag');
   button(item,s.contracts[i]?'1 투자':'계약',()=>G.invest(s,i),s.contracts[i]&&s.shards<1,'','god'+i);
 });
}
const mapSymbol={f:'보물',e:'정예',i:'얼음',b:'보스',c:'핵',r:'전원',d:'문',n:'적',m:'적',o:'적',t:'계단',s:'입구',j:'단말',q:'문',g:'문',v:'장치',h:'문','.':'·'};
function visible(t){
 if(t==='c'&&!s.boss||t==='e'&&!s.relay||t==='b'&&!s.seal)return '.';
 return t;
}
function cell(x,y){
 const d=Math.abs(s.x-x)+Math.abs(s.y-y);
 const t=G.at(x,y), canWalk=!G.closed(s,t);
 if(d>1)return;
 if('rfjvc'.includes(t)||(d===1&&!canWalk))G.interact(s,x,y);
 else if(d===1&&canWalk)G.walk(s,x-s.x,y-s.y);
}
function actNearby(){
 const rank=s.party[0]?['c','i','v','j','r','f','d','g','q','h','t']:['c','v','j','r','i','f','d','g','q','h','t'];
 const options=[[s.x,s.y],[s.x-1,s.y],[s.x+1,s.y],[s.x,s.y-1],[s.x,s.y+1]]
  .map(([x,y])=>({x,y,t:G.at(x,y)})).filter(p=>rank.includes(p.t)&&!G.cleared(s,p.t)&&(!'idgqht'.includes(p.t)||G.closed(s,p.t)))
  .sort((a,b)=>rank.indexOf(a.t)-rank.indexOf(b.t));
 if(options.length)G.interact(s,options[0].x,options[0].y);
 else s.message='근처에 조사할 물건이 없습니다.';
}
function field(){
 const p=panel(view,'침식 · 본관 1층 / '+G.area(s.x,s.y));
 const step=s.core?'남쪽의 2층 계단으로 이동하세요.':s.boss?'보스 뒤편의 핵을 조사하세요.':s.seal?'심층 구역에서 층 보스를 찾으세요.':s.relay?'동관으로 이동해 격리 장치를 조사하세요. 과학관 북쪽의 엘리트는 선택 목표입니다.':s.power||s.ice?'중앙 과학실의 제어 단말을 조사하세요.':'서쪽 배전판이나 화염 동료의 해빙으로 중앙에 진입하세요.';
 add(p,'p',step,'goal');
 add(p,'p','WASD / 방향키 이동 · E 조사 · 터치: 화살표 또는 인접 칸 · 정지 중 시간 소모 없음','sub');
 const toolbar=add(p,'div',undefined,'field-tools');
 const pad=add(toolbar,'div',undefined,'pad');
 add(pad,'span');button(pad,'↑',()=>G.walk(s,0,-1),false,'','up');add(pad,'span');
 button(pad,'←',()=>G.walk(s,-1,0),false,'','left');button(pad,'조사',actNearby,false,'','interact');button(pad,'→',()=>G.walk(s,1,0),false,'','right');
 add(pad,'span');button(pad,'↓',()=>G.walk(s,0,1),false,'','down');
 add(toolbar,'p','서쪽 복도 → 중앙 과학실 → 동관 → 심층 구역. 지도는 플레이어를 따라 이동합니다.','sub');
 const m=add(p,'div',undefined,'map');
 const span=13, start=Math.min(Math.max(s.x-6,0),G.MAP[0].length-span);
 for(const [y,row] of G.MAP.entries())for(let x=start;x<start+span;x++){
   const t=row[x];
   if(t==='#'){add(m,'span',undefined,'wall');continue;}
   const you=x===s.x&&y===s.y, g=visible(t);
   const done=G.cleared(s,t), cls=you?'player':G.closed(s,t)?'locked':g!=='.'&&!done?'special':'';
   const b=button(m,you?'나':done?'✓':mapSymbol[g],()=>cell(x,y),Math.abs(s.x-x)+Math.abs(s.y-y)>1,cls,'cell'+x+'_'+y);
   b.setAttribute('aria-label',(you?'현재 위치, ':'')+(G.MARKS[g]||'빈 칸')+' '+x+', '+y);
 }
 button(view,'오늘 탐험 종료',()=>G.returnNight(s,'거점으로 복귀했습니다. 탐험 기록은 유지됩니다.'),false,'','exit');
}
function battle(){
 const b=s.battle, a=b.party.find(x=>x.id===b.current), p=panel(view,b.foe.name+' 전투');
 add(p,'p','AV '+b.av.toFixed(1)+' · 약점 '+b.weak+' · 다음 공격 전조: '+(b.head?'머리':'몸통'),'danger');
 const row=add(p,'div',undefined,'row'), party=add(row,'div'), enemy=add(row,'div');
 add(party,'strong','파티');
 b.party.forEach(m=>add(party,'p',(m.id===b.current?'▶ ':'')+m.name+' HP '+m.hp+'/'+m.max+' · 속도 '+m.spd));
 add(enemy,'strong','적 부위 · 공격 대상');
 const sel=add(enemy,'select');sel.setAttribute('aria-label','공격할 부위');
 b.parts.forEach((m,i)=>{const o=add(sel,'option',m.name+' HP '+m.hp+'/'+m.max);o.value=i;o.disabled=!m.hp;});
 if(!b.parts[target]?.hp)target=0;
 sel.value=target;sel.onchange=()=>{target=Number(sel.value);};
 add(p,'h2',(a?.name||'적')+(b.extra?' · 추가 행동':' · 행동'));
 const bar=add(p,'div',undefined,'buttons');
 for(const [label,key,show] of [['공격','공격',true],['화염','불',a?.skill==='불'],['전격','번개',a&&(a.skill==='번개'||a.id===0&&s.connections[0]>=5)],['강타','강타',a&&(a.skill==='강타'||a.id===0&&s.connections[1]>=5)],['회복','치유',a&&(a.skill==='치유'||a.id===0&&s.connections[2]>=5)],['합동기','합동',a?.id===0&&s.party.some((v,i)=>v&&s.bonds[i]>=3)],['머리 방어','머리',true],['몸통 방어','몸통 방어',true]]){
   if(show)button(bar,label,()=>G.attack(s,key,target),!a,'','attack'+key);
 }
 const log=add(p,'ul',undefined,'log');b.log.slice(-6).reverse().forEach(x=>add(log,'li',x));
}
function night(){
 const p=panel(view,s.complete?'프로토타입 클리어':s.phase==='ended'?'기한 종료':'야간');
 add(p,'p',s.complete?'본관 1층 보스와 핵을 해결했습니다. 2층 이후는 구현 범위 밖입니다.':s.phase==='ended'?'1년 이내에 본관 시범층을 해결하지 못했습니다.':'다음 날 AP와 HP가 회복됩니다. 문, 지름길, 보스와 핵 공략 기록은 유지됩니다.');
 if(s.phase==='night'&&!s.complete)button(p,'다음 날',()=>G.next(s),false,'lead','next');
}
function render(focus){
 const day=G.date(s);
 $('status').textContent=(day.getUTCMonth()+1)+'월 '+day.getUTCDate()+'일 ('+G.weekday(s)+') · '+(s.day+1)+'일차 · '+(s.phase==='day'?'일상 · '+s.ap+' AP':s.phase==='night'?'야간':s.phase==='ended'?'종료':G.timestamp(s))+' · Lv. '+G.lvl(s)+' · XP '+s.xp;
 $('message').textContent=s.message;
 $('save').disabled=$('load').disabled=s.phase==='battle';
 view.replaceChildren();
 if(s.phase==='day')dayView();
 else if(s.phase==='field')field();
 else if(s.phase==='battle')battle();
 else night();
 if(focus){const e=[...view.querySelectorAll('button')].find(x=>x.dataset.control===focus&&!x.disabled);if(e)e.focus({preventScroll:true});}
}
const dayView=day;
const STORE='school-jrpg-test-v1';
$('save').onclick=()=>{
 if(s.phase==='battle')return;
 try{localStorage.setItem(STORE,JSON.stringify(s));s.message='저장했습니다.';}catch(e){s.message='브라우저가 저장을 허용하지 않습니다.';}render();
};
$('load').onclick=()=>{
 if(s.phase==='battle')return;
 try{const raw=JSON.parse(localStorage.getItem(STORE)), next=G.restore(raw);if(next){s=next;proposed=-1;s.message=raw.version===1&&s.phase==='field'?'이전 저장을 불러와 넓어진 지도의 입구로 이동했습니다.':'저장을 불러왔습니다.';}else s.message='불러올 수 있는 저장이 없습니다.';}catch(e){s.message='저장 데이터를 불러오지 못했습니다.';}render();
};
$('reset').onclick=()=>{if(confirm('현재 플레이를 처음부터 시작할까요? 마지막으로 저장한 데이터는 남습니다.')){s=G.fresh();target=0;proposed=-1;guideOpen=false;render();}};
document.addEventListener('keydown',e=>{
 if(!['day','field'].includes(s.phase)||e.ctrlKey||e.altKey||e.metaKey)return;
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[e.key]||null;
 if(dir){e.preventDefault();if(s.phase==='day')moveSchool(...dir);else G.walk(s,...dir);render();}
 else if(e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat){if(s.phase==='day')actSchool();else actNearby();}render();}
});
render();
