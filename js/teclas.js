/* ================== Livre com o teclado do computador ================== */
// Na aba Livre, em tela larga e com o teclado do computador ligado (js/controles.js), o meio do palco vira o teclado
// desenhado: a letra em cima, a nota verdadeira embaixo. Quem aperta vê a tecla, o botão do bandoneon e um fio entre os dois.
// Com uma música (tp.mus), as teclas passam pelo céu e ela espera a pessoa acertar. Nada aqui tem mapa ou digitação próprios:
//   botões e fole das músicas   repMonta (js/repertorio.js), o mesmo caminho de Melodias
//   mapa das duas mãos          pc.mapa (js/controles.js), que a pessoa pode editar
//   mapa de uma mão             tpUma: o teclado inteiro para uma mão, fileira do bandoneon em fileira do teclado
// js/tocar.js chama tpPinta no lugar do desenho das estrelas; tcNota e tcSolta passam por tpToque e tpSoltou numa música.
// O que é escrito aqui já sai no idioma da pessoa (t()); por isso os lugares têm translate="no".
const TP_FILEIRAS = [0,1,2,3].map(i=>[...FILEIRAS_PC.left[i], ...FILEIRAS_PC.right[i]]), TP_RECUO = [0, .5, .75, 1.25];
const TP_ESTREIA = ['estrelinha', 'ode', 'cumparsita', 'choclo-intro'], TP_MUSICAS = [...TP_ESTREIA, 'noite-feliz', 'minueto', 'greensleeves', 'prenda-minha', 'elise', 'ode-duas', 'suipacha', 'tico-tico'];
const TP_NOTAS_JUNTAS = 3; // muitos teclados não reconhecem mais teclas do que isso de uma vez
const tp = {mao:store.get('tpMao', 'duas'), letras:true, mus:null, i:0, pend:[], certo:0, errou:false, fim:false, vira:null, erros:{}, tr:null, parcial:false, tempo:null, toca:0, acesos:new Set(), msg:''};

/* ---------- Quando vale, e qual mapa ---------- */
function tpLigado(){ return pc.ligado && palcoLargo() && !tkCheia; }
const tpNaTela = ()=>tc.aba==='teclado' && tpLigado();
const tpMus = ()=>tpNaTela() ? tp.mus : null;
const tpApertado = ()=>[tkL, tkR].some(k=>k.el.offsetParent && (k.medidas() || {dia:99}).dia<41); // vale para os dois lados: ou as duas mãos mostram a letra, ou nenhuma
const tpBotao = id=>state.layout[id.startsWith('left') ? 'left' : 'right'].find(b=>b.id===id), tpKb = id=>id.startsWith('left') ? tkL : tkR;
// Uma mão no teclado inteiro. As quatro fileiras de baixo do bandoneon ficam nas quatro fileiras do teclado, com a mesma
// inclinação; os botões mais agudos vão para as teclas que sobram à direita. [primeiro botão, teclas]
const TP_UMA = {
  right:[[30,'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma'], [22,'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK'], [15,'KeyW KeyE KeyR KeyT KeyY KeyU KeyI'],
    [9,'Digit3 Digit4 Digit5 Digit6 Digit7 Digit8'], [4,'Digit2'], [5,'Digit9 Digit0 Minus Equal'], [0,'KeyO KeyP BracketLeft BracketRight']],
  left:[[25,'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma'], [18,'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ'], [12,'KeyW KeyE KeyR KeyT KeyY KeyU'],
    [5,'Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8'], [0,'Digit9 Digit0 Minus Equal'], [4,'KeyP']],
};
function tpUma(mao){
  const bs = state.layout[mao], mapa = {};
  for(const [ini, teclas] of TP_UMA[mao]) teclas.split(' ').forEach((c, i)=>{ const id = `${mao}-${ini+i}`; if(bs.some(b=>b.id===id)) mapa[c] = {mao, id}; });
  if(Object.keys(mapa).length===bs.length) return mapa;
  // mapa de botões importado, com outros nomes ou outra quantidade: divide pela altura, como o mapa das duas mãos
  const novo = {}, altos = [...bs].sort((a,b)=>a.y-b.y);
  TP_FILEIRAS.forEach((teclas, i)=>altos.slice(Math.round(i*bs.length/4), Math.round((i+1)*bs.length/4)).sort((a,b)=>a.x-b.x).forEach((b, j)=>{ if(teclas[j]) novo[teclas[j]] = {mao, id:b.id}; }));
  return novo;
}
const tpCobre = (mapa, ids)=>ids.every(id=>Object.values(mapa).some(m=>m.id===id));
// O mapa de uma música: o da pessoa, se ela editou e ele basta; uma mão só usa o teclado inteiro; com as duas, a tecla de um
// botão que a música não usa passa para o botão mais perto que ficou sem tecla
function tpMapaDa(mao, ids){
  if(JSON.stringify(pc.mapa)!==JSON.stringify(mapaPcPadrao()) && tpCobre(pc.mapa, ids)) return pc.mapa;
  if(mao!=='duas'){ const m = tpUma(mao); return tpCobre(m, ids) ? m : null; }
  const mapa = {...pc.mapa};
  for(const id of ids){
    if(tpCobre(mapa, [id])) continue;
    const b = tpBotao(id), longe = c=>{ const o = tpBotao(mapa[c].id); return o ? Math.hypot(o.x-b.x, o.y-b.y) : 99; };
    const livres = Object.keys(mapa).filter(c=>tpMaoDe(mapa[c].id)===tpMaoDe(id) && !ids.includes(mapa[c].id)).sort((x,y)=>longe(x)-longe(y));
    if(!livres.length) return null;
    mapa[livres[0]] = {mao:tpMaoDe(id), id};
  }
  return mapa;
}
const tpMaoDe = id=>id.startsWith('left') ? 'left' : 'right';
let tpGuardado = {}; // os mapas de uma mão, até os botões mudarem
function tpMapaAgora(){
  if(!tpLigado() || pc.atribuindo) return pc.mapa;
  if(tp.mus) return tp.mus.mapa;
  return tp.mao==='duas' ? pc.mapa : tpGuardado[tp.mao] || (tpGuardado[tp.mao] = tpUma(tp.mao));
}
const tpTecla = id=>{ const m = tpMapaAgora(); return Object.keys(m).find(c=>m[c].id===id); };
const tpLetra = id=>{ const c = tpTecla(id); return c ? rotuloTecla(c) : ''; };

