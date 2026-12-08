(() => {
  'use strict';
  const kinds = Object.freeze({papel:'papel y cartón', plastico:'plástico', organico:'residuos orgánicos'});
  const $ = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('[data-kind]')];
  let mission = null, connected = false, api = null;
  const speech = '¡Felicitaciones! Has recibido la insignia Guardianes del Planeta. Gracias por cuidar nuestro hogar común.';
  const historyKey = 'ecotech-ia.guardianes.historial-sesion.v1';
  function validKind(kind) { return Object.prototype.hasOwnProperty.call(kinds, kind); }
  function readHistory() {
    try {
      const raw = JSON.parse(window.sessionStorage.getItem(historyKey) || '[]');
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw.filter(entry => {
        if (!entry || typeof entry.id !== 'string' || !validKind(entry.tipo) || seen.has(entry.id)) return false;
        seen.add(entry.id); return true;
      });
    } catch { return []; }
  }
  const history = readHistory();
  function renderCount() { $('count').textContent = String(history.length); }
  function saveHistory() {
    try { window.sessionStorage.setItem(historyKey, JSON.stringify(history)); } catch { /* count stays in memory */ }
    renderCount();
  }
  function newId() {
    return window.crypto?.randomUUID?.() || `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
  function setStep(n) {
    $('step-count').textContent = `0${n} / 03`;
    for(let i=1;i<=3;i++) $('step-'+i).className = i===n?'active':i<n?'done':'';
  }
  function begin() {
    mission = {id:newId(), tipo:null, state:'clasificando'};
    // Reset only the active mission. Award history and the counter are independent.
    $('award').hidden = true;
    $('award-message').textContent = '';
    $('mission').hidden = false;
    $('confirm').disabled = true;
    buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
    $('message').textContent = 'Selecciona el tipo de residuo o pídele ayuda a IDIB. La insignia está bloqueada hasta confirmar el depósito.';
    setStep(1);
    return mission.id;
  }
  function classify(id, kind) {
    if (!mission || mission.id !== id || mission.state !== 'clasificando' || !validKind(kind)) return false;
    mission.tipo = kind;
    mission.state = 'pendiente_deposito';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
    $('message').textContent = `Deposita ${kinds[kind]} en el compartimento correspondiente. Cuando termines, confirma el depósito.`;
    $('confirm').disabled = false;
    setStep(2);
    return true;
  }
  function award(id, kind, confirmed, source) {
    if (confirmed!==true || !mission || mission.id!==id || mission.state!=='pendiente_deposito' ||
        mission.tipo!==kind || !validKind(kind) || history.some(entry=>entry.id===id)) return false;
    // Mark synchronously before triggering any speech or browser operation.
    mission.state = 'emitida';
    $('confirm').disabled = true;
    history.push({id, tipo:kind, fecha:new Date().toISOString()});
    saveHistory();
    $('award-message').textContent = `Has confirmado el depósito de ${kinds[kind]}. Gracias por hacer del reciclaje un hábito.`;
    $('mission').hidden = true;
    $('award').hidden = false;
    setStep(3);
    if (source==='button' && connected && api?.functions?.speak) {
      Promise.resolve().then(()=>{
        // Don't start an obsolete celebration if the next mission already began.
        if (mission?.id===id && mission.state==='emitida') return api.functions.speak({type:'text',input:speech});
      }).catch(()=>{
        if (mission?.id===id) status('Insignia entregada · voz no disponible');
      });
    }
    return true;
  }
  async function toolHandler(args) {
    const result = (data) => JSON.stringify(data);
    const fail = mensaje => result({entregada:false,ok:false,mensaje});
    if (args?.accion==='iniciar') {
      if (args.confirmado===true) return fail('Iniciar una misión no confirma el depósito.');
      const id=begin();
      return result({ok:true,entregada:false,operacion_id:id,estado:'clasificando',mensaje:'Nueva misión iniciada. Clasifica el residuo y usa este identificador.'});
    }
    if (!mission || typeof args?.operacion_id!=='string' || args.operacion_id!==mission.id) {
      return fail('No hay una misión válida para esta solicitud o el identificador está desactualizado. No se otorgó ninguna insignia. Inicia una misión al recibir un nuevo residuo.');
    }
    if (args.accion==='clasificar') {
      if (args.confirmado===true) return fail('Clasificar no confirma el depósito.');
      if (!classify(args.operacion_id,args.tipo)) return fail('La clasificación no es válida para esta misión. Si es otro residuo, inicia una nueva misión.');
      return result({ok:true,entregada:false,operacion_id:mission.id,estado:'pendiente_deposito',mensaje:'Residuo clasificado, sin insignia. Explica su importancia y pregunta sobre el tema o dudas; ESPERA respuesta y responde. Luego ofrece el video y ESPERA decisión o finalización. NO indiques el botón ni pidas depósito antes del video. Después indica el botón físico correcto y pregunta si ya depositó el residuo; ESPERA confirmación explícita del depósito actual. Un sí a educación o video NO confirma depósito.'});
    }
    if (args.accion!=='confirmar' || args.confirmado!==true || !validKind(args.tipo)) return fail('Solo se entrega tras una confirmación explícita y una clasificación válida.');
    if (mission.state==='emitida') return fail('Esta operación ya tiene una insignia. No se permite duplicarla.');
    if (mission.state!=='pendiente_deposito' || mission.tipo!==args.tipo) return fail('El residuo no coincide con la clasificación activa o aún no está clasificado.');
    const success=award(args.operacion_id,args.tipo,args.confirmado,'agent');
    return result({ok:success,entregada:success,operacion_id:mission.id,estado:mission.state,mensaje:success?speech:'No se pudo entregar la insignia.'});
  }
  // Choosing another category (even the same one) creates a fresh operation.
  buttons.forEach(b=>b.addEventListener('click',()=>{
    const id=begin();
    classify(id,b.dataset.kind);
  }));
  $('confirm').addEventListener('click',()=>{
    if (mission) award(mission.id,mission.tipo,true,'button');
  });
  function reset() { begin(); buttons[0].focus(); }
  $('reset').addEventListener('click',reset);
  $('start-new').addEventListener('click',reset);
  renderCount();
  begin();

  // Expand the whole station so the live avatar and badge remain together.
  // The D-ID container never moves or reloads, preserving an ongoing call.
  const station=$('station'), expand=$('expand-station');
  let expandedFallback=false, switching=false;
  function updateExpanded() {
    const active=document.fullscreenElement===station || expandedFallback;
    station.classList.toggle('is-expanded',active);
    station.classList.toggle('is-overlay',expandedFallback);
    document.documentElement.classList.toggle('station-overlay-open',expandedFallback);
    expand.setAttribute('aria-pressed',String(active));
    $('expand-label').textContent=active?'Salir de pantalla completa':'Pantalla completa';
  }
  async function toggleExpanded() {
    if(switching)return;
    switching=true;
    try {
      if(expandedFallback) {
        expandedFallback=false;
      } else if(document.fullscreenElement===station) {
        await document.exitFullscreen();
      } else {
        try {
          if(typeof station.requestFullscreen!=='function')throw new Error('Fullscreen no disponible');
          await station.requestFullscreen();
        } catch {
          expandedFallback=true;
        }
      }
    } finally {
      switching=false;
      updateExpanded();
    }
  }
  expand.addEventListener('click',toggleExpanded);
  document.addEventListener('fullscreenchange',updateExpanded);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && expandedFallback) {
      expandedFallback=false;
      updateExpanded();
      expand.focus();
    }
  });

  function status(message,error=false) {
    $('agent-status').textContent=message;
    $('agent-status').dataset.state=error?'error':'normal';
  }
  function registerTool() {
    try {
      if (typeof api?.functions?.registerClientTool!=='function') {
        status('IDIB conectado · modo botón'); return;
      }
      api.functions.registerClientTool('entregar_insignia',toolHandler);
      status('IDIB conectado');
    } catch(e) { status('IDIB conectado · modo botón'); }
  }
  function connectEmbed() {
    // Public D-ID embed configuration provided for ECOTECH-IA.
    // It is intended only for the allowed origin, not as a private API credential.
    if(!['https://ideakreativa.net','https://alexcomcorp.github.io'].includes(location.origin)) {
      status('Modo local');
      $('agent-hint').textContent='Publica en ideakreativa.net o en alexcomcorp.github.io y autoriza ese origen en D-ID para activar el avatar. Puedes probar las insignias ahora.';
      return;
    }
    status('Cargando IDIB…');
    const script=document.createElement('script');
    script.type='module';script.src='https://agent.d-id.com/v2/index.js';
    Object.assign(script.dataset,{mode:'full',targetId:'agent-container',clientKey:'ck_ioH1X3riUgG30xQGxKNTl',agentId:'v2_agt_NY_GWFpx',name:'did-agent',monitor:'true',lightMode:'false',orientation:'horizontal',openMode:'expanded'});
    const fail=()=>{ if(!api){status('Avatar no disponible',true);$('agent-hint')&&($('agent-hint').textContent='No se pudo conectar con D-ID. Continúa con las insignias mediante el botón.');} };
    script.addEventListener('error',fail);
    document.body.append(script);
    let tries=0;
    const timer=setInterval(()=>{
      if (++tries>120) { clearInterval(timer); fail(); return; }
      if (!window.DID_AGENTS_API?.events?.on) return;
      clearInterval(timer); api=window.DID_AGENTS_API;
      $('placeholder')?.remove();
      status('Inicia la llamada');
      api.events.on('connection',({state})=>{
        const next=String(state).toLowerCase()==='connected';
        if (next===connected) return;
        connected=next;
        begin();
        if(connected) registerTool(); else status('Inicia la llamada');
      });
      api.events.on('error',()=>{status('Revisa la conexión de IDIB',true);});
    },250);
  }
  connectEmbed();
})();
