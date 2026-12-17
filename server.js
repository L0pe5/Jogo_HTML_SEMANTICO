const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const store=require('./storage');
const {names,sizes,prompts,buildMission} = require('./missions');
const attempts=new Map();
const token=()=>crypto.randomBytes(32).toString('hex');
const sessionSecret = crypto.createHmac('sha256', Buffer.from(store.config.key, 'hex'))
  .update('tagquest/session/v1').digest();
function signature(claims) {
  return crypto.createHmac('sha256', sessionSecret).update(claims).digest('base64url');
}
function readSession(cookie = '') {
  const match = /(?:^|; *)tq=([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)/.exec(cookie);
  if (!match) return null;
  const expected = Buffer.from(signature(match[1]));
  const received = Buffer.from(match[2]);
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  return JSON.parse(Buffer.from(match[1], 'base64url').toString('utf8'));
}
function check(ok,message='Dados inválidos.',status=400){
  if(!ok) throw Object.assign(new Error(message),{status});
}
function verify(password,{salt,hash}){
  return typeof password==='string' && crypto.timingSafeEqual(crypto.scryptSync(password,salt,64),Buffer.from(hash,'hex'));
}
async function api(req,res,body){
  const path=req.url.split('?')[0].slice(5);
  const session=readSession(req.headers.cookie);
  const now=Date.now(), date=new Date(now).toISOString();
  const attributes='; HttpOnly; SameSite=Strict; Path=/'+(process.env.VERCEL==='1'||req.headers['x-forwarded-proto']==='https'?'; Secure':'');
  function login(data){
    const claims=Buffer.from(JSON.stringify({...data,expires:now+3600000})).toString('base64url');
    res.setHeader('Set-Cookie','tq='+claims+'.'+signature(claims)+attributes);
  }
  if(path==='logout'){res.setHeader('Set-Cookie','tq=; Max-Age=0'+attributes);return {};}
  if(path==='admin'){
    const ip=req.socket.remoteAddress;
    const recent=(attempts.get(ip)||[]).filter(t=>now-t<60000);
    check(recent.length<6,'Aguarde um minuto para tentar novamente.',429);
    attempts.set(ip,[...recent,now]);
    const credential=await store.credentials();
    check(body.name==='pdcase' && verify(body.password,credential),'Usuário ou senha incorretos.',403);
    attempts.delete(ip);
    login({admin:true,revision:credential.salt});
    return {};
  }
  let id=session?.id, player;
  if(path==='player'){
    const name=String(body.name||'').normalize('NFC').trim().replace(/\s+/g,' ');
    id=name.toLowerCase();
    check(name.length>=2 && name.length<=60 && id!=='pdcase','Use outra identificação de 2 a 60 caracteres.');
    player=(await store.list()).find(p=>p.id===id);
    if(!player){
      player={id,name,state:{},history:[],updated:date};
      await store.save(player);
    }
    login({id});
  } else {
    check(session?.expires>now,'Sessão expirada. Entre novamente.',401);
    login(session);
  }
  if(session?.admin && path!=='player'){
    const credential=await store.credentials();
    check(credential.salt===session.revision,'Sessão expirada. Entre novamente.',401);
    if(path==='password'){
      check(verify(body.current,credential),'Senha atual incorreta.');
      check(typeof body.password==='string' && body.password.length>=8 && body.password!==body.current,'Escolha uma senha diferente com pelo menos 8 caracteres.');
      const salt=token();
      await store.changePassword(salt,crypto.scryptSync(body.password,salt,64).toString('hex'));
      login({admin:true,revision:salt});
      return {};
    }
    if(path==='connect'){
      check(verify(body.current,credential),'Senha atual incorreta.');
      await store.connect(body.url);
      return {};
    }
    if(path==='results'){
      const rows=(await store.list()).sort((a,b)=>b.updated.localeCompare(a.updated));
      const players=rows.map(p=>({name:p.name,id:p.id,updated:p.updated,levels:summary(p.state)}));
      const selected=rows.find(p=>p.id===(body.id??players[0]?.id));
      return {players,history:selected?.history||[],connected:!!store.config.url};
    }
    check(false,'Ação inválida.');
  }
  check(!['results','password','connect'].includes(path),'Acesso restrito.',403);
  check(id,'Acesso restrito.',403);
  player??=(await store.list()).find(p=>p.id===id);
  check(player,'Jogador não encontrado. Entre novamente.',401);
  const state=player.state;
  const profile=()=>({name:player.name,levels:summary(state),names,sizes});
  if(path==='player'||path==='profile') return profile();
  const l=body.level;
  check(Number.isInteger(l)&&names[l]&&(!l||state[l-1]?.completed),'Nível bloqueado.');
  const r=state[l]??={done:0,score:0};
  let result;
  if(path==='start'){
    if(r.done===15){r.done=0;r.score=0;}
    r.game??={...buildMission(l,r.done),errors:0,solved:[],version:token()};
  } else {
    const g=r.game;
    check(path==='answer' && g && g.version===body.version,'Missão desatualizada. Volte aos níveis e continue.');
    const tag=g.tasks[body.slot];
    check(Number.isInteger(body.slot)&&tag&&!g.solved.includes(tag)&&g.choices.includes(body.tag)&&!g.solved.includes(body.tag));
    if(tag===body.tag) g.solved.push(tag);
    else g.errors++;
    g.version=token();
    if(g.errors===3 || g.solved.length===g.tasks.length){
      const failed=g.errors===3;
      const points=failed?0:10-2*g.errors;
      r.score=failed?0:r.score+points;
      r.done=failed?0:r.done+1;
      if(r.done===15) r.completed=true;
      result={failed,points,errors:g.errors,mission:g.title};
      delete r.game;
    }
  }
  if(result)player.history.unshift({...result,date,level:l,score:r.score});
  player.updated=date;
  await store.save(player);
  const g=r.game;
  return {...profile(),result,game:g&&{...g,tasks:g.tasks.map(t=>({text:prompts[t],answer:g.solved.includes(t)?t:null}))}};
}
function summary(state){
  return names.map((name,i)=>{
    const r=state[i];
    return {name,done:r?.done||0,score:r?.score||0,completed:!!r?.completed,errors:r?.game?.errors||0,active:r?.game?.title};
  });
}
setInterval(()=>{for(const [ip,times] of attempts) if(Date.now()-times.at(-1)>=60000) attempts.delete(ip)},60000).unref();
const files={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/script.js':'script.js'};
let pending=Promise.resolve();
async function handleRequest(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
  if(req.method==='GET' && Object.hasOwn(files,req.url)){
    const file=files[req.url];
    res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html'})[file.split('.').pop()]+'; charset=utf-8');
    return res.end(fs.readFileSync(__dirname+'/'+file));
  }
  res.setHeader('Content-Type','application/json');
  try{
    check(req.method==='POST'&&req.url.startsWith('/api/')&&req.headers['content-type']==='application/json','Requisição inválida.',403);
    let body=req.body;
    if(body===undefined) {
      let data='';
      req.setEncoding('utf8');
      for await(const chunk of req){data+=chunk;check(data.length<4096);}
      body=JSON.parse(data);
    } else {
      check(Buffer.byteLength(JSON.stringify(body))<4096);
      if(typeof body==='string') body=JSON.parse(body);
    }
    check(body && typeof body==='object');
    const task=pending.then(()=>api(req,res,body));
    pending=task.catch(()=>{});
    res.end(JSON.stringify(await task));
  }catch(e){
    res.statusCode=e.status||500;
    res.end(JSON.stringify({error:e.status?e.message:'Falha ao processar a solicitação.'}));
  }
}
module.exports=handleRequest;
if(require.main===module){
  http.createServer(handleRequest).listen(Number(process.env.PORT||3210),process.env.HOST||'127.0.0.1');
}
