(() => {
  'use strict';
  const kinds = Object.freeze({papel:'papel y cartón', plastico:'plástico', organico:'residuos orgánicos'});
  const $ = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('[data-kind]')];
  let selected = null, awarded = false, count = 0, connected = false, api = null;
  const speech = '¡Felicitaciones! Has recibido la insignia Guardianes del Planeta. Gracias por cuidar nuestro hogar común.';
  function validKind(kind) { return Object.prototype.hasOwnProperty.call(kinds, kind); }
  function setStep(n) {
    $('step-count').textContent = `0${n} / 03`;
    for(let i=1;i<=3;i++) $('step-'+i).className = i===n?'active':i<n?'done':'';
  }
  function select(kind) {
    if (!validKind(kind) || awarded) return false;
    selected=kind;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
    $('message').textContent=`Deposita ${kinds[kind]} en el compartimento correspondiente. Cuando termines, confirma el depósito.`;
    $('confirm').disabled=false;
    setStep(2);
    return true;
  }
  function award(kind, source) {
    if (awarded || !validKind(kind)) return false;
    if (selected && selected!==kind) return false;
    if (!select(kind)) return false;
    awarded=true; count++;
    $('count').textContent=String(count);
    $('award-message').textContent=`Has confirmado el depósito de ${kinds[kind]}. Gracias por hacer del reciclaje un hábito.`;
    $('mission').hidden=true;
    $('award').hidden=false;
    setStep(3);
    // For an agent tool call, the agent itself speaks after reading the result.
    // For the on-screen button, request a spoken celebration if connected.
    if (source==='button' && connected && api?.functions?.speak) {
      Promise.resolve().then(()=>api.functions.speak({type:'text',input:speech})).catch(()=>{
        $('agent-status').textContent='Insignia entregada · voz no disponible';
      });
    }
    return true;
  }
  function reset() {
    selected=null; awarded=false;
    $('award').hidden=true; $('mission').hidden=false;
    buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
    $('message').textContent='Selecciona el tipo de residuo o pídele ayuda a IDIB.';
    $('confirm').disabled=true;
    setStep(1); buttons[0].focus();
  }
  async function toolHandler(args) {
    if (args?.confirmado!==true || !validKind(args?.tipo)) {
      return JSON.stringify({entregada:false,mensaje:'Solicita una confirmación explícita y el tipo de residuo.'});
    }
    if (awarded) return JSON.stringify({entregada:false,mensaje:'Esta misión ya tiene una insignia. Pulsa Nueva misión para iniciar otra.'});
    if (selected && selected!==args.tipo) return JSON.stringify({entregada:false,mensaje:'El tipo de residuo no coincide con la selección de pantalla. Aclara cuál es el correcto antes de entregar.'});
    const success=award(args.tipo,'agent');
    return JSON.stringify({entregada:success,mensaje:success?speech:'No se pudo entregar la insignia.'});
  }
  buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.kind)));
  $('confirm').addEventListener('click',()=>award(selected,'button'));
  $('reset').addEventListener('click',reset);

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
        connected=String(state).toLowerCase()==='connected';
        if(connected) registerTool(); else status('Inicia la llamada');
      });
      api.events.on('error',()=>{status('Revisa la conexión de IDIB',true);});
    },250);
  }
  connectEmbed();
})();
