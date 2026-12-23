/* ================== Tela Início: a paisagem do pampa e a página de quem volta ================== */
// Duas páginas sobre a mesma paisagem (#iniMundo) e com o mesmo gaúcho (js/gaucho.js). Quem já praticou (classe "volta", posta por
// renderInicio) vê três cenas: os 5 minutos de hoje, a parada em que está e as portas das áreas, com o céu do relógio. Quem chega
// vê a apresentação de js/entrada.js. Visual em css/inicio.css; regras em DESIGN.md, "Início".

const iniSec = $('#v-inicio'), iniVolta = () => iniSec.classList.contains('volta'), iniCel = () => innerWidth<1000;
const iniEspera = ms => new Promise(r=>setTimeout(r, ms));

/* ---------- O gaúcho: age, fala no balão e, se a voz estiver ligada, em voz alta ---------- */
const iniG = criarGaucho($('#iniGauCv')), iniRede = navigator.connection || {}, iniLeve = iniRede.saveData || /2g|3g/.test(iniRede.effectiveType || '');
let iniTCalmo = 0;
const iniCalmo = (ms=900) => { clearTimeout(iniTCalmo); iniTCalmo = setTimeout(()=>iniG.jeito('parado'), ms); };
function iniDiz(pt){
  const b = $('#iniBalao'), txt = pt ? t(pt) : '';
  if(b.dataset.pt===pt && b.textContent===txt) return;
  b.dataset.pt = pt; b.textContent = txt; b.classList.remove('novo'); void b.offsetWidth; b.classList.add('novo');
}
// Os quadros dele (2 a 4 MB) vêm só depois que a página terminou de abrir; até lá, e em rede lenta ou sem animação, fica a foto
function iniChamaGaucho(){ if(iniLeve || movReduzido() || currentView!=='inicio') return; carregarGaucho().then(ok=>{ if(ok && currentView==='inicio') iniG.sauda(); }); }
addEventListener('load', ()=>setTimeout(iniChamaGaucho, 1200));
iniSec.addEventListener('pointerdown', ()=>{ if(!iniLeve && ecoCfg.voz) carregarFalas(); }, {once:true});
$('#iniGauBt').onclick = ()=>{ ac(); iniG.jeito('fala'); iniDiz('Muy bueno!'); if(ecoCfg.voz) gauchoVoz(); iniCalmo(1250); if(!iniVolta()) entrada.calaBalao(); };

/* ---------- Dois trechos do repertório (domínio público), com o fole e o botão sugeridos pelo app ---------- */
let iniOdeNotas = null, iniCumpNotas = null;
// a Ode à Alegria, de Beethoven: os quatro primeiros compassos
function iniOde(){
  if(iniOdeNotas) return iniOdeNotas;
  const m = parseMelody(melodiaPronta('ode')); buildTimeline(m); fingerMelody(m);
  let soma = 0; iniOdeNotas = m.notes.filter(n=>!n.rest && n.btn && (soma += n.beats) <= 16).map(n=>({midi:n.midi, dir:n.dir, beats:n.beats, id:n.btn.id}));
  return iniOdeNotas;
}
// La Cumparsita: quatro compassos, com as pausas
function iniCump(){
  if(iniCumpNotas) return iniCumpNotas;
  const m = parseMelody(melodiaPronta('cumparsita')); buildTimeline(m); fingerMelody(m);
  let soma = 0; return iniCumpNotas = m.notes.filter(n=>(soma += n.beats) <= 8);
}
// "Nunca toquei" já responde a primeira das três perguntas (js/trilha.js)
$('#iniNunca').onclick = ()=>{
  if(perfilAluno() || etapasDoAluno().some(e=>e.feito())){ irParaEtapa(); return; }
  abrirBoasVindas(irParaEtapa); $('#bvForm [name="exp"][value="nunca"]').checked = true; bvMostrar(1);
};

