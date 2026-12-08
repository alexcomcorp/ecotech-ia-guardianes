const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements={};
function el(id){return elements[id]??=( {id,dataset:{},listeners:{},hidden:false,disabled:false,attrs:{},textContent:'',classList:{values:new Set(),toggle(k,v){v?this.values.add(k):this.values.delete(k)},contains(k){return this.values.has(k)}},addEventListener(n,f){this.listeners[n]=f},setAttribute(k,v){this.attrs[k]=v},focus(){},remove(){},click(){if(!this.disabled)return this.listeners.click?.()} } )}
const kinds=['papel','plastico','organico'].map(k=>{const e=el(k);e.dataset.kind=k;return e});
const ids=['step-count','step-1','step-2','step-3','message','confirm','count','award-message','mission','award','reset','agent-status','agent-hint','placeholder'];ids.forEach(el);
el('confirm').disabled=true;el('award').hidden=true;el('count').textContent='0';
let handler,connection,interval,speechCount=0; const storage = new Map();
const API={events:{on(n,f){if(n==='connection')connection=f}},functions:{registerClientTool(n,f){assert.equal(n,'entregar_insignia');handler=f},speak(){speechCount++;return Promise.resolve()}}};
const document={getElementById:el,querySelectorAll(){return kinds},createElement:()=>el('script'),body:{append(){}},documentElement:el('html'),fullscreenElement:null,listeners:{},addEventListener(n,f){this.listeners[n]=f},async exitFullscreen(){this.fullscreenElement=null;this.listeners.fullscreenchange?.()}};
el('station').requestFullscreen=async()=>{document.fullscreenElement=el('station');document.listeners.fullscreenchange?.()};
const context={document,location:{origin:'https://ideakreativa.net'},innerWidth:1000,window:{DID_AGENTS_API:API,sessionStorage:{getItem(k){return storage.get(k)},setItem(k,v){storage.set(k,v)}}},setInterval(f){interval=f;return 1},clearInterval(){},console};
vm.runInNewContext(fs.readFileSync('app.js','utf8'),context);assert.equal(el('script').dataset.mode,'full');assert.equal(el('script').dataset.targetId,'agent-container');assert.equal(el('script').dataset.agentId,'v2_agt_NY_GWFpx');assert.equal(el('script').dataset.position,undefined);assert.equal(el('script').dataset.orientation,'horizontal');assert.equal(el('script').dataset.openMode,'expanded');interval();connection({state:'Connected'});
(async()=>{
  const call = async args => JSON.parse(await handler(args));
  const start = async () => (await call({accion:'iniciar',confirmado:false})).operacion_id;
  const classify = (id,tipo) => call({accion:'clasificar',operacion_id:id,tipo,confirmado:false});
  const confirm = (id,tipo,confirmado=true) => call({accion:'confirmar',operacion_id:id,tipo,confirmado});
  function count(n){assert.equal(el('count').textContent,String(n))}
  function blocked(){assert.equal(el('award').hidden,true);assert.equal(el('award-message').textContent,'');assert.equal(el('confirm').disabled,true);assert.equal(el('step-count').textContent,'01 / 03')}
  blocked(); count(0);
  assert.equal((await call({tipo:'papel',confirmado:true})).entregada,false);
  const a=await start(); blocked();
  assert.equal((await confirm(a,'papel')).entregada,false);
  assert.equal((await classify(a,'papel')).entregada,false);
  assert.equal(el('award').hidden,true); assert.equal(el('confirm').disabled,false);
  assert.equal((await confirm(a,'papel',false)).entregada,false);
  assert.equal((await confirm(a,'organico')).entregada,false); count(0);
  assert.equal((await confirm(a,'papel')).entregada,true); count(1);
  assert.equal((await confirm(a,'papel')).entregada,false); count(1);
  const b=await start(); assert.notEqual(a,b); blocked(); count(1);
  assert.equal((await classify(b,'papel')).ok,true); // Same category, new operation.
  assert.equal((await confirm(a,'papel')).entregada,false); count(1);
  assert.equal((await confirm(b,'papel')).entregada,true); count(2);
  const c=await start(); blocked();
  assert.equal((await classify(c,'plastico')).ok,true);
  const d=await start(); blocked(); assert.notEqual(c,d);
  assert.equal((await classify(c,'plastico')).ok,false);
  assert.equal((await confirm(c,'plastico')).entregada,false);
  assert.equal((await classify(d,'organico')).ok,true);
  assert.equal((await confirm(d,'organico')).entregada,true); count(3);
  el('reset').click(); blocked(); count(3);
  kinds[0].click(); assert.equal(el('confirm').disabled,false);
  kinds[1].click(); assert.equal(el('step-count').textContent,'02 / 03');
  el('confirm').click(); await Promise.resolve(); count(4); assert.equal(speechCount,1);
  el('confirm').click(); count(4);
  await el('expand-station').click(); assert.equal(el('award').hidden,false);
  await document.exitFullscreen(); assert.equal(el('award').hidden,false);
  el('station').requestFullscreen=async()=>{throw new Error('blocked')};
  await el('expand-station').click(); assert.equal(el('station').classList.contains('is-overlay'),true);
  document.listeners.keydown({key:'Escape'}); assert.equal(el('station').classList.contains('is-overlay'),false);
  el('reset').click(); blocked(); count(4);
  el('start-new').click(); blocked(); count(4);
  const saved=JSON.parse([...storage.values()][0]); assert.equal(saved.length,4); assert.equal(new Set(saved.map(x=>x.id)).size,4);
  // A reload retains the session history, but invalidates every prior operation.
  vm.runInNewContext(fs.readFileSync('app.js','utf8'),context);
  count(4); blocked(); interval(); connection({state:'Connected'});
  assert.equal((await confirm(b,'papel')).entregada,false);
  count(4);
  console.log('OK: reinicio automático, clasificación sin premio, confirmación explícita, ID antiguo, mismo tipo, duplicados, historial de sesión, recarga, modo manual y pantalla completa');
})().catch(e=>{console.error(e);process.exitCode=1});
