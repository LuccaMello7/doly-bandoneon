/* ================== RepeTCHÊ: o gaúcho toca, você repete ================== */
// Jogo de memória musical, a primeira aba de Treinar (no código, "eco"). O palco é um galpão ao entardecer: o gaúcho
// (js/gaucho.js) toca, cada nota acende uma lâmpada do varal, a pessoa repete no teclado e a noite cai conforme a
// sequência cresce. Tudo o que ele diz sai no balão (ecoDiz).
// Dois modos: "Uma música" e "Até clarear" (notas sorteadas, sem fim, com recorde).
// Uma música: decorar tudo de uma vez é demais, então ela é dividida em FASES curtas (8 notas). Um jogo é uma fase;
// completar uma libera a seguinte, e completar todas libera a música inteira (de 4 em 4 notas, trecho a trecho). A
// cada rodada entra mais uma nota (ou 2, 3, 4). As músicas são as das Melodias que estão em domínio público, e as
// notas, os botões e a direção do fole vêm do mesmo motor (fingerMelody). O fole troca de direção sozinho: o desafio
// é o ouvido, a memória e o mapa dos botões.
// Errar: no Treino (o padrão de quem começa) o botão certo brilha e o jogo segue; com três cuias, cada erro gasta uma
// e ele toca de novo. Pontos: 10 por nota × combo (sobe a cada 8 acertos seguidos, até ×4) + bônus de rodada perfeita.
// Estrelas no fim: 3 sem erro, 2 com até 3 erros, 1 se chegou ao fim.
// Fases feitas voltam depois de 1, 3 e 7 dias, em "Para relembrar hoje" (progress.ecoRev).
// O que é escrito aqui já sai no idioma da pessoa (t()); por isso esses lugares têm translate="no".
// dif: nível (1 Iniciante, 2 Intermediário, 3 Avançado). cat: 'esc' (escalas e exercícios) ou 'rep' (repertório).
// nova: dia em que a música entrou depois da estreia do jogo; o selo "Nova" fica 30 dias, enquanto o aluno não jogou.
const ECO_MUSICAS = [
  {id:'estrelinha', dif:1, cat:'rep'}, {id:'esc-do', dif:1, cat:'esc'}, {id:'ode', dif:1, cat:'rep'}, {id:'esq-do', dif:2, cat:'esc'},
  {id:'arpejos', dif:2, cat:'esc'}, {id:'esc-sol', dif:2, cat:'esc'}, {id:'esc-lam', dif:2, cat:'esc'}, {id:'esq-baixos', dif:2, cat:'esc'},
  {id:'cromatica', dif:3, cat:'esc'}, {id:'cumparsita', dif:2, cat:'rep', nova:'2026-11-07'}, {id:'choclo-intro', dif:3, cat:'rep'},
  {id:'tico-tico', dif:3, cat:'rep', nova:'2026-11-07'},
];
state.progress.eco = state.progress.eco || {}; // {id: {pts, estrelas, fases:{0:{pts,estrelas}}}}: pts/estrelas são da música inteira
state.progress.ecoDias = state.progress.ecoDias || {}; // dias em que a música do dia foi feita: {'2026-11-07': true}
// também no progresso: ecoLuz {dia: true} (dias com uma fase feita), ecoRev {'ode:1': dia*10+degrau}, ecoRec (recorde do Até clarear)
const ecoGuardado = k => state.progress[k] = state.progress[k] || {};
// Os ajustes de "Do seu jeito", guardados no aparelho
const ECO_CHAVES = {ajuda:'ecoAjuda', passo:'ecoPasso', vel:'ecoVel', voz:'ecoVoz', tocar:'ecoTocar', errar:'ecoErrar', modo:'ecoModo'};
const ecoCfg = {ajuda:store.get('ecoAjuda', 'ver'), passo:+store.get('ecoPasso', 1) || 1, vel:+store.get('ecoVel', 1) || 1, voz:store.get('ecoVoz', true),
                tocar:store.get('ecoTocar', 'tela'), errar:store.get('ecoErrar', null), modo:store.get('ecoModo', 'musica')};
function ecoAjusta(k, v){ ecoCfg[k] = v; store.set(ECO_CHAVES[k], v); }
const ecoErrar = () => ecoCfg.errar || (ecoNivelAluno()===1 ? 'treino' : 'cuias'); // sem escolha, depende do nível
// fase: '' (na sala, antes de começar), contagem, ouvir, vez, entre, fim
const eco = {id:ECO_MUSICAS[0].id, modo:ecoCfg.modo, sel:0, faseN:0, nFases:1, m:null, seq:[], k:1, vel:1, ini:0, fimT:0, alvo:0, pos:0, rodada:0, rodadas:0, fase:'', valendo:false, cuias:3,
             pontos:0, combo:0, maxCombo:0, erros:0, errosRodada:0, ajudas:0, ajudasRodada:0, ajudaEm:-1, timers:[], dir:'open', hand:'right', janela:0, sabe:0, recAntes:0, aberto:false};
const ecoCache = {};
// De onde vem cada música: as prontas (domínio público), as que o aluno digitou em Melodias e as partituras que
// importou na Academia (essas duas ficam só no aparelho dele: uso pessoal).
function ecoFonte(id){
  const b = BUILTIN_MELODIES.find(x=>x.id===id); if(b) return {texto:b.text};
  const u = customMelodies().find(x=>x.id===id); if(u) return {texto:u.text, sua:true};
  const p = minhasPartituras().find(x=>x.id===id); if(p) return {texto:p.texto, titulo:p.titulo, sua:true};
  return null;
}
const ecoSuas = () => customMelodies().map(x=>x.id).concat(minhasPartituras().map(p=>p.id));
// Notas da música, uma por "momento", já com fole e botão. Música a duas mãos: o jogo usa a mão com mais notas
// (em geral a melodia, na direita).
function ecoMusica(id){
  if(ecoCache[id]) return ecoCache[id];
  const f = ecoFonte(id); if(!f) return null;
  const m = parseMelody(f.texto); m.id = id; if(f.titulo && m.title==='Sem título') m.title = f.titulo;
  buildTimeline(m); fingerMelody(m);
  let seq = m.groups.filter(g=>!g.rest && g.dir).map(g=>g.idxs.map(i=>m.notes[i]).find(n=>!n.rest && !n.error)).filter(Boolean)
    .map(n=>({midi:n.midi, dir:n.dir, btn:n.btn, hand:n.hand, beats:n.beats}));
  const naDireita = seq.filter(n=>n.hand==='right').length, mao = naDireita >= seq.length - naDireita ? 'right' : 'left';
  seq = seq.filter(n=>n.hand===mao);
  return ecoCache[id] = {m, seq, mao, sua:!!f.sua};
}
// Nível do aluno: começa pela resposta "Já toco bandoneon" das perguntas iniciais e sobe quando ele completa
// as músicas do nível (3, ou todas, se o nível tiver menos).
const ecoCompleta = id => !!ecoProg(id).estrelas || ecoTodasFeitas(id);
function ecoNivelAluno(){
  const p = (typeof perfilAluno==='function' && perfilAluno()) || {};
  let n = p.exp==='bandoneon' ? 2 : 1;
  for(;;){ const doNivel = ECO_MUSICAS.filter(x=>x.dif===n);
    if(n>=3 || doNivel.filter(x=>ecoCompleta(x.id)).length < Math.min(3, doNivel.length)) return n; n++; }
}
// Música do dia: sorteada pela data entre as do nível do aluno que ele ainda não completou. Fica guardada até
// o fim do dia (completar a música não troca a do dia). Fazer em dias seguidos aumenta a sequência.
function ecoDoDia(){
  const hoje = dayKey(), salvo = store.get('ecoDoDia', null);
  if(salvo && salvo.dia===hoje && ECO_MUSICAS.some(x=>x.id===salvo.id)) return salvo.id;
  let h = 7; for(const c of hoje) h = (h*31 + c.charCodeAt(0)) >>> 0;
  const doNivel = ECO_MUSICAS.filter(x=>x.dif===ecoNivelAluno()), faltam = doNivel.filter(x=>!ecoCompleta(x.id));
  const lista = faltam.length ? faltam : doNivel, id = lista[h % lista.length].id;
  store.set('ecoDoDia', {dia:hoje, id}); return id;
}
function ecoSequenciaDias(){
  let n = 0; const d = new Date(); if(!state.progress.ecoDias[dayKey(d)]) d.setDate(d.getDate()-1); // ainda dá tempo hoje
  while(state.progress.ecoDias[dayKey(d)]){ n++; d.setDate(d.getDate()-1); }
  return n;
}
// Fases: pedaços de 8 notas (o resto pequeno do fim entra na última). 'tudo' = a música inteira.
const ECO_FASE = 8;
function ecoFases(id){
  const N = ecoMusica(id).seq.length, f = [];
  for(let a=0; a<N;){ let b = Math.min(N, a+ECO_FASE); if(N-b<4) b = N; f.push([a,b]); a = b; }
  return f;
}
const ecoProg = id => state.progress.eco[id] || {};
const ecoFaseFeita = (id, i) => { const p = ecoProg(id); return (p.fases && p.fases[i]) || null; };
// liberada: a primeira, a seguinte a uma fase feita, ou todas para quem já completou a música inteira
const ecoLiberada = (id, i) => i===0 || !!ecoProg(id).estrelas || !!ecoFaseFeita(id, i-1);
const ecoTodasFeitas = id => ecoFases(id).every((_,i)=>ecoFaseFeita(id,i));
const ecoTudoLiberado = id => !!ecoProg(id).estrelas || ecoTodasFeitas(id);
// o que jogar nessa música: a primeira fase ainda não feita; com todas feitas, a música inteira
function ecoProximaFase(id){ const fs = ecoFases(id), i = fs.findIndex((_,k)=>!ecoFaseFeita(id,k)); return i>=0 ? i : fs.length>1 ? 'tudo' : 0; }

