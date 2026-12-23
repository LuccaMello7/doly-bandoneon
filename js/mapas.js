/* ================== Mapas ==================
   Uma sala para os três mapas: onde fica cada nota, cada acorde e cada escala. Os dois teclados são os do app (kb, com o mapa do
   instrumento da pessoa), e um piano embaixo mostra as mesmas notas. As contas também são as do app: as formas de acorde vêm de
   chordVoicings (js/acordes.js) e o caminho das escalas de fingerMelody (js/melodias.js), as mesmas das páginas acordes/ e escalas/.
   Estilos: css/mapas.css. Prefixo: mp- */
const mp = {modo:'notas', fole:'both', nota:60, bot:null, pc:9, tipo:'menor', harm:false, pos:{left:0, right:0}, mao:'right',
            toca:0, vez:0, casa:null, repete:store.get('mapaRepete', false), larg:{left:300, right:300}, nomes:'', roda:'', piano:{}, k:null};
const MP_MAOS = ['left', 'right'], MP_TIPOS = ['maior', 'menor', 'dom7'], MP_PRETAS = [1, 3, 6, 8, 10];
const mpLargo = ()=>innerWidth >= 1000, mpEl = id=>document.getElementById(id), mpLado = h=>h==='left' ? 'E' : 'D';
const mpDirs = ()=>mp.fole==='both' ? ['open', 'close'] : [mp.fole];
const mpEsc = ()=>mp.tipo==='menor' && mp.harm ? 'harmonica' : mp.tipo; // o tipo em SCALE_TYPES
const mpVel = ()=>tcVels.mapas || 1;

/* ---------- Teclados ---------- */
const mpOpcoes = h=>({
  getDir:()=>mp.fole==='close' ? 'close' : 'open', showLabels:()=>true, canSound:()=>mp.fole!=='both',
  caixa:()=>{ const w = mpEl('mpMao'+mpLado(h)).clientWidth; if(w) mp.larg[h] = Math.min(640, w); return mp.larg[h]; }, // a mão que o celular não mostra mede zero
  esticar:1.55, get alturaMax(){ return mpLargo() ? Math.max(210, innerHeight - 64 - 72 - (innerHeight<800 ? 112 : 144) - 72) : undefined; },
  rotuloHtml:b=>mpRotulo(b, h), onPress:b=>mpBotao(b, h),
});
mp.k = {left:kb(mpEl('mpKE'), 'left', mpOpcoes('left')), right:kb(mpEl('mpKD'), 'right', mpOpcoes('right'))};
const mpTecla = (h, b)=>mp.k[h].el.children[state.layout[h].indexOf(b)]; // o botão b na tela (nada, se o teclado ainda não foi desenhado)

// O nome da nota no mapa aberto: no acorde e na escala vale a grafia deles (Mi maior tem Sol♯, Lá♭ maior tem Mi♭)
function mpNome(m, curto){
  const pc = ((m % 12) + 12) % 12;
  if(mp.modo==='acordes' && CHORD_TYPES[mp.tipo].iv.some(i=>(mp.pc + i) % 12===pc)) return nomeNoAcorde(mp.pc, mp.tipo, pc, curto ? undefined : m);
  if(mp.modo==='escalas'){ const n = scaleNotes(mpEsc(), mp.pc, mp.pc + 12, 1, 'up').find(x=>x.midi % 12===pc); if(n) return spellName({midi:m, spell:n.spell}, !curto); }
  return curto ? noteNames()[pc] : noteName(m);
}
function mpRotulo(b){
  if(mp.fole!=='both') return mpNome(b[mp.fole]);
  const curto = mp.curto; // botão pequeno: as duas notas cabem sem a oitava
  return b.open===b.close ? mpNome(b.open, curto) : `<span class="mc-duas"><i class="a">${mpNome(b.open, curto)}</i><i class="f">${mpNome(b.close, curto)}</i></span>`;
}

