'use strict';
const crypto = require('node:crypto');
const { validPassword, createRequestLimiter } = require('./password-recovery');
const auth = require('./auth');
const stages = ['Primer contacto','Presentación','Adhesión','Registro y revisión','Configuración','Farmacia activa'];
const tasks = [
  'Responsable localizado','Folleto entregado y servicio presentado',
  'Demostración del buscador realizada','Interés confirmado',
  'Uso de datos explicado','Acuerdo firmado y copia entregada',
  'Cuenta creada y permiso enviado','Alta aprobada por administración',
  'Ficha, horarios y guardias revisados','Inventario o servicios y precios cargados',
  'Ficha y disponibilidad verificadas','Responsable formado para actualizar existencias'
];
const states = ['En curso','En espera','No le interesa','Alta completada'];
const channels = ['Visita','Llamada','WhatsApp','Correo','Otro'];
const token = () => crypto.randomBytes(32).toString('hex');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const clean = v => typeof v === 'string' ? v.trim().replace(/\s+/g,' ') : '';
const validDate = v => /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0,10) === v && v >= '1000-01-01';
const today = () => new Date(Date.now()+3600000).toISOString().slice(0,10);
const limits = {name:160,city:100,street:160,contact:160,phone:40,agent:120,next_step:400,assigned:120,next_time:5};
function readLead(body) {
  const data = {};
  for (const [key,max] of Object.entries(limits)) {
    data[key] = clean(body[key]);
    if (data[key].length > max) return null;
  }
  data.stage = Number(body.stage);
  data.state = clean(body.state);
  data.next_date = clean(body.next_date) || null;
  data.tasks = tasks.reduce((mask,_,i) => body['task'+i] === 'on' ? mask | (1<<i) : mask,0);
  if (!data.name || !data.city || !data.agent || !stages[data.stage-1] || !states.includes(data.state) ||
      !channels.includes(body.channel) || !validDate(clean(body.contact_date)) || clean(body.contact_date)>today() ||
      !clean(body.note) || clean(body.note).length>1200 ||
      (data.next_date && !validDate(data.next_date)) ||
      (data.next_time && (!data.next_date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.next_time))) ||
      (data.state === states[3] && data.stage !== 6)) return null;
  return data;
}
const fail = (res,status,msg) => res.status(status).render('error',{title:'Equipo de campo',message:msg});
const wrap = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const select = "SELECT *, DATE_FORMAT(next_date,'%Y-%m-%d') AS due FROM agent_leads";
function register(app,{pool,query,mail,requireAdminArea,requireAdminCsrf}) {
  const loginAllowed = createRequestLimiter({maxPerIp:20,maxPerEmail:8});
  const inviteAllowed = createRequestLimiter({maxPerIp:15,maxPerEmail:5});
  const dashboard = '/selema/agentes';
  const access = async () => (await query('SELECT email,version,password_hash,invite_hash,expires_at>UTC_TIMESTAMP() AS pending FROM agent_access WHERE id=1'))[0];
  app.use(['/agentes',dashboard],(req,res,next)=>{
    res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex','X-Frame-Options':'DENY'});
    res.locals.agentToken = req.session.agentToken ||= token();
    next();
  });
  function csrf(req,res,next) {
    if (req.body?._csrf !== req.session.agentToken || !req.session.agentToken)
      return fail(res,403,'Recarga la página para continuar.');
    next();
  }
  function signIn(req,res,mode='login',error='') {
    return res.render('agent-access',{mode,error,success:req.query.ok === '1'});
  }
  app.post(dashboard+'/invitar',requireAdminArea,requireAdminCsrf,wrap(async(req,res)=>{
    const email = clean(req.body.email).toLowerCase();
    if (email.length>254 || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) ||
        email === String(req.currentUser.email).toLowerCase())
      return fail(res,400,'Indica un correo del representante distinto al del administrador.');
    if (!inviteAllowed(req.ip,email)) return fail(res,429,'Espera 15 minutos antes de volver a invitar.');
    const account = await access();
    if (Number(req.body.version)!==account.version) return fail(res,409,'Recarga la configuración antes de invitar.');
    const secret = token();
    if (!await mail.sendAgentInvite(email,secret)) return res.redirect(303,dashboard+'?msg=mail');
    const result = await query(`UPDATE agent_access SET password_hash=IF(email=?,password_hash,NULL),
      email=?, version=version+1, invite_hash=?, expires_at=DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR)
      WHERE id=1 AND version=?`,[email,email,digest(secret),account.version]);
    res.redirect(303,dashboard+'?msg='+(result.affectedRows ? 'sent':'changed'));
  }));
  app.post(dashboard+'/revocar',requireAdminArea,requireAdminCsrf,wrap(async(req,res)=>{
    const result = await query(`UPDATE agent_access SET email=NULL,password_hash=NULL,version=version+1,
      invite_hash=NULL,expires_at=NULL WHERE id=1 AND version=?`,[Number(req.body.version)]);
    res.redirect(303,dashboard+'?msg='+(result.affectedRows?'revoked':'changed'));
  }));
  app.get('/agentes/activar',(req,res)=>signIn(req,res,'activate'));
  app.post('/agentes/activar',csrf,wrap(async(req,res)=>{
    const {secret,password,confirm} = req.body;
    if (typeof secret!=='string' || !/^[a-f0-9]{64}$/.test(secret)) return fail(res,400,'Abre el enlace completo del último correo.');
    if (!validPassword(password) || password!==confirm) return fail(res,400,'Vuelve a abrir la invitación. Las contraseñas deben coincidir y tener entre 8 caracteres y 72 bytes.');
    const hash = digest(secret);
    const account = await access();
    if (!account.pending || account.invite_hash!==hash) return fail(res,410,'El enlace ha caducado o ya se utilizó. Pide otra invitación.');
    const result = await query(`UPDATE agent_access SET password_hash=?,version=version+1,invite_hash=NULL,
      expires_at=NULL WHERE id=1 AND invite_hash=? AND expires_at>UTC_TIMESTAMP()`,[await auth.hashPassword(password),hash]);
    if (!result.affectedRows) return fail(res,410,'Invitación caducada o ya utilizada.');
    res.redirect(303,'/agentes?ok=1');
  }));
  app.post('/agentes/entrar',csrf,wrap(async(req,res)=>{
    if (req.currentUser) return fail(res,403,'Cierra la otra sesión antes de entrar como representante.');
    const email = clean(req.body.email).toLowerCase();
    if (!loginAllowed(req.ip,email)) return fail(res,429,'Demasiados intentos. Espera 15 minutos.');
    const account = await access();
    if (!validPassword(req.body.password) || email!==account.email ||
        !await auth.verifyPassword(req.body.password,account.password_hash))
      return signIn(req,res,'login','Correo o contraseña incorrectos.');
    await new Promise((resolve,reject)=>req.session.regenerate(e=>e?reject(e):resolve()));
    req.session.agentVersion = account.version;
    req.session.cookie.maxAge = 12*60*60*1000;
    res.redirect(303,'/agentes');
  }));
  app.post('/agentes/salir',csrf,(req,res)=>req.session.destroy(()=>res.redirect(303,'/agentes')));
  const agentOnly = wrap(async(req,res,next)=>{
    if (req.currentUser || !req.session.agentVersion) return fail(res,403,'Acceso exclusivo del representante.');
    const account = await access();
    if (!account.password_hash || account.version!==req.session.agentVersion) {
      delete req.session.agentVersion;
      if (req.method==='GET') return signIn(req,res,'login','La sesión ha caducado. Vuelve a identificarte.');
      return fail(res,403,'La sesión ha caducado. Vuelve a identificarte.');
    }
    req.agentEmail = account.email;
    next();
  });
  async function show(req,res,admin) {
    const account = admin ? await access() : null;
    const id = clean(req.query.id);
    const leads = await query(select+' ORDER BY next_date IS NULL, next_date, updated_at DESC');
    const lead = leads.find(l=>l.id===id);
    if (id && !lead) return fail(res,404,'No se encontró la ficha.');
    const history = lead ? await query("SELECT *, DATE_FORMAT(contact_date,'%Y-%m-%d') AS day FROM agent_activity WHERE lead_id=? ORDER BY revision DESC",[id]) : [];
    res.render('agents',{admin,base:admin?dashboard:'/agentes',leads,lead,history,stages,states,tasks,channels,
      today:today(),msg:clean(req.query.msg),create:!admin && req.query.nueva==='1',
      access:admin ? {email:account.email,version:account.version,active:!!account.password_hash,pending:!!account.pending}:null});
  }
  app.get(dashboard,requireAdminArea,wrap((req,res)=>show(req,res,true)));
  app.get('/agentes',(req,res,next)=>{
    if (req.currentUser?.rol==='admin') return res.redirect(dashboard);
    if (!req.session.agentVersion) return signIn(req,res);
    next();
  },agentOnly,wrap((req,res)=>show(req,res,false)));
  app.post('/agentes/guardar',csrf,agentOnly,wrap(async(req,res)=>{
    const b=req.body, data=readLead(b);
    if (!data) return fail(res,400,'Comprueba los campos obligatorios, la fecha del contacto y la fase. El alta completada requiere la fase 6.');
    const id=clean(b.id)||crypto.randomUUID();
    const revision=clean(b.id)?Number(b.revision)+1:1;
    if (!Number.isSafeInteger(revision) || revision<1 || (clean(b.id) && revision<2)) return fail(res,400,'Revisión no válida.');
    const conn=await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [active]=await conn.query('SELECT id FROM agent_access WHERE id=1 AND version=? AND password_hash IS NOT NULL FOR UPDATE',[req.session.agentVersion]);
      if (!active.length) { await conn.rollback(); return fail(res,403,'Acceso revocado.'); }
      if (revision===1) await conn.query('INSERT INTO agent_leads SET ?', [{id,...data}]);
      else {
        const [result]=await conn.query('UPDATE agent_leads SET ?,revision=revision+1,updated_at=NOW() WHERE id=? AND revision=?',[data,id,revision-1]);
        if (!result.affectedRows) { await conn.rollback(); return fail(res,409,'Esta ficha ha cambiado. Recárgala antes de continuar.'); }
      }
      await conn.query('INSERT INTO agent_activity SET ?',[{lead_id:id,revision,author:req.agentEmail,
        contact_date:clean(b.contact_date),channel:b.channel,note:clean(b.note),snapshot:JSON.stringify(data)}]);
      await conn.commit();
      res.redirect(303,'/agentes?id='+encodeURIComponent(id)+'&msg=saved');
    } catch(e) {
      await conn.rollback();
      if (e.code==='ER_DUP_ENTRY') return fail(res,409,'Ya existe una ficha con ese nombre, ciudad y barrio.');
      throw e;
    } finally { conn.release(); }
  }));
}
module.exports={register,readLead,stages,states,tasks,channels};
