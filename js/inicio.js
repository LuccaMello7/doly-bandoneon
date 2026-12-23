/* ================== Tela Início: "Um dia no pampa" ================== */
// Uma paisagem só, presa na tela: rolar a página muda a hora (do amanhecer à noite, e amanhece de novo), e o gaúcho
// (js/gaucho.js) anda de cena em cena. Quem chega primeiro lê e ouve o que é o bandoneon, depois tem três teclados que tocam de verdade; quem já praticou
// (classe "volta", posta por renderInicio) tem três: os 5 minutos de hoje, a parada em que está e as portas das áreas.
// Para quem volta, o céu segue o relógio. Visual em css/inicio.css; regras em DESIGN.md, "Início: um dia no pampa".

const iniSec = $('#v-inicio'), iniVolta = () => iniSec.classList.contains('volta'), iniCel = () => innerWidth<1000;
const iniEspera = ms => new Promise(r=>setTimeout(r, ms));

/* ---------- O gaúcho: age, fala no balão e, se a voz estiver ligada, em voz alta ---------- */
const iniG = criarGaucho($('#iniGauCv')), iniRede = navigator.connection || {}, iniLeve = iniRede.saveData || /2g|3g/.test(iniRede.effectiveType || '');
let iniTCalmo = 0, iniTVoz = 0;
const iniCalmo = (ms=900) => { clearTimeout(iniTCalmo); iniTCalmo = setTimeout(()=>iniG.jeito('parado'), ms); };
// a frase no balão; com aviso=true ela também chega ao leitor de tela (as que dizem o que fazer)
function iniDiz(pt, aviso){
  const b = $('#iniBalao'), txt = pt ? t(pt) : ''; if(aviso) $('#iniAviso').textContent = txt;
  if(b.dataset.pt===pt && b.textContent===txt) return;
  b.dataset.pt = pt; b.textContent = txt; b.classList.remove('novo'); void b.offsetWidth; b.classList.add('novo');
}
// a voz espera a nota acabar: nunca fala por cima do que a pessoa toca
function iniFalaDepois(chave, ms=600){ clearTimeout(iniTVoz); iniTVoz = setTimeout(()=>{ if(!iniTeclados.some(k=>k.ativos.size)) ecoVoz(chave); }, ms); }
// Os quadros dele (2 a 4 MB) vêm só depois que a página terminou de abrir; até lá, e em rede lenta ou sem animação, fica a foto
function iniChamaGaucho(){ if(iniLeve || movReduzido() || currentView!=='inicio') return; carregarGaucho().then(ok=>{ if(ok && currentView==='inicio') iniG.sauda(); }); }
addEventListener('load', ()=>setTimeout(iniChamaGaucho, 1200));
iniSec.addEventListener('pointerdown', ()=>{ if(!iniLeve && ecoCfg.voz) carregarFalas(); }, {once:true});
$('#iniGauBt').onclick = ()=>{ ac(); iniG.jeito('fala'); iniDiz('Muy bueno!'); if(ecoCfg.voz) gauchoVoz(); iniCalmo(1250); };

