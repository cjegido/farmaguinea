// Un recorrido por pestaña, sin identificador ni texto de búsqueda.
(() => {
  'use strict';
  if (!/^\/(?:farmacias(?:\/[^/]+)?|medicamentos(?:\/[^/]+)?|servicios|dolencias|registro|publica)?\/?$/.test(location.pathname)
    || navigator.globalPrivacyControl || /^(1|yes)$/.test(navigator.doNotTrack || window.doNotTrack)
    || navigator.webdriver || document.body.dataset.internal === '1') return;
  const key = 'fg_tab_activity_v1';
  function excluded() {
    try { return localStorage.getItem('fg_audience_excluded')==='1'; } catch { return false; }
  }
  if (excluded()) return;
  const timeout = 30*60*1000;
  const params=new URLSearchParams(location.search);
  const tag=(name,options)=>{
    const value=(params.get(name)||'').trim().toLowerCase();
    return options.includes(value)?value:null;
  };
  const explicit=tag('utm_source',['whatsapp','facebook','instagram','google','agentes','flyer','qr','compartir']);
  const campaign=tag('utm_campaign',['bata_piloto','malabo_piloto','captacion','difusion']);
  function refer() {
    if (explicit) return explicit;
    try {
      const host=new URL(document.referrer).hostname;
      if (host===location.hostname) return 'directo';
      if (/(^|\.)google\.(com|es|gq|fr|co\.uk)$/.test(host)) return 'google';
      for (const site of ['facebook','instagram','whatsapp']) {
        if (host===site+'.com' || host.endsWith('.'+site+'.com')) return site;
      }
      return 'externo';
    } catch { return 'directo'; }
  }
  let first=true, pending=new Set();
  function send(action) {
    if (excluded()) return;
    if (!navigator.onLine || document.hidden) { pending.add(action); return; }
    try {
      const now=Date.now();
      let state=JSON.parse(sessionStorage.getItem(key)||'null');
      const newTag=first && state && ((explicit && state.source!==explicit) || (campaign && state.campaign!==campaign));
      if (!state || now-state.at>=timeout || now<state.at || newTag) {
        state={source:first?refer():'directo',campaign:first && campaign||'sin_etiqueta',seen:[]};
      }
      first=false;
      state.at=now;
      const events=[...new Set(['start',...pending,action])].filter(e=>!state.seen.includes(e));
      state.seen.push(...events);
      sessionStorage.setItem(key,JSON.stringify(state));
      pending.clear();
      for (const event of events) {
        fetch('/api/audience',{method:'POST',headers:{'Content-Type':'application/json'},
          referrerPolicy:'no-referrer',keepalive:true,
          body:JSON.stringify({action:event,source:state.source,campaign:state.campaign})}).catch(()=>{});
      }
    } catch { /* Sin almacenamiento de sesión no se estiman recorridos. */ }
  }
  send('start');
  window.addEventListener('pageshow',e=>{if(e.persisted) send('start');});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) send('start');});
  window.addEventListener('online',()=>send('start'));
  document.addEventListener('toggle',e=>{
    if(e.target.open && e.target.matches('details[data-pharmacy-details]')) send('details');
  },true);
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[data-pharmacy-contact]');
    if (!link || e.defaultPrevented) return;
    if (link.hostname==='wa.me' || link.pathname.endsWith('/whatsapp')) send('whatsapp');
    else if (link.protocol==='tel:' || link.pathname.endsWith('/telefono')) send('phone');
  },true);
  window.fgAudience=send;
  const list=document.querySelector('[data-distance-results]');
  if (list) send(list.querySelector('article')?'results':'empty');
  else if (document.querySelector('[data-empty-search]')) send('empty');
})();