/* ---------- Piano: de Dó2 a Si6, a extensão do bandoneon ---------- */
{
  const pi = mpEl('mpPiano'); let x = 0, arrasta = false;
  for(let m=36; m<=95; m++){
    const e = document.createElement('button'), preta = MP_PRETAS.includes(m % 12);
    e.type = 'button'; e.dataset.m = m; e.className = preta ? 'pr' : 'br'; e.tabIndex = -1; e.style.setProperty('--x', preta ? x : x++); e.append(document.createElement('span'));
    mp.piano[m] = e; pi.append(e);
  }
  pi.style.setProperty('--n', x);
  // com o mouse dá para correr pelas teclas; com o dedo, arrastar rola o piano e tocar escolhe
  const vai = e=>{ const a = document.elementFromPoint(e.clientX, e.clientY), k = a && a.closest('#mpPiano button'); if(k && +k.dataset.m!==mp.ult){ mp.ult = +k.dataset.m; mpNota(mp.ult); } };
  pi.addEventListener('pointerdown', e=>{ if(e.pointerType==='mouse'){ arrasta = true; mp.ult = 0; vai(e); } });
  addEventListener('pointermove', e=>{ if(arrasta) vai(e); }); addEventListener('pointerup', ()=>{ arrasta = false; });
  pi.addEventListener('click', e=>{ const k = e.target.closest('button'); if(k && +k.dataset.m!==mp.ult) mpNota(+k.dataset.m); mp.ult = 0; });
  pi.addEventListener('keydown', e=>{ // um lugar só no Tab; as setas andam de tecla em tecla
    const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0, k = e.target.closest('button'); if(!d || !k) return;
    e.preventDefault(); e.stopPropagation(); const prox = mp.piano[+k.dataset.m + d]; if(prox){ mpNota(+prox.dataset.m); prox.focus(); } });
}
mpEl('mpRolo').addEventListener('scroll', ()=>mpFios(), {passive:true});
const mpPiano = (m, ...cls)=>{ if(mp.piano[m]) mp.piano[m].classList.add(...cls); }; // um mapa editado pode sair da extensão do piano

/* ---------- O que a pessoa toca ---------- */
function mpNota(m){
  mpPara(); if(mp.modo!=='notas'){ mp.modo = 'notas'; }
  mp.nota = m; mp.bot = null; const tem = h=>state.layout[h].some(b=>b.open===m || b.close===m);
  if(!tem(mp.mao) && tem(mpOutra())) mp.mao = mpOutra();
  tcSoa(m, .9, m<57 ? 'left' : 'right'); mpPinta();
}
const mpOutra = ()=>mp.mao==='left' ? 'right' : 'left';
function mpBotao(b, h){
  const dirs = mpDirs(), vez = ++mp.vez; if(mp.toca && mp.modo==='notas') mpPara();
  if(mp.modo==='notas'){ mp.bot = {b, h}; mp.nota = null; mp.mao = h; mpPinta(); }
  if(mp.fole!=='both'){ mpPulsa(b, h, mp.fole); return; } // o som é o do próprio teclado, enquanto o botão está apertado
  // os dois lados do fole: no mapa de notas ouvem-se as duas, uma depois da outra; no acorde e na escala, a que está acesa
  const acesas = mp.modo==='notas' ? dirs : dirs.filter(d=>(mpTecla(h, b) || document.body).classList.contains('mp-'+d)), ds = acesas.length ? acesas : ['open'];
  const som = d=>{ tcSoa(b[d], .55, h); mpPulsa(b, h, d); }; som(ds[0]);
  if(ds.length>1 && b.open!==b.close) setTimeout(()=>{ if(vez===mp.vez && currentView==='mapas') som(ds[1]); }, 560);
}
function mpPulsa(b, h, d){
  if(movReduzido()) return;
  for(const e of [mpTecla(h, b), mp.piano[b[d]]]) if(e){ e.classList.remove('mp-soa'); void e.offsetWidth; e.style.setProperty('--luz', d==='open' ? 'var(--open)' : 'var(--close)'); e.classList.add('mp-soa'); setTimeout(()=>e.classList.remove('mp-soa'), 620); }
}