/* ---------- Um teclado pequeno, de uma mão, com os nomes sempre à vista ---------- */
// O mapa é o da pessoa (state.layout). Tocar segura a nota, como no Teclado. aoTocar(id, midi) conta o que foi tocado.
const iniTeclados = [];
function iniTeclado(id, mao, aoTocar){
  const el = $(id), cx = el.closest('.pp-kbx'), rot = cx.querySelector('.pp-fole'), chave = `kb-ini${iniTeclados.length}-`;
  let L = [], ks = {};
  const k = {hand:mao, dir:'open', ativos:new Set(),
    botao: b => ks[b], midi: b => L.find(x=>x.id===b)[k.dir],
    acha: (m, dir='open') => { const b = L.find(x=>x[dir]===m); return b ? b.id : null; },
    monta(){
      if(L===state.layout[mao] && el.children.length) return;
      L = state.layout[mao]; ks = {}; el.innerHTML = '';
      for(const b of L){
        const d = document.createElement('button'); d.type = 'button'; d.className = 'pp-k'; d.dataset.b = b.id; ks[b.id] = d; el.appendChild(d);
        d.addEventListener('pointerdown', e=>{ e.preventDefault(); if(d.setPointerCapture) d.setPointerCapture(e.pointerId); k.tocar(b.id); });
        for(const ev of ['pointerup','pointercancel','lostpointercapture']) d.addEventListener(ev, ()=>k.soltar(b.id));
        d.addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && !e.repeat){ e.preventDefault(); e.stopPropagation(); k.tocar(b.id); } });
        d.addEventListener('keyup', e=>{ if(e.key==='Enter' || e.key===' ') k.soltar(b.id); });
      }
      k.rotula(false); k.mede();
    },
    mede(){
      const w = el.clientWidth; if(!w || !L.length) return;
      const mx = Math.max(...L.map(b=>b.x)), my = Math.max(...L.map(b=>b.y)), d = Math.min(w/(mx+1)*.88, 62), s = (w-d)/mx, sy = s*1.1;
      el.style.setProperty('--d', d + 'px'); el.style.height = my*sy + d + 4 + 'px';
      for(const b of L){ ks[b.id].style.left = b.x*s + 'px'; ks[b.id].style.top = b.y*sy + 'px'; }
    },
    // trocar o fole troca os nomes em cascata, da esquerda para a direita
    rotula(animar){
      cx.dataset.fole = k.dir; rot.textContent = t(k.dir==='open' ? 'Abrindo' : 'Fechando');
      for(const b of L){ const d = ks[b.id], txt = noteName(b[k.dir]); d.setAttribute('aria-label', t('{} abrindo, {} fechando', noteName(b.open), noteName(b.close)));
        if(animar && !movReduzido()) setTimeout(()=>{ d.textContent = noteName(b[k.dir]); }, b.x*28); else d.textContent = txt; }
    },
    fole(dir){ // a nota segurada passa para o outro lado, como no instrumento
      if(dir===k.dir) return; k.ativos.forEach(b=>stopVoice(chave + b, true)); k.dir = dir; k.rotula(true); k.ativos.forEach(b=>startVoice(chave + b, k.midi(b), mao));
    },
    alvo(b){ el.querySelectorAll('.alvo').forEach(x=>x.classList.remove('alvo')); if(b && ks[b]) ks[b].classList.add('alvo'); },
    marca(b, c, ms=320){ const d = ks[b]; if(!d) return; d.classList.add(c); setTimeout(()=>d.classList.remove(c), ms); },
    tocar(b){
      if(k.ativos.has(b) || !ks[b]) return; contarFunil('tocou'); clearTimeout(iniTVoz); gauchoCala(); iniParaOde();
      k.ativos.add(b); ks[b].classList.add('toca'); startVoice(chave + b, k.midi(b), mao); anelToque(ks[b]); vibrar('toque');
      iniG.sopra(k.dir, .45); iniCalmo(); aoTocar(b, k.midi(b));
    },
    soltar(b){ if(!k.ativos.delete(b)) return; ks[b].classList.remove('toca'); stopVoice(chave + b); },
  };
  tocarMaisPerto(el, ()=>L.map(b=>({el:ks[b.id], press:e=>{ e.preventDefault(); k.tocar(b.id); }, release:()=>k.soltar(b.id)})));
  if('ResizeObserver' in window) new ResizeObserver(k.mede).observe(el);
  iniTeclados.push(k); k.monta(); return k;
}
const iniSoltarTudo = () => iniTeclados.forEach(k=>[...k.ativos].forEach(k.soltar));
window.addEventListener('blur', iniSoltarTudo);

// A Ode à Alegria (Beethoven, domínio público), do repertório: a primeira frase, com o fole e o botão sugeridos pelo app
let iniOdeNotas = null;
function iniOde(){
  if(iniOdeNotas) return iniOdeNotas;
  const m = parseMelody(melodiaPronta('ode')); buildTimeline(m); fingerMelody(m);
  let soma = 0; iniOdeNotas = m.notes.filter(n=>!n.rest && n.btn && (soma += n.beats) <= 16).map(n=>({midi:n.midi, dir:n.dir, beats:n.beats, id:n.btn.id}));
  return iniOdeNotas;
}
// as quatro primeiras notas dela, todas abrindo o fole (Mi, Mi, Fá, Sol)
const iniQuatro = () => iniOde().slice(0, 4).map(n=>({midi:n.midi, id:n.dir==='open' ? n.id : iniOla1.acha(n.midi)}));

/* ---------- Cena 1: o que é o bandoneon ----------
   Uma frase, três coisas que há aqui e o som: o gaúcho toca o começo de La Cumparsita, do repertório (domínio público) */
let iniCumpNotas = null;
function iniCump(){
  if(iniCumpNotas) return iniCumpNotas;
  const m = parseMelody(melodiaPronta('cumparsita')); buildTimeline(m); fingerMelody(m);
  let soma = 0; return iniCumpNotas = m.notes.filter(n=>(soma += n.beats) <= 8); // quatro compassos, com as pausas
}
$('#iniOuvir1').onclick = async ()=>{
  if(iniToca.tocando){ iniParaOde(); iniCalmo(200); return; }
  const eu = ++iniToca.vez, bt = $('#iniOuvir1'); iniToca.tocando = true; bt.textContent = SF ? 'Parar' : 'Afinando…'; ac(); gauchoCala(); await carregarSons();
  if(eu!==iniToca.vez) return; bt.textContent = 'Parar'; $('#iniGratis').hidden = true; $('#iniTrecho').hidden = false; contarUso('ouviu-inicio');
  for(const n of iniCump()){ const seg = n.beats*60/66; if(!n.rest){ playNote(n.midi, seg*.92, 'right'); iniG.sopra(n.dir, seg); } await iniEspera(seg*1000); if(eu!==iniToca.vez) return; }
  iniParaOde(); iniG.jeito('festa'); iniCalmo(1500);
};
// "Nunca toquei" já responde a primeira das três perguntas (js/trilha.js)
$('#iniNunca').onclick = ()=>{
  if(perfilAluno() || etapasDoAluno().some(e=>e.feito())){ irParaEtapa(); return; }
  abrirBoasVindas(irParaEtapa); $('#bvForm [name="exp"][value="nunca"]').checked = true; bvMostrar(1);
};