/* ---------- O caminho: uma lâmpada por parada, em quatro partes ---------- */
const INI_PARTES = [
  {t:'Primeiros botões', ids:['conhecer','teclado','bisonoro','microfone','academia','fole']},
  {t:'Ouvido e mapa dos botões', ids:['encontre','ouvido','eco','escala']},
  {t:'Ler música', ids:['teoria-pauta','leitura','teoria-tempo','ritmo','acordes']},
  {t:'Repertório', ids:['melodia','tango','duas','final']},
];
const iniCam = {es:[], atual:0, sel:0};
function iniCaminho(es, n, atual){
  const N = es.length; Object.assign(iniCam, {es, atual, sel:atual<0 ? N-1 : atual});
  $('#iniCamTit').textContent = atual<0 ? 'Todas as lâmpadas acesas.' : t('Você está na parada {} de {}.', atual+1, N);
  $('#iniCamSub').textContent = atual<0 ? 'Caminho completo! A Medalha Doly Costa é sua.' : n ? t(plural(n, 'Já é {} lâmpada acesa. A próxima é esta aqui.', 'Já são {} lâmpadas acesas. A próxima é esta aqui.'), n) : 'A primeira lâmpada está esperando por você.';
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

/* ---------- O céu e o lugar do gaúcho ----------
   x, a: onde ele fica e a altura dele (fração da tela) · sol: posição (%) · fala: a frase do balão. A hora é a do relógio
   (h: 0 amanhece, .8 noite, 1 amanhece de novo); em js/entrada.js, é a rolagem que muda a hora. */
const INI_CENAS = {
  hoje:    {x:.235, a:.8,  sol:[41,42], fala:'Que bom te ver de novo!', sauda:true},
  caminho: {x:.87,  a:.47, sol:[89,24], fala:'É devagarinho que se chega.'},
  portas:  {x:1.3,  a:.4,  sol:[89,-20], fala:''},
};
const INI_CEU = [[0,'33244a','7d4a66','e0986c','6e4350','4a2e40','2a1a26'],[.2,'4b3560','8c5068','cf8a66','71444f','533242','2e1d29'],[.42,'43304f','8d4a50','dd9250','74433e','532f37','2e1c24'],[.62,'3c2745','7a3f4f','b5633f','5d3640','44283a','22141b'],[.8,'120d1c','1d1430','33213f','281a33','1d1326','120b17'],[.92,'150e1f','241832','4a2d42','33202f','241724','150d17'],[1,'3a2850','85506c','eaa87c','71454f','4f3044','2c1c28']]
  .map(l=>[l[0], ...l.slice(1).map(s=>[0,2,4].map(i=>parseInt(s.slice(i, i+2), 16)))]);
const iniMix = (a, b, k) => a + (b-a)*k, iniEntre = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
// pinta a paisagem na hora h
let iniCeuAntes = -1;
function iniCeu(h){
  if(Math.abs(h - iniCeuAntes)<.002) return; iniCeuAntes = h;
  const j = Math.max(1, INI_CEU.findIndex(q=>q[0]>=h)), A = INI_CEU[j-1], B = INI_CEU[j], z = (h-A[0])/(B[0]-A[0]), M = $('#iniMundo').style;
  const cor = n => `rgb(${A[n].map((v, o)=>Math.round(iniMix(v, B[n][o], z)))})`;
  ['--c1','--c2','--c3','--m1','--m2'].forEach((v, n)=>M.setProperty(v, cor(n+1))); $('#iniChao').style.setProperty('--ch', cor(6));
  M.setProperty('--est', iniEntre(h<.97 ? (h-.6)*6 : (1-h)*20).toFixed(2));
}
const iniHora = () => { const h = new Date().getHours(); return h>=6 && h<12 ? .2 : h>=12 && h<17 ? .42 : h>=17 && h<19 ? .62 : h===5 ? 0 : .82; };
const iniOnde = {cena:null, pede:0};
function iniAgenda(){ if(!iniOnde.pede && currentView==='inicio') iniOnde.pede = requestAnimationFrame(()=>{ iniOnde.pede = 0; if(iniVolta()) iniAtualiza(); else if(typeof entrada!=='undefined') entrada.anda(); }); }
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
  if(currentView!=='inicio' || !iniVolta()) return;
  document.body.classList.toggle('ini-rolou', scrollY>24); // a barra do topo ganha o vidro quando há conteúdo por baixo
  const meio = innerHeight/2, h = iniHora(), M = $('#iniMundo').style;
  const c = $$('#v-inicio [data-cena]').filter(el=>el.offsetHeight).map(el=>{ const r = el.getBoundingClientRect(); return {el, m:r.top + r.height/2, ...INI_CENAS[el.dataset.cena]}; });
  if(!c.length) return;
  let i = c.findIndex(q=>q.m>meio); if(i<0) i = c.length;
  const a = c[Math.max(0, i-1)], b = c[Math.min(c.length-1, i)], k = a===b ? 0 : iniEntre((meio - a.m)/(b.m - a.m)), f = iniEntre((k-.3)/.4), e = movReduzido() ? Math.round(k) : f*f*(3-2*f);
  iniCeu(h); M.setProperty('--sx', iniMix(a.sol[0], b.sol[0], e) + 'vw'); M.setProperty('--sy', iniMix(a.sol[1], b.sol[1], e) + 'vh'); M.setProperty('--so', h>.72 && h<.94 ? 0 : .92);
  // o gaúcho
  iniAnda(iniMix(a.x, b.x, e), iniMix(a.a, b.a, e));
  const cur = k<.5 ? a : b, nome = cur.el.dataset.cena, g = $('#iniGau');
  if(nome!==iniOnde.cena){ iniOnde.cena = nome; iniDiz(cur.fala); if(cur.sauda) iniG.sauda(); else iniG.jeito('parado'); }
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
  iniSec.classList.toggle('volta', voltou); $('#topoCtaTxt').textContent = voltou ? 'Continuar' : 'Começar'; menuDeQuemChega();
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
// No Início, o botão verde do topo repetia o Começar/Continuar da tela: ele só aparece depois que esse botão sai de vista
const INI_VERDES = ['#heroCta', '#entOps', '#sessBtn', '#iniParadaBt']; // #entOps: a escolha da entrada já é o começo
function iniCtaAVista(){
  document.body.classList.toggle('cta-a-vista', INI_VERDES.some(sel=>{ const r = $(sel).getBoundingClientRect(); return r.height>0 && r.bottom>=0 && r.top<=innerHeight; }));
}
if('IntersectionObserver' in window){ const io = new IntersectionObserver(iniCtaAVista); INI_VERDES.forEach(sel=>io.observe($(sel))); }
ganchosAba.push(nova=>{ if(nova!=='inicio') return; iniOdeNotas = iniCumpNotas = null; iniOnde.cena = null; renderTrilha(); iniChamaGaucho(); }); // o mapa dos botões pode ter mudado
iniEstrelas(); iniLarg = innerWidth; renderTrilha(); iniAtualiza();