// a nota da vez, enquanto a escala toca: fica clara até a próxima, para dar para tocar junto
function mpAgora(b, h, d){ $$('#mpSala .mp-agora').forEach(e=>e.classList.remove('mp-agora')); if(b) for(const e of [mpTecla(h, b), mp.piano[b[d]]]) if(e) e.classList.add('mp-agora'); }

/* ---------- Formas e caminhos ---------- */
function mpForma(h, d){ const L = chordVoicings(h, d, mp.pc, mp.tipo); return {L, v:L[Math.min(mp.pos[h], L.length - 1)]}; }
// A escala numa oitava, na direção pedida: o fole só vira nas notas que não existem nela. Devolve [{btn, dir, midi}]
function mpCaminho(h, d){
  const ini = validStarts(mpEsc(), mp.pc, h, 1)[0]; if(ini==null) return [];
  const notes = scaleNotes(mpEsc(), mp.pc, ini, 1, 'up');
  notes.forEach((n, i)=>{ n.beats = i===notes.length-1 ? 2 : 1; if(state.layout[h].some(b=>b[d]===n.midi)) n.force = d; });
  const m = {notes, hand:h, bpm:120}; fingerMelody(m); return m.notes.filter(n=>n.btn);
}
// tônica, subdominante e dominante com sétima: os três acordes que andam juntos
const mpVolta = ({pc, tipo})=>[[pc, tipo==='menor' ? 'menor' : 'maior'], [(pc+5) % 12, tipo==='menor' ? 'menor' : 'maior'], [(pc+7) % 12, 'dom7']];

/* ---------- Roda: as quintas em volta; cada anel é um tipo ---------- */
const MP_QUI = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], MP_ANEL = {maior:[168, 234], menor:[108, 166], dom7:[56, 106]}, MP_SEG = Math.PI/6;
const mpPol = (r, a)=>[240 + r*Math.sin(a), 240 - r*Math.cos(a)].map(v=>+v.toFixed(1)); // no centro do anel de 480
const mpMeio = (pc, t)=>mpPol((MP_ANEL[t][0] + MP_ANEL[t][1])/2, MP_QUI.indexOf(t==='menor' ? (pc+3) % 12 : pc)*MP_SEG); // o menor fica junto do seu relativo maior
function mpFazRoda(){
  const esc = mp.modo==='escalas', chave = [mp.modo, state.names, state.lang].join(); if(mp.roda===chave) return; mp.roda = chave;
  const rot = (pc, x)=>!esc ? chordName(pc, x) : tonicLabel(x, pc) + (x==='menor' ? 'm' : '');
  const fala = (pc, x)=>`${esc ? tonicLabel(x, pc) : rootName(pc)} ${t((esc ? SCALE_TYPES : CHORD_TYPES)[x].name).toLowerCase()}`;
  mpEl('mpRoda').innerHTML = MP_TIPOS.filter(x=>!esc || x!=='dom7').map(x=>MP_QUI.map((q, k)=>{
    const [r0, r1] = MP_ANEL[x], a = (k-.5)*MP_SEG + .012, z = (k+.5)*MP_SEG - .012, pc = x==='menor' ? (q+9) % 12 : q, c = mpPol((r0+r1)/2, k*MP_SEG);
    return `<g class="mp-fat ${x}" role="button" tabindex="0" data-pc="${pc}" data-t="${x}" aria-label="${fala(pc, x)}"><path d="M${mpPol(r1, a)}A${r1} ${r1} 0 0 1 ${mpPol(r1, z)}L${mpPol(r0+2, z)}A${r0+2} ${r0+2} 0 0 0 ${mpPol(r0+2, a)}Z"/><text x="${c[0]}" y="${c[1]}">${rot(pc, x)}</text></g>`; }).join('')).join('') + '<g class="mp-liga"></g>';
}
function mpMarcaRoda(casa){
  const L = mp.modo==='acordes' ? mpVolta(casa) : [];
  $$('#mpRoda .mp-fat').forEach(f=>{ const pc = +f.dataset.pc, t = f.dataset.t, eu = pc===mp.pc && t===mp.tipo; f.classList.toggle('on', eu); f.classList.toggle('par', !eu && L.some(x=>x[0]===pc && x[1]===t)); f.setAttribute('aria-pressed', eu); });
  const a = mpMeio(casa.pc, casa.tipo);
  $('#mpRoda .mp-liga').innerHTML = L.filter(([p, t])=>p!==casa.pc || t!==casa.tipo).map(([p, t])=>{
    const b = mpMeio(p, t), dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy) || 1, f = Math.min(24, l*.3);
    return `<path pathLength="1" d="M${a[0]+dx/l*f} ${a[1]+dy/l*f}L${b[0]-dx/l*f} ${b[1]-dy/l*f}"/>`; }).join('');
}
function mpEscolheRoda(f){ mpPara(); mp.pc = +f.dataset.pc; mp.tipo = f.dataset.t; mp.pos = {left:0, right:0}; mpPinta(); if(mp.modo==='acordes') mpSoaAcorde(1.3); else mpToca(); }
mpEl('mpRoda').addEventListener('click', e=>{ const f = e.target.closest('.mp-fat'); if(f) mpEscolheRoda(f); });
mpEl('mpRoda').addEventListener('keydown', e=>{ const f = e.target.closest('.mp-fat'); if(f && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); e.stopPropagation(); mpEscolheRoda(f); } });

