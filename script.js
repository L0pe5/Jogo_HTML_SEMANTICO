function button(text,action) {
  const el = document.createElement('button');
  el.textContent = text;
  el.onclick = action;
  return el;
}
function home() {
  show('home');
  get('play').hidden = true;
  get('home').hidden = false;
  get('levels').replaceChildren();
  let total = 0;
  names.forEach((name,i)=>{
    const done = saved[i]?.done || 0;
    total += done;
    const locked = i>0 && !saved[i-1].completed;
    const card = button('',()=>start(i));
    card.disabled = locked;
    card.style.setProperty('--color',['#69efbf','#73caff','#b59aff','#ff92cb','#ffad70'][i]);
    card.innerHTML = '<div class="row"><small>0'+(i+1)+'</small><span class="bars">'+
      [1,2,3,4,5].map(n=>'<i style="height:'+(5+n*4)+'px;opacity:'+(n<=i+1?1:.18)+'"></i>').join('')+
      '</span></div><strong>'+name+'</strong><small>'+sizes[i]+' tags por missão</small>'+
      '<progress max="15" value="'+done+'"></progress><small>'+done+' / 15 missões · '+saved[i].score+' pts</small>'+
      '<div class="action">'+(locked?'Bloqueado':done===15?'Rejogar ↻':done?'Continuar →':'Jogar →')+'</div>';
    get('levels').append(card);
  });
  get('total').textContent = total+' / 75 missões';
  window.scrollTo(0,0);
}