/* ---------- Pôr na tela ---------- */
function tpAtualiza(){
  const on = tpNaTela(), ins = $('#tkInstrumento'), mao = pc.atribuindo ? 'duas' : tp.mus ? tp.mus.mao : tp.mao;
  document.body.classList.toggle('tp-on', on); $('#tpCeu').hidden = $('#tpMusicas').hidden = $('#tpMeio').hidden = $('#tpPe').hidden = !on;
  if(!on){ tpPara(); $('#tcToca').hidden = false; }
  if(on) ins.dataset.tp = mao; else delete ins.dataset.tp;
  if(tc.aba!=='teclado'){ return; }
  salaRefaz(tkL, tkR); marcarTeclas(tkL); marcarTeclas(tkR);
  if(on) tpDesenhaTeclas();
}
// o tamanho dos botões do bandoneon ao lado do teclado desenhado (opcoesPalco, js/teclado.js)
tkOpts.parte = ()=>!tpNaTela() ? 0 : $('#tkInstrumento').dataset.tp==='duas' ? .28 : .39;
function tpUsados(){ const m = tpMus(); return m ? new Set(m.passos.filter(p=>p.dir===state.dir).flatMap(p=>p.ns.map(n=>n.b.id))) : null; } // com o fole assim
function tpAlvos(){ // os botões que a música espera agora (nenhum se falta virar o fole)
  const m = tpMus(), p = m && !tp.toca && !tp.fim ? m.passos[tp.i] : null; return p && p.dir===state.dir ? tp.pend.map(k=>p.ns[k].b.id) : [];
}
function tpVeste(k){ // apaga os botões que a música não usa e acende os que ela espera (chamada também por marcarTeclas)
  if(k!==tkL && k!==tkR) return; const usa = tpUsados(), alvos = tpAlvos();
  k.apaga(usa); if(!tpMus()) return; state.layout[k.hand].forEach(b=>k.unmark(b.id, 'guia')); alvos.forEach(id=>{ if(tpMaoDe(id)===k.hand) k.mark(id, 'guia', 0); });
}
function tpDesenhaTeclas(){
  const mapa = tpMapaAgora(), duas = $('#tkInstrumento').dataset.tp==='duas', vao = duas ? .35 : 0, larg = 12.75+vao, usa = tpUsados();
  const extras = Object.keys(mapa).filter(c=>!TP_FILEIRAS.some(f=>f.includes(c))); // teclas fora do desenho, postas pela pessoa
  $('#tpTeclas').innerHTML = TP_FILEIRAS.map((f, r)=>f.map((c, i)=>{
    const m = mapa[c], b = m && tpBotao(m.id), n = b && b[state.dir], x = (TP_RECUO[r]+i+(i>=5 ? vao : 0))/larg*100;
    const cl = !b ? ' vaga' : ([1,3,6,8,10].includes(n%12) ? ' sus' : '') + (usa && !usa.has(b.id) ? ' apagada' : '');
    return `<button type="button" tabindex="-1" class="tp-t${cl}" ${b ? `data-id="${b.id}"` : 'disabled'} style="left:${x.toFixed(2)}%;width:calc(${(100/larg).toFixed(2)}% - 4px);top:calc(${r} * (var(--alto) + 4px))">${tp.letras || !b ? `<b>${escHtml(rotuloTecla(c))}</b>` : ''}${b ? `<small>${noteName(n)}</small>` : ''}</button>`;
  }).join('')).join('');
  $('#tpExtras').hidden = !extras.length;
  $('#tpExtras').textContent = extras.length ? extras.map(c=>`${rotuloTecla(c)} ${noteName(tpBotao(mapa[c].id)[state.dir])}`).join(', ') : '';
  $('#dirPill').dataset.tecla = t('Espaço'); tp.acesos.forEach(id=>tpAcende(id, true)); tpGuia();
}
const tpEl = id=>$(`#tpTeclas [data-id="${id}"]`);
function tpGuia(){
  const alvos = tpAlvos(), m = tpMus(), p = m && !tp.toca && !tp.fim ? m.passos[tp.i] : null;
  $$('#tpTeclas .guia').forEach(e=>e.classList.remove('guia')); if(tp.letras) alvos.forEach(id=>{ const e = tpEl(id); if(e) e.classList.add('guia'); });
  $('#dirPill').classList.toggle('guia', !!p && p.dir!==state.dir && !tp.vira); tpVeste(tkL); tpVeste(tkR); tpFios();
}
// O fio vai da tecla ao botão, por trás dos dois: pontilhado no que a música espera, cheio no que soa
function tpFio(id, cls){
  const a = tpEl(id), k = tpKb(id), b = tpBotao(id); if(!a || !b || !k.el.offsetParent) return '';
  const o = $('#tpFio').getBoundingClientRect(), p = a.getBoundingClientRect(), q = k.el.getBoundingClientRect(), c = k.centro(b);
  const x = p.left+p.width/2-o.left, y = p.top+p.height/2-o.top, X = q.left+c.x-o.left, Y = q.top+c.y-o.top;
  return `<path class="${cls}" d="M${tcF(x)} ${tcF(y)}C${tcF(x+(X-x)*.45)} ${tcF(y-34)} ${tcF(X-(X-x)*.35)} ${tcF(Y-34)} ${tcF(X)} ${tcF(Y)}"/>`;
}
function tpFios(){ $('#tpFio').innerHTML = !tpNaTela() ? '' : (tp.letras ? tpAlvos().filter(id=>!tp.acesos.has(id)).map(id=>tpFio(id, 'espera')).join('') : '') + [...tp.acesos].map(id=>tpFio(id, state.dir)).join(''); }
function tpAcende(id, sim){ // a tecla desenhada acompanha o botão (js/fole.js avisa)
  tp.acesos[sim ? 'add' : 'delete'](id); if(!tpNaTela()) return; const e = tpEl(id); if(e) e.classList.toggle('down', sim); tpFios();
}
function tpPisca(id, ms){ if(!tpNaTela()) return; tpAcende(id, true); setTimeout(()=>{ if(!tpKb(id).held.has(id)) tpAcende(id, false); }, ms); }
function tpVirou(){ if(tpNaTela()) tpDesenhaTeclas(); }

