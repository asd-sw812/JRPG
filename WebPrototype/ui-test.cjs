'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.className='';this.disabled=false;this.style={setProperty(){}};this.classList={add:(...names)=>{this.className=[this.className,...names].join(' ');}};}
 append(e){this.children.push(e);}
 setAttribute(k,v){this.attrs[k]=v;}
 replaceChildren(){this.children=[];}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tagName===tag?[x]:[]),...x.querySelectorAll(tag)]);}
 focus(){}
}
const fixed=Object.fromEntries(['view','status','message','save','load','reset'].map(k=>[k,new Node('div')]));
const listeners={}, store=new Map();
const sandbox={
 document:{getElementById:k=>fixed[k],createElement:k=>new Node(k),createElementNS:(_,k)=>new Node(k),addEventListener:(k,v)=>listeners[k]=v},
 localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
 confirm:()=>true
};
vm.createContext(sandbox);
if(process.argv[2]){
 const html=fs.readFileSync(process.argv[2],'utf8');
 assert(!/<script src=/.test(html));
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.equal(scripts.length,2);assert.match(html,/<style>/);
 for(const [,src] of scripts)vm.runInContext(src,sandbox);
} else for(const file of ['game.js','ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),sandbox,{filename:file});
const G=require('./game.js');
function find(key){const t=fixed.view.querySelectorAll('button').find(x=>x.dataset.control===key);assert(t,'missing button '+key);return t;}
function click(key){const t=find(key);assert(!t.disabled,'disabled button '+key);t.onclick();}
function get(){return JSON.parse(vm.runInContext('JSON.stringify(s)',sandbox));}
function key(k){let blocked=false;listeners.keydown({key:k,preventDefault(){blocked=true;}});assert(blocked);}
function travel(mark,near=false){
 const s=get(), y=G.MAP.findIndex(row=>row.includes(mark)), x=G.MAP[y].indexOf(mark);
 const q=[[s.x,s.y,[]]], seen=new Set(), dirs=[[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']];
 while(q.length){
   const [X,Y,steps]=q.shift(), k=X+','+Y;
   if(seen.has(k))continue;seen.add(k);
   if(Math.abs(X-x)+Math.abs(Y-y)<=(near?1:0)){for(const step of steps)click(step);return [x,y];}
   for(const [dx,dy,d] of dirs){
     const X1=X+dx,Y1=Y+dy,t=G.at(X1,Y1);
     if(t!=='#'&&!G.closed(s,t)&&(!G.FOES[t]||G.cleared(s,t)||t===mark))q.push([X1,Y1,[...steps,d]]);
   }
 }
 assert.fail('not reachable '+mark);
}
function interact(mark){const [x,y]=travel(mark,true);click('cell'+x+'_'+y);}
const labels=()=>fixed.view.querySelectorAll('button').filter(x=>x.dataset.control).map(x=>x.dataset.control);
function library(){
 click('destination0');click('travel-selected');
 assert.equal(G.localContact(get()),0);
}
function advanceDay(){click('enter');click('exit');click('next');}
assert.match(fixed.status.textContent,/\(일\).*4 AP/);
assert(!labels().includes('bond-confirm'));
click('guide');assert(!labels().some(x=>/^bond/.test(x)));
click('guide');
key('e');assert.equal(get().ap,4);assert(!get().greetedToday[0]);
for(let i=0;i<9;i++){click('destination'+i);click('travel-selected');assert.equal(G.schoolLocation(get()),G.SCHOOL_ROOMS[i].name);assert.equal(get().ap,4);}
click('destination-home');
library();
click('greet');assert(get().greetedToday[0]);assert.equal(get().ap,4);
click('bond-propose');click('bond-cancel');assert.equal(get().ap,4);
key('e');assert(labels().includes('bond-confirm'));
click('destination8');click('travel-selected');assert(!labels().includes('bond-confirm'));assert.equal(get().ap,4);
library();click('bond-propose');click('bond-confirm');assert.equal(get().ap,3);assert.equal(get().bonds[0],1);
assert(!labels().includes('bond-confirm'));
advanceDay();assert.match(fixed.status.textContent,/\(월\).*4 AP/);
library();key('e');key('e');click('bond-confirm');assert(get().party[0]);
fixed.save.onclick();click('enter');click('right');key('d');assert.equal(get().x,3);
travel('i',true);key('e');assert(get().ice);assert.equal(get().minutes,970);
interact('j');assert(get().relay);interact('v');assert(get().seal);
travel('b');assert.equal(get().phase,'battle');assert(fixed.save.disabled);
let last=0;
while(get().phase==='battle'&&last++<20)click('attack불');
assert(get().boss);
interact('c');assert(get().core);
travel('t');assert(get().complete);
fixed.load.onclick();assert.equal(get().phase,'day');assert.equal(get().ap,3);assert.equal(G.schoolLocation(get()),'도서관');
console.log('PASS '+(process.argv[2]?'standalone HTML / ':'')+'mock DOM: full-map destination selection → travel confirm → free greeting → cancel/confirm local bond → save → touch and keyboard → two gates → battle → stairs → reload');
