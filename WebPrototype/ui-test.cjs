'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.className='';this.disabled=false;}
 append(e){this.children.push(e);}
 setAttribute(k,v){this.attrs[k]=v;}
 replaceChildren(){this.children=[];}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tagName===tag?[x]:[]),...x.querySelectorAll(tag)]);}
 focus(){}
}
const fixed=Object.fromEntries(['view','status','message','save','load','reset'].map(k=>[k,new Node('div')]));
const listeners={}, store=new Map();
const sandbox={
 document:{getElementById:k=>fixed[k],createElement:k=>new Node(k),addEventListener:(k,v)=>listeners[k]=v},
 localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
 confirm:()=>true
};
vm.createContext(sandbox);
for(const file of ['game.js','ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),sandbox,{filename:file});
function click(key){const t=fixed.view.querySelectorAll('button').find(x=>x.dataset.control===key);assert(t,'missing button '+key);assert(!t.disabled,'disabled button '+key);t.onclick();}
function state(){return vm.runInContext('JSON.stringify(s)',sandbox);}
function get(){return JSON.parse(state());}
function key(k){let blocked=false;listeners.keydown({key:k,preventDefault(){blocked=true;}});assert(blocked);}
assert.match(fixed.status.textContent,/4 AP/);
click('bond0');click('bond0');assert(get().party[0]);
fixed.save.onclick();click('enter');click('right');key('d');click('right');assert.equal(get().x,4);
key('e');assert(get().ice);assert.equal(get().minutes,970);
click('right');click('right');click('right');click('right');click('right');
assert.equal(get().phase,'battle');
let last=0;
while(get().phase==='battle'&&last++<20)click('attack불');
assert(get().boss);
click('right');click('interact');assert(get().core);
click('right');click('down');click('down');assert(get().complete);
fixed.load.onclick();assert.equal(get().phase,'day');assert.equal(get().ap,2);
console.log('PASS mock DOM: render → save → touch-button and keyboard handlers → melt → battle → core → stairs → reload');