/* ---------- Para relembrar: as fases feitas voltam depois de 1, 3 e 7 dias ---------- */
// progress.ecoRev['ode:1'] = dia*10 + degrau (um número só, para juntar dois aparelhos ficar com o mais recente).
// Degrau 3: já voltou as três vezes. Fase feita antes de isso existir não tem data: volta também.
const ECO_REV = [1, 3, 7];
const ecoRevLe = (id, i) => { const n = ecoGuardado('ecoRev')[id+':'+i]; return n ? {dia:Math.floor(n/10), k:n%10} : null; };
const ecoRevFalta = r => r.k>=ECO_REV.length ? 999 : r.dia + ECO_REV[r.k] - diaN(); // dias até voltar
function ecoRevAnota(id, i, estrelas){
  const r = ecoRevLe(id, i); if(r && ecoRevFalta(r)>0) return null; // jogou antes da hora: o calendário não muda
  const k = !r ? 0 : estrelas>=2 ? r.k+1 : 0;
  ecoGuardado('ecoRev')[id+':'+i] = diaN()*10 + k; return k;
}
function ecoDevidas(){
  const l = [];
  for(const id of Object.keys(state.progress.eco)){
    const mm = ecoMusica(id); if(!mm) continue; const n = ecoFases(id).length;
    for(const i of Object.keys(ecoProg(id).fases || {}).map(Number)){
      if(i>=n) continue; const r = ecoRevLe(id, i), falta = r ? ecoRevFalta(r) : 0;
      if(falta<=0) l.push({id, i, falta, ha:r ? diaN()-r.dia : 0});
    }
  }
  return l.sort((a,b)=>a.falta-b.falta).slice(0, 3);
}

/* ---------- O teclado do palco ---------- */
// Os maiores círculos que cabem na caixa: a largura é a dela; a altura, o que sobra da tela com ele e os botões à vista
const ecoGauAltura = () => Math.max(148, Math.min(350, innerHeight - 520)); // no celular, igual a --gh em css/eco.css
const ecoOpts = {perRow:1, showLabels:()=>true, // os nomes das notas ficam sempre nos botões
  getDir:()=>eco.fase==='vez' && eco.seq[eco.pos] ? eco.seq[eco.pos].dir : eco.dir, canSound:()=>eco.fase==='vez', onPress:(b,m,dir,k)=>ecoPress(b,m,k),
  caixa:()=>Math.max(260, $('#ecoCaixa').clientWidth - (innerWidth<1000 ? 16 : 32)),
  get esticar(){ return innerWidth<1000 ? 1.45 : 1.35; }, get alturaMax(){ return Math.max(210, innerWidth<1000 ? innerHeight - ecoGauAltura() - 226 : innerHeight - 420); }};
