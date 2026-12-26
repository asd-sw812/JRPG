'use strict';
const G=JRPG;
let s=G.fresh(), target=0, proposed=-1, guideOpen=false, selectedRoom=0;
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
function travelSchool(i){proposed=-1;return G.visitSchool(s,i);}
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
 const block=panel(view,'학교 전체 지도 / SCHOOL MAP');
 block.classList.add('campus-panel');
 const heading=add(block,'div',undefined,'campus-heading');
 add(heading,'strong','CHOOSE YOUR DESTINATION');
 add(heading,'span','장소 선택 → 이동 · 이동 자체는 AP 0');
 const layout=add(block,'div',undefined,'campus-layout');
 const wrap=add(layout,'div',undefined,'school-overview');
 const map=add(wrap,'div',undefined,'campus-map');
 map.setAttribute('aria-label','학교 캠퍼스의 장소별 핀 지도');
 add(map,'span','CAMPUS / MAP','campus-map-title');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 1000 580');
 svg.setAttribute('preserveAspectRatio','none');
 svg.setAttribute('class','campus-plan');
 svg.setAttribute('aria-hidden','true');
 const shape=(type,attrs)=>{
   const node=document.createElementNS('http://www.w3.org/2000/svg',type);
   Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,String(v)));
   svg.append(node);return node;
 };
 shape('rect',{width:1000,height:580,fill:'#e5d6c1'});
 // Original schematic school plan: buildings, courts and winding connections.
 const rooms=[
   '70,55 290,45 298,163 64,176',
   '370,35 630,46 620,156 365,151',
   '715,48 939,56 952,187 706,175',
   '66,240 288,228 295,373 70,381',
   '369,227 637,223 644,385 366,385',
   '706,242 946,239 943,377 701,381',
   '68,442 288,430 295,555 62,559',
   '368,437 637,428 631,557 364,558',
   '706,446 944,441 950,558 701,555'
 ];
 rooms.forEach((points,i)=>{
   shape('polygon',{points,fill:i%3===0?'#b8a998':i%3===1?'#c7b9a8':'#b6a899',stroke:'#81766d','stroke-width':4});
 });
 for(let x=85;x<940;x+=32){
   for(let y=60;y<550;y+=29){
     if((x>295&&x<363)||(x>645&&x<704)||(y>184&&y<227)||(y>392&&y<431))continue;
     shape('rect',{x,y,width:15,height:9,fill:'#e0d5c5',opacity:.76});
   }
 }
 ['M 20 201 L 980 201','M 18 406 L 980 406','M 331 0 L 330 580','M 666 0 L 668 580',
  'M 10 22 L 980 570','M 15 565 L 982 25'].forEach((d,i)=>{
   shape('path',{d,fill:'none',stroke:i>3?'#c5b39d':'#f7eee1','stroke-width':i>3?12:24,opacity:i>3?.65:1});
   shape('path',{d,fill:'none',stroke:'#80786e','stroke-width':i>3?1:2,'stroke-dasharray':i>3?'10 18':'2 13',opacity:.65});
 });
 for(let i=0;i<12;i++)shape('circle',{cx:35+i*84,cy:i%2?401:199,r:3,fill:'#695e56',opacity:.5});
 map.append(svg);
 add(map,'span','SCHOOL','campus-watermark');
 const positions=[[18,20],[82,19],[17,50],[50,17],[50,45],[82,50],[82,80],[19,80],[50,79]];
 for(let i=0;i<G.SCHOOL_ROOMS.length;i++){
   const room=G.SCHOOL_ROOMS[i], present=G.present(s,i), here=G.schoolIndex(s.schoolX,s.schoolY)===i;
   const selected=selectedRoom===i, available=present&&!s.metToday[i];
   const pin=button(map,'',()=>{selectedRoom=i;proposed=-1;s.message=room.name+' · 장소를 선택했습니다. 오른쪽의 이동 버튼으로 이동하세요.';},false,
     'campus-pin'+(here?' here':'')+(selected?' selected':'')+(available?' available':''),'destination'+i);
   pin.style.setProperty('--px',positions[i][0]+'%');
   pin.style.setProperty('--py',positions[i][1]+'%');
   add(pin,'span',selected?'◆':here?'★':available?'!':'●','pin-symbol');
   const copy=add(pin,'span');
   add(copy,'span',room.name,'pin-label');
   add(copy,'span',here?'현재 위치':available?'NEW · 교류 가능':present?'오늘 교류 완료':'장소 선택','pin-status');
   pin.setAttribute('aria-label',room.name+', '+G.ALLIES[i+1].name+(here?', 현재 위치':'')+(available?', 오늘 교류 가능':'')+'. 장소 정보 보기');
   if(selected)pin.setAttribute('aria-pressed','true');
   if(here)pin.setAttribute('aria-current','location');
 }
 const side=add(layout,'aside',undefined,'campus-side');
 let i=selectedRoom;
 if(i<0||i>=G.SCHOOL_ROOMS.length){i=0;selectedRoom=0;}
 const chosen=G.SCHOOL_ROOMS[i], who=G.ALLIES[i+1];
 const here=G.schoolIndex(s.schoolX,s.schoolY)===i, present=G.present(s,i);
 add(side,'span','DESTINATION '+String(i+1).padStart(2,'0'),'campus-kicker');
 add(side,'h3',chosen.name);
 add(side,'div',who.name+' / '+who.role,'side-person');
 add(side,'p',present?(s.metToday[i]?'오늘은 이미 교류했습니다.':'오늘 이 장소에서 만날 수 있습니다.'):'오늘 부재 · 다음 방문: '+G.nextVisit(s,i),'side-status');
 add(side,'span',here?'● 현재 머무는 장소':'인연 '+s.bonds[i]+' · '+(present?'동료 등장':'방문 가능'),'side-current');
 const actions=add(side,'div',undefined,'side-actions');
 button(actions,here?'현재 위치 / HERE':'이 장소로 이동 (0 AP)',()=>{proposed=-1;travelSchool(i);},here,'lead','travel-selected');
 button(actions,'중앙 출입구로 이동',()=>{proposed=-1;travelSchool(-1);},false,'','destination-home');
 const legend=add(block,'div',undefined,'campus-legend');
 for(const [text,cls] of [['선택 / 현재 위치','legend-current'],['오늘 교류 가능','legend-ready'],['일반 장소','legend-idle']]){
   const mark=add(legend,'span');add(mark,'i',undefined,cls);add(mark,'span',text);
 }
 add(block,'p','지도 핀을 선택하고 오른쪽에서 이동하세요. 장소 이동은 AP를 소모하지 않으며, 교류는 해당 장소에 도착해야 가능합니다.','campus-help');
 const contact=G.localContact(s);
 if(contact>=0){
   const chat=add(block,'div',undefined,'local-chat');
   add(chat,'strong',G.ALLIES[contact+1].name+' · 인연 '+s.bonds[contact]);
   const row=add(chat,'div',undefined,'buttons');
   if(!s.greetedToday[contact])button(row,'인사하기 (0 AP)',actSchool,false,'','greet');
   else{
     add(chat,'p','“'+G.SCHOOL_ROOMS[contact].greeting+'”','sub');
     if(proposed===contact){
       button(row,'교류 확정 (1 AP)',()=>{G.activity(s,'bond',contact);proposed=-1;},s.ap<1||s.metToday[contact],'lead','bond-confirm');
       button(row,'취소',()=>{proposed=-1;s.message='AP를 쓰지 않았습니다.';},false,'','bond-cancel');
     }else if(s.metToday[contact])add(row,'span','오늘 교류 완료','sub');
     else button(row,'교류 제안 (1 AP)',actSchool,s.ap<1,'','bond-propose');
   }
 }
 const row=add(block,'div',undefined,'buttons');
 button(row,'16:00 / 침식 탐험 시작',()=>{proposed=-1;G.enter(s);},false,'lead','enter');
 button(row,guideOpen?'동료 일정 접기':'동료 출현 일정 보기',()=>{guideOpen=!guideOpen;},false,'','guide');
 if(guideOpen){
   const grid=add(block,'div',undefined,'roster');
   for(const [j,room] of G.SCHOOL_ROOMS.entries()){
     const a=G.ALLIES[j+1],card=add(grid,'div',undefined,'card ally'),today=G.present(s,j);
     add(card,'strong',a.name+' · '+room.name);
     add(card,'p',a.days.map(d=>['일','월','화','수','목','금','토'][d]).join('·')+' · '+a.role,'sub');
     add(card,'p',today?(s.metToday[j]?'오늘 교류 완료':'오늘 있음'):'부재 · 다음 '+G.nextVisit(s,j),today?'ready':'sub');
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
$('reset').onclick=()=>{if(confirm('현재 플레이를 처음부터 시작할까요? 마지막으로 저장한 데이터는 남습니다.')){s=G.fresh();target=0;proposed=-1;guideOpen=false;selectedRoom=0;render();}};
document.addEventListener('keydown',e=>{
 if(!['day','field'].includes(s.phase)||e.ctrlKey||e.altKey||e.metaKey)return;
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[e.key]||null;
 if(dir&&s.phase==='field'){e.preventDefault();G.walk(s,...dir);render();}
 else if(e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat){if(s.phase==='day')actSchool();else actNearby();}render();}
});
render();