/* ---------- Pintar ---------- */
function mpPinta(){
  if(currentView!=='mapas') return;
  const sala = mpEl('mpSala'); Object.assign(sala.dataset, {mapa:mp.modo, fole:mp.fole, mao:mp.mao});
  const aperta = (id, k, v)=>$$(`#${id} button`).forEach(b=>b.setAttribute('aria-pressed', b.dataset[k]===v));
  aperta('mpModos', 'mapa', mp.modo); aperta('mpFole', 'f', mp.fole); aperta('mpTroca', 'm', mp.mao);
  $$('#mpVels button').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.v===mpVel()));
  const med = mp.k[mpLargo() ? 'right' : mp.mao].medidas(); mp.curto = !!med && med.dia<44;
  const nomes = [mp.modo, mp.modo==='notas' ? '' : mp.pc+mpEsc(), mp.fole, mp.curto, state.names, state.lang].join();
  if(nomes!==mp.nomes){ // os nomes só mudam com o mapa, o fole ou o acorde
    mp.nomes = nomes; for(const h of MP_MAOS) if(!mp.k[h].pendente) mp.k[h].refresh();
    for(const m in mp.piano){ mp.piano[m].firstChild.textContent = m % 12===0 ? noteName(+m) : mpNome(+m, true); mp.piano[m].setAttribute('aria-label', t('{} no piano', noteName(+m))); }
  }
  for(const h of MP_MAOS){ for(const e of mp.k[h].el.children) e.classList.remove('mp-open', 'mp-close', 'mp-raiz', 'mp-quieto'); mpEl('mpForma'+mpLado(h)).innerHTML = ''; }
  for(const m in mp.piano) mp.piano[m].classList.remove('mp-open', 'mp-close');
  mpEl('mpPosE').innerHTML = mpEl('mpPosD').innerHTML = ''; mpEl('mpOnde').innerHTML = ''; mpEl('mpHarmL').hidden = mp.modo!=='escalas' || mp.tipo!=='menor'; mpEl('mpHarm').checked = mp.harm;
  mpEl('mpTreinar').hidden = mp.modo!=='acordes'; if(mp.modo!=='notas') mpFazRoda();
  ({notas:mpPintaNotas, acordes:mpPintaAcordes, escalas:mpPintaEscalas})[mp.modo]();
  const foco = mp.piano[mp.bot ? mp.bot.b.open : mp.nota || 60] || mp.piano[60]; for(const m in mp.piano) mp.piano[m].tabIndex = mp.piano[m]===foco ? 0 : -1;
  mpBotaoOuvir(); requestAnimationFrame(mpFios);
}
function mpAcende(b, h, d, raiz){ const e = mpTecla(h, b); if(e) e.classList.add(...['mp-'+d, raiz && 'mp-raiz'].filter(Boolean)); if(mpLargo() || h===mp.mao) mpPiano(b[d], 'mp-'+d); } // no celular o piano mostra só a mão que está na tela
function mpAquieta(h, usa){ state.layout[h].forEach(b=>{ if(!usa.has(b)){ const e = mpTecla(h, b); if(e) e.classList.add('mp-quieto'); } }); }
function mpPintaNotas(){
  const tit = mpEl('mpTit'), sub = mpEl('mpSub'), dirs = mpDirs(), linha = (b, h, d, txt, fim)=>`<li><button type="button" data-id="${b.id}" data-h="${h}" data-d="${d}"><i class="${d}"></i><span>${txt}</span><b>${fim}</b></button></li>`;
  if(mp.bot){
    const {b, h} = mp.bot, uma = b.open===b.close; MP_MAOS.forEach(x=>mpAquieta(x, new Set([b])));
    tit.innerHTML = uma ? noteName(b.open) : `${noteName(b.open)} <small>${t('e')}</small> ${noteName(b.close)}`;
    sub.textContent = uma ? 'Este botão dá a mesma nota abrindo e fechando.' : 'Um botão, duas notas: a primeira abrindo, a segunda fechando.';
    dirs.forEach(d=>mpAcende(b, h, d)); mpEl('mpOnde').innerHTML = dirs.map(d=>linha(b, h, d, dirLabel(d), `<span translate="no">${noteName(b[d])}</span>`)).join(''); return;
  }
  const m = mp.nota, A = [];
  for(const h of MP_MAOS){ const usa = new Set(); for(const b of state.layout[h]) for(const d of dirs) if(b[d]===m){ mpAcende(b, h, d); A.push([b, h, d]); usa.add(b); } mpAquieta(h, usa); }
  const n = new Set(A.map(a=>a[0])).size; tit.textContent = noteName(m);
  sub.textContent = n ? plural(n, 'Só um botão dá esta nota.', `${n} botões dão esta nota.`) : mp.fole==='both' ? 'Esta nota não existe no seu mapa.' : mp.fole==='open' ? 'Esta nota não existe abrindo. Vire o fole.' : 'Esta nota não existe fechando. Vire o fole.';
  A.sort((a, b)=>(b[1]===mp.mao) - (a[1]===mp.mao) || (b[2]==='open') - (a[2]==='open'));
  mpEl('mpOnde').innerHTML = A.map(([b, h, d])=>linha(b, h, d, h==='left' ? 'Mão esquerda' : 'Mão direita', dirLabel(d).toLowerCase())).join('');
}
const mpTraco = (h, d, bs, fecha, i = 0)=>`<path class="${d}" style="--i:${i}" pathLength="1" d="M${bs.map(b=>{ const c = mp.k[h].centro(b); return c.x.toFixed(1)+' '+c.y.toFixed(1); }).join('L')}${fecha && bs.length>2 ? 'Z' : ''}"/>`;
function mpDesenha(h, svg){ const f = mpEl('mpForma'+mpLado(h)), m = mp.k[h].medidas(); if(!m) return; f.setAttribute('viewBox', `0 0 ${m.larg} ${m.alt}`); f.innerHTML = svg(); }
const mpRodeia = bs=>{ const cx = bs.reduce((s, b)=>s+b.x, 0)/bs.length, cy = bs.reduce((s, b)=>s+b.y, 0)/bs.length; return [...bs].sort((a, b)=>Math.atan2(a.y-cy, a.x-cx) - Math.atan2(b.y-cy, b.x-cx)); }; // em volta do centro: o contorno não se cruza
function mpPintaAcordes(){
  mpEl('mpTit').textContent = chordName(mp.pc, mp.tipo); mpEl('mpSub').innerHTML = `<span translate="no">${notasDoAcorde(mp.pc, mp.tipo).map(n=>n.nome).join(' · ')}</span>`;
  for(const h of MP_MAOS){
    const usa = new Set(), F = mpDirs().map(d=>[d, mpForma(h, d)]), n = Math.max(...F.map(f=>f[1].L.length));
    F.forEach(([d, {v}])=>{ if(v) v.btns.forEach(b=>{ usa.add(b); mpAcende(b, h, d, b[d] % 12===mp.pc); }); }); mpAquieta(h, usa);
    mpDesenha(h, ()=>F.map(([d, {v}])=>v ? mpTraco(h, d, mpRodeia(v.btns), true) : '').join(''));
    mpEl('mpPos'+mpLado(h)).innerHTML = n>1 ? `<button type="button" data-h="${h}" data-p="-1" aria-label="Posição anterior">‹</button><span>${`Posição ${mp.pos[h]+1} de ${n}`}</span><button type="button" data-h="${h}" data-p="1" aria-label="Próxima posição">›</button>` : !n ? '<span>Sem forma confortável nesta mão</span>' : '';
  }
  mpMarcaRoda(mp.casa || mp);
}
function mpPintaEscalas(){
  const T = SCALE_TYPES[mpEsc()]; let vira = false;
  mpEl('mpTit').textContent = `${tonicLabel(mpEsc(), mp.pc)} ${t(T.name).toLowerCase()}`;
  for(const h of MP_MAOS){
    const usa = new Set(), C = mpDirs().map(d=>[d, mpCaminho(h, d)]);
    C.forEach(([d, L])=>L.forEach((n, i)=>{ usa.add(n.btn); mpAcende(n.btn, h, n.dir, i===0); if(n.dir!==d) vira = true; })); mpAquieta(h, usa);
    mpDesenha(h, ()=>C.map(([, L])=>L.slice(1).map((n, i)=>mpTraco(h, n.dir, [L[i].btn, n.btn], false, i)).join('')).join(''));
    mpEl('mpPos'+mpLado(h)).innerHTML = C.some(c=>c[1].length) ? `<button type="button" class="mp-esta" data-h="${h}">Ouvir esta mão</button>` : '<span>Não cabe inteira nesta mão</span>';
  }
  mpEl('mpSub').textContent = vira ? 'Comece no botão com o anel. Onde a cor muda, o fole vira.' : 'Comece no botão com o anel e suba.';
  mpMarcaRoda(mp);
}
// Os fios do mapa de notas: da tecla do piano até cada botão que dá a nota
function mpFios(){
  const sv = mpEl('mpFios'); let s = '';
  if(currentView==='mapas' && mp.modo==='notas'){
    const R = mpEl('mpSala').getBoundingClientRect(), L = [];
    if(mp.bot) mpDirs().forEach(d=>L.push([mp.bot.b, mp.bot.h, d])); else for(const h of MP_MAOS) for(const b of state.layout[h]) for(const d of mpDirs()) if(b[d]===mp.nota) L.push([b, h, d]);
    for(const [b, h, d] of L){
      const e = mpTecla(h, b), p = mp.piano[b[d]]; if(!e || !e.offsetParent || !p) continue;
      const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), x = r.left+r.width/2-R.left, y = r.bottom-R.top, px = q.left+q.width/2-R.left, py = q.top-R.top; if(px<-20 || px>R.width+20) continue;
      s += `<path class="${d}" pathLength="1" d="M${px} ${py+6}C${px} ${py-Math.min(110, (py-y)*.5)} ${x} ${py-Math.min(20, (py-y)*.3)} ${x} ${y+3}"/><circle class="${d}" cx="${px}" cy="${py+6}" r="4"/>`;
    }
  }
  if(sv.dataset.c!==s){ sv.dataset.c = s; sv.innerHTML = s; }
}