const ecoL = kb($('#ecoKbL'),'left',ecoOpts), ecoR = kb($('#ecoKbR'),'right',ecoOpts);
const ecoKb = () => eco.hand==='left' ? ecoL : ecoR;
const ecoTimer = (f, ms) => { const x = setTimeout(f, ms); eco.timers.push(x); return x; };
const ecoNome = m => noteNames()[((m%12)+12)%12]; // "Sol", sem a oitava
const ecoSorteia = a => a[Math.floor(Math.random()*a.length)];
const ecoIc = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
function ecoEstrelas(n, total=3){ return Array.from({length:total}, (_,i)=>`<svg class="${i<n ? 'on' : ''}" aria-hidden="true"><use href="#i-star"/></svg>`).join(''); }
// No RepeTCHÊ a mão já aparece ao lado: "Mão esquerda: escala de Dó maior" vira "Escala de Dó maior"
const ecoTitulo = tit => { const x = tit.replace(/^Mão esquerda:\s*/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
const ecoNomeMus = id => { const mm = ecoMusica(id); return mm.sua ? mm.m.title : t(ecoTitulo(mm.m.title)); };
const ECO_NIVEL = {1:'Iniciante', 2:'Intermediário', 3:'Avançado'};
const ecoNova = x => !!x.nova && !state.progress.eco[x.id] && Date.now() - new Date(x.nova + 'T12:00:00') < 30*864e5;

/* ---------- O gaúcho e o que ele diz ---------- */
const ecoGau = criarGaucho($('#ecoGauCv'));
// A voz dele: a frase (em português) e o nome da gravação. Só fala quando não há nota para ouvir: no silêncio antes de tocar,
// entre as rodadas e ao passar a vez; na primeira tecla, ele se cala. Com o microfone ouvindo, não fala na vez da pessoa.
const ECO_VOZ = {'Buenas! Te aprochega.':'buenas', 'Escuta bem…':'escuta', 'Mais uma nota…':'mais', 'Agora o fole vira. Presta atenção!':'vira', 'Olha, já está clareando!':'clareia', 'Agora é contigo!':'contigo', 'Tua vez, tchê!':'tuavez', 'Vamos lá, repete!':'repete', 'Vamos de novo, com calma.':'calma', 'Isso!':'isso', 'Bah, que lindo!':'lindo', 'Que ouvido, tchê!':'ouvido', 'Foi! Vamos adiante.':'foi', 'Agora sim!':'agora', 'Que memória, tchê!':'memoria', 'Toma um mate e vamos de novo!':'mate', 'Sem pressa. Quer ouvir de novo?':'pressa', 'Pensa na frase, não em nota por nota.':'frase', 'Canta junto que ajuda!':'canta', 'Lâmpada azul, fole abrindo. Laranja, fechando.':'lampada', 'Escolhe uma música e vamos!':'escolhe', 'Boa escolha!':'boa', 'Vamos aprender uma inteira.':'inteira', 'Bora ver até onde tu lembras!':'bora'};
function ecoVoz(chave){
  if(!ecoCfg.voz || (eco.fase==='vez' && ecoCfg.tocar==='instrumento') || !chave) return 0;
  return gauchoVoz(chave);
}
// uma frase da lista, nunca a mesma duas vezes seguidas
const ecoDitas = {};
const ecoVaria = l => ecoDitas[l[0]] = ecoSorteia(l.filter(x=>x!==ecoDitas[l[0]]));
// a frase no balão e na voz; devolve quantos milissegundos ela dura
function ecoFala(pt){ ecoDiz(t(pt)); return ecoVoz(ECO_VOZ[pt])*1000; }
function ecoDiz(txt){ const b = $('#ecoBalao'); if(b.textContent===txt) return; b.textContent = txt; b.classList.remove('novo'); void b.offsetWidth; b.classList.add('novo'); }
function ecoMexe(c){ const g = $('#ecoGau'); g.classList.remove('bate','nega','pula'); void g.offsetWidth; g.classList.add(c); }
$('#ecoGau').addEventListener('animationend', e=>e.currentTarget.classList.remove('bate','nega','pula'));
let ecoTFala = 0, ecoTVolta = 0, ecoTVira = 0, ecoTOcio = 0;
// "Muy bueno!", com a voz dele (se estiver ligada), e termina sorrindo
function ecoMuyBueno(){
  ecoDiz('Muy bueno!'); ecoGau.jeito('fala'); ecoMexe('pula'); if(ecoCfg.voz) gauchoVoz();
  clearTimeout(ecoTFala); ecoTFala = setTimeout(()=>{ if(ecoGau.est==='fala') ecoGau.jeito('festa'); }, 1260);
}
const ECO_DICAS = ['Pensa na frase, não em nota por nota.', 'Canta junto que ajuda!', 'Lâmpada azul, fole abrindo. Laranja, fechando.'];
let ecoDica = 0;
$('#ecoGau').onclick = ()=>{
  ac(); if(['ouvir','entre','contagem'].includes(eco.fase)) return;
  if(eco.fase==='vez'){ ecoMexe('bate'); ecoFala(ECO_DICAS[ecoDica++%3]); ecoOcio(); }
  else if(ecoDica++%2===0) ecoMuyBueno();
  else { ecoMexe('pula'); ecoFala('Escolhe uma música e vamos!'); }
};
// Parado na vez dele: o gaúcho oferece tocar de novo
function ecoOcio(){ clearTimeout(ecoTOcio); ecoTOcio = setTimeout(()=>{ if(eco.fase!=='vez') return; ecoFala('Sem pressa. Quer ouvir de novo?'); ecoMexe('bate'); }, 7000); }

/* ---------- O palco: em que momento está, o varal e a hora do dia ---------- */
function ecoFase(f){
  eco.fase = f; const jogo = !!f && f!=='fim', aqui = currentView==='eco';
  $('#ecoPalco').dataset.e = f || 'sala';
  $('#ecoSala').hidden = !!f; $('#ecoFimCard').hidden = f!=='fim'; $('#ecoCaixa').hidden = $('#ecoManda').hidden = !jogo; $('#ecoPlacar').hidden = !f;
  document.body.classList.toggle('ec-jogo', aqui && !!f); $('#ecoRepetir').disabled = f!=='vez'; ecoBotaoAjuda(); ecoHud();
}
const ecoMult = () => Math.min(4, 1 + Math.floor(eco.combo/8));
function ecoHud(){
  if(!eco.fase) return;
  const livre = eco.modo==='livre', n = eco.alvo, mult = ecoMult(), M = $('#ecoMult');
  $('#ecoMusicaTit').textContent = livre ? t('Até clarear') : ecoNomeMus(eco.id);
  $('#ecoFaseTit').textContent = livre ? (state.progress.ecoRec ? t('Recorde: {}', state.progress.ecoRec) : '') : eco.faseN==='tudo' ? t('A música inteira') : eco.nFases<2 ? '' : t('Fase {} de {}', eco.faseN+1, eco.nFases);
  $('#ecoConta').textContent = n && eco.fase!=='fim' ? t(plural(n-eco.ini, '{} nota', '{} notas'), n-eco.ini) : '';
  const c = $('#ecoCuias'); c.hidden = !eco.valendo; c.setAttribute('aria-label', t('{} de 3 cuias', eco.cuias));
  c.querySelectorAll('svg').forEach((s, i)=>s.classList.toggle('foi', i>=eco.cuias));
  if(M.textContent!=='×'+mult){ M.textContent = '×' + mult; M.classList.toggle('pula', mult>1); } M.hidden = mult<2;
  $('#ecoPontos').textContent = eco.pontos;
}
// O varal: na sala, uma lâmpada por fase (acesa = feita); no jogo, uma por nota, na cor do fole. Frase comprida aparece
// em janelas de 8 (12 quando cabe tudo): eco.janela é a nota que precisa estar à vista.
const ecoFio = (x, h) => h*(.06 + .96*x*(1-x));
function ecoVaral(){
  const el = $('#ecoVaral'), h = el.clientHeight || 120, sala = !eco.fase, livre = eco.modo==='livre', tot = sala ? (livre ? 8 : ecoFases(eco.id).length) : livre ? 8 : eco.seq.length;
  const vaga = innerWidth>=1000 && tot<=12 ? Math.max(1, Math.min(tot, 12)) : 8, ini = Math.floor(eco.janela/vaga)*vaga, q = livre ? 8 : Math.max(1, Math.min(vaga, tot-ini)); el.dataset.vaga = vaga;
  let d = `M0 ${ecoFio(0, h)}`; for(let i=1; i<=40; i++) d += `L${i*25} ${ecoFio(i/40, h).toFixed(1)}`;
  el.innerHTML = `<svg viewBox="0 0 1000 ${h}" preserveAspectRatio="none"><path d="${d}"/></svg>` + Array.from({length:q}, (_, k)=>{
    const x = (k+1)/(q+1), i = ini+k, n = eco.seq[i], on = sala && !livre && ecoFaseFeita(eco.id, i);
    return `<div class="ec-lamp ${on ? 'on' : ''} ${!sala && i>=eco.alvo ? 'longe' : ''}" data-i="${i}" style="left:${(x*100).toFixed(2)}%;top:${ecoFio(x, h).toFixed(1)}px;--at:${(k*.07).toFixed(2)}s"><b></b><span>${!sala && n ? ecoNome(n.midi) : ''}</span></div>`; }).join('');
}
function ecoLampada(i){
  const v = +$('#ecoVaral').dataset.vaga || 8;
  if(Math.floor(i/v)!==Math.floor(eco.janela/v)){ eco.janela = i; ecoVaral(); for(let k=Math.floor(i/v)*v; k<i; k++) ecoAcende(k); }
  return $(`#ecoVaral [data-i="${i}"]`);
}
const ecoFoleAVista = () => eco.fase==='vez' || ecoCfg.ajuda!=='ouvido';
function ecoAcende(i, agora){
  const l = $(`#ecoVaral [data-i="${i}"]`); if(!l) return;
  l.classList.remove('alvo'); l.classList.add('on'); if(ecoFoleAVista()) l.classList.add(eco.seq[i].dir);
  if(eco.fase==='vez' || ecoCfg.ajuda==='ver') l.classList.add('nome'); // o nome só aparece quando a pessoa acerta, ou "Com luzes"
  if(agora){ $$('#ecoVaral .agora').forEach(x=>x.classList.remove('agora')); l.classList.add('agora'); }
}
function ecoAlvo(){ $$('#ecoVaral .alvo').forEach(x=>x.classList.remove('alvo')); const l = ecoLampada(eco.pos); if(l) l.classList.add('alvo'); }
// A tarde cai conforme a sequência cresce; no "Até clarear", depois de 13 notas começa a amanhecer
function ecoHora(){
  const lim = v=>Math.max(0, Math.min(1, v)), n = eco.alvo, p = $('#ecoPalco').style; let noite = 0, dia = 0;
  if(eco.fase){ if(eco.modo==='livre'){ noite = lim((n-2)/9); dia = lim((n-13)/8); } else noite = lim((n-2)/Math.max(1, eco.seq.length-2)); }
  p.setProperty('--noite', (noite*.96).toFixed(3)); p.setProperty('--dia', dia.toFixed(3));
}
// O fole na tela: o selo, os nomes nos botões e a cor da caixa. "De ouvido": enquanto ele toca, nada disso muda.
function ecoFole(dir){
  eco.dir = dir; $('#ecoPalco').dataset.fole = dir;
  $('#ecoDir').innerHTML = `<svg viewBox="0 0 26 12" aria-hidden="true"><path d="${dir==='open' ? 'M6 1 1 6l5 5M20 1l5 5-5 5M1 6h8M25 6h-8' : 'M5 1l5 5-5 5M21 1l-5 5 5 5M10 6H1M16 6h9'}"/></svg>${escHtml(dirLabel(dir))}`;
  ecoKb().refresh();
}
// Os botões que não fazem parte da fase ficam apagados (menos no "De ouvido", que não dá pista nenhuma)
function ecoLonge(){
  const usa = new Set(eco.seq.slice(0, eco.modo==='livre' ? eco.alvo : eco.seq.length).map(n=>n.btn.id)), ks = ecoKb().el.children;
  state.layout[eco.hand].forEach((b, i)=>{ if(ks[i]) ks[i].classList.toggle('longe', ecoCfg.ajuda!=='ouvido' && !!eco.fase && eco.fase!=='fim' && !usa.has(b.id)); });
}
// "+20" que sobe do botão tocado
function ecoFlutua(k, b, txt, cls){
  if(movReduzido()) return;
  const c = k.centro(b), f = document.createElement('span'); f.className = 'ec-flutua ' + cls; f.textContent = txt;
  f.style.left = c.x + 'px'; f.style.top = (c.y - k.medidas().dia/2) + 'px'; k.el.appendChild(f); setTimeout(()=>f.remove(), 900);
}
// Vaga-lumes que saem do fole quando ele festeja
function ecoFagulhas(q){
  if(movReduzido() || currentView!=='eco') return;
  const palco = $('#ecoPalco'), r = palco.getBoundingClientRect(), g = $('#ecoGau').getBoundingClientRect();
  for(let i=0; i<q; i++){
    const f = document.createElement('i'), a = Math.random()*Math.PI*2, x = Math.cos(a), y = Math.sin(a); f.className = 'ec-fagulha';
    f.style.left = g.left - r.left + g.width*(.2 + Math.random()*.6) + 'px'; f.style.top = g.top - r.top + g.height*(.3 + Math.random()*.3) + 'px'; palco.append(f);
    f.animate([{transform:'scale(.3)', opacity:1}, {transform:`translate(${x*220}px,${y*150-120}px) scale(1)`, opacity:1, offset:.6}, {transform:`translate(${x*260}px,${y*170-60}px) scale(.2)`, opacity:0}],
      {duration:1100 + Math.random()*700, easing:'cubic-bezier(.16,1,.3,1)'}).onfinish = ()=>f.remove();
  }
}
function ecoCeu(){ // as estrelas, sempre nos mesmos lugares
  const c = $('#ecoEstrelas'), w = c.width = c.clientWidth, h = c.height = c.clientHeight, x = c.getContext('2d'); let s = 7; const r = ()=>(s = s*16807%2147483647)/2147483647;
  for(let i=0; i<150; i++){ x.globalAlpha = .25 + r()*.7; x.fillStyle = '#fff3dc'; x.beginPath(); x.arc(r()*w, r()*h*.6, .5 + r()*1.2, 0, 7); x.fill(); }
}
{ let larg = 0, tm = 0; // a tela mudou de largura: refaz o céu e o varal, e reacende o que já estava aceso
  const mede = ()=>{ if(currentView!=='eco' || innerWidth===larg) return; larg = innerWidth; ecoCeu(); ecoVaral(); if(eco.fase==='vez'){ for(let i=eco.ini; i<eco.pos; i++) ecoAcende(i); ecoAlvo(); } };
  if('ResizeObserver' in window) new ResizeObserver(mede).observe($('#ecoPalco'));
  window.addEventListener('resize', ()=>{ clearTimeout(tm); tm = setTimeout(()=>{ if(currentView==='eco' && eco.fase) ecoLonge(); }, 260); }); } // o teclado foi refeito (js/teclado.js)

/* ---------- O jogo ---------- */
function ecoLimpar(){ eco.timers.forEach(clearTimeout); eco.timers = []; [ecoTVolta, ecoTVira, ecoTOcio].forEach(clearTimeout); ecoL.clearMarks(); ecoR.clearMarks(); }
// Notas por trecho: a fase entra inteira; a música inteira vai de 8 em 8 (ou mais, para quem joga com 3 ou 4 notas)
const ecoPrimeiras = () => eco.modo==='livre' ? 1 : eco.faseN==='tudo' ? 4 : Math.max(2, eco.k);
const ecoPasso = () => eco.faseN==='tudo' && eco.modo!=='livre' ? 4 : eco.k;
// fim do trecho que começa em a (o resto pequeno no fim entra no último trecho)
function ecoFimTrecho(a){
  if(eco.modo==='livre') return Infinity;
  const N = eco.seq.length, f = eco.faseN==='tudo' ? Math.min(N, a + Math.max(8, eco.k*4)) : N; return N - f < 4 ? N : f;
}
const ecoRodadasDe = n => 1 + Math.ceil(Math.max(0, n - ecoPrimeiras())/ecoPasso());
// f = número da fase (0, 1, …) ou 'tudo'; sem f, a próxima fase a fazer dessa música
function ecoComecar(f){
  eco.modo = 'musica';
  if(!ecoMusica(eco.id)) eco.id = ECO_MUSICAS[0].id; // a música salva foi apagada
  const {m, seq:toda, mao} = ecoMusica(eco.id), fs = ecoFases(eco.id);
  if(f!=='tudo' && !(Number.isInteger(f) && fs[f])) f = ecoProximaFase(eco.id);
  if(fs.length<2) f = 0;
  Object.assign(eco, {faseN:f, sel:f, nFases:fs.length, m, seq:f==='tudo' ? toda : toda.slice(fs[f][0], fs[f][1]), hand:mao, valendo:ecoErrar()==='cuias'});
  ecoAbrir();
}
// "Até clarear": botões vizinhos da mão direita, sorteados (não é melodia, é memória). Cada vez entram mais botões, e a
// cada 8 notas o fole vira. Aqui sempre valem as três cuias: sem elas não teria fim.
const ECO_NAIPE = [60,62,64,65,67,69,71,72,74,76];
function ecoNotaSolta(i, antes){
  const dir = Math.floor(i/8)%2 ? 'close' : 'open', qt = Math.min(ECO_NAIPE.length, 4 + Math.floor(i/4));
  const op = ECO_NAIPE.slice(3, 3+qt).concat(ECO_NAIPE.slice(0, Math.max(0, qt-7))).map(m=>state.layout.right.find(b=>b[dir]===m)).filter(Boolean);
  let b; do b = ecoSorteia(op); while(antes && b===antes.btn && Math.random()<.75);
  return {midi:b[dir], dir, btn:b, hand:'right', beats:1};
}
function ecoLivre(){ eco.modo = 'livre'; Object.assign(eco, {faseN:0, nFases:1, m:null, seq:[ecoNotaSolta(0)], hand:'right', valendo:true}); ecoAbrir(); }
function ecoAbrir(){
  ac(); ecoLimpar(); ecoPrevia(null); carregarGaucho();
  // "No meu bandoneon": liga o microfone ao começar (o toque em Começar é o gesto que o navegador pede)
  if(ecoCfg.tocar==='instrumento' && !mic.on) micStart().then(ok=>{ if(ok){ ecoMicDono = true; marcar('mic'); } ecoMicUI(); });
  Object.assign(eco, {k:ecoCfg.passo, vel:ecoCfg.vel, ini:0, alvo:0, pos:0, rodada:0, pontos:0, combo:0, maxCombo:0, erros:0, errosRodada:0, ajudas:0, ajudasRodada:0, ajudaEm:-1, cuias:3, janela:0, sabe:0, recAntes:state.progress.ecoRec || 0});
  eco.fimT = ecoFimTrecho(0); eco.rodadas = 0;
  if(eco.modo==='musica') for(let a=0; a<eco.seq.length; a=ecoFimTrecho(a)) eco.rodadas += ecoRodadasDe(ecoFimTrecho(a)-a);
  $('#ecoKbL').hidden = eco.hand!=='left'; $('#ecoKbR').hidden = eco.hand!=='right';
  ecoFase('contagem'); ecoKb().build(); ecoFole(eco.seq[0].dir); ecoVaral(); ecoLonge(); ecoHora(); ecoFala('Escuta bem…'); ecoGau.jeito('ouve');
  if(scrollY>0) window.scrollTo({top:0, behavior:movReduzido() ? 'auto' : 'smooth'});
  $('#ecoCaixa').focus({preventScroll:true});
  ecoTimer(ecoRodada, 900);
}
function ecoRodada(fala){
  const livre = eco.modo==='livre', novas = eco.alvo===eco.ini ? ecoPrimeiras() : ecoPasso(); eco.rodada++;
  eco.alvo = Math.min(eco.alvo + novas, eco.fimT); if(livre) while(eco.seq.length<eco.alvo) eco.seq.push(ecoNotaSolta(eco.seq.length, eco.seq[eco.seq.length-1]));
  eco.pos = eco.ini; eco.errosRodada = 0; eco.ajudasRodada = 0; ecoHud();
  fala = livre && eco.alvo===9 ? 'Agora o fole vira. Presta atenção!' : livre && eco.alvo===14 ? 'Olha, já está clareando!' : typeof fala==='string' ? fala : '';
  ecoOuvir(fala);
}
// O gaúcho toca o trecho, do começo até a nota nova. Com uma fala antes, as notas esperam ela acabar
function ecoOuvir(fala){
  ecoLimpar(); ecoFase('ouvir'); eco.ajudaEm = -1; eco.pos = eco.ini; eco.janela = eco.ini; ecoVaral(); ecoLonge(); ecoHora();
  const n = eco.alvo-eco.ini; let voz = 0;
  if(typeof fala==='string' && fala) voz = ecoFala(fala); else ecoDiz(t(n<4 ? 'Escuta bem…' : ecoSorteia(['Escuta bem…', 'Mais uma nota…', 'Olha o fole…'])));
  const spb = eco.modo==='livre' ? 0 : 60/(eco.m.bpm*eco.vel), k = ecoKb(), folga = Math.max(typeof fala==='string' && fala ? 900 : 380, voz + 120); let quando = folga, dir = eco.dir;
  for(let i=eco.ini; i<eco.alvo; i++){
    const x = eco.seq[i], dur = spb ? Math.min(1.1, Math.max(.3, x.beats*spb)) : Math.max(.3, .56 - .018*n)/eco.vel;
    if(ecoCfg.ajuda!=='ouvido' && x.dir!==dir){ dir = x.dir; ecoTimer(()=>ecoFole(x.dir), quando); quando += 130; } // o fole vira um instante antes
    ecoTimer(()=>{
      ecoLampada(i); ecoAcende(i, true); ecoGau.sopra(x.dir, dur); playNote(x.midi, dur*.92, x.hand);
      if(ecoCfg.ajuda==='ver') k.mark(x.btn.id, 'down', dur*860); // "Com luzes": o botão acende junto com o som
    }, quando);
    quando += dur*1000 + 40;
  }
  ecoTimer(ecoSuaVez, quando + 260);
}
function ecoSuaVez(){
  ecoLimpar(); eco.pos = eco.ini; eco.janela = eco.ini; eco.ajudaEm = -1; ecoVaral(); ecoFase('vez'); ecoFole(eco.seq[eco.pos].dir); ecoAlvo(); ecoGau.jeito('ouve');
  // a voz passa a vez nas duas primeiras rodadas e, depois, de vez em quando: repetida demais, cansa
  const pt = ecoVaria(['Agora é contigo!', 'Tua vez, tchê!', 'Vamos lá, repete!']); if(eco.rodada<3 || eco.rodada%3===0) ecoFala(pt); else ecoDiz(t(pt)); ecoOcio();
}
function ecoPress(b, m, k){
  if(eco.fase!=='vez' || k!==ecoKb()) return;
  gauchoCala();
  if(m===eco.seq[eco.pos].midi) ecoAcerto(b); else ecoErro(b, m);
}
// Bandoneon de verdade: o microfone (js/microfone.js) ouve a nota. Só vale na sua vez: o som que o app toca não conta
// como resposta. O bandoneon soa em oitavas, então a oitava de cima também vale.
function ecoMicNota(m){
  if(eco.fase!=='vez') return;
  const n = eco.seq[eco.pos]; if(micMatches(m, n.midi)) ecoAcerto(n.btn); else ecoErro(null, m);
}
const ecoVoltaOuvir = ms => { clearTimeout(ecoTVolta); ecoTVolta = setTimeout(()=>{ if(eco.fase==='vez') ecoGau.jeito('ouve'); }, ms); };
// acerto (b = botão da nota certa) e erro (b = botão tocado; sem botão quando veio do microfone)
function ecoAcerto(b){
  const k = ecoKb(), n = eco.seq[eco.pos], multAntes = ecoMult(); clearTimeout(ecoTVira); if(eco.dir!==n.dir) ecoFole(n.dir);
  k.clearMarks(); k.mark(b.id, 'ok', 450); eco.ajudaEm = -1;
  eco.combo++; eco.maxCombo = Math.max(eco.maxCombo, eco.combo);
  const mult = ecoMult(), pts = 10*mult; eco.pontos += pts; ecoFlutua(k, b, '+'+pts, mult>1 ? 'combo' : '');
  ecoAcende(eco.pos, true); ecoMexe('bate'); ecoGau.sopra(n.dir, .3); ecoVoltaOuvir(420);
  if(mult>multAntes) ecoDiz(t(mult===2 ? 'Oito seguidas! Pontos em dobro.' : 'Bah, não erra mais!'));
  eco.pos++; ecoHud();
  if(eco.pos>=eco.alvo){ ecoRodadaFeita(); return; }
  ecoBotaoAjuda(); ecoAlvo(); ecoOcio();
  const p = eco.seq[eco.pos]; if(p.dir!==n.dir) ecoTVira = setTimeout(()=>{ if(eco.fase==='vez') ecoFole(p.dir); }, 260); // o fole vira quando a nota acaba
}
function ecoErro(b, m){
  const k = ecoKb(), n = eco.seq[eco.pos], nome = ecoNome(m);
  if(b){ k.mark(b.id, 'bad', 500); ecoFlutua(k, b, '✕', 'erro'); }
  eco.erros++; eco.errosRodada++; eco.combo = 0; ecoHud(); clearTimeout(ecoTOcio);
  const l = ecoLampada(eco.pos); if(l){ l.classList.add('queima'); setTimeout(()=>l.classList.remove('queima'), 700); }
  ecoGau.jeito('triste'); ecoMexe('nega');
  const txt = nome===ecoNome(n.midi) ? t('Essa é {}, mas de outra altura.', nome) : t('Opa, essa foi {}.', nome);
  // no Treino (e sempre no microfone, que às vezes ouve errado) o botão certo brilha e o jogo segue
  if(b) ecoVoz('opa');
  if(!eco.valendo || !b){ k.mark(n.btn.id, 'hint', 0); ecoDiz(txt + ' ' + t('É esta aqui.')); ecoVoltaOuvir(1100); ecoOcio(); return; }
  eco.cuias--; ecoFase('entre'); ecoDiz(eco.cuias ? txt + ' ' + t('Escuta de novo.') : txt);
  ecoTimer(()=>eco.cuias ? ecoOuvir('Vamos de novo, com calma.') : ecoFim(false), 1500);
}
function ecoRodadaFeita(){
  ecoLimpar(); ecoFase('entre'); eco.sabe = eco.alvo;
  const perfeita = !eco.errosRodada && !eco.ajudasRodada; if(perfeita) eco.pontos += 20 + 5*(eco.alvo-eco.ini);
  const fimTrecho = eco.alvo>=eco.fimT, fim = eco.modo==='musica' && eco.alvo>=eco.seq.length, marco = fimTrecho || eco.rodada%3===0;
  if(eco.modo==='livre' && eco.alvo>(state.progress.ecoRec || 0)) state.progress.ecoRec = eco.alvo; // gravado no fim (ou ao sair)
  $$('#ecoVaral .on').forEach(l=>l.classList.add('festa')); ecoFagulhas(fim ? 26 : 8); vibrar('ok'); ecoHud();
  if(fim){ ecoTimer(()=>ecoFim(), 500); return; }
  let voz = 0; if(marco) ecoMuyBueno(); else { ecoGau.jeito('festa'); voz = ecoFala(ecoVaria(perfeita ? ['Isso!', 'Bah, que lindo!', 'Que ouvido, tchê!'] : ['Foi! Vamos adiante.', 'Agora sim!'])); }
  if(fimTrecho){ eco.ini = eco.alvo; eco.fimT = ecoFimTrecho(eco.ini); }
  ecoTimer(ecoRodada, marco ? 1500 : Math.max(950, voz - 250)); // com os 380 ms antes da primeira nota, a fala já acabou
}
// ok: chegou ao fim. Sem ele, as cuias acabaram (é também como termina o "Até clarear")
function ecoFim(ok=true){
  ecoLimpar(); const livre = eco.modo==='livre', fn = eco.faseN, antesRec = eco.recAntes || 0; if(livre) ok = false;
  const estrelas = !ok ? 0 : eco.erros===0 ? 3 : eco.erros<=3 ? 2 : 1, inteira = fn==='tudo' || eco.nFases<2;
  let liberou = '', recorde = false, doDia = false, volta = null;
  if(ok){
    const velho = ecoProg(eco.id), p = {...velho, fases:{...(velho.fases||{})}}, ant = inteira ? (velho.estrelas ? velho : null) : p.fases[fn] || null, todasAntes = ecoTodasFeitas(eco.id);
    const novo = {pts:Math.max(eco.pontos, ant ? ant.pts : 0), estrelas:Math.max(estrelas, ant ? ant.estrelas : 0)}; recorde = !!ant && eco.pontos>ant.pts;
    if(inteira) Object.assign(p, novo); if(fn!=='tudo') p.fases[fn] = novo;
    state.progress.eco[eco.id] = p;
    // o que esta fase liberou: a seguinte ou, com todas feitas, a música inteira
    liberou = eco.nFases<2 || fn==='tudo' || ant || velho.estrelas ? '' : !todasAntes && ecoTodasFeitas(eco.id) ? t('Todas as fases completas! Agora, a música inteira.')
      : fn+1<eco.nFases && !ecoFaseFeita(eco.id, fn+1) ? t('Fase {} liberada!', fn+2) : '';
    if(fn!=='tudo') volta = ecoRevAnota(eco.id, fn, estrelas);
    ecoGuardado('ecoLuz')[dayKey()] = true;
    doDia = eco.id===ecoDoDia() && !state.progress.ecoDias[dayKey()]; if(doDia) state.progress.ecoDias[dayKey()] = true; // a sequência de dias sobe
  }
  logPractice('desafio'); saveProgress(); ecoFase('fim'); ecoLonge(); ecoAbaixo();
  const n = eco.sabe, rec = state.progress.ecoRec || 0, tit = $('#ecoFimTit');
  tit.textContent = livre ? t(plural(n, '{} nota de memória', '{} notas de memória'), n) : !ok ? t('Quase!') : inteira ? t('A música inteira!') : t('Fase {} na memória!', fn+1);
  $('#ecoFimEstrelas').hidden = !ok; $('#ecoFimEstrelas').innerHTML = ecoEstrelas(estrelas); $('#ecoFimEstrelas').setAttribute('aria-label', t('{} de 3 estrelas', estrelas));
  $('#ecoFimInfo').textContent = livre ? (n>antesRec && n ? t('É o seu recorde.') : t('O seu recorde é {}.', rec))
    : !ok ? t('Você já tem {} de {} notas de cor. No Treino, errar não custa cuia.', eco.sabe, eco.seq.length)
    : [estrelas===3 ? t('Sem nenhum erro.') : t(plural(eco.erros, 'Com {} erro. Sem errar, são três estrelas.', 'Com {} erros. Sem errar, são três estrelas.'), eco.erros), volta===0 ? t('Ela volta amanhã, em Para relembrar.') : ''].join(' ').trim();
  const poe = (id, txt)=>{ $(id).hidden = !txt; $(id).textContent = txt; };
  poe('#ecoDiaFeita', doDia ? t(plural(ecoSequenciaDias(), 'Música do dia feita! Sequência: {} dia.', 'Música do dia feita! Sequência: {} dias.'), ecoSequenciaDias()) : ''); poe('#ecoFimLib', liberou);
  $('#ecoRecorde').hidden = !recorde; $('#ecoFimPts').textContent = eco.pontos; $('#ecoFimSeq').textContent = eco.maxCombo; $('#ecoFimErros').textContent = eco.erros;
  // o botão de seguir: próxima fase, depois a música inteira, depois a próxima música (as suas músicas não têm "próxima")
  const i = ECO_MUSICAS.findIndex(x=>x.id===eco.id), segue = ecoSegue(), P = $('#ecoProxima'), D = $('#ecoDeNovo');
  P.hidden = !ok || (segue==='musica' && (i<0 || i>=ECO_MUSICAS.length-1)); $('#ecoProximaTxt').textContent = segue==='musica' ? t('Próxima música') : segue==='tudo' ? t('A música inteira') : t('Ir para a fase {}', fn+2);
  D.classList.toggle('btn-vai', P.hidden); D.classList.toggle('ec-bt', !P.hidden); D.textContent = t(P.hidden ? 'Jogar de novo' : 'De novo'); // um verde só
  if(ok){ ecoVaral(); $$('#ecoVaral .ec-lamp').forEach(l=>l.classList.add('on', 'festa')); ecoMuyBueno(); }
  else { ecoGau.jeito('ouve'); ecoFala(livre && n>antesRec && n>3 ? 'Que memória, tchê!' : 'Toma um mate e vamos de novo!'); }
  $('#ecoFimCard').focus({preventScroll:true});
  if(ok && (estrelas===3 || recorde || doDia || liberou)) setTimeout(comemorar, 700); else vibrar('ok');
  if(ok) ganchosFim.forEach(g=>g({tipo:'eco', id:eco.id, estrelas, erros:eco.erros}));
}
// Sair (o X, outra aba, "Outra música"): volta para a sala
function ecoParar(){
  const jogava = !!eco.fase; if(eco.modo==='livre' && jogava && (state.progress.ecoRec || 0)>(eco.recAntes || 0)) saveProgress();
  ecoLimpar(); clearTimeout(ecoTFala); gauchoCala(); eco.seq = []; eco.alvo = eco.ini = eco.pos = eco.janela = 0; ecoFase(''); ecoLonge();
  if(currentView!=='eco'){ document.body.classList.remove('ec-jogo'); return; }
  ecoSala(); ecoVaral(); ecoHora(); ecoAbaixo(); ecoGau.sauda(); ecoDiz(t('Buenas! Te aprochega.'));
}
$('#ecoSair').onclick = ()=>{ ecoParar(); const b = $('#ecoVai'); if(b) b.focus({preventScroll:true}); };
$('#ecoRepetir').onclick = ()=>{ if(eco.fase==='vez') ecoOuvir('Lá vai de novo.'); };
// "Me mostra o botão": na vez do aluno, o botão da próxima nota pisca forte até ele tocar. Custa 50 pontos (sem ficar
// negativo), não conta como erro, não gasta cuia e não quebra a sequência; só a rodada perde o bônus de perfeita.
// Uma ajuda por nota: o botão volta a valer depois que ele toca a nota mostrada.
const ECO_CUSTO_AJUDA = 50;
function ecoBotaoAjuda(){ $('#ecoPedirAjuda').disabled = eco.fase!=='vez' || eco.ajudaEm===eco.pos || eco.pos>=eco.alvo; }
function ecoPedirAjuda(){
  if(eco.fase!=='vez' || eco.ajudaEm===eco.pos || eco.pos>=eco.alvo) return;
  const k = ecoKb(), n = eco.seq[eco.pos], custo = Math.min(ECO_CUSTO_AJUDA, eco.pontos);
  eco.ajudaEm = eco.pos; eco.ajudas++; eco.ajudasRodada++; eco.pontos -= custo; ecoHud(); clearTimeout(ecoTVira); if(eco.dir!==n.dir) ecoFole(n.dir);
  k.unmark(n.btn.id, 'hint'); k.mark(n.btn.id, 'ajuda', 0); if(custo) ecoFlutua(k, n.btn, '−'+custo, 'erro');
  ecoDiz(t('É esta aqui: {}.', ecoNome(n.midi))); ecoBotaoAjuda(); ecoOcio();
}
$('#ecoPedirAjuda').onclick = ecoPedirAjuda;
$('#ecoDeNovo').onclick = ()=>eco.modo==='livre' ? ecoLivre() : ecoComecar(eco.faseN);
// depois desta partida: 'fase' (a seguinte), 'tudo' (a música inteira) ou 'musica' (a próxima música)
function ecoSegue(){ return eco.faseN==='tudo' || eco.nFases<2 ? 'musica' : eco.faseN+1<eco.nFases ? 'fase' : 'tudo'; }
$('#ecoOutra').onclick = ()=>{ ecoParar(); $('#ecoEscolha').scrollIntoView({block:'start', behavior:movReduzido() ? 'auto' : 'smooth'}); };
$('#ecoProxima').onclick = ()=>{
  const segue = ecoSegue(); if(segue!=='musica'){ ecoComecar(segue==='tudo' ? 'tudo' : eco.faseN+1); return; }
  const i = ECO_MUSICAS.findIndex(x=>x.id===eco.id); eco.id = ECO_MUSICAS[Math.min(i+1, ECO_MUSICAS.length-1)].id; store.set('ecoMusica', eco.id); ecoComecar();
};

/* ---------- A sala: escolher e começar ---------- */
const ecoSeg = (k, ops, v, rot) => `<div class="ec-seg" role="group" aria-label="${escHtml(rot)}">${ops.map(([x, r])=>`<button type="button" data-aj="${k}" data-v="${x}" aria-pressed="${String(x)===String(v)}">${escHtml(r)}</button>`).join('')}</div>`;
const ecoMaoTxt = id => t(ecoMusica(id).mao==='left' ? 'Mão esquerda' : 'Mão direita');
const ecoNivelDe = id => { const x = ECO_MUSICAS.find(y=>y.id===id); return x ? t(ECO_NIVEL[x.dif]) : t('Sua música'); };
function ecoSala(){
  const id = eco.id, livre = eco.modo==='livre', fs = ecoFases(id), hoje = ecoDoDia(), instr = ecoCfg.tocar==='instrumento';
  if(eco.sel!=='tudo' && !fs[eco.sel] || (eco.sel==='tudo' ? !ecoTudoLiberado(id) : !ecoLiberada(id, eco.sel))) eco.sel = ecoProximaFase(id);
  const fase = (k, dentro, est, lib, nome)=>`<button type="button" class="ec-fase ${est ? 'feita' : ''}" data-fase="${k}" aria-pressed="${eco.sel===k}" ${lib ? '' : 'disabled'} aria-label="${escHtml(nome + (est ? ', ' + t('{} de 3 estrelas', est) : ''))}"><b>${dentro}</b>${est ? `<span class="ec-est">${ecoEstrelas(est)}</span>` : ''}</button>`;
  const op = (rot, k, ops, v)=>`<div class="ec-op"><span>${escHtml(rot)}</span>${ecoSeg(k, ops, v, rot)}</div>`;
  $('#ecoSala').classList.toggle('largo', eco.aberto);
  $('#ecoSala').innerHTML = `<h2>RepeTCHÊ</h2><p class="ec-sub">${t('O gaúcho toca, você repete. A cada rodada entra mais uma nota, até você saber de cor.')}</p>`
    + ecoSeg('modo', [['musica', t('Uma música')], ['livre', t('Até clarear')]], eco.modo, t('Modo de jogo'))
    + (livre ? `<div class="ec-mus"><h3>${t('Notas sorteadas, sem fim')}</h3>${state.progress.ecoRec ? `<span>${t('Recorde: {}', state.progress.ecoRec)}</span>` : ''}</div><p class="ec-sub ec-regra">${t('A noite cai, o fole vira a cada 8 notas e, se você aguentar, o dia clareia. São três cuias.')}</p>`
      : `<div class="ec-mus"><h3>${escHtml(ecoNomeMus(id))}</h3><span>${escHtml([id===hoje ? t('Música do dia') : ecoNivelDe(id), ecoMaoTxt(id)].join(' · '))}</span></div>`
        + (fs.length<2 ? '' : `<div class="ec-trilha" id="ecoTrilha" role="group" aria-label="${escHtml(t('Fases'))}">${fs.map((_, i)=>{ const r = ecoFaseFeita(id, i); return fase(i, i+1, r ? r.estrelas : 0, ecoLiberada(id, i), t('Fase {}', i+1)); }).join('')}${fase('tudo', ecoIc('music'), ecoProg(id).estrelas || 0, ecoTudoLiberado(id), t('A música inteira'))}</div>`))
    + `<div class="ec-acao"><button type="button" class="btn-vai" id="ecoVai">${ecoIc('play')}<span>${livre || fs.length<2 ? t('Começar') : eco.sel==='tudo' ? t('Tocar a música inteira') : t('Começar a fase {}', eco.sel+1)}</span></button><button type="button" class="ec-bt" id="ecoJeito" aria-expanded="${eco.aberto}" aria-controls="ecoAjustes">${t('Do seu jeito')}</button></div>`
    + `<div class="ec-jeito" id="ecoAjustes" ${eco.aberto ? '' : 'hidden'}>`
      + op(t('Ajuda enquanto ele toca'), 'ajuda', [['ver', t('Com luzes')], ['fole', t('Só o fole')], ['ouvido', t('De ouvido')]], ecoCfg.ajuda)
      + (livre ? '' : op(t('Se errar'), 'errar', [['treino', t('Treino')], ['cuias', t('Três cuias')]], ecoErrar()) + op(t('Notas novas por rodada'), 'passo', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], ecoCfg.passo))
      + op(t('Velocidade'), 'vel', [[.75, t('Devagar')], [1, t('Normal')]], ecoCfg.vel) + op(t('Voz do gaúcho'), 'voz', [[true, t('Ligada')], [false, t('Só o balão')]], ecoCfg.voz)
      + op(t('Onde você toca'), 'tocar', [['tela', t('Na tela')], ['instrumento', t('No meu bandoneon')]], ecoCfg.tocar) + '</div>'
    + (instr ? `<p class="ec-instr">${t('O microfone liga ao começar e ouve o seu bandoneon. Com ele, errar não gasta cuia.')} <button type="button" class="ec-elo" id="ecoIrMic">${t('Testar o microfone')}</button></p>` : '');
}
$('#ecoSala').addEventListener('click', e=>{
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if(b.id==='ecoVai'){ if(eco.modo==='livre') ecoLivre(); else ecoComecar(eco.sel); return; }
  if(b.id==='ecoIrMic'){ $('#ecoMic').scrollIntoView({block:'center', behavior:movReduzido() ? 'auto' : 'smooth'}); return; }
  let foco = '#'+b.id;
  if(b.id==='ecoJeito') eco.aberto = !eco.aberto;
  else if(d.fase){ eco.sel = d.fase==='tudo' ? 'tudo' : +d.fase; foco = `#ecoSala [data-fase="${d.fase}"]`; }
  else if(d.aj){
    foco = `#ecoSala [data-aj="${d.aj}"][data-v="${d.v}"]`; ecoAjusta(d.aj, d.aj==='passo' || d.aj==='vel' ? +d.v : d.aj==='voz' ? d.v==='true' : d.v);
    if(d.aj==='modo'){ eco.modo = d.v; ecoFala(d.v==='musica' ? 'Vamos aprender uma inteira.' : 'Bora ver até onde tu lembras!'); ecoMexe('bate'); }
    if(d.aj==='voz' && ecoCfg.voz){ ac(); carregarFalas(); ecoMuyBueno(); } // ligou: ouve como fica
    if(d.aj==='tocar') ecoModoTocar(d.v);
  } else return;
  ecoSala(); ecoVaral(); const f = $(foco); if(f) f.focus({preventScroll:true});
});
// Escolher uma música (na estante, em Para relembrar ou no Início): ela sobe para o palco, pronta para começar
function ecoEscolher(id, fase){
  if(eco.fase) ecoParar();
  eco.id = id; eco.modo = 'musica'; eco.sel = fase===undefined ? ecoProximaFase(id) : fase; store.set('ecoMusica', id); ecoAjusta('modo', 'musica');
  ecoSala(); ecoVaral(); ecoAbaixo(); ecoPrevia(null); window.scrollTo({top:0, behavior:movReduzido() ? 'auto' : 'smooth'}); ecoFala('Boa escolha!'); ecoMexe('pula'); ecoGau.jeito('ouve');
  const b = $('#ecoVai'); if(b) b.focus({preventScroll:true});
}

/* ---------- Embaixo do palco ---------- */
const ECO_FILTROS = [
  {k:'todas', r:'Todas', f:()=>true}, {k:'right', r:'Mão direita', f:x=>ecoMusica(x.id).mao==='right'}, {k:'left', r:'Mão esquerda', f:x=>ecoMusica(x.id).mao==='left'},
  {k:'esc', r:'Escalas e exercícios', f:x=>x.cat==='esc'}, {k:'rep', r:'Repertório', f:x=>x.cat==='rep'}];
let ecoFiltro = store.get('ecoFiltro', 'todas');
// Uma lâmpada por fase: acesa quando feita. O alto-falante toca o começo.
function ecoCartao(x){
  const id = x.id, fs = ecoFases(id), feitas = fs.filter((_, i)=>ecoFaseFeita(id, i)).length, inteira = ecoProg(id).estrelas, nome = escHtml(ecoNomeMus(id));
  const selo = x.dif && id===ecoDoDia() ? `<i class="ec-selo dodia">${t('Do dia')}</i>` : ecoNova(x) ? `<i class="ec-selo">${t('Nova')}</i>` : '';
  return `<div class="ec-carta" data-carta="${escHtml(id)}"><button type="button" class="ec-carta-vai" data-id="${escHtml(id)}" aria-pressed="${eco.id===id}"><b>${nome}</b><small>${escHtml([ecoNivelDe(id), ecoMaoTxt(id)].join(' · '))}</small>`
    + `<span class="ec-luzes" role="img" aria-label="${escHtml(t('{} de {} fases', feitas, fs.length))}">${fs.map((_, i)=>`<i class="${ecoFaseFeita(id, i) ? 'on' : ''}"></i>`).join('')}${inteira ? `<span class="ec-est">${ecoEstrelas(inteira)}</span>` : ''}</span>${selo}</button>`
    + `<button type="button" class="ec-ouve" data-ouvir="${escHtml(id)}" aria-label="${escHtml(t('Ouvir o começo'))}: ${nome}">${ecoIc('volume')}</button></div>`;
}
function ecoAbaixo(){
  // o varal da semana, de segunda a domingo
  const L = (typeof IDIOMAS!=='undefined' && IDIOMAS[state.lang]) ? IDIOMAS[state.lang].html : 'pt-BR', luz = ecoGuardado('ecoLuz'), hoje = new Date(), seq = ecoSequenciaDias();
  $('#ecoSemana').innerHTML = `<svg viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q500 60 1000 4"/></svg>` + Array.from({length:7}, (_, i)=>{
    const d = new Date(hoje); d.setDate(d.getDate() - (d.getDay()+6)%7 + i); const k = dayKey(d), on = !!(luz[k] || state.progress.ecoDias[k]), x = (i+.5)/7;
    return `<div class="ec-lamp ${on ? 'on' : ''} ${k===dayKey() ? 'hoje' : ''}" style="left:${(x*100).toFixed(2)}%;top:${(4 + 112*x*(1-x)).toFixed(1)}px"><b></b><span>${d.toLocaleDateString(L, {weekday:'short'}).replace('.', '')}</span></div>`; }).join('');
  $('#ecoSemanaTxt').textContent = seq ? t(plural(seq, 'Música do dia: {} dia seguido.', 'Música do dia: {} dias seguidos.'), seq) : t('Cada dia com uma fase feita acende uma lâmpada.');
  const dev = ecoDevidas(); $('#ecoVoltaVazio').hidden = dev.length>0;
  $('#ecoVolta').innerHTML = dev.map(d=>`<button type="button" data-id="${escHtml(d.id)}" data-f="${d.i}"><b>${escHtml(ecoNomeMus(d.id))}${ecoFases(d.id).length>1 ? ', ' + escHtml(t('Fase {}', d.i+1).toLowerCase()) : ''}</b><span>${escHtml(d.ha===1 ? t('feita ontem') : d.ha ? t('feita há {} dias', d.ha) : t('feita há um tempo'))}</span></button>`).join('');
  const f = ECO_FILTROS.find(x=>x.k===ecoFiltro) || ECO_FILTROS[0];
  $('#ecoFiltros').innerHTML = ECO_FILTROS.map(x=>`<button type="button" data-filtro="${x.k}" aria-pressed="${x.k===f.k}">${t(x.r)} <i>${ECO_MUSICAS.filter(x.f).length}</i></button>`).join('');
  $('#ecoMusicas').innerHTML = ECO_MUSICAS.filter(f.f).map(ecoCartao).join('');
  const suas = ecoSuas().filter(id=>{ const mm = ecoMusica(id); return mm && mm.seq.length>=4; });
  $('#ecoSuas').innerHTML = suas.map(id=>ecoCartao({id, dif:0})).join(''); $('#ecoSuasVazio').hidden = suas.length>0;
}
$('#ecoEscolha').addEventListener('click', e=>{
  const ov = e.target.closest('[data-ouvir]'); if(ov){ ecoPrevia(ov.dataset.ouvir, ov.closest('.ec-carta')); return; }
  const fl = e.target.closest('[data-filtro]'); if(fl){ ecoFiltro = fl.dataset.filtro; store.set('ecoFiltro', ecoFiltro); ecoAbaixo(); $(`#ecoFiltros [data-filtro="${ecoFiltro}"]`).focus({preventScroll:true}); return; }
  const b = e.target.closest('[data-id]'); if(b) ecoEscolher(b.dataset.id, b.dataset.f===undefined ? undefined : +b.dataset.f);
});
// Ouvir o começo: os primeiros 2 segundos da música, com as mesmas notas do jogo e o som do app.
// Tocar de novo no mesmo alto-falante (ou começar o jogo) para.
let ecoPreviaT = [], ecoPreviaCarta = null;
function ecoPrevia(id, carta){
  const mesma = carta && carta===ecoPreviaCarta;
  ecoPreviaT.forEach(clearTimeout); ecoPreviaT = []; if(ecoPreviaCarta) ecoPreviaCarta.classList.remove('toca'); ecoPreviaCarta = null;
  if(!id || mesma) return;
  const mm = ecoMusica(id); if(!mm) return;
  ac(); const spb = 60/mm.m.bpm; let quando = 0;
  for(const n of mm.seq){ if(quando >= 2000) break; const dur = Math.min(1.1, Math.max(0.25, n.beats*spb));
    ecoPreviaT.push(setTimeout(()=>playNote(n.midi, dur*0.92, n.hand), quando)); quando += dur*1000; }
  if(carta){ carta.classList.add('toca'); ecoPreviaCarta = carta; ecoPreviaT.push(setTimeout(()=>{ carta.classList.remove('toca'); ecoPreviaCarta = null; }, quando)); }
}

/* ---------- No meu bandoneon: o microfone ouve ---------- */
let ecoMicDono = false; // o microfone foi ligado aqui (e desliga ao sair da aba)
function ecoModoTocar(v){
  $('#ecoMic').hidden = v!=='instrumento';
  if(v!=='instrumento' && ecoMicDono){ micStop(); ecoMicDono = false; }
  ecoMicUI();
}
// Teste do microfone: volume (24 barrinhas), a nota ouvida e a afinação
function ecoMicUI(){
  const on = mic.on; $('#ecoMic').classList.toggle('ativo', on);
  $('#ecoMicStatus span').textContent = on ? 'Microfone ativo' : 'Microfone desligado';
  $('#ecoMicLigar span').textContent = on ? 'Desligar' : 'Ligar e testar'; $('#ecoMicCal').disabled = !on;
  $('#ecoMicDica').textContent = on ? 'Toque uma nota no bandoneon: a barra mostra o volume e a nota aparece ao lado.'
    : 'Ligue o microfone e toque uma nota no bandoneon para testar antes de jogar.';
  ecoMicMostrar(null);
}
let ecoMicEstado = '';
function ecoMicMostrar(m, cents, rms){ // o microfone chama a cada leitura (js/microfone.js)
  const f = m==null ? 0 : Math.min(1, (rms || 0)*4), n24 = Math.round(f*24);
  $$('#ecoVu i').forEach((i,j)=>{ i.className = j<n24 ? 'on' : ''; });
  const est = !mic.on ? 'off' : m==null ? 'mudo' : 'n' + m + (Math.abs(cents)<=5 ? 'a' : cents);
  if(est===ecoMicEstado) return; ecoMicEstado = est; // só reescreve o texto quando muda (a tradução reage a cada mudança)
  $('#ecoMicNota').textContent = m==null ? '–' : noteName(m);
  $('#ecoMicCents').textContent = m==null ? t(mic.on ? 'silêncio' : 'nota ouvida') : Math.abs(cents)<=5 ? t('afinado') : (cents>0 ? '+' : '−') + Math.abs(cents) + ' cents';
}
// Entrada de áudio: microfone do aparelho, interface USB, fone… Os nomes só aparecem depois da permissão.
async function ecoMicEntradas(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  let ds = []; try{ ds = (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput' && d.deviceId && !['default','communications'].includes(d.deviceId)); }catch(e){ return; }
  const sel = $('#ecoMicEntrada'), atual = store.get('micEntrada', '');
  sel.innerHTML = '<option value="">Microfone padrão do aparelho</option>'
    + ds.map((d,i)=>`<option value="${escHtml(d.deviceId)}" translate="no">${escHtml(d.label || t('Entrada {}', i+1))}</option>`).join('');
  sel.value = ds.some(d=>d.deviceId===atual) ? atual : ''; $('#ecoMicEntradaRot').hidden = ds.length<2;
}
$('#ecoMicLigar').addEventListener('click', async ()=>{
  if(mic.on){ micStop(); ecoMicDono = false; }
  else if(await micStart()){ ecoMicDono = true; marcar('mic'); ecoMicEntradas(); }
  ecoMicUI();
});
$('#ecoMicCal').addEventListener('click', ()=>{
  if(!mic.on) return; $('#ecoMicCal').disabled = true;
  calibrarSilencio(msg=>{ $('#ecoMicDica').textContent = msg; }, ()=>{ $('#ecoMicCal').disabled = !mic.on; });
});
$('#ecoMicEntrada').addEventListener('change', async e=>{
  store.set('micEntrada', e.target.value);
  if(mic.on){ micStop(); if(!(await micStart())) ecoMicDono = false; }
  ecoMicUI();
});
$('#ecoVu').innerHTML = '<i></i>'.repeat(24);

/* ---------- Entrar e sair da aba ---------- */
{ const salvo = store.get('ecoMusica', null); if(salvo && ecoFonte(salvo)) eco.id = salvo; else eco.id = null; } // sem música guardada, a do dia
ganchosAba.push(nova=>{
  const aqui = nova==='eco'; document.body.classList.toggle('ec-on', aqui);
  if(!aqui){ if(eco.fase) ecoParar(); document.body.classList.remove('ec-jogo'); ecoPrevia(null); if(ecoMicDono){ micStop(); ecoMicDono = false; } return; }
  carregarGaucho(); if(ecoCfg.voz) carregarFalas(); ecoModoTocar(ecoCfg.tocar); if(eco.fase) return;
  Object.keys(ecoCache).forEach(k=>delete ecoCache[k]); // o mapa dos botões ou as suas músicas podem ter mudado
  if(!eco.id || !ecoMusica(eco.id)) eco.id = ecoDoDia();
  eco.sel = ecoProximaFase(eco.id); ecoParar();
});
