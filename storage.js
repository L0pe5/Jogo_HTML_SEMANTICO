const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const dir=process.env.TAGQUEST_DIR || path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'TagQuest');
const hosted = process.env.VERCEL === '1';
if (!hosted) fs.mkdirSync(dir,{recursive:true});
function write(name,value){
  const file=path.join(dir,name);
  fs.writeFileSync(file+'.tmp',JSON.stringify(value),{mode:0o600});
  fs.renameSync(file+'.tmp',file);
}
function read(name,fallback){
  const file=path.join(dir,name);
  return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fallback;
}
const config=hosted ? {
  key: process.env.TAGQUEST_DATA_KEY,
  url: process.env.TAGQUEST_PLAYERS_URL,
  adminRecord: process.env.TAGQUEST_ADMIN_RECORD
} : read('settings.json',null)||{
  key:crypto.randomBytes(32).toString('hex'),url:'',
  salt:'tagquest-setup-v1',hash:'a003824cd22d32ea373577579ab6d388878d1d3457b4a9b885e3a1f2dfda56f4d1190e323eec1fc34bf58427c2fd76afb133bb0578849b22df1208f6d15ad2b1'
};
function settings(values){
  if (hosted) throw Error('A configuração de produção pertence ao projeto Vercel.');
  write('settings.json',{...config,...values});
  Object.assign(config,values);
}
if (!hosted) settings({});
if (hosted && (!config.url || !config.adminRecord || !/^[a-f0-9]{64}$/.test(config.key || ''))) {
  throw Error('Configure as variáveis TAGQUEST do projeto Vercel.');
}
const key=Buffer.from(config.key,'hex');
function encode(player){
  const iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const bytes=Buffer.concat([cipher.update(JSON.stringify(player)),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64');
}
function decode(payload){
  const bytes=Buffer.from(payload,'base64');
  const cipher=crypto.createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
  cipher.setAuthTag(bytes.subarray(12,28));
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString());
}
function fail(message){throw Object.assign(new Error(message),{status:502});}
async function remote(url,method='GET',payload){
  try{
    const response=await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json'},body:payload?JSON.stringify({payload}):undefined});
    if(response.ok)return await response.json();
  }catch{}
  fail('Falha no MockAPI. Confira a URL, a conexão e o limite de requisições.');
}
async function list(url=config.url){
  const rows=url?await remote(url):read('demo.json',[]);
  try{
    return rows.map(row=>{
      if(!/^[a-zA-Z0-9_-]+$/.test(row.id))throw Error();
      return {remoteId:row.id,...decode(row.payload)};
    }).filter(record => record.kind !== 'admin');
  }catch{fail('Use um recurso vazio com o campo payload (String) ou restaure a chave original do jogo.');}
}
async function save(player,url=config.url){
  const {remoteId,...data}=player;
  const payload=encode(data);
  if(url){
    const saved=await remote(remoteId?url+'/'+remoteId:url,remoteId?'PUT':'POST',payload);
    if(saved.payload!==payload || !saved.id)fail('O MockAPI não confirmou a gravação de payload.');
    return;
  }
  const rows=read('demo.json',[]);
  const row=rows.find(r=>r.id===remoteId);
  if(row)row.payload=payload;
  else rows.push({id:crypto.randomUUID(),payload});
  write('demo.json',rows);
}
async function connect(input){
  const url=String(input).trim().replace(/\/+$/,'');
  if(!/^https:\/\/[a-z0-9-]+\.mockapi\.io(?:\/[a-zA-Z0-9_-]+)+$/.test(url))
    fail('Informe a URL HTTPS completa do recurso em mockapi.io.');
  if(config.url && config.url!==url)fail('Já existe um recurso configurado neste servidor.');
  const rows=await list(url);
  if(!config.url){
    for(const {remoteId,...player} of await list('')){
      const existing=rows.find(r=>r.id===player.id);
      if(!existing || existing.updated<player.updated)await save({...player,remoteId:existing?.remoteId},url);
    }
    settings({url});
  }
}

// Pin the administrative record so removing it cannot restore the initial password.
async function provisionAdmin() {
  if (config.adminRecord) return config.adminRecord;
  if (!config.url) throw Error('Conecte o recurso jogadores primeiro.');
  const rows = await remote(config.url);
  const existing = rows.find(row => decode(row.payload).kind === 'admin');
  const record = existing || await remote(config.url, 'POST', encode({
    kind: 'admin', salt: config.salt, hash: config.hash
  }));
  const verified = decode((await remote(config.url + '/' + record.id)).payload);
  if (verified.kind !== 'admin') fail('Falha ao preparar a credencial administrativa.');
  settings({adminRecord: String(record.id)});
  return config.adminRecord;
}

async function credentials() {
  if (!config.adminRecord) return {salt: config.salt, hash: config.hash};
  const record = decode((await remote(config.url + '/' + config.adminRecord)).payload);
  if (record.kind !== 'admin') fail('Credencial administrativa indisponível.');
  return record;
}

async function changePassword(salt, hash) {
  if (!config.adminRecord) return settings({salt, hash});
  const payload = encode({kind: 'admin', salt, hash});
  const record = await remote(config.url + '/' + config.adminRecord, 'PUT', payload);
  if (record.payload !== payload) fail('O MockAPI não confirmou a mudança de senha.');
}
module.exports={config,settings,list,save,connect,provisionAdmin,credentials,changePassword};
