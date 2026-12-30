'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const session=require('express-session');
const tracking=require('../src/agent-tracking');
const sample={name:'Farmacia Oeste',agent:'Ana',city:'Bata',state:'En curso',stage:'2',task0:'on',task2:'on',
  contact_date:'2025-01-15',channel:'Visita',note:'Solicita otra visita',next_date:'2025-01-17',next_time:'13:30'};
test('la ficha valida fechas, fases y las doce tareas',()=>{
  assert.equal(tracking.readLead(sample).tasks,5);
  for (const invalid of [{contact_date:'2025-02-30'},{next_time:'25:30'},{stage:0},{state:'Alta completada'},{agent:''},{note:''}])
    assert.equal(tracking.readLead({...sample,...invalid}),null);
});
test('ciclo privado de invitación, alta, seguimiento, lectura y revocación',async t=>{
  const app=express(), db={version:0}, leads=[], activity=[];
  let link, deliver=true;
  app.set('view engine','ejs');
  app.use(express.urlencoded({extended:true}));
  app.use(session({secret:'temporary-test-session',resave:false,saveUninitialized:false}));
  app.use((req,res,next)=>{
    if(req.headers['x-test-admin']){
      req.currentUser={rol:'admin',email:'admin@example.org'};
      res.locals.adminCsrfToken='admin-test';
    }
    next();
  });
  const query=async(sql,args)=>{
    if(sql.startsWith('SELECT email')) return [{...db}];
    if(sql.includes('FROM agent_leads')) return leads;
    if(sql.includes('FROM agent_activity')) return activity;
    if(sql.includes('password_hash=IF')) {
      Object.assign(db,{email:args[0],invite_hash:args[2],pending:1});
    } else if(sql.includes('password_hash=?')) {
      assert.equal(args[1],db.invite_hash);
      assert.match(sql,/expires_at>UTC_TIMESTAMP/);
      Object.assign(db,{password_hash:args[0],pending:0,invite_hash:null});
    } else if(sql.includes('email=NULL')) db.email=db.password_hash=null;
    else throw Error(sql);
    db.version++;
    return {affectedRows:1};
  };
  const conn={beginTransaction(){},commit(){},rollback(){},release(){},query(sql,args){
    if(sql.includes('FOR UPDATE'))return [[{id:1}]];
    if(sql.includes('INTO agent_leads'))leads.push({...args[0],revision:1,due:args[0].next_date});
    else if(sql.includes('INTO agent_activity'))activity.push({...args[0],day:args[0].contact_date});
    else throw Error(sql);
    return [{affectedRows:1}];
  }};
  tracking.register(app,{pool:{getConnection:()=>conn},query,
    mail:{sendAgentInvite:async(email,secret)=>{link=secret;return deliver;}},
    requireAdminArea:(req,res,next)=>req.currentUser?next():res.sendStatus(403),
    requireAdminCsrf:(req,res,next)=>req.body._csrf==='admin-test'?next():res.sendStatus(403)});
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  let cookie='';
  async function visit(url,data,admin=false){
    const headers=admin?{'x-test-admin':'yes'}:{cookie};
    const response=await fetch('http://127.0.0.1:'+server.address().port+url,{headers,redirect:'manual',
      ...(data?{method:'POST',body:new URLSearchParams(data)}:{})});
    if(!admin && response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
    return {code:response.status,html:await response.text(),location:response.headers.get('location')};
  }
  const csrf=page=>page.html.match(/name="_csrf" value="([^"]+)"/)[1];
  const settings=await visit('/selema/agentes',null,true);
  assert.match(settings.html,/Guardar y enviar invitación/);
  assert.doesNotMatch(settings.html,/Nueva farmacia/);
  const email='field@example.org',password='test-password-2026';
  const invite={_csrf:'admin-test',email,version:0};
  assert.equal((await visit('/selema/agentes/invitar',invite)).code,403);
  assert.equal((await visit('/selema/agentes/invitar',invite,true)).location,'/selema/agentes?msg=sent');
  assert.notEqual(db.invite_hash,link);
  const privatePage=await visit('/selema/agentes',null,true);
  assert.ok(!privatePage.html.includes(db.invite_hash) && !privatePage.html.includes(link));
  const activation={_csrf:csrf(await visit('/agentes/activar')),secret:link,password,confirm:password};
  assert.equal((await visit('/agentes/activar',activation)).code,303);
  assert.notEqual(db.password_hash,password);
  assert.equal((await visit('/agentes/activar',activation)).code,410);
  assert.equal((await visit('/agentes/entrar',{_csrf:activation._csrf,email,password})).code,303);
  const form=await visit('/agentes?nueva=1');
  assert.match(form.html,/Guardar gestión/);
  assert.equal((await visit('/agentes/guardar',sample)).code,403);
  assert.equal((await visit('/agentes/guardar',{...sample,_csrf:csrf(form)})).code,303);
  assert.equal(activity[0].author,email);
  const admin=await visit('/selema/agentes?id='+leads[0].id,null,true);
  assert.match(admin.html,/Solicita otra visita/);
  assert.doesNotMatch(admin.html,/Guardar gestión|agentes\/guardar/);
  assert.equal((await visit('/agentes/guardar',{...sample,_csrf:'admin-test'},true)).code,403);
  deliver=false;
  assert.equal((await visit('/selema/agentes/invitar',{...invite,version:2},true)).location,'/selema/agentes?msg=mail');
  assert.match((await visit('/agentes')).html,/Farmacia Oeste/);
  assert.equal((await visit('/selema/agentes/revocar',{_csrf:'admin-test',version:2},true)).code,303);
  assert.equal((await visit('/agentes/guardar',{...sample,_csrf:csrf(form)})).code,403);
  assert.equal(leads.length,1);
});