/* ---------- Cena 2: o primeiro minuto ----------
   Um botão; o mesmo botão com o fole fechando (outra nota: o bisonoro); quatro notas da Ode. Vem antes de qualquer pergunta:
   as três perguntas (js/trilha.js) abrem no botão verde. Segurar o botão e trocar o fole também conta. */
const iniGuia = {passo:0, qi:0, alvo:null};
const iniOla1 = iniTeclado('#iniKbOla', 'right', (id, midi)=>{
  if(iniGuia.passo===0 && id===iniGuia.alvo && iniOla1.dir==='open'){ iniGuia.passo = 1; iniOla1.alvo(); $('#iniFole').classList.add('chama'); iniDiz('Isso! Agora fecha o fole.', true); iniFalaDepois('isso'); }
  else if(iniGuia.passo===1 && id===iniGuia.alvo && iniOla1.dir==='close') iniGuiaBisonoro();
  else if(iniGuia.passo===2 && iniOla1.dir==='open' && midi===iniQuatro()[iniGuia.qi].midi){
    if(++iniGuia.qi===4){ iniGuia.passo = 3; iniOla1.alvo(); iniG.jeito('festa'); iniDiz('Bah, que lindo! Isso já é Beethoven.', true); iniFalaDepois('lindo'); iniCalmo(2600); }
    else iniOla1.alvo(iniQuatro()[iniGuia.qi].id); }
  iniGuiaRender();
});
function iniGuiaBisonoro(){
  iniGuia.passo = 2; iniGuia.qi = 0; iniOla1.alvo(); iniDiz('Viu? O mesmo botão deu outra nota. Abre de novo!', true); $('#iniFole').classList.add('chama');
  if(!store.get('guiaInicio', false)){ store.set('guiaInicio', true); contarUso('guia-inicio'); renderTrilha(); }
}
function iniGuiaRender(){ $('#iniToqueAcoes').hidden = iniGuia.passo<2; $$('#iniPassos li').forEach((l, i)=>{ l.classList.toggle('on', i===iniGuia.passo); l.classList.toggle('ok', i<iniGuia.passo); }); }
function iniGuiaComeca(){
  const R = state.layout.right, b = R.find(x=>x.open===60 && x.close!==60) || R.find(x=>x.open!==x.close) || R[0];
  Object.assign(iniGuia, {passo:0, qi:0, alvo:b.id}); $('#iniFole').classList.remove('chama'); iniOla1.fole('open'); iniOla1.alvo(b.id); iniGuiaRender();
}
// O fole da cena do primeiro minuto: a chave na tela ou a barra de espaço (js/atalhos.js)
function iniTrocaFole(){
  iniOla1.fole(iniOla1.dir==='open' ? 'close' : 'open'); $('#iniFole').classList.remove('chama'); if(iniG.est!=='festa') iniG.sopra(iniOla1.dir, .5); iniCalmo();
  if(iniGuia.passo===1 && iniOla1.dir==='close'){ if(iniOla1.ativos.has(iniGuia.alvo)) iniGuiaBisonoro(); else { iniOla1.alvo(iniGuia.alvo); iniDiz('Toca o mesmo botão.', true); } }
  else if(iniGuia.passo===2 && iniOla1.dir==='open'){ iniOla1.alvo(iniQuatro()[iniGuia.qi].id); iniDiz('Segue a luz: quatro notas.', true); }
  iniGuiaRender();
}
$('#iniFole').onclick = ()=>{ ac(); iniTrocaFole(); };