/* ---------- Ouvir e tocar junto ---------- */
const mpMaosQueTocam = ()=>mpLargo() ? MP_MAOS : [mp.mao];
function mpSoaAcorde(seg, maos = mpMaosQueTocam()){ const d = mpDirs()[0]; for(const h of maos){ const {v} = mpForma(h, d); if(v) v.btns.forEach(b=>{ tcSoa(b[d], seg, h); mpPulsa(b, h, d); }); } }
function mpPara(){ mp.vez++; if(mp.toca){ mp.toca = 0; tcCala(); mpAgora(); if(mp.casa){ Object.assign(mp, mp.casa); mp.casa = null; mp.pos = {left:0, right:0}; mpPinta(); } } mpBotaoOuvir(); }
function mpBotaoOuvir(){
  const b = mpEl('mpOuvir'), v = mpVolta(mp.casa || mp), nome = ([p, x])=>chordName(p, x), diz = !mp.toca ? [t(mp.modo==='acordes' ? 'Ouvir a volta' : 'Ouvir a escala'), mp.modo==='acordes' ? [...v, v[0]].map(nome).join(' ') : ''] : [t('Parar'), ''];
  b.classList.toggle('rodando', !!mp.toca); b.innerHTML = `${diz[0]}${diz[1] ? ` <small>${diz[1]}</small>` : ''}`;
}
// Os passos de uma passada: quanto dura cada um a 1× e o que faz. O último passo (o fim) só toca quando não vai repetir.
function mpPassos(){
  if(mp.modo==='acordes'){ const v = mpVolta(mp.casa), passo = ([pc, tipo])=>({ms:1500, toca:s=>{ mp.pc = pc; mp.tipo = tipo; mp.pos = {left:0, right:0}; mpPinta(); mpSoaAcorde(s*.92); }}); return {ida:v.map(passo), fim:passo(v[0])}; }
  const h = mp.mao, L = mpCaminho(h, mpDirs()[0]), passo = n=>({ms:500, toca:s=>{ tcSoa(n.midi, s*.94, h); mpAgora(n.btn, h, n.dir); mpPulsa(n.btn, h, n.dir); }}); if(!L.length) return {ida:[], fim:null};
  return {ida:[...L, ...L.slice(1, -1).reverse()].map(passo), fim:{...passo(L[0]), ms:1000}};
}
async function mpToca(){
  if(mp.toca){ mpPara(); return; }
  const eu = mp.toca = ++mp.vez, vale = ()=>mp.toca===eu && currentView==='mapas'; if(mp.modo==='acordes') mp.casa = {pc:mp.pc, tipo:mp.tipo};
  mpBotaoOuvir(); mpLevaAoTeclado(); await carregarSons(); if(!vale()) return;
  const {ida, fim} = mpPassos(); let hora = performance.now();
  // a velocidade é lida a cada passo: mudou no meio, a próxima nota já vem no tempo novo. O relógio soma os passos e não atrasa.
  const anda = async p=>{ const dt = p.ms/mpVel(); p.toca(dt/1000); hora += dt; await new Promise(r=>setTimeout(r, Math.max(0, hora - performance.now()))); };
  do { for(const p of ida){ await anda(p); if(!vale()) return; } } while(mp.repete && ida.length);
  if(fim){ await anda(fim); if(!vale()) return; }
  mpPara();
}
// no celular a roda fica acima dos botões: ao tocar, a tela desce até a mão ficar inteira à vista
function mpLevaAoTeclado(){
  if(mpLargo() || mp.modo==='notas') return;
  const r = mp.k[mp.mao].el.getBoundingClientRect(), baixo = innerHeight - 96; if(r.height && r.bottom>baixo) scrollBy({top:r.bottom - baixo, behavior:movReduzido() ? 'auto' : 'smooth'});
}