const get=id=>document.getElementById(id);
let names,sizes,saved,level,game,selected,busy=false;
function show(screen){
  for(const id of ['entry','login','home','play','admin']) get(id).hidden=id!==screen;
  get('welcome').hidden=screen!=='entry';
  get('user').hidden=['entry','login'].includes(screen);
  get('notice').textContent='';
  window.scrollTo(0,0);
}
async function request(path,data={}){
  const response=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();
  if(response.status===401) { clearAccount(); show('entry'); }
  if(!response.ok) throw Error(result.error);
  if(result.levels){
    ({names,sizes,levels:saved}=result);
    get('identity').textContent=result.name;
  }
  return result;
}
async function run(action){
  if(busy)return;
  busy=true;
  get('notice').textContent='';
  try{await action();}
  catch(e){get('notice').textContent=e instanceof TypeError?'Não foi possível conectar. Abra o jogo pelo servidor e tente novamente.':e.message;}
  finally{busy=false;}
}
function form(id,action){
  get(id).onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.target));
    run(async()=>{await action(data);e.target.reset();});
  };
}
get('toAdmin').onclick=()=>show('login');
get('cancel').onclick=()=>{get('login').reset();show('entry');};
form('entry',async data=>{await request('player',data);home();});
form('login',async data=>{
  await request('admin',data);
  get('identity').textContent='Administrador · pdcase';
  show('admin');
  await report();
});
form('connect',async data=>{
  await request('connect',data);
  await report();
  get('notice').textContent='MockAPI conectado. Transferência concluída.';
});
form('password',async data=>{
  if(data.password!==data.confirm) throw Error('As senhas não coincidem.');
  await request('password',data);
  get('notice').textContent='Senha atualizada. As outras sessões administrativas foram encerradas.';
});
function clearAccount(){
  get('report').replaceChildren();
  get('players').replaceChildren();
  get('password').reset();
  get('levels').replaceChildren();
  get('zones').replaceChildren();
  get('identity').textContent='';
  get('bank').replaceChildren();
  get('connect').reset(); get('admin').querySelectorAll('details').forEach(el=>el.open=false);
}
get('exit').onclick=()=>run(async()=>{
  await request('logout');
  clearAccount();
  show('entry');
});
function table(title,headers,rows){
  const heading=document.createElement('h3');
  heading.textContent=title;
  const el=document.createElement('table');
  for(const values of [headers,...rows]){
    const row=el.insertRow();
    for(const value of values){
      const cell=document.createElement(values===headers?'th':'td');
      cell.textContent=value;
      row.append(cell);
    }
  }
  get('report').append(heading,el);
}
async function report(){
  const select=get('players');
  const id=select.value||undefined;
  const {players,history,connected}=await request('results',{id});
  get('storageStatus').textContent=connected?'MockAPI conectado':'Modo local · Resultados em JSON neste servidor';
  get('setup').hidden=connected;
  select.replaceChildren(...players.map(p=>new Option(p.name,p.id)));
  if(id)select.value=id;
  const p=players.find(p=>p.id===select.value);
  const area=get('report');
  area.textContent=p?'Pontuação atual de '+p.name+' · '+p.levels.reduce((sum,l)=>sum+l.score,0)+' / 750 pts':'Nenhum jogador registrado.';
  if(!p)return;
  table('Progresso por nível',['Nível','Missões','Pontos','Em andamento','Erros atuais'],
    p.levels.map(l=>[l.name,l.done+'/15',l.score+'/150',l.active||'—',l.errors]));
  table('Histórico de tentativas',['Data e hora','Nível','Missão','Erros','Pontos','Resultado'],
    history.map(h=>[new Date(h.date).toLocaleString('pt-BR'),p.levels[h.level].name,h.mission,h.errors,h.points,h.errors===3?'Nível reiniciado':'Concluída']));
}
get('refresh').onclick=get('players').onchange=()=>run(report);
get('back').onclick=()=>run(async()=>{await request('profile');home();});
function start(i){
  run(async()=>{
    const data=await request('start',{level:i});
    level=i;
    game=data.game;
    show('play');
    render('Cada missão vale 10 pontos. Cada erro desconta 2. Três erros na mesma missão reiniciam o nível.');
  });
}
function render(message){
  const record=saved[level];
  selected=null;
  get('stats').textContent=names[level]+' · '+record.score+' pts · Missão: '+(10-2*game.errors)+' pts · '+game.errors+'/3 erros';
  get('progress').max=15*sizes[level];
  get('progress').value=record.done*sizes[level]+game.solved.length;
  get('title').textContent=(record.done+1)+'/15 · '+game.title;
  get('intro').textContent='Arraste ou selecione uma tag e toque na descrição correspondente. Há '+(3+level)+' tags extras.';
  get('message').textContent=message;
  get('next').hidden=true;
  get('bank').replaceChildren();
  get('zones').replaceChildren();
  for(const tag of game.choices){
    if(game.solved.includes(tag)) continue;
    const item=button('<'+tag+'>',()=>{
      const active=selected===item;
      selected?.setAttribute('aria-pressed','false');
      selected=active?null:item;
      item.setAttribute('aria-pressed',String(!active));
    });
    item.dataset.tag=tag;
    item.draggable=true;
    item.setAttribute('aria-pressed','false');
    item.ondragstart=e=>e.dataTransfer.setData('text/plain',tag);
    get('bank').append(item);
  }
  game.tasks.forEach(({text,answer},slot)=>{
    const zone=button((answer?'✓ <'+answer+'> ':slot+1+'. ')+text,()=>submitTag(slot,selected?.dataset.tag));
    zone.disabled=!!answer;
    zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')};
    zone.ondragleave=()=>zone.classList.remove('over');
    zone.ondrop=e=>{
      e.preventDefault();
      zone.classList.remove('over');
      const tag=e.dataTransfer.getData('text/plain');
      if(!zone.disabled && game.choices.includes(tag))submitTag(slot,tag);
    };
    get('zones').append(zone);
  });
}
function submitTag(slot,tag){
  if(!tag){get('message').textContent='Selecione uma tag primeiro.';return;}
  run(async()=>{
    const data=await request('answer',{level,slot,tag,version:game.version});
    if(data.game){
      const wrong=data.game.errors>game.errors;
      game=data.game;
      render(wrong?'−2 pontos. Tente outra combinação.':'Correto! Faltam '+(game.tasks.length-game.solved.length)+'.');
      return;
    }
    const {failed,points}=data.result;
    const {score,done}=saved[level];
    const end=done===15;
    get('zones').replaceChildren();
    get('bank').replaceChildren();
    get('intro').textContent='';
    get('progress').value=done*sizes[level];
    get('stats').textContent=names[level]+' · '+score+' pts';
    get('message').textContent=failed?'Três erros. O nível foi reiniciado.':(end?'Nível concluído! ':'Missão concluída! ')+'+'+points+' pontos.';
    const next=get('next');
    next.hidden=false;
    next.textContent=failed?'Recomeçar nível':!end?'Próxima missão →':level<4?'Jogar '+names[level+1]+' →':'Voltar aos níveis';
    next.onclick=()=>end&&level===4?home():start(end?level+1:level);
    next.focus();
  });
}
if(location.protocol==='http:' || location.protocol==='https:') run(()=>request('logout'));
if(location.protocol==='file:') get('notice').textContent='Execute node server.js na pasta do jogo e abra http://127.0.0.1:3210.';