/* ---------- O caminho: uma lâmpada por parada, em quatro partes ---------- */
const INI_PARTES = [
  {t:'Primeiros botões', ids:['conhecer','teclado','bisonoro','microfone','academia','fole']},
  {t:'Ouvido e mapa dos botões', ids:['encontre','ouvido','eco','escala']},
  {t:'Ler música', ids:['teoria-pauta','leitura','teoria-tempo','ritmo','acordes']},
  {t:'Repertório', ids:['melodia','tango','duas','final']},
];
const iniCam = {es:[], atual:0, sel:0};
function iniCaminho(es, n, atual){
  const voltou = iniVolta(), N = es.length; Object.assign(iniCam, {es, atual, sel:atual<0 ? N-1 : atual});
  $('#iniCamTit').textContent = !voltou ? 'Do primeiro botão ao primeiro tango.' : atual<0 ? 'Todas as lâmpadas acesas.' : t('Você está na parada {} de {}.', atual+1, N);
  $('#iniCamSub').textContent = !voltou ? t('São {} paradas. Cada uma acende uma lâmpada, e o app sempre mostra qual é a próxima.', N)
    : atual<0 ? 'Caminho completo! A Medalha Doly Costa é sua.' : n ? t(plural(n, 'Já é {} lâmpada acesa. A próxima é esta aqui.', 'Já são {} lâmpadas acesas. A próxima é esta aqui.'), n) : 'A primeira lâmpada está esperando por você.';
  const partes = INI_PARTES.map(p=>({t:p.t, l:es.filter(e=>p.ids.includes(e.id))})).filter(p=>p.l.length);
  $('#iniParadas').style.gridTemplateColumns = iniCel() ? '' : partes.map(p=>p.l.length + 'fr').join(' ');
  $('#iniParadas').innerHTML = partes.map(p=>`<div><div>${p.l.map(e=>{ const i = es.indexOf(e), y = Math.sin(i/Math.max(1, N-1)*Math.PI*2.1 + .5)*26 + 28;
    return `<button type="button" class="pp-lamp${e.feito() ? ' acesa' : ''}" style="--y:${y.toFixed(1)}px" data-i="${i}" aria-label="${escHtml(`${i+1}. ${t(e.t)}`)}"></button>`; }).join('')}</div><h3>${p.t}</h3></div>`).join('');
  iniParada(iniCam.sel); iniFio();
}
function iniParada(i){
  const e = iniCam.es[i]; if(!e) return; iniCam.sel = i;
  $$('#iniParadas .pp-lamp').forEach((l, x)=>l.setAttribute('aria-pressed', x===i));
  $('#iniParadaTit').textContent = `${i+1}. ${t(e.t)}`; $('#iniParadaTxt').textContent = e.d;
  const b = $('#iniParadaBt'), feita = e.feito(); b.hidden = !feita && i!==iniCam.atual;
  b.textContent = feita ? 'Revisar' : i===0 ? 'Começar' : 'Continuar'; b.classList.toggle('vez', !feita);
}
$('#iniParadas').addEventListener('click', e=>{ const l = e.target.closest('.pp-lamp'); if(l) iniParada(+l.dataset.i); });
$('#iniParadaBt').onclick = ()=>{ if(iniCam.sel===iniCam.atual) $('#heroCta').click(); else iniCam.es[iniCam.sel].ir(); };
// o fio que liga as lâmpadas, de uma ponta à outra da tela (só no computador)
function iniFio(){
  const el = $('#iniEstrada'), o = el.getBoundingClientRect(), ls = $$('#iniParadas .pp-lamp'); if(!o.width || iniCel() || !ls.length) return;
  const q = ls.map(l=>{ const r = l.getBoundingClientRect(); return [r.left - o.left + r.width/2, r.top - o.top + 8]; });
  q.unshift([-o.left - 20, q[0][1] - 24]); q.push([innerWidth - o.left, q[q.length-1][1] - 50]);
  el.querySelector('path').setAttribute('d', iniCurva(q));
}
const iniCurva = q => 'M' + q[0] + q.slice(1).map((p, i)=>{ const a = q[i], x = (a[0] + p[0])/2; return 'C' + [x, a[1], x, p[1], ...p].join(' '); }).join('');
if('ResizeObserver' in window) new ResizeObserver(iniFio).observe($('#iniEstrada'));

/* ---------- Cena 3: a melodia é uma coxilha ---------- */
const iniMorroEl = $('#iniMorro'), iniToca = {vez:0, tocando:false};
function iniMorro(){
  const w = iniMorroEl.clientWidth, h = iniMorroEl.clientHeight; if(!w) return;
  const O = iniOde(), tot = O.reduce((s, n)=>s + n.beats, 0), u = w/(tot + .4), y = m => h*.66 - (m-60)/7*h*.5; let x = u*.2;
  const p = O.map(n=>{ const r = {x, l:n.beats*u, y:y(n.midi), n}; x += r.l; return r; }), c = p.map(q=>[q.x + q.l/2, q.y + 26]);
  c.unshift([-w*.09, h+60]); c.push([w+10, c[c.length-1][1] - 20]); iniMorroEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
  iniMorroEl.innerHTML = `<path class="terra" d="${iniCurva(c)}L${w+10} ${h+60}Z"/>` + p.map((q, i)=>{ const nm = noteName(q.n.midi), meio = q.x + q.l/2;
    return `<g data-i="${i}" tabindex="0" role="button" aria-label="${nm}, ${t(q.n.dir==='open' ? 'abrindo' : 'fechando')}"><rect x="${q.x+2}" y="${q.y-17}" width="${Math.max(4, q.l-4)}" height="34" rx="${Math.max(2, Math.min(12, q.l/2-3))}" class="${q.n.dir}"/><text x="${meio}" y="${q.l<24 ? q.y-24 : q.y+5}">${q.l<42 ? nm.slice(0, -1) : nm}</text></g>`; }).join('');
}
if('ResizeObserver' in window) new ResizeObserver(()=>iniMorro()).observe(iniMorroEl);
function iniNota(i, seg){
  const n = iniOde()[i], g = iniMorroEl.querySelector(`[data-i="${i}"]`); iniMorroEl.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));
  if(g){ g.classList.add('on'); setTimeout(()=>g.classList.remove('on'), seg*1000); }
  playNote(n.midi, seg*.92, 'right'); iniG.sopra(n.dir, seg); $('#iniAgora').textContent = `${noteName(n.midi)} · ${t(n.dir==='open' ? 'Abrindo' : 'Fechando')}`;
}
function iniParaOde(){ if(!iniToca.tocando) return; iniToca.vez++; iniToca.tocando = false; $('#iniOuvir').textContent = 'Ouvir a Ode à Alegria'; $('#iniAgora').textContent = ''; $('#iniOuvir1').textContent = 'Ouvir o bandoneon'; $('#iniGratis').hidden = false; $('#iniTrecho').hidden = true; }
$('#iniOuvir').onclick = async ()=>{
  if(iniToca.tocando){ iniParaOde(); iniCalmo(200); return; }
  const eu = ++iniToca.vez; iniToca.tocando = true; $('#iniOuvir').textContent = 'Parar'; ac(); gauchoCala(); await carregarSons();
  for(let i = 0; i<iniOde().length && eu===iniToca.vez; i++){ const seg = iniOde()[i].beats*.5; iniNota(i, seg); await iniEspera(seg*1000); }
  if(eu===iniToca.vez){ iniParaOde(); iniG.jeito('festa'); iniCalmo(1500); }
};
const iniPegaNota = e => { const g = e.target.closest('g[data-i]'); if(!g) return; iniParaOde(); ac(); contarFunil('tocou'); iniNota(+g.dataset.i, .5); iniCalmo(); };
iniMorroEl.addEventListener('pointerdown', iniPegaNota);
iniMorroEl.addEventListener('keydown', e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); e.stopPropagation(); iniPegaNota(e); } });