/* ---------- O céu, a faixa e o meio (tcLivre chama tpPinta) ---------- */
const tpVazio = ()=>!tc.hist || !tc.hist.length || !!tc.hist[0].ex;
const tpNome = m=>m.minha ? m.nome : t(m.nome).replace(/ \([^)]*\)$/, '');
function tpPinta(){
  if(!tc.hist) tcExemplo(); const m = tp.mus, p = m && m.passos[tp.i], u = tc.ult;
  if(m) tcQuem(tpNome(m), tp.tempo ? t(tp.tempo.vai ? 'Toque junto com a batida' : 'Prepare-se') : tp.fim ? t('Você chegou ao fim') : tp.toca ? t('Ouça e veja as teclas') : tp.tr ? t('Pedaço difícil: nota {} de {}', tp.i-tp.tr[0]+1, tp.tr[1]-tp.tr[0]) : t('Nota {} de {}', tp.i+1, m.passos.length));
  else tcQuem(tpVazio() || !u ? t('Toque com o teclado') : `${noteName(u.m)}, ${dirLabel(u.dir).toLowerCase()}`, tpVazio() ? t('Cada letra é um botão, com a nota embaixo.') : '');
  tpPintaCeu(); tpFaixa();
  if(!m) tpLe(tpVazio() || !u ? null : u.b, tpVazio() ? t('Aperte uma letra: o botão que ela toca acende no bandoneon.') : '');
  else if(!tp.msg && p) tpLe(p.ns[0].b, '', p);
  $('#tcGuarda').disabled = tpVazio(); $('#tcLimpa').disabled = tpVazio(); $('#v-teclado .tc-lado2').hidden = !!m;
  $('#tcToca').hidden = !m && tpVazio();
  const anda = tp.toca || tp.tempo; if(m) tcBotao(anda ? 'x' : 'play', t(anda ? 'Parar' : 'Ouvir'), anda ? 'rodando' : 'vai'); else tcBotao(tc.toca ? 'x' : 'play', t(tc.toca ? 'Parar' : 'Ouvir de novo'), tc.toca ? 'rodando' : '');
  $('#tpMusicas').textContent = t(m ? 'Trocar música' : 'Músicas'); $('#tpMaos').hidden = !!m; $('#tpVira').hidden = $('#tpTempo').hidden = !m; $('#tpTempo').textContent = t('No tempo'); $('#tpTempo').setAttribute('aria-pressed', !!tp.tempo);
  $$('#tpMaos button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.m===tp.mao)); $('#tpLetras').setAttribute('aria-pressed', tp.letras); $('#tpVira').setAttribute('aria-pressed', bel.livre);
  tpGuia();
}
// A nota grande, a frase e a pauta. b = o botão; p = o momento da música, quando ele tem mais de uma nota
function tpLe(b, frase, p){
  const nota = b ? b[p ? p.dir : state.dir] : 69, dir = p ? p.dir : state.dir, varias = p && p.ns.length>1, l = b && tp.letras ? tpLetra(b.id) : '';
  if(!frase){ const outra = dirLabel(dir==='open' ? 'close' : 'open').toLowerCase(), da = noteName(b[dir==='open' ? 'close' : 'open']);
    frase = varias ? t('Aperte as duas juntas.') : tp.mus && !tp.i && l && !tp.toca ? t('Comece pela tecla {}.', l) : l ? t('Tecla {}. O mesmo botão, {}, dá {}.', l, outra, da) : t('O mesmo botão, {}, dá {}.', outra, da); }
  const ms = varias ? p.ns.map(n=>n.m).sort((x,y)=>x-y) : [nota]; tcLe(varias ? ms.map(tcNome).join(' ') : tcComOitava(nota), frase, tcPauta(ms.map(midi=>({midi}))), varias);
}
function tpFaixa(){
  const m = tp.mus;
  if(m){ const ns = m.passos.flatMap((p, k)=>p.ns.map(n=>({t:p.t, d:n.beats, m:n.m, dir:p.dir, err:tp.erros[k]}))), ag = tp.i<m.passos.length ? m.passos[tp.i].t : m.total;
    tcFaixaPinta(ns, 0, m.total, {mini:ns.length>24, ag, volta:tp.tr && [m.passos[tp.tr[0]].t, tpFimDe(m)]}); return; }
  if(!tpVazio()){ tcLivreFaixa(); return; }
  $('#tcFx').innerHTML = `<div class="seq">${TP_ESTREIA.map(id=>tpMontada(id)).filter(Boolean).map(x=>`<button type="button" data-tp-mus="${x.id}">${escHtml(tpNome(x))}<small>${t('{} teclas', x.teclas)}</small></button>`).join('')}</div>`;
}
const TP_PASSO = 82; // de uma tecla à seguinte, no céu
function tpPintaCeu(){
  const {W, H} = tc, m = tp.mus, box = $('#tpAnda'); tcDesenha('');
  const mostra = !m && tpVazio(), hist = mostra ? [] : tc.hist;
  // sem música nem notas, a fileira A, S, D… mostra como se lê: a tecla e, embaixo, a nota
  const ps = m ? m.passos.map(p=>({dir:p.dir, ns:p.ns.map(n=>({m:n.m, id:n.b.id}))})) : mostra
    ? TP_FILEIRAS[2].slice(0, 9).map(c=>tpMapaAgora()[c]).filter(Boolean).map(x=>({dir:state.dir, ns:[{m:tpBotao(x.id)[state.dir], id:x.id}]})) : hist.map(h=>({dir:h.dir, ns:[{m:h.m, id:h.b.id}]}));
  if(!ps.length){ box.innerHTML = ''; return; }
  const alto = p=>Math.max(...p.ns.map(n=>n.m)), ms = ps.map(alto), lo = Math.min(...ms), hi = Math.max(...ms), baixo = H<230;
  const y0 = H-(baixo ? 48 : 66), y1 = Math.min(y0-24, Math.max(baixo ? 92 : 130, H*.42)), y = v=>hi===lo ? (y0+y1)/2 : y0-(v-lo)/(hi-lo)*(y0-y1);
  const vez = m ? tp.i : mostra ? 0 : tc.toca && tc.toca.h ? hist.indexOf(tc.toca.h) : ps.length-1, x0 = m ? W*.3 : mostra ? Math.max(48, (W-(ps.length-1)*TP_PASSO)/2) : W*.72;
  const de = Math.max(0, vez-Math.ceil(x0/TP_PASSO)-1), ate = Math.min(ps.length, vez+Math.ceil((W-x0)/TP_PASSO)+1); let fio = '', s = '';
  for(let i=de; i<ate; i++){
    const p = ps[i], yy = y(ms[i]), ls = p.ns.map(n=>tp.letras && tpLetra(n.id) || ''), nomes = p.ns.map(n=>tcNome(n.m)).join(' '), tem = ls.every(Boolean);
    fio += `${fio ? 'L' : 'M'}${i*TP_PASSO} ${tcF(yy)}`;
    s += `<div class="tp-nota ${p.dir}${m && tp.tr && (i<tp.tr[0] || i>=tp.tr[1]) ? ' fora' : m && tp.erros[i] && i<tp.i ? ' ruim' : m && i<tp.i ? ' foi' : i===vez && !mostra && !tp.fim ? ' vez' : ''}" style="left:${i*TP_PASSO}px;top:${tcF(yy)}px"><span class="tp-cap">${escHtml(tem ? ls.join(' ') : nomes)}</span>${tem ? `<b>${nomes}</b>` : ''}</div>`;
  }
  box.classList.toggle('baixo', baixo); box.innerHTML = `<svg aria-hidden="true"><path d="${fio}"/></svg>${s}`; tp.x0 = x0; if(tp.tempo) tpTempoCeu(); else box.style.transform = `translateX(${tcF(x0-vez*TP_PASSO)}px)`;
}

/* ---------- As músicas ---------- */
// {id, nome, mao, mapa, teclas, total, bpm, passos:[{t, dir, ns:[{m, b, mao, beats}]}]}, ou null se não dá para tocar com as teclas
function tpMonta(x){
  const m = repMonta(x.text), ns = m.notes.filter(n=>!n.rest); if(!ns.length || ns.some(n=>!n.btn)) return null;
  const passos = m.groups.filter(g=>g.dir).map(g=>({t:g.t, dir:g.dir, ns:g.idxs.map(i=>m.notes[i]).filter(n=>n.btn).map(n=>({m:n.midi, b:n.btn, mao:n.hand, beats:n.beats}))}));
  if(passos.some(p=>p.ns.length>TP_NOTAS_JUNTAS)) return null;
  const ids = [...new Set(ns.map(n=>n.btn.id))], maos = new Set(ns.map(n=>n.hand)), mao = maos.size>1 ? 'duas' : [...maos][0], mapa = tpMapaDa(mao, ids);
  return mapa && {id:x.id, src:x, nome:x.titulo || m.title, minha:!x.builtin, mao, mapa, teclas:ids.length, total:m.totalBeats, bpm:m.bpm, passos};
}
let tpFeitas = new Map();
function tpMontada(id){ // as prontas são montadas uma vez só
  if(!tpFeitas.has(id)){ const x = BUILTIN_MELODIES.find(b=>b.id===id); tpFeitas.set(id, x ? tpMonta({...x, builtin:true}) : null); }
  return tpFeitas.get(id);
}
function tpEscolhe(m){ // null = tocar livre
  tpPara(); soltarTudo(); tcParaRep(); tkL.clearMarks(); tkR.clearMarks(); tp.mus = m; tp.tr = null; tp.letras = true; tc.hist = null; tc.ult = null; tpComeca();
}
function tpComeca(){
  tpTempoPara(); const m = tp.mus, i = m && tp.tr ? tp.tr[0] : 0; Object.assign(tp, {i, certo:0, errou:false, fim:false, vira:null, erros:{}, parcial:false, msg:'', pend:m ? m.passos[i].ns.map((_, k)=>k) : []}); tcFimFora();
  if(m){ tpFolga(); if(state.dir!==m.passos[i].dir) setDir(m.passos[i].dir); } tpAtualiza(); if(tpNaTela()) tcLivre();
}
const tpFolga = ()=>{ bel.level = tcLimita(bel.level, .25, .75); bel.blocked = false; }; // numa música, o fole não acaba no meio
// os botões mudaram de nota ou o mapa das teclas mudou: monta de novo
function tpMudouMapa(){
  tpGuardado = {}; tpFeitas = new Map(); if(!tp.mus) return; const m = tpMonta(tp.mus.src); tpPara(); tp.mus = m; if(!m || (tp.tr && tp.tr[1]>m.passos.length)) tp.tr = null; if(!m || tp.i>=m.passos.length) tpComeca(); else tp.pend = m.passos[tp.i].ns.map((_, k)=>k);
}
const tpOutra = d=>d==='open' ? t('Agora o fole abre: aperte Espaço.') : t('Agora o fole fecha: aperte Espaço.');
function tpToque(b, m){
  const M = tp.mus; if(tp.tempo){ tpTempoToque(b, m); return; } if(tp.toca || tp.fim) return; const p = M.passos[tp.i], k = tp.pend.find(j=>p.ns[j].m===m);
  if(k==null || p.dir!==state.dir){
    tp.errou = true; tp.erros[tp.i] = (tp.erros[tp.i] || 0)+1; const n = p.ns[tp.pend[0]]; tpTreme();
    tp.msg = p.dir!==state.dir ? tpOutra(p.dir) : tp.letras && tpLetra(b.id) ? t('A tecla {} é {}. Procure {}, {}.', tpLetra(b.id), tcNome(m), tpLetra(n.b.id), tcNome(n.m)) : t('Você tocou {}. Procure {}.', tcNome(m), tcNome(n.m));
    tpLe(b, tp.msg); return;
  }
  tp.msg = ''; tp.pend = tp.pend.filter(j=>j!==k); if(tp.pend.length){ tpGuia(); return; }
  if(!tp.errou) tp.certo++; tp.errou = false; tp.i++; tpFolga(); const s = M.passos[tp.i];
  if(tp.tr && tp.i>=tp.tr[1]){ tpPedacoFim(b); return; } if(!s){ tpAcabou(); return; }
  tpSegue(b);
}
function tpSegue(b){ // o passo seguinte. O fole vira quando a pessoa solta a nota
  const s = tp.mus.passos[tp.i]; tp.pend = s.ns.map((_, j)=>j); if(s.dir!==state.dir){ if(bel.livre) tp.vira = s.dir; else tp.msg = tpOutra(s.dir); }
  tcLivre(); tpLe(b, tp.msg);
}
function tpTreme(){ const v = $('#tpAnda .vez'); if(v){ v.classList.remove('erro'); void v.offsetWidth; v.classList.add('erro'); } vibrar('erro'); }
function tpSoltou(){ if(tp.vira && !(tkL.held.size+tkR.held.size)){ const d = tp.vira; tp.vira = null; setDir(d); tcLivre(); } }
const tpAntes = ()=>{ if(!tpMus()) return; if(tp.vira) soltarTudo(); else if(tp.tempo) tpTempoVira(); }; // quem toca ligado aperta a próxima antes de soltar: o fole vira já
function tpAcabou(){
  const n = tp.mus.passos.length, pior = tcPior(tp.erros, n), acoes = [], semLetras = [t('Agora sem as letras'), ()=>{ tp.letras = false; tpComeca(); }];
  tp.fim = true; logPractice('melodia'); tcLivre(); tcCadentes(); if(!tp.parcial) tpGuarda(Math.round(100*tp.certo/n));
  if(pior) acoes.push([t('Treinar o pedaço difícil'), ()=>tpPedaco(pior)]);
  if(tp.letras) acoes.push(semLetras); acoes.push([t('Agora no tempo'), tpTempoComeca], [t('De novo'), tpComeca]);
  tcFimMostra(t('Você tocou a música inteira.'), t('{} de {} certas de primeira.', tp.certo, n), acoes);
}
function tpGuarda(pct){ // vale como nas Melodias: o melhor resultado da música inteira
  const id = tp.mus.id, antes = state.progress.melodies[id]; if(antes==null || pct>antes){ state.progress.melodies[id] = pct; saveProgress(); renderMelList(); }
  if(pct>=90) comemorar(); ganchosFim.forEach(f=>f({tipo:'melodia', id, pct, inteira:true, teclas:true}));
}

/* ---------- O pedaço difícil: poucas notas, até sair sem erro ---------- */
const tpFimDe = m=>tp.tr && tp.tr[1]<m.passos.length ? m.passos[tp.tr[1]].t : m.total;
function tpPedaco(r){ tpPara(); tp.tr = r; tpComeca(); }
function tpPedacoFim(b){
  logPractice('melodia');
  if(Object.keys(tp.erros).length){ Object.assign(tp, {i:tp.tr[0], certo:0, erros:{}, msg:t('Quase. O mesmo pedaço, de novo.')}); tpSegue(b); return; }
  tp.fim = true; tcLivre(); vibrar('ok');
  tcFimMostra(t('Pedaço sem erros!'), t('Agora ele volta para dentro da música.'), [[t('Tocar a música inteira'), ()=>{ tp.tr = null; tpComeca(); }], [t('Agora no tempo'), tpTempoComeca], [t('De novo'), tpComeca]]);
}

/* ---------- No tempo: quatro batidas e a música anda sozinha ---------- */
// tp.tempo = {ini, start, spb, falta:{passo: notas que faltam}, res:{passo: 'ok'|'erro'}, …}. O relógio é o do som.
const TP_JANELA = .25; // segundos antes e depois em que a nota ainda vale
function tpAgora(){ return ac().currentTime - (AC.outputLatency || 0); }
function tpTempoPara(){ const T = tp.tempo; if(!T) return; cancelAnimationFrame(T.raf); T.bus.disconnect(); tp.tempo = null; $('#tpAnda').classList.remove('corre'); }
function tpTempoComeca(){
  const M = tp.mus; if(!M) return; tpPara(); soltarTudo(); tpComeca();
  const c = ac(), spb = 60/(M.bpm*tcVel()), t0 = c.currentTime+.4, de = tp.i, ate = tp.tr ? tp.tr[1] : M.passos.length, ini = M.passos[de].t, fim = tpFimDe(M), bus = c.createGain(), barras = repCompassos(M.src.text); bus.connect(master);
  const T = tp.tempo = {bus, spb, ini, de, ate, t0, start:t0+4*spb, fim:t0+(4+fim-ini)*spb, raf:0, ok:0, vai:false, falta:{}, res:{}};
  for(let k=0; t0+k*spb<T.fim-.01; k++) clickSound(t0+k*spb, k<4 || barras.some(b=>Math.abs(b-(ini+k-4))<EPS), bus);
  $('#tpAnda').classList.add('corre'); tcLivre(); T.raf = requestAnimationFrame(tpTempoAnda);
}
const tpTempoDe = k=>tp.tempo.start+(tp.mus.passos[k].t-tp.tempo.ini)*tp.tempo.spb;
function tpTempoCeu(){ // o céu corre: a nota chega ao lugar da vez na hora de tocar
  const T = tp.tempo, M = tp.mus, pos = T.ini+(tpAgora()-T.start)/T.spb; let k = T.de; while(k+1<T.ate && M.passos[k+1].t<=pos) k++;
  const a = M.passos[k].t, b = k+1<M.passos.length ? M.passos[k+1].t : M.total, f = pos<a ? pos-a : Math.min(1, (pos-a)/Math.max(EPS, b-a));
  $('#tpAnda').style.transform = `translateX(${tcF(tp.x0-(k+f)*TP_PASSO)}px)`; const ag = $('#tcFx .ag'); if(ag) ag.style.left = `${tcLimita(pos/M.total*100, 0, 100).toFixed(2)}%`;
}
function tpTempoAnda(){
  const T = tp.tempo, M = tp.mus; if(!T) return; const now = tpAgora(); let mudou = false;
  if(!T.vai && now>=T.start-TP_JANELA){ T.vai = mudou = true; }
  if(!T.vai) $('#tcSub').textContent = t('Prepare-se… {}', tcLimita(4-Math.floor((now-T.t0)/T.spb), 1, 4));
  for(let k=tp.i; k<T.ate && tpTempoDe(k)<now-TP_JANELA; k++) if(!T.res[k]){ T.res[k] = 'erro'; tp.erros[k] = 1; mudou = true; } // passou sem tocar
  if(tpTempoVez()) mudou = true;
  if(now>T.fim+.35){ tpTempoFim(); return; }
  if(tp.i<T.ate && bel.livre && M.passos[tp.i].dir!==state.dir && !(tkL.held.size+tkR.held.size)) setDir(M.passos[tp.i].dir);
  if(mudou) tcLivre(); else tpTempoCeu();
  T.raf = requestAnimationFrame(tpTempoAnda);
}
function tpTempoVez(){ // a vez passa para o próximo que ainda não foi julgado
  const T = tp.tempo, antes = tp.i; while(tp.i<T.ate && T.res[tp.i]) tp.i++; if(tp.i===antes) return false;
  tpFolga(); tp.pend = tp.i<T.ate ? tp.mus.passos[tp.i].ns.map((_, j)=>j) : []; return true;
}
const tpTempoPerto = now=>{ const T = tp.tempo, ks = []; for(let k=T.de; k<T.ate; k++) if(!T.res[k] && Math.abs(tpTempoDe(k)-now)<TP_JANELA) ks.push(k); return ks.sort((a,b)=>Math.abs(tpTempoDe(a)-now)-Math.abs(tpTempoDe(b)-now)); };
function tpTempoVira(){ // na hora da nota, o fole já está do lado dela
  if(!bel.livre) return; const k = [...tpTempoPerto(tpAgora()), tp.i][0], p = tp.mus.passos[k]; if(p && p.dir!==state.dir){ soltarTudo(); setDir(p.dir); }
}
function tpTempoToque(b, m){
  const T = tp.tempo, M = tp.mus, now = tpAgora(), perto = tpTempoPerto(now), falta = k=>T.falta[k] || (T.falta[k] = M.passos[k].ns.map(n=>n.m)), k = perto.find(x=>falta(x).includes(m));
  if(k!=null){
    const f = falta(k); f.splice(f.indexOf(m), 1); if(k===tp.i) tp.pend = tp.pend.filter(j=>M.passos[k].ns[j].m!==m); if(f.length){ tpGuia(); return; }
    T.res[k] = 'ok'; T.ok++; const ms = Math.round((now-tpTempoDe(k))*1000); tp.msg = t(Math.abs(ms)<=70 ? 'No tempo!' : ms<0 ? 'Certa, um pouco antes.' : 'Certa, um pouco depois.');
  } else if(perto.length){ const j = perto[0]; T.res[j] = 'erro'; tp.erros[j] = 1; tpTreme(); tp.msg = t('Você tocou {}. Procure {}.', tcNome(m), tcNome(M.passos[j].ns[0].m)); }
  else tp.msg = t('Fora do tempo');
  tpTempoVez(); tcLivre(); tpLe(b, tp.msg);
}
function tpTempoFim(){
  const T = tp.tempo, n = T.ate-T.de, pct = Math.round(100*T.ok/n), pior = tp.tr ? null : tcPior(tp.erros, n), v = tcVel(), i = TC_VELS.indexOf(v), acoes = [], muda = x=>()=>{ tcPoeVel(x); tpTempoComeca(); };
  tpTempoPara(); tp.fim = true; tp.msg = ''; logPractice('melodia'); tcLivre(); tcCadentes(); if(!tp.tr) tpGuarda(pct);
  if(tp.tr && pct===100) acoes.push([t('A música inteira no tempo'), ()=>{ tp.tr = null; tpTempoComeca(); }]);
  else if(pct>=80 && v<1) acoes.push([t('Agora em {}×', tcNum(TC_VELS[i+1])), muda(TC_VELS[i+1])]);
  else if(pct<60 && v>.5) acoes.push([t('Mais devagar, em {}×', tcNum(TC_VELS[i-1])), muda(TC_VELS[i-1])]);
  if(pior) acoes.push([t('Treinar o pedaço difícil'), ()=>tpPedaco(pior)]);
  if(tp.letras && acoes.length<2 && pct>=80) acoes.push([t('Agora sem as letras'), ()=>{ tp.letras = false; tpTempoComeca(); }]);
  acoes.push([t('De novo'), tpTempoComeca]); tcFimMostra(t(tp.tr ? 'Pedaço tocado no tempo.' : 'Você tocou no tempo.'), t('{} de {} notas na hora certa.', T.ok, n), acoes);
}

/* ---------- Ouvir, com as teclas acendendo ---------- */
function tpPara(){ tpTempoPara(); if(!tp.toca) return; clearTimeout(tp.toca); tp.toca = 0; tcCala(); tp.acesos.clear(); tpDesenhaTeclas(); }
function tpOuve(){
  const M = tp.mus; if(tp.tempo){ tpComeca(); return; } if(tp.toca){ tpPara(); tpVolta(tp.i); return; } if(tp.fim) tpComeca();
  soltarTudo(); ac(); tp.msg = ''; const ini = tp.i, spb = ()=>60/M.bpm/tcVel();
  const passo = ()=>{
    const p = tp.tr && tp.i>=tp.tr[1] ? null : M.passos[tp.i]; if(!p){ tpPara(); tpVolta(ini); return; }
    if(p.dir!==state.dir) setDir(p.dir); tpFolga(); const s = M.passos[tp.i+1], d = (s ? s.t : M.total)-p.t; tcLivre();
    for(const n of p.ns){ const seg = Math.min(n.beats, d)*spb(); tcSoa(n.m, n.beats*spb()*.96, n.mao); tpKb(n.b.id).mark(n.b.id, 'down', Math.max(70, seg*1000-50)); tpPisca(n.b.id, Math.max(70, seg*1000-50)); }
    tp.toca = setTimeout(()=>{ tp.i++; passo(); }, d*spb()*1000);
  };
  tp.toca = 1; passo();
}
function tpVolta(i){ // depois de ouvir, a música espera naquele ponto
  const M = tp.mus; if(!M || !tpNaTela()) return; tp.i = Math.min(i, M.passos.length-1); tp.pend = M.passos[tp.i].ns.map((_, k)=>k); tp.errou = false; if(M.passos[tp.i].dir!==state.dir) setDir(M.passos[tp.i].dir); tcLivre();
}

/* ---------- A lista e os botões ---------- */
function tpLista(){
  let fora = 0; const linha = m=>`<button type="button" class="tp-lin" data-tp-mus="${escHtml(m.id)}"${tp.mus && tp.mus.id===m.id ? ' aria-current="true"' : ''}><b>${escHtml(tpNome(m))}</b><small>${t('{} teclas, {} notas', m.teclas, m.passos.length)}${m.mao==='right' ? '' : ', '+t(m.mao==='left' ? 'mão esquerda' : 'duas mãos')}${state.progress.melodies[m.id]!=null ? `, ${state.progress.melodies[m.id]}%` : ''}</small></button>`;
  const grupo = (nome, ms)=>ms.length ? `<h3>${t(nome)}</h3>${ms.sort((a,b)=>a.passos.length*a.teclas-b.passos.length*b.teclas).map(linha).join('')}` : '', prontas = BUILTIN_MELODIES.map(x=>tpMontada(x.id)).filter(Boolean);
  const suas = customMelodies().concat(partiturasComoMelodias()).map(x=>{ let m = null; try{ m = tpMonta(x); }catch(e){} if(!m) fora++; return m; }).filter(Boolean);
  $('#tpListaBox').innerHTML = `<button type="button" class="tp-lin" data-tp-mus=""${tp.mus ? '' : ' aria-current="true"'}><b>${t('Tocar livre')}</b><small>${t('Sem música, do seu jeito')}</small></button>`
    + grupo('Músicas', prontas.filter(m=>TP_MUSICAS.includes(m.id))) + grupo('Minhas músicas', suas) + (fora ? `<p class="muted">${t('As suas que têm muitas notas juntas continuam em Melodias.')}</p>` : '') + grupo('Escalas e exercícios', prontas.filter(m=>!TP_MUSICAS.includes(m.id)));
  tp.suas = suas; $('#tpLista').showModal();
}
function tpEscolheId(id){ $('#tpLista').close(); tpEscolhe(id ? tpMontada(id) || (tp.suas || []).find(m=>m.id===id) || null : null); }
$('#tpMusicas').onclick = ()=>{ if(tp.tempo) tpComeca(); tpPara(); if(tp.mus) tpVolta(tp.i); tpLista(); };
$('#tpListaFechar').onclick = ()=>$('#tpLista').close();
$('#tpListaBox').onclick = e=>{ const b = e.target.closest('[data-tp-mus]'); if(b) tpEscolheId(b.dataset.tpMus); };
$('#tcFx').addEventListener('click', e=>{
  if(!tpNaTela()) return; const b = e.target.closest('[data-tp-mus]'); if(b){ tpEscolheId(b.dataset.tpMus); return; }
  if(!tp.mus || tp.toca || tp.tempo) return; const r = $('#tcFx').getBoundingClientRect(), v = (e.clientX-r.left)/r.width*tp.mus.total; let i = 0; tp.mus.passos.forEach((p, k)=>{ if(p.t<=v+EPS) i = k; }); // tocar na faixa leva até ali
  if(tp.tr && (i<tp.tr[0] || i>=tp.tr[1])) tp.tr = null; Object.assign(tp, {fim:false, msg:'', vira:null, parcial:true}); tcFimFora(); tpVolta(i);
});
$('#tpMaos').onclick = e=>{ const b = e.target.closest('[data-m]'); if(!b) return; soltarTudo(); tp.mao = b.dataset.m; store.set('tpMao', tp.mao); tpAtualiza(); tcLivre(); };
$('#tpLetras').onclick = ()=>{ tp.letras = !tp.letras; tp.msg = ''; tpAtualiza(); tcLivre(); };
$('#tpVira').onclick = ()=>{ $('#foleLivreBtn').click(); if(!bel.livre && tp.vira){ tp.vira = null; } tpPinta(); };
$('#tpTempo').onclick = ()=>{ if(tp.tempo) tpComeca(); else tpTempoComeca(); };
// clicar numa tecla desenhada toca como a tecla de verdade
{ const box = $('#tpTeclas'), dedos = new Map(), solta = e=>{ const id = dedos.get(e.pointerId); if(id){ dedos.delete(e.pointerId); tpKb(id).soltar(id); } };
  box.addEventListener('pointerdown', e=>{ const b = e.target.closest('[data-id]'); if(!b) return; e.preventDefault(); tpAntes(); tpKb(b.dataset.id).tocar(b.dataset.id); dedos.set(e.pointerId, b.dataset.id); });
  window.addEventListener('pointerup', solta); window.addEventListener('pointercancel', solta); }
{ let espera = 0, largo = palcoLargo(); window.addEventListener('resize', ()=>{ clearTimeout(espera); espera = setTimeout(()=>{ if(tc.aba!=='teclado') return; if(largo!==palcoLargo() || tpNaTela()){ largo = palcoLargo(); tpAtualiza(); tcLivre(); } }, 190); }); }