/* ---------- Controles ---------- */
function mpMapa(modo, pc, tipo){
  mpPara(); const antes = mp.modo; mp.modo = modo;
  if(modo!=='notas'){ if(pc!=null) Object.assign(mp, {pc, harm:tipo==='harmonica', tipo:tipo==='harmonica' ? 'menor' : tipo, pos:{left:0, right:0}}); else if(antes!==modo && mp.tipo==='dom7' && modo==='escalas') mp.tipo = 'maior'; if(antes==='notas' && mp.fole==='both') mp.fole = 'open'; } // o tom continua o mesmo ao ir do acorde para a escala
  mpPinta();
}
function mpFole(d){ mpPara(); mp.fole = d; mpPinta(); mp.k.left.retune(); mp.k.right.retune(); }
function mpMao(h){ mpPara(); mp.mao = h; mpEl('mpSala').dataset.mao = h; mpMede(); }
const mpNoClique = (id, f)=>{ mpEl(id).onclick = e=>{ const b = e.target.closest('button'); if(b) f(b); }; };
mpEl('mpVels').innerHTML = TC_VELS.map(v=>`<button type="button" data-v="${v}">${tcNum(v)}×</button>`).join('');
mpEl('mpTreinar').onclick = ()=>{ mpPara(); chDoMapa(mp.pc, mp.tipo); }; // consultar é aqui, tocar e treinar é em Tocar
mpNoClique('mpModos', b=>mpMapa(b.dataset.mapa)); mpNoClique('mpFole', b=>mpFole(b.dataset.f)); mpNoClique('mpTroca', b=>mpMao(b.dataset.m));
mpNoClique('mpVels', b=>{ tcVels.mapas = +b.dataset.v; store.set('tcVels', tcVels); $$('#mpVels button').forEach(x=>x.setAttribute('aria-pressed', x===b)); });
mpNoClique('mpOnde', b=>{ const h = b.dataset.h, d = b.dataset.d, x = state.layout[h].find(q=>q.id===b.dataset.id); if(mp.mao!==h) mpMao(h); tcSoa(x[d], .9, h); mpPulsa(x, h, d); });
for(const id of ['mpPosE', 'mpPosD']) mpNoClique(id, b=>{
  const h = b.dataset.h; if(!b.dataset.p){ mpPara(); mp.mao = h; mpToca(); return; }
  mpPara(); const n = Math.max(...mpDirs().map(d=>mpForma(h, d).L.length)), p = b.dataset.p; mp.pos[h] = (mp.pos[h] + +p + n) % n; mpPinta(); mpSoaAcorde(1.3, [h]); $(`#${id} [data-p="${p}"]`).focus({preventScroll:true});
});
mpEl('mpOuvir').onclick = mpToca;
mpEl('mpRepete').checked = mp.repete; mpEl('mpRepete').onchange = e=>{ mp.repete = e.target.checked; store.set('mapaRepete', mp.repete); };
mpEl('mpHarm').onchange = e=>{ mpPara(); mp.harm = e.target.checked; mpPinta(); };