/* ---------- Cena 4: três rodadas de RepeTCHÊ, com as quatro primeiras notas da Ode ---------- */
const iniJogo = {n:0, pos:0, vez:false, id:0};
$('#iniVaral').innerHTML = Array.from({length:8}, (_, i)=>`<i style="--y:${(Math.sin(i/7*Math.PI)*22 - 6).toFixed(0)}px"></i>`).join('');
const iniLamps = [...$('#iniVaral').children], iniEcoDiz = txt => { $('#iniEcoTxt').textContent = txt; };
const iniEco1 = iniTeclado('#iniKbEco', 'right', (id, midi)=>{
  if(!iniJogo.vez) return; const q = iniQuatro(), certo = q[iniJogo.pos];
  if(midi===certo.midi){ iniEco1.alvo(); iniEco1.marca(id, 'bom'); iniLamps[iniJogo.pos++].className = 'abre'; if(iniJogo.pos===iniJogo.n) iniPassou(); else iniLamps[iniJogo.pos].className = 'vez'; }
  else { iniEco1.marca(id, 'ruim'); iniG.jeito('triste'); iniDiz('Opa! É este aqui.', true); iniFalaDepois('opa'); iniEco1.alvo(certo.id); iniCalmo(1100); }
});
async function iniRodada(eu){
  const vivo = () => eu===iniJogo.id && currentView==='inicio';
  Object.assign(iniJogo, {vez:false, pos:0}); iniLamps.forEach(l=>{ l.className = ''; }); iniEcoDiz(t('Escute')); iniG.jeito('ouve'); iniDiz('Escuta bem…', true);
  await iniEspera((iniJogo.n===2 ? ecoVoz('escuta')*1000 : 0) + 350);
  for(let i = 0; i<iniJogo.n; i++){ if(!vivo()) return; const q = iniQuatro()[i]; iniLamps[i].classList.add('abre'); iniEco1.marca(q.id, 'toca', 400); playNote(q.midi, .42, 'right'); iniG.sopra('open', .42); await iniEspera(520); }
  if(!vivo()) return; iniLamps.forEach(l=>{ l.className = ''; }); iniLamps[0].className = 'vez';
  iniJogo.vez = true; iniEcoDiz(t('Sua vez: {} notas', iniJogo.n)); iniG.jeito('ouve'); iniDiz('Tua vez, tchê!', true); if(iniJogo.n===2) ecoVoz('tuavez');
}
async function iniPassou(){
  const eu = iniJogo.id; iniJogo.vez = false; iniG.jeito('festa'); await iniEspera(500); if(eu!==iniJogo.id) return;
  if(iniJogo.n<4){ iniDiz('Que ouvido, tchê!'); iniJogo.n++; await iniEspera(Math.max(700, ecoVoz(iniJogo.n===3 ? 'ouvido' : 'isso')*1000)); if(eu===iniJogo.id) iniRodada(eu); return; }
  iniG.jeito('fala'); iniDiz('Muy bueno!'); if(ecoCfg.voz) gauchoVoz(); iniCalmo(1250); iniJogo.n = 0; iniEcoDiz(t('Quatro notas de memória')); $('#iniEcoVai').textContent = 'De novo'; $('#iniEcoVai').disabled = false;
}
function iniEcoParar(){ iniJogo.id++; Object.assign(iniJogo, {n:0, pos:0, vez:false}); iniLamps.forEach(l=>{ l.className = ''; }); iniEco1.alvo(); iniEcoDiz(t('Experimente três rodadas aqui mesmo')); $('#iniEcoVai').disabled = false; }
$('#iniEcoVai').onclick = async ()=>{
  const eu = ++iniJogo.id; ac(); iniSoltarTudo(); $('#iniEcoVai').disabled = true; iniEcoDiz(t('Afinando…'));
  await Promise.all([carregarSons(), ecoCfg.voz && !iniLeve ? carregarFalas() : 0]); if(eu!==iniJogo.id) return; iniJogo.n = 2; iniRodada(eu);
};
$('#iniEcoJogar').onclick = ()=>{ go('eco'); ecoEscolher(ecoDoDia()); ecoDiz(t('Buenas! Te aprochega.')); if(ecoCfg.voz) carregarFalas().then(()=>{ if(currentView==='eco' && !eco.fase) ecoVoz('buenas'); }); };

