const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements={};
function el(id){return elements[id]??=( {id,dataset:{},listeners:{},hidden:false,disabled:false,attrs:{},textContent:'',addEventListener(n,f){this.listeners[n]=f},setAttribute(k,v){this.attrs[k]=v},focus(){},remove(){},click(){if(!this.disabled)this.listeners.click?.()} } )}
const kinds=['papel','plastico','organico'].map(k=>{const e=el(k);e.dataset.kind=k;return e});
const ids=['step-count','step-1','step-2','step-3','message','confirm','count','award-message','mission','award','reset','agent-status','agent-hint','placeholder'];ids.forEach(el);
el('confirm').disabled=true;el('award').hidden=true;el('count').textContent='0';
let handler,connection,interval,speechCount=0;
const API={events:{on(n,f){if(n==='connection')connection=f}},functions:{registerClientTool(n,f){assert.equal(n,'entregar_insignia');handler=f},speak(){speechCount++;return Promise.resolve()}}};
const context={document:{getElementById:el,querySelectorAll(){return kinds},createElement:()=>el('script'),body:{append(){}}},location:{origin:'https://ideakreativa.net'},innerWidth:1000,window:{DID_AGENTS_API:API},setInterval(f){interval=f;return 1},clearInterval(){},console};
vm.runInNewContext(fs.readFileSync('app.js','utf8'),context);assert.equal(el('script').dataset.mode,'full');assert.equal(el('script').dataset.targetId,'agent-container');assert.equal(el('script').dataset.agentId,'v2_agt_NY_GWFpx');assert.equal(el('script').dataset.position,undefined);assert.equal(el('script').dataset.orientation,'horizontal');assert.equal(el('script').dataset.openMode,'expanded');interval();connection({state:'Connected'});
(async()=>{
  el('confirm').click();assert.equal(el('count').textContent,'0');
  assert.equal(JSON.parse(await handler({tipo:'papel',confirmado:false})).entregada,false);
  assert.equal(JSON.parse(await handler({tipo:'invalido',confirmado:true})).entregada,false);
  kinds[1].click();assert.equal(el('confirm').disabled,false);
  assert.equal(JSON.parse(await handler({tipo:'papel',confirmado:true})).entregada,false);
  el('confirm').click();await Promise.resolve();assert.equal(speechCount,1);assert.equal(el('count').textContent,'1');assert.equal(el('award').hidden,false);
  assert.equal(JSON.parse(await handler({tipo:'plastico',confirmado:true})).entregada,false);
  el('reset').click();assert.equal(el('award').hidden,true);assert.equal(el('confirm').disabled,true);
  assert.equal(JSON.parse(await handler({tipo:'organico',confirmado:true})).entregada,true);
  assert.equal(el('count').textContent,'2');assert.equal(el('step-count').textContent,'03 / 03');
  assert.equal(speechCount,1);
  console.log('OK: valid, negative, invalid, mismatch, manual voice, duplicate, reset, automatic tool');
})().catch(e=>{console.error(e);process.exitCode=1});