/* ---------- Medir e abrir ---------- */
function mpMede(){ // refaz os teclados que mudaram de tamanho ou acabaram de aparecer
  if(currentView!=='mapas') return; construirPendentes();
  for(const h of MP_MAOS){ const k = mp.k[h]; if(!k.pendente && k.el.offsetParent && !k.held.size && k.mudouMedida()) k.build(); }
  mpPinta();
}
function mpCentraPiano(){ const r = mpEl('mpRolo'), e = mp.piano[mp.bot ? mp.bot.b.open : mp.nota || 60]; if(e && r.scrollWidth>r.clientWidth) r.scrollLeft = e.offsetLeft - r.clientWidth/2 + e.offsetWidth/2; }
function mpRedesenha(){ mp.nomes = mp.roda = ''; mpEl('mpVels').querySelectorAll('button').forEach(b=>{ b.textContent = tcNum(+b.dataset.v)+'×'; }); mpPinta(); } // idioma, nomes das notas ou mapa dos botões
if('ResizeObserver' in window) new ResizeObserver(()=>mpMede()).observe(mpEl('mpSala')); else addEventListener('resize', mpMede);
ganchosAba.push((nova, antes)=>{ if(antes==='mapas' && nova!=='mapas') mpPara(); if(nova==='mapas'){ mpMede(); mpCentraPiano(); } });
// Endereços: #mapa-notas, #mapa-acordes, #mapa-escalas, e um acorde ou escala certos: #mapa-acordes-9-menor (vindo das páginas acordes/ e escalas/)
function mpPeloEndereco(h){
  const m = h.match(/^mapa-(notas|acordes|escalas)(?:-(\d+)-([a-z0-9]+))?$/); if(!m) return false;
  const vale = m[2]!=null && +m[2]<12 && (m[1]==='acordes' ? MP_TIPOS : ['maior', 'menor', 'harmonica']).includes(m[3]);
  go('mapas'); mpMapa(m[1], vale ? +m[2] : null, m[3]); return true;
}
document.addEventListener('click', e=>{ const a = e.target.closest && e.target.closest('[data-mapa-ir]'); if(a){ e.preventDefault(); mpPeloEndereco('mapa-'+a.dataset.mapaIr); } });