/* ---------- Cena 5: a luz enfraquece (a ideia da Academia, com um botão da mão esquerda) ---------- */
const iniLuz = {n:0, alvo:null, t:0}, INI_LUZ = ['Toque o botão aceso.', 'De novo. Agora com menos luz.', 'Agora no escuro. Você lembra onde era?', 'Achou no escuro. É assim que se decora.'];
function iniLuzRender(txt){
  $$('#iniLuzes li').forEach((l, i)=>{ l.classList.toggle('on', i===iniLuz.n); l.classList.toggle('ok', i<iniLuz.n); });
  $('#iniKbLuz').dataset.l = iniLuz.n; $('#iniLuzTxt').textContent = t(txt || INI_LUZ[iniLuz.n]);
}
function iniLuzComeca(){ clearTimeout(iniLuz.t); const b = state.layout.left.find(x=>x.open===48) || state.layout.left[0]; iniLuz.n = 0; iniLuz.alvo = b.id; iniLuz1.alvo(b.id); iniLuzRender(); }
const iniLuz1 = iniTeclado('#iniKbLuz', 'left', id=>{
  if(iniLuz.n===3) return;
  if(id===iniLuz.alvo){ iniLuz1.marca(id, 'bom'); iniLuz.n++; if(iniLuz.n===3){ iniLuz1.alvo(); iniLuz.t = setTimeout(iniLuzComeca, 6000); } iniLuzRender(); }
  else { iniLuz1.marca(id, 'ruim'); if(iniLuz.n===2){ iniLuz.n = 1; iniLuzRender('Não era esse. A luz volta um pouco.'); } }
  $('#iniAviso').textContent = $('#iniLuzTxt').textContent;
});

/* ---------- A hora do dia e o lugar do gaúcho seguem a rolagem ----------
   h: hora (0 amanhece, .8 noite, 1 amanhece de novo) · x, a: onde ele fica e a altura dele (fração da tela) · sol: posição (%)
   luz: quanto ele aparece no escuro · galpao: 1 mostra o telhado · fala: a frase do balão */
const INI_CENAS = {
  ola:     {h:0,   x:.235, a:.84, sol:[24,42], fala:'Buenas! Te aprochega.', sauda:true},
  toque:   {h:.1,  x:.235, a:.8,  sol:[41,34], fala:'Agora tenta tu: toca o botão aceso.'},
  quem:    {h:.16, x:.235, a:.74, sol:[39,20], fala:'Por onde tu queres começar?'},
  caminho: {h:.2,  x:.87,  a:.47, sol:[89,24], fala:'É devagarinho que se chega.'},
  tocar:   {h:.42, x:.16,  a:.56, sol:[33,34], fala:'Escuta só a coxilha!'},
  eco:     {h:.62, x:.245, a:.82, sol:[46,60], fala:'Bora ver até onde tu lembras!', galpao:1},
  escuro:  {h:.8,  x:.8,   a:.7,  sol:[46,90], fala:'Apaga a luz, que tu já sabes!', luz:.34},
  doly:    {h:.92, x:.16,  a:.64, sol:[54,90], fala:'Esse aí é o mestre.', luz:.72, sauda:true},
  fim:     {h:1,   x:.8,   a:.74, sol:[57,56], fala:'Te aprochega!', sauda:true},
  hoje:    {h:.2,  x:.235, a:.8,  sol:[41,42], fala:'Que bom te ver de novo!', sauda:true},
  portas:  {h:.2,  x:1.3,  a:.4,  sol:[89,-20], fala:''},
};
const INI_CEU = [[0,'33244a','7d4a66','e0986c','6e4350','4a2e40','2a1a26'],[.2,'4b3560','8c5068','cf8a66','71444f','533242','2e1d29'],[.42,'43304f','8d4a50','dd9250','74433e','532f37','2e1c24'],[.62,'3c2745','7a3f4f','b5633f','5d3640','44283a','22141b'],[.8,'120d1c','1d1430','33213f','281a33','1d1326','120b17'],[.92,'150e1f','241832','4a2d42','33202f','241724','150d17'],[1,'3a2850','85506c','eaa87c','71454f','4f3044','2c1c28']]
  .map(l=>[l[0], ...l.slice(1).map(s=>[0,2,4].map(i=>parseInt(s.slice(i, i+2), 16)))]);
