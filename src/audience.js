'use strict';
const {countryCode,countryLabel}=require('./analytics');
const {resolveLocation,cityFromCookie}=require('./location');

const sources = {
  whatsapp:'WhatsApp',facebook:'Facebook',instagram:'Instagram',google:'Google',
  agentes:'Agentes',flyer:'Flyers',qr:'QR',compartir:'Recomendación en la app',
  externo:'Otra web',directo:'Directo o sin referencia'
};
const campaigns = {bata_piloto:'Piloto de Bata',malabo_piloto:'Piloto de Malabo',
  captacion:'Captación de farmacias',difusion:'Difusión general',sin_etiqueta:'Sin campaña reconocida'};
const actions = ['start','results','empty','details','whatsapp','phone','found','missing'];
function ignored(req) {
  return !!(req.currentUser || req.session?.agentVersion ||
    /bot[0-9]*\b|crawler|spider|headlesschrome|lighthouse|facebookexternalhit|whatsapp\/|preview|slurp|curl\/|wget\/|python-requests/i.test(req.get('user-agent')||'') ||
    /prefetch|prerender/i.test(req.get('sec-purpose') || req.get('purpose') || ''));
}
function counters(body,req,cities=[]) {
  const {action,source,campaign}=body||{};
  if (![action,source,campaign].every(x=>typeof x==='string') || !actions.includes(action) ||
    !Object.hasOwn(sources,source) || !Object.hasOwn(campaigns,campaign)) return [];
  const rows = [['aud_'+action,source+'|'+campaign]];
  if (action==='start') {
    const country=countryCode(req.get('cf-ipcountry'));
    const city=resolveLocation({selectedCity:req.session?.selectedCity||cityFromCookie(req.get('cookie')),country,city:req.get('cf-ipcity')},cities);
    rows.push(['aud_country',country||'unknown'],['aud_city',city ? city.source+'|'+city.city.slice(0,30) : 'unknown']);
  }
  return rows;
}

function summary(rows) {
  const channels=new Map(), tags=new Map(), countries=[], cities=[];
  function add(map,label,action,n) {
    if (!map.has(label)) map.set(label,{label,start:0,results:0,empty:0,details:0,whatsapp:0,phone:0,found:0,missing:0});
    map.get(label)[action]+=n;
  }
  const totals=new Map();
  for (const {event_name:name,dimension:key,total} of rows) {
    const n=Number(total)||0;
    if (name==='aud_country') countries.push({label:countryLabel(key)||'Sin país',n});
    if (name==='aud_city') {
      const [mode,city]=key.split('|');
      cities.push({label:city ? city+(mode==='manual'?' · elegida':' · estimada por red'):'Sin ciudad',n});
    }
    if (!name.startsWith('aud_') || !actions.includes(name.slice(4))) continue;
    const action=name.slice(4),[source,campaign]=key.split('|');
    if (!Object.hasOwn(sources,source)||!Object.hasOwn(campaigns,campaign)) continue;
    add(channels,sources[source],action,n);
    add(tags,campaigns[campaign],action,n);
    add(totals,'all',action,n);
  }
  const ordered=m=>[...m.values()].sort((a,b)=>b.start-a.start);
  return {channels:ordered(channels),tags:ordered(tags),countries:countries.sort((a,b)=>b.n-a.n),
    cities:cities.sort((a,b)=>b.n-a.n),metrics:totals.get('all')||{},sources,campaigns};
}
module.exports={ignored,counters,summary};
