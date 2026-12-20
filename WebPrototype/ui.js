'use strict';
const G=JRPG;
let s=G.fresh(), target=0;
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
function day(){
 const d=panel(view,'일상 활동');
 add(d,'p',G.weekend(s)?'주말에는 수업이 없어요.':'수업은 자동 진행되며 AP를 사용하지 않습니다.','sub');
 const bar=add(d,'div',undefined,'buttons');
 button(bar,'공부 (1 AP)',()=>G.activity(s,'study'),s.ap<1,'','study');
 button(bar,'훈련 (1 AP)',()=>G.activity(s,'training'),s.ap<1,'','training');
 if(G.weekend(s))button(bar,'아르바이트 (2 AP)',()=>G.activity(s,'parttime'),s.ap<2,'','work');
 button(bar,'스탯 포인트로 공격 +1',()=>G.stat(s),s.points===0,'','stat');
 add(d,'p','학업 '+s.study+' · 체력 '+s.fitness+' · '+s.money.toLocaleString('ko-KR')+'원 · 미사용 스탯 포인트 '+s.points);
 const allies=panel(view,'동료 / 인연');
 add(allies,'p','인연 2: 영입. 인연 3: 주인공과 합동기. 대기 중인 동료도 경험치를 얻습니다.','sub');
 s.bonds.forEach((bond,i)=>{
   const item=add(allies,'div',undefined,'card'), a=G.ALLIES[i+1], status=s.missions[i]?'의뢰 중':s.party[i]?'전투 편성':s.recruited[i]?'대기':'미영입';
   add(item,'strong',a.name+' · 인연 '+bond+' · '+status+(s.recruited[i]?' · XP '+s.allyXp[i]:''));
   const controls=add(item,'div',undefined,'buttons');
   button(controls,'교류 (1 AP)',()=>G.activity(s,'bond',i),s.ap<1,'','bond'+i);
   if(s.recruited[i]){
     button(controls,s.party[i]?'편성 해제':'편성',()=>G.toggleParty(s,i),s.missions[i],'','party'+i);
     if(!s.party[i])button(controls,'다음 날 완료 의뢰',()=>G.dispatch(s,i),s.missions[i],'','job'+i);
   }
 });
 const gods=panel(view,'신격 계약 / 연결도');
 add(gods,'p','복수 계약 가능. 재화 '+s.shards+' · 연결도 1: 기초 보너스 / 연결도 5: 전투 능력.','sub');
 G.GODS.forEach((god,i)=>{
   const item=add(gods,'div',undefined,'card');
   add(item,'span',god.name+' · '+s.connections[i]+' / 5 · '+god.base+' · '+god.skill+(s.connections[i]>=5?' 해금':'')+' ','tag');
   button(item,s.contracts[i]?'1 투자':'계약',()=>G.invest(s,i),s.contracts[i]&&s.shards<1,'','god'+i);
 });
 button(view,'16:00 침식 진입',()=>G.enter(s),false,'lead','enter');
}
const mapSymbol={f:'보물',e:'엘리트',i:'얼음',b:'보스',c:'핵',r:'전원',d:'문',n:'적',t:'계단',s:'입구','.':'·'};
function visible(t){
 if(t==='c'&&!s.boss)return '.';
 return t;
}
function cleared(t){
 return (t==='n'&&s.normal)||(t==='e'&&s.elite)||(t==='b'&&s.boss)||(t==='c'&&s.core)||(t==='f'&&s.treasure);
}
function closed(t){return (t==='i'&&!s.ice)||(t==='d'&&!s.power)||(t==='t'&&!s.core);}
function cell(x,y){
 const d=Math.abs(s.x-x)+Math.abs(s.y-y);
 const t=G.at(x,y), canWalk=!closed(t);
 if(d>1)return;
 if(t==='r'||t==='f'||t==='c'||(d===1&&!canWalk))G.interact(s,x,y);
 else if(d===1&&canWalk)G.walk(s,x-s.x,y-s.y);
}
function actNearby(){
 const rank=s.party[0]?['c','i','r','f','d','t']:['c','r','i','f','d','t'];
 const options=[[s.x,s.y],[s.x-1,s.y],[s.x+1,s.y],[s.x,s.y-1],[s.x,s.y+1]]
  .map(([x,y])=>({x,y,t:G.at(x,y)})).filter(p=>rank.includes(p.t)&&!cleared(p.t)&&!(p.t==='i'&&s.ice)&&!(p.t==='d'&&s.power))
  .sort((a,b)=>rank.indexOf(a.t)-rank.indexOf(b.t));
 if(options.length)G.interact(s,options[0].x,options[0].y);
 else s.message='근처에 조사할 물건이 없습니다.';
}
function field(){
 const p=panel(view,'침식 · 본관 1층');
 add(p,'p',s.core?'남쪽 계단으로 이동하세요.':s.boss?'보스 뒤편의 핵을 조사하세요.':'배전판을 조사해 남쪽 문을 열거나, 화염 동료로 얼음을 녹이세요. 오른쪽 보스 뒤에 핵이 있습니다.','goal');
 add(p,'p','WASD / 방향키 이동 · E 조사 · 터치: 화살표 또는 인접 칸 · 정지 중 시간 소모 없음','sub');
 const m=add(p,'div',undefined,'map');
 for(const [y,row] of G.MAP.entries())for(const [x,t] of [...row].entries()){
   if(t==='#'){add(m,'span',undefined,'wall');continue;}
   const you=x===s.x&&y===s.y, g=visible(t);
   const cls=you?'player':closed(t)?'locked':g!=='.'&&!cleared(t)?'special':'';
   const b=button(m,you?'나':cleared(t)?'✓':mapSymbol[g],()=>cell(x,y),Math.abs(s.x-x)+Math.abs(s.y-y)>1,cls,'cell'+x+'_'+y);
   b.setAttribute('aria-label',(you?'현재 위치, ':'')+(G.MARKS[g]||'빈 칸')+' '+x+', '+y);
 }
 const pad=add(p,'div',undefined,'pad');
 add(pad,'span');button(pad,'↑',()=>G.walk(s,0,-1),false,'','up');add(pad,'span');
 button(pad,'←',()=>G.walk(s,-1,0),false,'','left');button(pad,'조사',actNearby,false,'','interact');button(pad,'→',()=>G.walk(s,1,0),false,'','right');
 add(pad,'span');button(pad,'↓',()=>G.walk(s,0,1),false,'','down');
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
 for(const [label,key,show] of [['공격','공격',true],['화염','불',a&&[0,1].includes(a.id)],['전격','번개',a&&(a.id===3||(a.id===0&&s.connections[0]>=5))],['강타','강타',a?.id===0&&s.connections[1]>=5],['회복','치유',a?.id===0&&s.connections[2]>=5],['합동기','합동',a?.id===0&&s.party.some((v,i)=>v&&s.bonds[i]>=3)],['머리 방어','머리',true],['몸통 방어','몸통 방어',true]]){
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
 $('status').textContent=(day.getUTCMonth()+1)+'월 '+day.getUTCDate()+'일 · '+(s.day+1)+'일차 · '+(s.phase==='day'?'일상 · '+s.ap+' AP':s.phase==='night'?'야간':s.phase==='ended'?'종료':G.timestamp(s))+' · Lv. '+G.lvl(s)+' · XP '+s.xp;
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
 try{const next=G.restore(JSON.parse(localStorage.getItem(STORE)));if(next){s=next;s.message='저장을 불러왔습니다.';}else s.message='불러올 수 있는 저장이 없습니다.';}catch(e){s.message='저장 데이터를 불러오지 못했습니다.';}render();
};
$('reset').onclick=()=>{if(confirm('현재 플레이를 처음부터 시작할까요? 마지막으로 저장한 데이터는 남습니다.')){s=G.fresh();target=0;render();}};
document.addEventListener('keydown',e=>{
 if(s.phase!=='field'||e.ctrlKey||e.altKey||e.metaKey)return;
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[e.key]||null;
 if(dir){e.preventDefault();G.walk(s,...dir);render();}
 else if(e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)actNearby();render();}
});
render();