const iniMix = (a, b, k) => a + (b-a)*k, iniEntre = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
const iniHora = () => { const h = new Date().getHours(); return h>=6 && h<12 ? .2 : h>=12 && h<17 ? .42 : h>=17 && h<19 ? .62 : h===5 ? 0 : .82; };
const iniOnde = {cena:null, pede:0};
function iniAgenda(){ if(!iniOnde.pede && currentView==='inicio') iniOnde.pede = requestAnimationFrame(()=>{ iniOnde.pede = 0; iniAtualiza(); }); }
// Ele desliza até o lugar da cena: a roda do mouse anda aos pulos, ele não
const iniPe = {x:null, a:0, ax:0, aa:0, raf:0, t:0};
function iniAnda(x, a){
  Object.assign(iniPe, {ax:x, aa:a}); if(iniPe.x===null || movReduzido() || iniCel()){ Object.assign(iniPe, {x, a}); iniPisa(); return; }
  if(!iniPe.raf && (iniPe.x!==x || iniPe.a!==a)){ iniPe.t = performance.now(); iniPe.raf = requestAnimationFrame(iniPasso); }
}
function iniPasso(t){
  const k = 1 - Math.exp(-Math.min(.05, Math.max(0, (t-iniPe.t)/1000))/.13); iniPe.t = t; iniPe.x += (iniPe.ax-iniPe.x)*k; iniPe.a += (iniPe.aa-iniPe.a)*k;
  const perto = Math.abs(iniPe.ax-iniPe.x)<.0004 && Math.abs(iniPe.aa-iniPe.a)<.0004; if(perto){ iniPe.x = iniPe.ax; iniPe.a = iniPe.aa; }
  iniPisa(); iniPe.raf = perto || currentView!=='inicio' ? 0 : requestAnimationFrame(iniPasso);
}
function iniPisa(){ const g = $('#iniGau'); g.style.setProperty('--gx', iniPe.x.toFixed(4)); g.style.setProperty('--gh', iniPe.a.toFixed(4)); if(!iniCel()) g.hidden = iniPe.x>1.15; }
function iniAtualiza(){
  if(currentView!=='inicio') return;
  document.body.classList.toggle('ini-rolou', scrollY>24); // a barra do topo ganha o vidro quando há conteúdo por baixo
  const meio = innerHeight/2, volta = iniVolta(), real = iniHora();
  const c = $$('#v-inicio [data-cena]').filter(el=>el.offsetHeight).map(el=>{ const r = el.getBoundingClientRect(); return {el, m:r.top + r.height/2, ...INI_CENAS[el.dataset.cena], ...(volta ? {h:real} : {})}; });
  if(!c.length) return;
  let i = c.findIndex(q=>q.m>meio); if(i<0) i = c.length;
  const a = c[Math.max(0, i-1)], b = c[Math.min(c.length-1, i)], k = a===b ? 0 : iniEntre((meio - a.m)/(b.m - a.m)), f = iniEntre((k-.3)/.4), e = movReduzido() ? Math.round(k) : f*f*(3-2*f);
  // o céu
  const h = iniMix(a.h, b.h, k), j = Math.max(1, INI_CEU.findIndex(q=>q[0]>=h)), A = INI_CEU[j-1], B = INI_CEU[j], z = (h-A[0])/(B[0]-A[0]), M = $('#iniMundo').style, G = $('#iniGau').style;
  const cor = n => `rgb(${A[n].map((v, o)=>Math.round(iniMix(v, B[n][o], z)))})`;
  ['--c1','--c2','--c3','--m1','--m2'].forEach((v, n)=>M.setProperty(v, cor(n+1))); $('#iniChao').style.setProperty('--ch', cor(6));
  M.setProperty('--est', iniEntre(h<.97 ? (h-.6)*6 : (1-h)*20).toFixed(2)); M.setProperty('--sx', iniMix(a.sol[0], b.sol[0], e) + 'vw'); M.setProperty('--sy', iniMix(a.sol[1], b.sol[1], e) + 'vh');
  M.setProperty('--so', h>.72 && h<.94 ? 0 : .92); M.setProperty('--gal', iniMix(a.galpao||0, b.galpao||0, e).toFixed(3));
  // o gaúcho
  G.setProperty('--gl', iniMix(a.luz||1, b.luz||1, e).toFixed(2)); iniAnda(iniMix(a.x, b.x, e), iniMix(a.a, b.a, e));
  const cur = k<.5 ? a : b, nome = cur.el.dataset.cena, g = $('#iniGau');
  if(nome!==iniOnde.cena){ const antes = iniOnde.cena; iniOnde.cena = nome; iniParaOde(); if(antes==='eco' && iniJogo.id) iniEcoParar(); iniDiz(cur.fala); if(cur.sauda) iniG.sauda(); else iniG.jeito('parado'); }
  // no celular ele entra em cada cena, no lugar reservado (.pp-vaga)
  const vaga = iniCel() ? cur.el.querySelector('.pp-vaga') : null, pai = iniCel() ? vaga : iniSec;
  if(iniCel()) g.hidden = !vaga;
  if(pai && g.parentNode!==pai){ if(pai===iniSec) iniSec.insertBefore(g, $('#iniChao')); else pai.appendChild(g); }
}
function iniEstrelas(){
  const c = $('#iniEstrelas'), w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d'); let s = 7; const r = () => (s = s*16807%2147483647)/2147483647; g.fillStyle = '#fff';
  for(let i = 0; i<w*h/7000; i++){ g.globalAlpha = .25 + r()*.7; g.beginPath(); g.arc(r()*w, r()*h*.7, r()*1.3 + .3, 0, 7); g.fill(); }
}
addEventListener('scroll', iniAgenda, {passive:true});
let iniLarg = 0; // no celular a barra do navegador muda a altura a cada rolagem: só a largura refaz o desenho
addEventListener('resize', ()=>{ if(iniLarg!==innerWidth){ iniLarg = innerWidth; iniEstrelas(); if(iniCam.es.length) $('#iniParadas').style.gridTemplateColumns = iniCel() ? '' : INI_PARTES.map(p=>iniCam.es.filter(e=>p.ids.includes(e.id)).length).filter(Boolean).map(n=>n + 'fr').join(' '); } iniAgenda(); });

// Teclado do computador (js/controles.js): com o mapa ligado, as teclas tocam o teclado da cena que está na tela
const iniNaTela = () => iniVolta() ? null : {toque:iniOla1, eco:iniEco1, escuro:iniLuz1}[iniOnde.cena] || null;
const iniKb = {get right(){ const k = iniNaTela(); return k && k.hand==='right' ? k : undefined; }, get left(){ const k = iniNaTela(); return k && k.hand==='left' ? k : undefined; }};

/* ---------- Quem volta ---------- */
let iniNome = ''; // só o primeiro nome, de quem entrou com o Google (js/conta.js)
function iniSaudar(){
  const h = new Date().getHours(), parte = h>=5 && h<12 ? 0 : h>=12 && h<18 ? 1 : 2,
    quem = iniNome ? t(['Bom dia, {}!', 'Boa tarde, {}!', 'Boa noite, {}!'][parte], iniNome) : t(['Bom dia!', 'Boa tarde!', 'Boa noite!'][parte]);
  $('#iniOla').textContent = `${quem} ${t(typeof sessaoFeita==='function' && sessaoFeita() ? 'A sessão de hoje está feita.' : 'Hoje são só 5 minutos.')}`;
}
// es = etapas do aluno, n = feitas, atual = índice da próxima (-1: caminho completo). Chamada por renderTrilha (trilha.js).
function renderInicio(es, n, atual){
  const voltou = n>0 || Object.keys(state.progress.days||{}).length>0, mudou = voltou!==iniVolta();
  iniSec.classList.toggle('volta', voltou); $('#topoCtaTxt').textContent = voltou ? 'Continuar' : 'Começar'; $('#iniToqueTxt').textContent = $('#heroCtaTxt').textContent;
  iniCaminho(es, n, atual); iniSaudar();
  // a semana, uma lâmpada por dia, com as iniciais no idioma da página
  const L = (typeof IDIOMAS!=='undefined' && IDIOMAS[state.lang]) ? IDIOMAS[state.lang].html : 'pt-BR';
  $('#iniSemana').innerHTML = Array.from({length:7}, (_, k)=>{ const d = new Date(); d.setDate(d.getDate() - (6-k));
    return `<i class="${state.progress.days[dayKey(d)] ? 'on' : ''}" style="--y:${(Math.sin(k/6*Math.PI)*20 - 6).toFixed(0)}px"><small>${k===6 ? t('hoje') : d.toLocaleDateString(L, {weekday:'narrow'})}</small></i>`; }).join('');
  const rec = recordeDias(); $('#iniRecorde').textContent = rec>streak() ? t('Recorde: {} dias', rec) : ''; // só quando há um recorde a alcançar
  if(typeof renderSessao==='function') renderSessao(); // Praticar 5 minutos (js/sessao.js)
  if(mudou) iniOnde.cena = null;
  iniAgenda();
}
$('#iniIdiomas').addEventListener('click', e=>{ const b = e.target.closest('[data-lang]'); if(b) irParaIdioma(b.dataset.lang); });
$$('#iniIdiomas [data-lang]').forEach(b=>b.toggleAttribute('aria-current', b.dataset.lang===state.lang));
$('#topoCta').onclick = ()=>$('#heroCta').click(); // o botão verde da barra do topo leva à próxima etapa, de qualquer aba
$('#iniFechoCta').onclick = $('#iniToqueCta').onclick = ()=>$('#heroCta').click();
// No Início, o botão verde do topo repetia o Começar/Continuar da tela: ele só aparece depois que esse botão sai de vista
const INI_VERDES = ['#heroCta', '#iniToqueCta', '#sessBtn', '#iniParadaBt', '#iniFechoCta'];
function iniCtaAVista(){
  document.body.classList.toggle('cta-a-vista', INI_VERDES.some(sel=>{ const r = $(sel).getBoundingClientRect(); return r.height>0 && r.bottom>=0 && r.top<=innerHeight; }));
}
if('IntersectionObserver' in window){ const io = new IntersectionObserver(iniCtaAVista); INI_VERDES.forEach(sel=>io.observe($(sel))); }
// o mapa dos botões pode mudar em Livre → Mapa de botões
function iniAbrir(){ iniOdeNotas = null; iniTeclados.forEach(k=>k.monta()); iniTeclados.forEach(k=>k.rotula(false)); iniMorro(); }
ganchosAba.push((nova, antes)=>{
  if(nova==='inicio'){ iniAbrir(); if(!state.layout.right.some(b=>b.id===iniGuia.alvo)) iniGuiaComeca(); iniLuzComeca(); iniOnde.cena = null; renderTrilha(); iniChamaGaucho(); }
  else if(antes==='inicio'){ iniSoltarTudo(); iniParaOde(); iniEcoParar(); clearTimeout(iniTVoz); clearTimeout(iniLuz.t); gauchoCala(); }
});
iniEstrelas(); iniLarg = innerWidth; iniGuiaComeca(); iniLuzComeca(); iniEcoParar(); renderTrilha(); iniAtualiza();
