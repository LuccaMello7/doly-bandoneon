/* ================== Academia de Bandoneón: siga a luz ================== */
// Aulas em 6 níveis, com uma ideia só: o botão da vez fica aceso e a luz dele enfraquece a cada acerto, até a pessoa tocar
// no escuro e depois no tempo. A aula é dividida em frases curtas e cada frase passa pelas etapas:
//   Com luz    o botão aceso é o próximo; só avança com a nota certa
//   Meia-luz   a luz é fraca e chega atrasada
//   No escuro  sem luz nenhuma: a frase desenhada e o nome da nota
//   No tempo   com contagem, clique e uma linha que passa pelas notas (a aula inteira)
// Errou: a luz daquele botão volta. Para as tarefas do professor, o progresso e a conta, os nomes continuam os de sempre:
// 'aprender' começa com luz, 'praticar' começa no escuro e 'desafio' é no tempo.
// O fole é o bandoneon desenhado (js/bandoneon.js): abre e fecha com as notas, e tocar nele vira o fole.
//
// Cada aula vira uma lista de EVENTOS musicais:
//   {k, id, exercicio, botao (botão do mapa), mao, midi, fole, dedo, alternativas, inicio, duracao, grupo}
// inicio e duracao em tempos. dedo é o dedo recomendado (1 a 5) ou null quando ainda não foi
// definido; alternativas são outros dedos aceitos pelo método. O dedo vem da partitura do
// exercício (formato de texto "Dó4:4@2" ou "Dó4:4@2,3"), nunca de uma regra fixa por botão:
// a digitação muda conforme a frase. Botão e fole vêm do mapa configurado (state.layout).
//
// O que o app consegue conferir (VALIDACAO):
//   tela ou mouse:  nota, botão, mão, direção do fole virtual e ritmo
//   microfone:      nota e ritmo (o mesmo som pode sair de botões e direções diferentes)
//   dedo:           nenhuma entrada atual identifica o dedo físico. O dedo é só SUGERIDO, a não ser
//                   que um validador seja registrado com registrarValidadorDeDedos() (ex.: câmera).

/* ---------- Validação ---------- */
let validadorDeDedos = null;
// v.dedoUsado(evento, toque) devolve o dedo (1 a 5) que o validador viu, ou null se não souber
function registrarValidadorDeDedos(v){ validadorDeDedos = v; acadValidacaoTexto(); }

/* ---------- Exercícios ---------- */
const DO_MAIOR = [0,2,4,5,7,9,11];
// Notas de Dó maior entre de e ate que existem na mão e na direção pedidas (pelo mapa configurado)
function acadEscalaNaDirecao(hand, dir, de, ate){
  const tem = new Set(state.layout[hand].map(b=>b[dir]));
  const todas = []; for(let m=de; m<=ate; m++) if(DO_MAIOR.includes(m%12)) todas.push(m);
  // maior trecho de graus seguidos que existe nessa direção
  let melhor = [], atual = [];
  for(const m of todas){ if(tem.has(m)){ atual.push(m); if(atual.length>melhor.length) melhor=atual.slice(); } else atual = []; }
  return melhor;
}
// Memorize a sequência: notas vizinhas (no máximo dois graus de distância) das cinco primeiras notas da escala de Dó
// que existem com o fole abrindo na mão direita. O tamanho vem do progresso (3 a 8 notas); a última nota é longa.
const MEMO_MIN = 3, MEMO_MAX = 8, MEMO_INICIO = 4;
const tamanhoMemoria = () => Math.max(MEMO_MIN, Math.min(MEMO_MAX, (state.progress.academia['n2-memorizar'] || {}).seq || MEMO_INICIO));
function acadSequenciaMemoria(n = tamanhoMemoria()){
  const graus = acadEscalaNaDirecao('right', 'open', 60, 72).slice(0, 5), seq = [];
  let i = Math.floor(Math.random() * graus.length);
  for(let k = 0; k < n; k++){
    seq.push(graus[i]);
    const opc = [-2, -1, 1, 2].map(d=>i + d).filter(j=>j >= 0 && j < graus.length);
    i = opc[Math.floor(Math.random() * opc.length)];
  }
  return acadDeNotas(seq.map((m, k)=>({midi:m, hand:'right', force:'open', beats:k === n-1 ? 2 : 1})), 60);
}
// Monta uma melodia a partir de notas {midi, beats, hand, force}
function acadDeNotas(lista, bpm){
  let t = 0; const notes = lista.map(n=>{ const x = {beats:1, ...n, t}; t += x.beats; return x; });
  return {bpm, hand: lista[0] ? lista[0].hand : 'right', notes};
}
// Nível 1: botões sorteados do mapa (sorteio inteligente: os que você mais erra aparecem mais)
function acadSorteio(hands, dirs, n){
  const notes = []; let ultimo = null;
  for(let i=0; i<n; i++){
    const hand = pick(hands), dir = pick(dirs), L = state.layout[hand];
    const w = L.map(b=>findWeight(hand,b,dir) * (b===ultimo?0.05:1));
    let r = Math.random()*w.reduce((a,b)=>a+b,0), b = L[L.length-1];
    for(let j=0;j<L.length;j++){ r-=w[j]; if(r<=0){ b=L[j]; break; } }
    ultimo = b; notes.push({midi:b[dir], beats:1, hand, t:i, dir, btn:b});
  }
  return {bpm:60, notes, pronto:true};
}
// Os botões da vez, no máximo quatro e de uma mão só: os que a pessoa mais erra (um terço ou mais dos toques) ou, sem erros
// a rever, os próximos que ela ainda não tocou, começando pelas notas naturais do meio da mão direita.
function acadFracos(max=4){
  const todos = ['right','left'].flatMap(mao=>state.layout[mao].flatMap(b=>['open','close'].map(dir=>{
    const s = state.progress.btnStats[statKey(mao, b.id, dir)], n = s ? s.ok + s.err : 0; return {mao, b, dir, midi:b[dir], n, err:s ? s.err : 0, taxa:n ? s.err/n : 0}; })));
  const deUmaMao = L => { const d = L.filter(x=>x.mao==='right'), e = L.filter(x=>x.mao==='left'); return (e.length>d.length ? e : d).slice(0, max); };
  const erra = todos.filter(x=>x.err && x.taxa>=1/3).sort((a,b)=>b.taxa-a.taxa || b.err-a.err);
  const fracos = deUmaMao(erra); if(fracos.length>=2) return {tipo:'fracos', itens:fracos};
  const meio = x => x.mao==='right' && x.midi>=60 && x.midi<=79 && DO_MAIOR.includes(x.midi%12) ? 0 : x.mao==='right' ? 1 : 2;
  const novos = todos.filter(x=>!x.n).sort((a,b)=>meio(a)-meio(b) || (a.dir===b.dir ? a.midi-b.midi : a.dir==='open' ? -1 : 1));
  if(novos.length) return {tipo:'novos', itens:novos.filter(x=>x.mao===novos[0].mao).slice(0, max)};
  return {tipo:'fracos', itens:deUmaMao([...todos].sort((a,b)=>b.taxa-a.taxa))};
}
// Cada botão duas vezes, primeiro os de fole abrindo e depois os de fechando (uma troca de fole só)
function acadDosFracos({itens}){
  const seq = ['open','close'].flatMap(d=>{ const L = itens.filter(x=>x.dir===d); return [...L, ...L.slice().reverse()]; });
  return {bpm:60, notes:seq.map((x,i)=>({midi:x.midi, beats:1, hand:x.mao, t:i, dir:x.dir, btn:x.b})), pronto:true};
}
// Mesmo botão abrindo e fechando: duas notas por botão
function acadParesDeDirecao(n){
  const notes = [], L = state.layout.right.filter(b=>b.open!==b.close), usados = new Set(); // botão com a mesma nota nas duas direções não ensina nada aqui
  while(notes.length < 2*n && usados.size < L.length){
    const b = pick(L); if(usados.has(b)) continue; usados.add(b);
    notes.push({midi:b.open, beats:1, hand:'right', t:notes.length, dir:'open', btn:b});
    notes.push({midi:b.close, beats:1, hand:'right', t:notes.length, dir:'close', btn:b});
  }
  return {bpm:60, notes, pronto:true};
}
const melodiaPronta = id => BUILTIN_MELODIES.find(m=>m.id===id).text;
// Nível 7: partituras importadas pelo usuário (js/partituras.js), guardadas neste navegador
const minhasPartituras = () => store.get('acadPartituras', []);
// Minhas músicas: as partituras importadas na Academia ('acadPartituras') e as melodias criadas ou importadas em Melodias
// ('melodies') formam uma biblioteca só. Os dados continuam onde estavam (nada é migrado); só a lista é uma.
const tituloMelodia = new Map();
function minhasMusicas(){
  const melodias = customMelodies().map(m=>{
    if(!tituloMelodia.has(m.text)){ const p = parseMelody(m.text); tituloMelodia.set(m.text, {titulo:p.title || t('Melodia sem título'), n:p.notes.filter(n=>!n.rest).length}); }
    const i = tituloMelodia.get(m.text);
    return {id:m.id, titulo:i.titulo, desc:t('{} notas · {}', i.n, t('Melodias')), texto:m.text, origem:'melodia'};
  });
  return [...minhasPartituras().map(p=>({...p, origem:'partitura'})), ...melodias];
}
const escHtml = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML.replace(/\x22/g, '&quot;'); };

const ACADEMIA = [
{nivel:1, titulo:'Reconhecimento dos botões', objetivo:'Aprender onde fica cada nota, nas duas mãos e nas duas direções do fole.', exercicios:[
  {id:'n1-direita', titulo:'Notas da mão direita', desc:'Encontre 10 notas sorteadas na mão direita.', gerar:()=>acadSorteio(['right'],['open','close'],10), semTempo:true},
  {id:'n1-esquerda', titulo:'Notas da mão esquerda', desc:'Encontre 10 notas sorteadas na mão esquerda.', gerar:()=>acadSorteio(['left'],['open','close'],10), semTempo:true},
  {id:'n1-direcao', titulo:'Abrindo e fechando', desc:'Cada botão dá duas notas. Toque o mesmo botão abrindo e depois fechando: troque o fole entre as duas.', gerar:()=>acadParesDeDirecao(5), semTempo:true, foleManual:true},
  {id:'n1-sem-ajuda', titulo:'Sem auxílio visual', desc:'Os botões ficam sem luz e sem nome. Leia a nota e ache o botão; se errar, a luz dele aparece.', gerar:()=>acadSorteio(['left','right'],['open','close'],10), semTempo:true, semAjuda:true},
]},
{nivel:2, titulo:'Primeiras sequências', objetivo:'Tocar sequências curtas de botões vizinhos na mão direita, devagar e com atenção. Os botões são tocados pelos dedos 2 a 5; os polegares cuidam da válvula de ar (direito) e do apoio (esquerdo).', exercicios:[
  {id:'n2-indicado', titulo:'Botões destacados', desc:'Toque cada botão destacado, um de cada vez, com calma. Se o seu professor definiu a digitação, o dedo aparece no botão.', texto:'direita: Dó4:2 Mi4:2 | Sol4:2 Mi4:2 | Ré4:2 Fá4:2 | Mi4:1', bpm:60},
  {id:'n2-sequencias', titulo:'Sequências simples', desc:'Pequenas sequências de botões vizinhos, devagar.', texto:'direita: Dó4 Ré4 Mi4 Ré4 | Dó4:2 p:2 | Mi4 Fá4 Sol4 Fá4 | Mi4:2 p:2', bpm:60},
  {id:'n2-indicador-medio', titulo:'Alternar indicador e médio', desc:'Alternância entre os dedos 2 e 3.', pendente:true},
  {id:'n2-anelar-minimo', titulo:'Anelar e mínimo', desc:'Movimentos com os dedos 4 e 5, os mais fracos.', pendente:true},
  {id:'n2-memorizar', titulo:'Memorize a sequência', desc:'O app toca uma sequência curta e acende os botões. Depois tudo apaga e você toca de memória. Acertou, ela ganha uma nota.', gerar:()=>acadSequenciaMemoria(), memorizar:true},
]},
{nivel:3, titulo:'Independência dos dedos', objetivo:'Desenvolver coordenação e precisão. No tempo, a velocidade sobe conforme a sua precisão.', exercicios:[
  {id:'n3-escada', titulo:'Sobe e desce', desc:'Sequência ascendente e descendente.', texto:'direita: Dó4:8 Ré4:8 Mi4:8 Fá4:8 Sol4:8 Fá4:8 Mi4:8 Ré4:8 | Dó4:2', bpm:70},
  {id:'n3-alternancia', titulo:'Alternância', desc:'Notas alternadas em terças: uma volta, duas para frente.', texto:'direita: Dó4:8 Mi4:8 Ré4:8 Fá4:8 Mi4:8 Sol4:8 Fá4:8 Lá4:8 | Sol4:2', bpm:70},
  {id:'n3-repeticao', titulo:'Repetição controlada', desc:'Repita a mesma nota com regularidade, sem acelerar.', texto:'direita: Dó4:8 Dó4:8 Dó4:8 Dó4:8 Ré4:8 Ré4:8 Ré4:8 Ré4:8 | Mi4:8 Mi4:8 Mi4:8 Mi4:8 Ré4:2', bpm:70},
  {id:'n3-tres', titulo:'Padrões de três notas', desc:'O mesmo desenho de três notas, subindo um grau por vez.', texto:'direita: Dó4:8 Ré4:8 Mi4:4 Ré4:8 Mi4:8 Fá4:4 | Mi4:8 Fá4:8 Sol4:4 Fá4:8 Sol4:8 Lá4:4 | Sol4:2', bpm:70},
  {id:'n3-quatro', titulo:'Padrões de quatro notas', desc:'Desenho de quatro notas, subindo um grau por vez.', texto:'direita: Dó4:8 Ré4:8 Mi4:8 Fá4:8 Ré4:8 Mi4:8 Fá4:8 Sol4:8 | Mi4:8 Fá4:8 Sol4:8 Lá4:8 Sol4:2', bpm:70},
  {id:'n3-legato', titulo:'Legato', desc:'Ligado: segure cada botão até apertar o próximo, sem silêncio entre as notas.', texto:'direita: Dó4:4 Ré4:4 Mi4:4 Fá4:4 | Sol4:2 Mi4:2 | Dó4:1', bpm:66, articulacao:'legato'},
  {id:'n3-staccato', titulo:'Staccato', desc:'Picado: solte o botão rápido, deixando um silêncio entre as notas.', texto:'direita: Dó4:4 Ré4:4 Mi4:4 Fá4:4 | Sol4:4 Mi4:4 Dó4:2', bpm:66, articulacao:'staccato'},
]},
{nivel:4, titulo:'Coordenação com o fole', objetivo:'Integrar a digitação com a direção do fole. Aqui o fole é seu: vire com Espaço ou tocando no bandoneon.', exercicios:[
  {id:'n4-abrindo', titulo:'Só abrindo', desc:'Uma escada de notas que existem com o fole abrindo.', gerar:()=>{ const s=acadEscalaNaDirecao('right','open',60,72).slice(0,5); return acadDeNotas([...s, ...s.slice(0,-1).reverse()].map(m=>({midi:m, hand:'right', force:'open'})), 66); }, foleManual:true},
  {id:'n4-fechando', titulo:'Só fechando', desc:'Uma escada de notas que existem com o fole fechando.', gerar:()=>{ const s=acadEscalaNaDirecao('right','close',60,72).slice(0,5); return acadDeNotas([...s, ...s.slice(0,-1).reverse()].map(m=>({midi:m, hand:'right', force:'close'})), 66); }, foleManual:true},
  {id:'n4-alternar', titulo:'Alternar a direção', desc:'A mesma nota abrindo e depois fechando (em botões diferentes). Troque o fole a cada nota.', gerar:()=>{
    const L = state.layout.right, botao = (m, d) => L.find(b=>b[d]===m);
    const ns = []; for(let m=60; m<=79 && ns.length<8; m++) if(DO_MAIOR.includes(m%12) && botao(m,'open') && botao(m,'close') && botao(m,'open')!==botao(m,'close')) ns.push({midi:m, hand:'right', force:'open'}, {midi:m, hand:'right', force:'close'});
    return acadDeNotas(ns, 60); }, foleManual:true},
  {id:'n4-frases', titulo:'Pequenas frases', desc:'Uma frase curta com trocas de fole nos lugares sugeridos.', texto:'direita: Dó4 Dó4 Sol4 Sol4 | Lá4 Lá4 Sol4:2 | Fá4 Fá4 Mi4 Mi4 | Ré4 Ré4 Dó4:2', bpm:80, foleManual:true},
  {id:'n4-sem-interromper', titulo:'Trocar sem interromper', desc:'Escala ligada: troque o fole sem deixar um buraco de silêncio na frase (o app mede na etapa No tempo).', texto:melodiaPronta('esc-do'), bpm:72, foleManual:true, verificaTroca:true, articulacao:'legato'},
]},
{nivel:5, titulo:'Coordenação das duas mãos', objetivo:'Independência entre a mão direita e a esquerda, com um fole só para as duas.', exercicios:[
  {id:'n5-alternadas', titulo:'Mãos alternadas', desc:'Uma nota na direita, outra na esquerda.', texto:'direita: Dó4:4 p:4 Mi4:4 p:4 | Sol4:4 p:4 Mi4:4 p:4\nesquerda: p:4 Dó3:4 p:4 Sol2:4 | p:4 Dó3:4 p:4 Sol2:4', bpm:66, foleManual:true},
  {id:'n5-acompanhamento', titulo:'Acompanhamento na esquerda', desc:'A direita segura notas longas enquanto a esquerda marca os baixos.', texto:'direita: Mi4:2 Ré4:2 | Dó4:1\nesquerda: Dó3 Sol2 Dó3 Sol2 | Dó3 Sol2 Dó3 Sol2', bpm:66, foleManual:true},
  {id:'n5-ritmo', titulo:'Padrão rítmico', desc:'Marcato na esquerda (quatro por compasso) e notas longas na direita.', texto:'direita: Mi4:2 Sol4:2 | Fá4:2 Ré4:2\nesquerda: Dó3:4 Dó3:4 Dó3:4 Dó3:4 | Sol2:4 Sol2:4 Sol2:4 Sol2:4', bpm:72, foleManual:true},
  {id:'n5-frases', titulo:'Frase com as duas mãos', desc:'O começo da Ode à Alegria com baixos.', texto:'direita: Mi4 Mi4 Fá4 Sol4 | Sol4 Fá4 Mi4 Ré4 | Dó4 Dó4 Ré4 Mi4 | Mi4:4. Ré4:8 Ré4:2\nesquerda: Dó3:2 Dó3:2 | Sol2:2 Sol2:2 | Dó3:2 Dó3:2 | Sol2:2 Sol2:2', bpm:72, foleManual:true},
  {id:'n5-sincronia', titulo:'Sincronia', desc:'As duas mãos juntas. Na etapa No tempo o app mede a diferença de entrada entre elas.', texto:'direita: Dó4:2 Mi4:2 | Sol4:2 Mi4:2 | Dó4:1\nesquerda: Dó3:2 Dó3:2 | Sol2:2 Sol2:2 | Dó3:1', bpm:66, foleManual:true, verificaSincronia:true},
]},
{nivel:6, titulo:'Aplicação musical', objetivo:'Aplicar a técnica em músicas: devagar, com metrônomo, repetindo trechos e por fim sem auxílio visual.', exercicios:[
  {id:'n6-estrelinha', titulo:'Brilha, brilha estrelinha', desc:'Melodia simples, com as trocas de fole sugeridas.', texto:melodiaPronta('estrelinha'), foleManual:true},
  {id:'n6-ode', titulo:'Ode à Alegria', desc:'Um pouco mais longa, com ritmo pontuado.', texto:melodiaPronta('ode'), foleManual:true},
  {id:'n6-lam', titulo:'Lá menor harmônica', desc:'A escala com a cor do tango, com trocas de fole.', texto:melodiaPronta('esc-lam'), foleManual:true},
  {id:'n6-choclo', titulo:'El Choclo: introdução', desc:'O primeiro tango: oito compassos em colcheias, com o cromatismo do Lá#.', texto:melodiaPronta('choclo-intro'), foleManual:true},
  {id:'n6-ode-duas', titulo:'Ode à Alegria a duas mãos', desc:'Melodia e baixos juntos: o desafio final.', texto:melodiaPronta('ode-duas'), foleManual:true},
]},
{nivel:7, titulo:'Minhas músicas', objetivo:'As suas músicas num lugar só: as que você importa aqui (MusicXML ou MIDI) e as que cria ou importa em Melodias. O app transcreve cada nota para um botão, com a mão, a direção do fole, a duração e as pausas. Depois é só aprender do mesmo jeito: frase por frase, até tocar no escuro.',
  get exercicios(){ return minhasMusicas().map(p=>({id:p.id, titulo:p.titulo, desc:p.desc, texto:p.texto, minha:true, origem:p.origem})); }},
];
const todosExercicios = () => ACADEMIA.flatMap(n=>n.exercicios.map(e=>({...e, nivel:n.nivel})));
// Fora da lista de níveis: a primeira parte da sessão de 5 minutos (js/sessao.js)
const ACAD_SESSAO = {id:'sessao-botoes', nivel:1, titulo:'Os seus botões de hoje', desc:'Os botões que você mais erra ou que ainda não tocou, um de cada vez.', gerar:()=>acadDosFracos(acadFracos()), semTempo:true};
const exercicioPorId = id => id===ACAD_SESSAO.id ? ACAD_SESSAO : todosExercicios().find(e=>e.id===id);

/* ---------- Estado ---------- */
state.progress.academia = state.progress.academia || {};
// modo (aprender | praticar | desafio) é por onde a rodada começou; etapa é quanta luz há agora:
//   0 com luz · 1 meia-luz · 2 no escuro · 3 no tempo.
// luz[i] é a luz de cada momento (grupo) da aula: 2 acesa → 1 fraca → 0 apagada → -1 já tocado no escuro.
const acad = {nivel: store.get('acadNivel', 1), ex:null, modo:'aprender', comeco:0, etapa:0, estado:'pronto', eventos:[], grupos:[], frases:[], fr:0, luz:[],
  falhou:new Set(), g:-1, pend:new Set(), rodando:false, demo:false, timers:[], raf:null, bus:null, dir:'open', res:[], inicioMs:0, bpm:80, spb:1,
  porBotao:{}, foraDoTempo:0, erros:0, recado:0};
let acadCheia = false; // tela cheia (no fim do arquivo)
const progEx = id => state.progress.academia[id] = state.progress.academia[id] || {melhor:{}, vel:null, vezes:0};

const acOpts = {getDir:()=>acad.dir, showLabels:()=>acadMostraNomes(), onPress:(b,m,dir,k)=>acadToque(b,m,dir,k),
                onRelease:b=>acadSoltou(b), perRow:1, diaFator:.82, get size(){ return acadTamanho(); },
                get esticar(){ return $('#acCentro').dataset.maos==='duas' ? 1.3 : 1.6; }, get alturaMax(){ return acadAlturaCel(); }};
// O teclado enche a sala: a casa do botão sai da largura e da altura que sobram na primeira tela. No celular vale a regra de sempre
// (teclado.js: de ponta a ponta) e, com a aba fechada, nenhuma: o teclado espera a aba abrir.
function acadTamanho(){
  if(typeof currentView==='undefined' || currentView!=='academia') return undefined;
  const sala = $('#acCentro'), W = sala.clientWidth, emPe = areaTeclado() < 860; if(!W || areaTeclado() < TECLADO_CELULAR) return undefined;
  const duas = sala.dataset.maos==='duas', maos = duas ? ['left','right'] : [sala.dataset.maos], mao = sala.dataset.maos==='left' ? $('#acMaoE') : $('#acMaoD');
  const col = Math.max(...maos.flatMap(m=>state.layout[m].map(b=>b.x))) + 1, lin = Math.max(...maos.flatMap(m=>state.layout[m].map(b=>b.y))) + 1;
  // celular deitado em tela cheia: o que manda é o espaço que a sala dá ao teclado
  if(acadCheia && innerHeight<=500){ const r = mao.getBoundingClientRect(); return Math.max(24, Math.min(64, Math.floor(Math.min((r.width-26)/col, (innerHeight - r.top - 30)/lin)))); }
  const larg = (duas && !emPe ? (W - 12)/2 : emPe ? W : (W-40)*7/12) - 42, topo = acadCheia ? 0 : Math.min(150, sala.getBoundingClientRect().top + scrollY);
  const alt = innerHeight - topo - ((duas && emPe ? $('#acMaoE') : mao).getBoundingClientRect().top - sala.getBoundingClientRect().top) - (acadCheia ? 110 : 52);
  return Math.max(acadCheia ? 30 : 44, Math.min(80, Math.floor(Math.min(larg/col, (duas && emPe ? alt/2 - 20 : alt)/lin))));
}
// Celular em tela cheia: a altura de cada teclado, para o que se toca caber inteiro
function acadAlturaCel(){
  if(!acadCheia || areaTeclado() >= TECLADO_CELULAR) return 0;
  const duas = $('#acCentro').dataset.maos==='duas', topo = $(duas || $('#acCentro').dataset.maos==='left' ? '#acMaoE' : '#acMaoD').getBoundingClientRect().top;
  return (innerHeight - topo - 24)/(duas ? 2 : 1) - 12;
}
const akL = kb($('#acKbLeft'),'left',acOpts), akR = kb($('#acKbRight'),'right',acOpts);
const akOf = hand => hand==='left' ? akL : akR;
const acBando = criarBandoneon($('#acFole')); // js/bandoneon.js
const acadVel = () => +$('#acVel').value/100;
const acadFoleAuto = () => $('#acAuto').checked;
const maoNome = h => t(h==='left' ? 'mão esquerda' : 'mão direita');
const nomeEvento = e => `${noteName(e.midi)} ${dirLabel(e.fole).toLowerCase()}`;
const nomeCurto = m => noteNames()[((m%12)+12)%12]; // na faixa a altura já mostra a oitava
const acadNoTempo = () => acad.modo==='desafio' && !acad.ex.semTempo;
const acadEscondida = () => !!acad.ex.memorizar && !acad.demo; // Memorize: a sequência só aparece enquanto o app toca
function acadMostraNomes(){ return $('#acNomes').checked && !(acad.ex && acad.ex.semAjuda); }
function acadEstado(e){ acad.estado = e; $('#acCentro').dataset.estado = e; if(e==='pronto' || e==='fim') $('#acCentro').classList.remove('enxuta'); }

/* ---------- Todas as aulas ---------- */
function acadFuncionais(n){ return n.exercicios.filter(e=>!e.pendente); }
function acadConcluido(id){ const p = state.progress.academia[id]; return !!p && (!!p.escuro || Math.max(p.melhor.praticar||0, p.melhor.desafio||0) >= 80); }
// A lâmpada de cada aula: com luz (acesa), meia-luz (pela metade), no escuro (✓) ou ainda não começou (vazia)
function acadLampada(id){
  if(acadConcluido(id)) return ['sei', t('concluída')];
  const p = state.progress.academia[id] || {}, m = p.melhor || {};
  return p.et || m.aprender || m.praticar || m.desafio ? ['meia', t('em meia-luz')] : p.et===0 ? ['luz', t('começada')] : ['', ''];
}
function acadAulaHtml(e){
  const [cls, diz] = acadLampada(e.id), atual = acad.ex && acad.ex.id===e.id;
  const b = `<button type="button" class="ac-aula ${cls}" data-ex="${e.id}"${atual ? ' aria-current="true"' : ''}><i aria-hidden="true"></i><span>${e.minha ? escHtml(e.titulo) : t(e.titulo)}</span>${diz ? `<span class="ac-so-leitor">${diz}</span>` : ''}</button>`;
  return `<li>${b}${e.minha ? `<button type="button" class="ac-del" data-del="${e.id}" title="${t('Remover')}" aria-label="${t('Remover')} ${escHtml(e.titulo)}"><svg aria-hidden="true"><use href="#i-x"/></svg></button>` : ''}</li>`;
}
function renderAulas(){
  $('#acNiveis').innerHTML = ACADEMIA.filter(n=>n.nivel<7).map(n=>
    `<section class="ac-niv" data-nivel="${n.nivel}"><div><h4><span>${n.nivel}</span> <b>${t(n.titulo)}</b></h4><p>${t(n.objetivo).split('. ')[0].replace(/\.?$/, '.')}</p></div><ul>${acadFuncionais(n).map(acadAulaHtml).join('')}</ul></section>`).join('');
  const minhas = ACADEMIA[6].exercicios;
  $('#acMinhas').innerHTML = minhas.length ? minhas.map(acadAulaHtml).join('') : `<li class="muted">${t('Nenhuma partitura ainda.')}</li>`;
}
// Vai para a primeira aula do nível que ainda não foi concluída (Meu estudo, Índice e Desafios)
function acadAbrirNivel(n){
  const nv = ACADEMIA.find(x=>x.nivel===n), f = acadFuncionais(nv);
  if(f.length) carregarExercicio((f.find(e=>!acadConcluido(e.id)) || f[0]).id);
  acad.nivel = n; store.set('acadNivel', n);
  if(n===7) $('#acNivel7').scrollIntoView({block:'center', behavior: movReduzido()?'auto':'smooth'});
}
$('#acAulas').addEventListener('click', ev=>{
  const d = ev.target.closest('[data-del]'); if(d){ removerPartitura(d.dataset.del); return; }
  const b = ev.target.closest('[data-ex]'); if(b) acadIrPara(b.dataset.ex);
});
function acadIrPara(id){ carregarExercicio(id); scrollTo({top:0, behavior: movReduzido()?'auto':'smooth'}); }

/* ---------- Carregar uma aula ---------- */
function montarEventos(ex){
  let m;
  if(ex.gerar){ m = ex.gerar(); if(!m.pronto){ buildTimeline(m); fingerMelody(m); } }
  else { m = parseMelody(ex.texto); if(ex.bpm) m.bpm = ex.bpm; buildTimeline(m); fingerMelody(m); }
  const notas = m.notes.filter(n=>!n.rest && !n.error && n.btn);
  acad.bpm = m.bpm;
  // a digitação definida pelo professor (js/professor.js) vale mais que a da partitura
  const dg = typeof digitacaoDe==='function' && !ex.gerar ? digitacaoDe(ex.id) : null;
  return notas.map((n,k)=>{ const id = `${ex.id}#${k+1}`, prof = dg && dg[id]!=null;
    return {k, id, exercicio:ex.id, botao:n.btn, mao:n.hand, midi:n.midi, fole:n.dir,
      dedo: prof ? dg[id] : n.dedo ?? null, fonte: prof ? 'professor' : null, alternativas:n.alt || [], inicio:n.t, duracao:n.beats}; });
}
function agruparEventos(evs){
  const gs = [];
  evs.forEach(e=>{ const g = gs[gs.length-1];
    if(g && Math.abs(g.inicio-e.inicio)<1e-6) g.ks.push(e.k); else gs.push({inicio:e.inicio, ks:[e.k], fole:e.fole});
    e.grupo = gs.length-1; });
  return gs;
}
const evsDe = g => g.ks.map(k=>acad.eventos[k]);
// Frases curtas, que cabem na cabeça: de seis notas para cima, sempre no fim de um compasso quando há compassos.
// Um compasso muito cheio é cortado num tempo inteiro. Devolve [{de, ate}] em momentos (ate não entra).
function acadFrases(barras){
  const G = acad.grupos, out = []; let de = 0; if(!G.length) return out;
  if(acad.ex.memorizar) return [{de:0, ate:G.length}];
  for(let i=0;i<G.length-3;i++){
    const n = i-de+1, vem = G[i+1].inicio + acad.t0, fimBarra = !barras || barras.some(b=>Math.abs(b-vem)<1e-6);
    if((n>=6 && fimBarra) || (n>=10 && Math.abs(vem-Math.round(vem))<1e-6) || n>=14){ out.push({de, ate:i+1}); de = i+1; }
  }
  out.push({de, ate:G.length});
  return out;
}
// A luz do começo de cada etapa e a menor etapa que a aula aceita (de memória e sem auxílio já começam no escuro)
const acadLuzDe = etapa => etapa>=2 ? 0 : 2-etapa;
const acadPrimeiraEtapa = ex => ex.memorizar || ex.semAjuda ? 2 : 0;
function carregarExercicio(id){
  acadParar();
  const ex = exercicioPorId(id); if(!ex) return;
  acad.ex = ex; acad.nivel = ex.nivel; store.set('acadEx', id); store.set('acadNivel', ex.nivel);
  acad.todos = montarEventos(ex); acad.barras = ex.texto && !ex.gerar ? repCompassos(ex.texto) : null; // melodias.js
  const p = progEx(ex.id);
  $('#acVel').value = p.vel || (ex.nivel>=3 && ex.nivel<=5 ? 60 : 70); $('#acVelVal').textContent = $('#acVel').value+'%';
  $('#acAuto').checked = ex.minha || (!ex.foleManual && ex.nivel<4); // nas partituras importadas o fole começa automático
  $('#acDe').value = 1; $('#acAte').value = acad.todos.length; $('#acDe').max = $('#acAte').max = acad.todos.length;
  $('#acTrecho').hidden = !!ex.gerar;
  $('#acExTitulo').textContent = ex.titulo; $('#acExNivel').textContent = t('Nível {}', ex.nivel);
  $('#acRelatorio').innerHTML = '';
  $('#acDigitar').hidden = !!ex.gerar; // sorteado a cada rodada: não há digitação para fixar
  // as etapas que esta aula tem: sem luz não há "Com luz"; sorteio de botões não tem ritmo, então não tem "No tempo"
  const pri = acadPrimeiraEtapa(ex); let n = 0;
  $$('#acModo [data-etapa]').forEach(b=>{ const e = +b.dataset.etapa; b.hidden = e<pri || (e===3 && !!ex.semTempo); n += !b.hidden; });
  $('#acModo').hidden = n<2; $('#acModo').style.setProperty('--n', n);
  acad.modo = pri ? 'praticar' : 'aprender'; acad.comeco = pri;
  if(typeof acadTranscricao==='function') acadTranscricao(); // js/partituras.js (carregado depois)
  aplicarTrecho(); renderAulas(); refreshAll(); acadValidacaoTexto();
}
// Usa só as notas do trecho escolhido (da nota "de" até "até"), com o tempo recomeçando do zero
function aplicarTrecho(){
  const N = acad.todos.length;
  let de = Math.max(1, Math.min(N, +$('#acDe').value||1)), ate = Math.max(de, Math.min(N, +$('#acAte').value||N));
  $('#acDe').value = de; $('#acAte').value = ate;
  const sel = acad.todos.slice(de-1, ate); acad.t0 = sel.length ? sel[0].inicio : 0; acad.inteira = de===1 && ate===N && !acad.ex.gerar;
  acad.eventos = sel.map((e,k)=>({...e, k, inicio:e.inicio-acad.t0}));
  acad.grupos = agruparEventos(acad.eventos); acad.frases = acadFrases(acad.barras);
  acad.foles = acad.frases.flatMap(acadFolego);
  // numa música longa, volta para a frase em que a pessoa parou
  const p = progEx(acad.ex.id); acad.fr = acad.inteira && p.fr > 0 && p.fr < acad.frases.length ? p.fr : 0;
  acad.res = []; acadMaos(); acadPrevia();
}
// Só a mão que a aula usa; com as duas, o bandoneon no meio, como no instrumento
function acadMaos(){
  const usa = new Set(acad.eventos.map(e=>e.mao)), m = usa.size===1 ? [...usa][0] : 'duas';
  $('#acCentro').dataset.maos = $('#acTeclados').dataset.maos = m;
  $('#acMaoE').hidden = m==='right'; $('#acMaoD').hidden = m==='left';
  if(typeof currentView!=='undefined' && currentView==='academia') acadMostrar(); // ler a largura com a aba fechada forçaria o layout da página
}
['#acDe','#acAte'].forEach(s=>$(s).addEventListener('change', ()=>{ acadParar(); aplicarTrecho(); }));
$('#acVel').oninput = e=>{ $('#acVelVal').textContent = e.target.value+'%'; };
$('#acTrocar').onclick = ()=>{ if(acad.rodando || acad.demo){ acadParar(); acadPrevia(); } $('#acAulas').scrollIntoView({behavior: movReduzido()?'auto':'smooth', block:'start'}); };

/* ---------- A frase: cada nota é uma lâmpada, na altura e no tempo dela ---------- */
const durGrupo = i => { const g = acad.grupos[i], px = acad.grupos[i+1], d = Math.max(...evsDe(g).map(e=>e.duracao)); return px ? Math.min(d, px.inicio-g.inicio) : d; };
// Posições de 0 a 1 em x: o tempo manda, mas uma nota longa não espreme as curtas a ponto de uma lâmpada cobrir a outra
function acadPassos(f, larg, min){
  const d = []; for(let i=f.de;i<f.ate;i++) d.push(i+1<f.ate ? acad.grupos[i+1].inicio-acad.grupos[i].inicio : Math.min(1, durGrupo(i)));
  const m = Math.min(...d); let w, tot;
  for(const r of [4, 3, 2.5, 2, 1.6, 1.3, 1]){ w = d.map(x=>Math.min(x/m, r)); tot = w.reduce((a,b)=>a+b, 0); if(larg/tot >= min) break; }
  const xs = [0]; w.forEach(x=>xs.push(xs[xs.length-1] + x/tot));
  return {xs, vao:larg/tot, d};
}
function renderFaixa(){
  const el = $('#acStrip'), ed = el.classList.contains('editando'), f = ed ? {de:0, ate:acad.grupos.length} : acad.frases[acad.fr];
  if(!f){ el.innerHTML = ''; return; }
  const aberta = typeof currentView!=='undefined' && currentView==='academia'; // com a aba fechada não se mede (forçaria o layout)
  const W = (aberta && el.clientWidth) || 600, H = (aberta && el.clientHeight) || 112, larg = W*.92, {xs, vao, d} = acadPassos(f, larg, 42);
  const tam = Math.max(22, Math.min(40, Math.floor(vao-3))), duas = acad.grupos.slice(f.de, f.ate).some(g=>g.ks.length>1), folga = tam/2 + (duas ? 10 : 4);
  const alturas = acad.grupos.slice(f.de, f.ate).map(g=>{ const E = evsDe(g), dir = E.filter(e=>e.mao==='right'); return Math.max(...(dir.length ? dir : E).map(e=>e.midi)); });
  const lo = Math.min(...alturas), hi = Math.max(...alturas), oculta = acadEscondida();
  let fios = '', lamps = '';
  for(let i=f.de;i<f.ate;i++){
    const j = i-f.de, x = 4 + xs[j]*92, y = oculta || hi===lo ? H/2 : H-folga-(alturas[j]-lo)/(hi-lo)*(H-2*folga), g = acad.grupos[i], E = evsDe(g);
    const fim = 4 + (xs[j] + (xs[j+1]-xs[j])*Math.min(1, durGrupo(i)/d[j]))*92 - .6;
    fios += `<line class="${g.fole}" x1="${x}%" x2="${Math.max(x, fim)}%" y1="${y}" y2="${y}"/>`;
    lamps += `<span class="ac-lamp ${g.fole}${E.length>1 ? ' duas' : ''}" data-g="${i}" style="left:${x}%;top:${y}px"></span>`;
  }
  el.style.setProperty('--l', tam+'px'); acad.xs = xs;
  el.innerHTML = (ed ? '' : `<svg aria-hidden="true">${fios}<line id="acAgulha" y1="0" y2="100%"/></svg>`) + lamps;
  acadLampadas();
}
// Só troca o que mudou (classe e nome), para a luz apagar devagar em vez de piscar
function acadLampadas(){
  const oculta = acadEscondida(), alvo = acad.estado==='fim' ? -1 : acadAlvo();
  $$('#acStrip .ac-lamp').forEach(el=>{
    const i = +el.dataset.g, g = acad.grupos[i], l = acad.luz[i], R = g.ks.map(k=>acad.res[k]); let c;
    if(acad.etapa===3) c = R.every(r=>r && r.julgado) ? (R.every(r=>r.primeira && r.primeira.certo) ? 'sei' : 'errou') : 'l0';
    else c = l<0 ? 'sei' : 'l'+l;
    el.className = `ac-lamp ${g.fole} ${c}${g.ks.length>1 ? ' duas' : ''}${i===alvo ? ' vez' : ''}`;
    const nome = oculta && !(acad.rodando && i<acad.g) && acad.estado!=='fim' ? '?' : evsDe(g).map(e=>nomeCurto(e.midi) + (e.dedo!=null ? `<sup>${e.dedo}</sup>` : '')).join('<br>');
    if(el.innerHTML!==nome) el.innerHTML = nome;
  });
  const f = acad.frases[acad.fr]; if(!f) return;
  let sei = 0; for(let i=f.de;i<f.ate;i++) sei += acad.etapa===3 ? acad.grupos[i].ks.every(k=>acad.res[k] && acad.res[k].julgado && acad.res[k].primeira.certo) : acad.luz[i]<0;
  $('#acSei').textContent = t(acad.etapa===3 ? '{} de {} no tempo' : '{} de {} no escuro', sei, f.ate-f.de);
  const n = acad.frases.length; $('#acFrase').textContent = n>1 ? t('Frase {} de {}', acad.fr+1, n) : t('Uma frase só');
  $$('.ac-fr').forEach(b=>{ b.hidden = n<2 || acad.etapa===3; b.disabled = +b.dataset.fr<0 ? !acad.fr : acad.fr>=n-1; });
  $$('#acModo [data-etapa]').forEach(b=>{ const on = +b.dataset.etapa===acad.etapa; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#acCentro').dataset.etapa = acad.etapa;
}
$$('.ac-fr').forEach(b=>b.onclick = ()=>{ const fr = Math.max(0, Math.min(acad.frases.length-1, acad.fr + +b.dataset.fr)); acadParar(); acad.fr = fr; acadPrevia(); });
// o momento da vez: tocando, o atual; parado, o primeiro da frase
const acadAlvo = () => acad.rodando || acad.demo ? acad.g : acad.frases[acad.fr] ? acad.frases[acad.fr].de : -1;

/* ---------- O que a tela diz: a nota grande, uma linha embaixo e os botões ---------- */
const DEDOS = {1:'Polegar', 2:'Indicador', 3:'Médio', 4:'Anelar', 5:'Mínimo'};
function textoDedo(e){
  const alt = e.alternativas.length ? ' ' + t('(também: {})', e.alternativas.join(', ')) : '';
  return `${t('Dedo')} ${e.dedo} · ${t(DEDOS[e.dedo])}${alt}${e.fonte==='professor' ? ' · ' + t('digitação do professor') : ''}`;
}
const corFole = (d, txt) => `<b class="ac-cor ${d}">${txt}</b>`;
const foleNome = d => t(d==='open' ? 'fole abrindo' : 'fole fechando');
function acadFeed(msg, cls=''){ acadFeedHtml(escHtml(msg), cls); }
function acadFeedHtml(html, cls=''){ const f = $('#acFeed'); f.className = 'feedback ' + cls; f.innerHTML = html; }
function acadTitulo(txt){ const h = $('#acDiz'); if(h.textContent!==txt) h.textContent = txt; }
// Um recado curto ("Quase", "Apagou") por cima da nota da vez. Não trava nada: a próxima passada já está valendo
function acadRecado(tit, sub){ clearTimeout(acad.recado); acadTitulo(tit); acadFeed(sub); acad.recado = setTimeout(()=>{ acad.recado = 0; acadDiz(); }, 1600); }
function acadBotoes(){
  const e = acad.estado, a = $('#acStart'), o = $('#acOuvirBtn'), ex = acad.ex, roda = e!=='pronto' && e!=='fim';
  a.className = roda ? 'btn sec btn-play' : 'btn-vai btn-play'; botaoRodando(a, roda);
  a.textContent = roda ? t('Parar') : acad.etapa===3 && !ex.memorizar ? t('Contar e tocar') : ex.memorizar || (acad.comeco<2 && !ex.semTempo) ? t('Ouvir e começar') : t('Começar');
  const solto = !ex.memorizar && !ex.semTempo;
  o.hidden = !(e==='vez' ? solto : e==='pronto' ? solto && acad.comeco>=2 : e==='demo' && acad.pula);
  o.textContent = e==='demo' ? t('Pular') : e==='vez' ? t('Ouvir de novo') : t('Ouvir');
  $('#acProx').hidden = e!=='fim';
}
function acadDiz(){
  const ex = acad.ex, e = acad.estado; if(!ex || e==='fim') return;
  acadBotoes(); if(acad.recado) return;
  if(e==='pronto') return acadConvite();
  if(e==='demo'){ acadTitulo(t('Escute primeiro')); acadFeed(acad.pula ? t('Depois é a sua vez.') : ''); return; }
  const g = acad.grupos[acad.g]; if(!g || e==='tempo') return;
  const E = evsDe(g).filter(x=>acad.pend.has(x.k)), duas = $('#acCentro').dataset.maos==='duas';
  if(acadEscondida()){ acadTitulo(t('Nota {} de {}', acad.g+1, acad.grupos.length)); acadFeed(t('De memória: qual vem agora?')); return; }
  acadTitulo(E.map(x=>noteName(x.midi)).join(' + '));
  if(!acadFoleAuto() && !mic.on && g.fole!==acad.dir){ // a vez é do fole
    acadFeedHtml(t('Vire o fole: esta nota é com o {}.', corFole(g.fole, foleNome(g.fole))) + ' ' + t('Toque no bandoneon.') + ` <span class="so-teclado">${t('Ou aperte Espaço.')}</span>`); return; }
  const mao = duas && E.length===1 ? t('Na {}, com o {}.', maoNome(E[0].mao), corFole(g.fole, foleNome(g.fole))) : t('Com o {}.', corFole(g.fole, foleNome(g.fole)));
  const dedo = acad.etapa<2 && E.length===1 && E[0].dedo!=null ? ' ' + textoDedo(E[0]) + '.' : '';
  const dica = dedo || acad.etapa>=2 ? null : dicasPosicao(acad.g)[0]; // no escuro, nem dica de posição
  acadFeedHtml(mao + dedo + (dica ? ` <span class="ac-dica dica-${dica.tipo}">${dica.txt}</span>` : ''));
}
// Antes de começar: o que esta aula pede e o que fazer agora
function acadConvite(){
  const ex = acad.ex, sempre = ex.articulacao || ex.memorizar || ex.semAjuda, // no celular, a descrição só aparece quando diz como tocar
    desc = `<span class="ac-desc${sempre ? ' sempre' : ''}">${ex.minha ? escHtml(ex.desc) : t(ex.desc)}</span> `;
  if(ex.memorizar){ acadTitulo(t('Escute e guarde')); acadFeedHtml(desc); return; }
  if(ex.semAjuda){ acadTitulo(t('Ache no escuro')); acadFeedHtml(desc); return; }
  acadTitulo(t(['Siga a luz', 'Meia-luz', 'Agora no escuro', 'Agora no tempo'][acad.etapa]));
  acadFeedHtml((acad.etapa===0 ? desc : '') + t(['Toque o botão aceso: a cada acerto a luz dele enfraquece.',
    'A luz agora é fraca e chega atrasada. Tente ir antes dela.',
    'Leia a frase e ache os botões. Se errar, a luz daquele botão volta.',
    'São quatro cliques de contagem. Depois, toque cada nota quando a linha passar por ela.'][acad.etapa]));
}
function acadDica(gi){
  akL.clearMarks(); akR.clearMarks(); akL.clearDedos(); akR.clearDedos();
  const g = acad.grupos[gi]; if(!g || acad.estado==='fim') return;
  const luz = acad.demo ? 2 : acad.etapa===3 ? 0 : acad.luz[gi], vira = !acad.demo && !acadFoleAuto() && !mic.on && g.fole!==acad.dir;
  $('#acCentro').dataset.luz = luz===1 ? 1 : 2; $('#acFoleBtn').classList.toggle('vira', vira && acad.estado==='vez');
  if(luz<=0 || vira) return; // com o fole ao contrário o botão daria outra nota: a luz espera
  evsDe(g).filter(e=>!acad.rodando || acad.pend.has(e.k)).forEach(e=>{ akOf(e.mao).mark(e.botao.id,'guia',0); if(e.dedo!=null) akOf(e.mao).dedo(e.botao.id, e.dedo); });
}
// Parada, a aula mostra o começo da etapa escolhida: a luz do primeiro botão já está acesa, e tocá-lo começa
function acadPrevia(){
  if(!acad.ex || acad.rodando || acad.demo || !acad.grupos.length) return;
  clearTimeout(acad.recado); acad.recado = 0; acadEstado('pronto'); acad.g = -1; acad.pend = new Set(); acad.res = [];
  acad.etapa = acad.comeco; acad.luz = acad.grupos.map(()=>acadLuzDe(acad.comeco)); if(acad.etapa===3) acad.fr = 0;
  const de = acad.frases[acad.fr].de; acadSetDir(acad.grupos[de].fole); acBando.abrir(acad.foles[de].antes);
  renderFaixa(); acadDica(de); acadDiz();
}
function acadComecarPorToque(){
  if(acad.estado==='fim' || acadNoTempo() || acad.ex.memorizar) return false; // no tempo há a contagem; na memória, primeiro a pessoa ouve
  acadIniciar(true); return acad.rodando;
}
function acadValidacaoTexto(){
  const el = $('#acValidacao'); if(!el) return;
  const temDedo = acad.eventos.some(e=>e.dedo!=null);
  const dedo = validadorDeDedos ? t('Dedo: verificado pelo validador de dedos.')
    : temDedo ? t('Dedo: apenas sugerido. O app não identifica qual dedo você usa.') : t('Dedo: o app não indica nem confere o dedo. As dicas seguem a posição dos botões no teclado da tela.');
  const fonte = mic.on ? t('Microfone: o app confere a nota e o ritmo; botão e fole não são verificados.')
    : t('Tela: o app confere a nota, o botão, a mão, o fole virtual e o ritmo.');
  el.textContent = fonte + ' ' + dedo;
}
$('#acModo').addEventListener('click', ev=>{
  const b = ev.target.closest('[data-modo]'); if(!b) return;
  acadParar(); acad.modo = b.dataset.modo; acad.comeco = Math.max(acadPrimeiraEtapa(acad.ex), Math.min(acad.ex.semTempo ? 2 : 3, +b.dataset.etapa));
  $('#acRelatorio').innerHTML = ''; acadPrevia();
});
$('#acNomes').addEventListener('change', refreshAll);

/* ---------- Dicas de posição (sem afirmar o dedo) ----------
   Sem um dedilhado de referência, o app não indica dedo. Ele olha o mapa: a distância até o próximo
   botão da mesma mão, se o fole inverte, se a próxima nota é na outra mão e se as próximas notas ficam na
   mesma região. Uma unidade do mapa é mais ou menos a distância entre dois botões vizinhos. As direções
   (acima, à direita…) são as do teclado na tela. */
const distBotoes = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
function rumo(a, b){
  const dx = b.x-a.x, dy = b.y-a.y, v = Math.abs(dy)<0.45 ? '' : dy>0 ? 'abaixo' : 'acima', h = Math.abs(dx)<0.45 ? '' : dx>0 ? 'à direita' : 'à esquerda';
  return [v, h].filter(Boolean).join(' e ');
}
function dicasPosicao(gi){
  const g = acad.grupos[gi], prox = acad.grupos[gi+1]; if(!g) return [];
  if(!prox) return [{tipo:'fim', txt:'Última nota do exercício.'}];
  const evs = evsDe(g), pe = evsDe(prox), dicas = [];
  if(prox.fole!==g.fole) dicas.push({tipo:'fole', txt: acadFoleAuto() ? 'Na próxima nota o fole inverte (o app troca sozinho).' : 'Na próxima nota o fole inverte: prepare a troca de direção.'});
  for(const e of evs){
    const n = pe.find(x=>x.mao===e.mao);
    if(!n){ if(pe.length && evs.length===1) dicas.push({tipo:'mao', txt:`A próxima nota é na ${pe[0].mao==='left'?'mão esquerda':'mão direita'}.`}); continue; }
    const d = distBotoes(e.botao, n.botao), r = rumo(e.botao, n.botao);
    if(n.botao===e.botao) dicas.push({tipo:'mesmo', txt: n.fole!==e.fole ? 'A próxima nota é no mesmo botão, com o fole ao contrário.' : 'A próxima nota repete o mesmo botão: solte e aperte de novo.'});
    else if(d<=1.35 && r) dicas.push({tipo:'perto', txt:`O próximo botão é vizinho (${r}): dá para alcançar sem mover a mão.`});
    else if(d<=3 && r) dicas.push({tipo:'medio', txt:`O próximo botão fica a ${Math.max(2, Math.round(d))} botões daqui (${r}): um pequeno deslocamento da mão.`});
    else if(r) dicas.push({tipo:'longe', txt:`O próximo botão está longe (${r}): prepare a mão com antecedência.`});
  }
  // as próximas notas da mesma mão ficam juntas? então a mão pode ficar parada
  const e0 = evs[0], seq = acad.eventos.filter(x=>x.k>=e0.k && x.mao===e0.mao).slice(0, 4);
  if(seq.length>=3 && seq.every(a=>seq.every(b=>distBotoes(a.botao, b.botao)<=2.2)) && new Set(seq.map(x=>x.botao)).size>1)
    dicas.push({tipo:'regiao', txt:`As próximas ${seq.length} notas ficam na mesma região: mantenha a mão no lugar.`});
  return dicas;
}

/* ---------- O fole: o bandoneon desenhado abre e fecha com a música ---------- */
// Por frase: quanto o fole anda em cada tempo, para a maior corrida caber entre quase fechado e quase aberto.
// Devolve, para cada momento, a abertura {antes, depois} (0 a 1).
function acadFolego(f){
  let c = 0, lo = 0, hi = 0; const v = [0];
  for(let i=f.de;i<f.ate;i++){ c += (acad.grupos[i].fole==='open' ? 1 : -1)*durGrupo(i); v.push(c); lo = Math.min(lo, c); hi = Math.max(hi, c); }
  const passo = Math.min(.12, .74/Math.max(1e-6, hi-lo)), ini = .08 + (.74-(hi-lo)*passo)*.35 - lo*passo;
  return acad.grupos.slice(f.de, f.ate).map((g, j)=>({antes:ini + v[j]*passo, depois:ini + v[j+1]*passo}));
}
function acadFoleAnda(gi, ms){ if(acad.foles[gi]) acBando.abrir(acad.foles[gi].depois, ms); }
function acadSetDir(d){
  acad.dir = d; $('#acTeclados').dataset.fole = $('#acCentro').dataset.fole = d; // a sala inteira usa a cor do fole (css)
  $('#acFoleDir').textContent = dirLabel(d);
  $('#acFoleBtn').setAttribute('aria-label', t('Bandoneon com o fole {}. Virar o fole', dirLabel(d).toLowerCase()));
  akL.refresh(); akR.refresh(); akL.retune(); akR.retune();
}
// A pessoa virou o fole: pelo bandoneon da tela, Espaço, setas ou MIDI
function acadVirarFole(d = acad.dir==='open' ? 'close' : 'open'){
  if(acad.demo) return;
  acadSetDir(d); acadDica(acadAlvo()); if(acad.estado==='vez' && !acad.recado) acadDiz();
}
$('#acFoleBtn').onclick = ()=>{ $('#acAuto').checked = false; acadFoleModo(); acadVirarFole(); }; // quem toca no fole quer virar o fole
function acadFoleModo(){ $('#acFoleNota').hidden = acadFoleAuto(); }
$('#acAuto').addEventListener('change', ()=>{ acadFoleModo(); const g = acad.grupos[acadAlvo()]; if(acadFoleAuto() && g && !acad.demo) acadSetDir(g.fole); acadDica(acadAlvo()); if(acad.estado==='vez') acadDiz(); });

/* ---------- Avaliação de um toque ---------- */
// toque = {botao, mao, midi, fole, fonte:'tela'|'microfone'}. Separa nota, botão, mão, fole e dedo.
function avaliar(e, toque){
  if(toque.fonte==='microfone'){
    const nota = micMatches(toque.midi, e.midi);
    return {mao:true, nota, botao:'nao_verificado', fole:'nao_verificado', certo:nota, dedo:avaliarDedo(e, toque)};
  }
  const mao = toque.mao===e.mao, nota = mao && toque.midi===e.midi;
  const botao = mao && toque.botao.id===e.botao.id ? 'ok' : nota ? 'alternativo' : 'errado';
  const fole = acadFoleAuto() ? 'auto' : toque.fole===e.fole ? 'ok' : 'errado';
  return {mao, nota, botao, fole, certo: nota && fole!=='errado', dedo:avaliarDedo(e, toque)};
}
function avaliarDedo(e, toque){
  const visto = validadorDeDedos ? validadorDeDedos.dedoUsado(e, toque) : null;
  if(visto!=null && e.dedo!=null) return visto===e.dedo || e.alternativas.includes(visto) ? 'verificado' : 'incorreto';
  return e.dedo!=null ? 'sugerido' : 'a_definir';
}
// Descreve a diferença entre o pedido e o tocado (no relatório)
function diferenca(e, a, toque){
  if(toque.fonte==='microfone') return t('o microfone ouviu {}', noteName(toque.midi));
  if(!a.mao) return t('você tocou {} na {}: a nota é na {}', noteName(toque.midi), maoNome(toque.mao), maoNome(e.mao));
  const tocado = `${noteName(toque.midi)} ${dirLabel(toque.fole).toLowerCase()}`;
  if(a.botao==='ok' && a.fole==='errado') return t('você tocou {}: botão certo, fole na direção errada', tocado);
  if(a.nota && a.fole==='errado') return t('você tocou {}: nota certa, mas com o fole na direção errada', tocado);
  if(a.fole==='errado') return t('você tocou {}: botão diferente e fole na direção errada', tocado);
  return t('você tocou {}: botão diferente do pedido', tocado);
}
// O que dizer na hora do erro: o que foi tocado e para que lado fica o certo
function acadErroTxt(e, a, toque){
  const alvo = noteName(e.midi), foi = noteName(toque.midi);
  if(acad.ex.memorizar) return t('Não é essa. Tente lembrar a nota.'); // de memória, a mensagem não entrega a resposta
  if(toque.fonte==='microfone') return t('O microfone ouviu {}. A nota é {}.', foi, alvo);
  if(!a.mao) return t('O {} é na {}.', alvo, maoNome(e.mao));
  if(a.botao==='ok') return t('O botão é esse, com o fole {}. Vire o fole e toque de novo.', dirLabel(e.fole).toLowerCase());
  const r = rumo(toque.botao, e.botao);
  return t('Esse é o {}.', foi) + ' ' + (r ? t('O {} fica {}.', alvo, t(r)) : t('O {} fica bem ao lado.', alvo)) + (a.fole==='errado' ? ' ' + t('E o fole é {}.', dirLabel(e.fole).toLowerCase()) : '');
}
function registrar(e, a, toque, agora){
  const r = acad.res[e.k];
  r.tentativas++;
  if(!r.primeira) r.primeira = {...a, perdida:false, tocado:toque};
  if(r.escuro==null && acad.etapa<3 && acad.luz[e.grupo]===0) r.escuro = a.certo; // a primeira vez dela sem luz
  if(a.certo && !r.ok){ r.ok = true; r.ini = agora; if(toque.botao) acad.porBotao[toque.mao+toque.botao.id] = e.k; }
  // Nível 1 alimenta o sorteio inteligente e o mapa de erros dos Desafios
  if(acad.ex.nivel===1 && r.tentativas===1 && toque.botao){
    const s = state.progress.btnStats[statKey(e.mao, e.botao.id, e.fole)] = state.progress.btnStats[statKey(e.mao, e.botao.id, e.fole)] || {ok:0, err:0};
    a.certo ? s.ok++ : s.err++;
  }
}

/* ---------- Toques ---------- */
const agoraSeg = () => performance.now()/1000;
function acadToque(b, m, dir, k){
  if(acad.demo) return;
  if(!acad.rodando && !acadComecarPorToque()) return;
  const toque = {botao:b, mao:k.hand, midi:m, fole:dir, fonte:'tela'};
  if(acadNoTempo()) toqueNoTempo(toque, ac().currentTime - (AC.outputLatency||0));
  else toqueEspera(toque);
}
function acadSoltou(b){
  for(const lado of ['left','right']){
    const k = acad.porBotao[lado+b.id];
    if(k!=null && acad.res[k] && acad.res[k].fim==null){ acad.res[k].fim = agoraSeg(); delete acad.porBotao[lado+b.id]; }
  }
}
// microfone (microfone.js chama quando a aba Academia está aberta)
function acadOuvir(m){
  if(acad.demo || !acad.rodando) return;
  const toque = {botao:null, mao:null, midi:m, fole:null, fonte:'microfone'};
  if(acadNoTempo()) toqueNoTempo(toque, AC.currentTime - MIC_LATENCY);
  else toqueEspera(toque);
}
// No próprio ritmo: o momento só avança quando todas as notas dele estiverem certas. Certo de primeira, a luz desce um grau;
// errou, ela volta inteira naquele botão.
function toqueEspera(toque){
  const pend = [...acad.pend].map(k=>acad.eventos[k]); if(!pend.length) return;
  if(acad.recado){ clearTimeout(acad.recado); acad.recado = 0; }
  const cands = pend.map(e=>({e, a:avaliar(e, toque)})), hit = cands.find(c=>c.a.certo), agora = agoraSeg(), gi = acad.g;
  if(hit){
    registrar(hit.e, hit.a, toque, agora); acad.pend.delete(hit.e.k);
    akOf(hit.e.mao).unmark(hit.e.botao.id,'guia'); akOf(hit.e.mao).mark(toque.botao && toque.mao===hit.e.mao ? toque.botao.id : hit.e.botao.id,'ok',350);
    if(acad.pend.size){ acadDiz(); return; }
    if(!acad.falhou.has(gi)) acad.luz[gi] = Math.max(-1, acad.luz[gi]-1);
    acadFoleAnda(gi, Math.max(180, Math.min(1200, durGrupo(gi)*60000/acad.bpm)));
    avancar();
  } else {
    const c = cands.find(c=>toque.botao && c.e.mao===toque.mao && c.e.botao.id===toque.botao.id) || cands.find(c=>c.e.mao===toque.mao) || cands[0];
    registrar(c.e, c.a, toque, agora); acad.erros++; acad.falhou.add(gi);
    if(toque.botao) akOf(toque.mao).mark(toque.botao.id,'bad',400);
    if(!acad.ex.memorizar || acad.res[c.e.k].tentativas>=3) acad.luz[gi] = 2; // de memória, a luz só vem depois de três tentativas
    acadLampadas(); acadDica(gi); acadDiz(); acadFeed(acadErroTxt(c.e, c.a, toque), 'bad');
  }
}
function avancar(){
  const f = acad.frases[acad.fr]; acad.g++;
  if(acad.g >= f.ate){ acadFimDaPassada(); return; }
  const g = acad.grupos[acad.g]; acad.pend = new Set(g.ks);
  if(acadFoleAuto() && g.fole!==acad.dir) acadSetDir(g.fole);
  acadLampadas(); acadDica(acad.g); acadDiz();
}
// Uma passada pela frase: os toques recomeçam, a primeira tentativa de cada nota fica guardada para o relatório
function acadArmar(){
  const f = acad.frases[acad.fr];
  for(let i=f.de;i<f.ate;i++) acad.grupos[i].ks.forEach(k=>Object.assign(acad.res[k], {ok:false, ini:null, fim:null}));
  acad.falhou.clear(); acad.g = f.de-1; acBando.abrir(acad.foles[f.de].antes); avancar();
}
function acadFimDaPassada(){
  const f = acad.frases[acad.fr], L = acad.luz.slice(f.de, f.ate), p = progEx(acad.ex.id), antes = acad.etapa, falhou = acad.falhou.size;
  acad.pend = new Set();
  if(acad.uma || L.every(l=>l<0)){
    const fim = acad.fr+1 >= acad.frases.length; if(acad.inteira && !acad.uma) p.fr = fim ? 0 : acad.fr+1;
    if(fim){ acadFim(); return; }
    acad.fr++; acad.etapa = acad.comeco; saveProgress(); renderFaixa();
    if(!acad.uma) acadRecado(t('Essa você já sabe'), acad.comeco<2 ? t('A luz acende de novo para a próxima frase.') : t('Agora a próxima frase.'));
    acadArmar(); return;
  }
  const mais = Math.max(...L); acad.etapa = mais>=2 ? 0 : mais===1 ? 1 : 2;
  p.et = Math.max(p.et||0, acad.etapa); saveProgress();
  if(falhou) acadRecado(t('Quase'), t('A luz voltou só nos botões que escaparam.'));
  else if(acad.etapa===2 && antes<2) acadRecado(t('Apagou'), t('A mesma frase, agora no escuro.'));
  else acadRecado(t('Isso'), t('A mesma frase, com menos luz.'));
  acadArmar();
}
// No tempo: cada nota tem um instante certo; vale a mais próxima dentro da janela
function toqueNoTempo(toque, quando){
  const janela = Math.min(0.35, Math.max(0.18, 0.45*acad.spb));
  const cands = acad.eventos.filter(e=>!acad.res[e.k].julgado && Math.abs(e.tAlvo-quando)<janela);
  if(!cands.length){ acad.foraDoTempo++; acadFeed(t('Fora do tempo'),'bad'); return; }
  const av = cands.map(e=>({e, a:avaliar(e, toque)}));
  const pool = av.some(x=>x.a.certo) ? av.filter(x=>x.a.certo) : av.some(x=>x.a.mao) ? av.filter(x=>x.a.mao) : av;
  const {e, a} = pool.reduce((x,y)=>Math.abs(y.e.tAlvo-quando)<Math.abs(x.e.tAlvo-quando)?y:x);
  const r = acad.res[e.k]; r.julgado = true; r.dt = quando - e.tAlvo; r.tAudio = quando;
  registrar(e, a, toque, agoraSeg());
  const ms = Math.round(r.dt*1000);
  if(a.certo) acadFeed(Math.abs(ms)<=Math.round(tolRitmo()*1000) ? t('No tempo!') : ms<0 ? t('Certo, adiantado {} ms', -ms) : t('Certo, atrasado {} ms', ms), 'ok');
  else { acad.erros++; if(toque.botao) akOf(toque.mao).mark(toque.botao.id,'bad',400); acadFeed(acadErroTxt(e, a, toque), 'bad'); }
  acadLampadas();
}
const tolRitmo = () => Math.min(0.12, Math.max(0.06, 0.1*acad.spb)); // tolerância do ritmo: 60 a 120 ms

/* ---------- Começar, ouvir, parar ---------- */
function acadParar(){
  acad.timers.forEach(clearTimeout); acad.timers = []; clearTimeout(acad.recado); acad.recado = 0;
  if(acad.raf) cancelAnimationFrame(acad.raf); acad.raf = null;
  if(acad.bus){ acad.bus.disconnect(); acad.bus = null; }
  acad.rodando = false; acad.demo = false; acad.pula = false; acadEstado('pronto');
  if(acad.ex) acadBotoes();
}
function novaRodada(){
  acad.res = acad.eventos.map(()=>({tentativas:0, primeira:null, ok:false}));
  acad.erros = 0; acad.foraDoTempo = 0; acad.porBotao = {}; acad.g = -1; acad.inicioMs = performance.now(); acad.falhou.clear();
  acad.etapa = acad.comeco; acad.luz = acad.grupos.map(()=>acadLuzDe(acad.comeco)); acad.deFrase = acad.fr;
  // a sessão de 5 minutos e a memória fazem uma passada só
  acad.uma = !!acad.ex.memorizar || (typeof sessao!=='undefined' && sessao.ativa);
  $('#acRelatorio').innerHTML = '';
}
// Começa a valer. porToque: a pessoa tocou o botão aceso em vez de apertar Começar
function acadIniciar(porToque){
  if(!acad.eventos.length) return;
  acadParar(); ac();
  // nível 1: notas novas a cada rodada, mas só ao apertar Começar depois de uma rodada (tocar o botão aceso usa as notas mostradas)
  if(acad.ex.nivel===1 && acad.ex.gerar && acad.sortearDeNovo && !porToque){ acad.todos = montarEventos(acad.ex); $('#acAte').value = acad.todos.length; aplicarTrecho(); }
  acad.sortearDeNovo = false; if(acadNoTempo()) acad.fr = 0;
  acad.rodando = true; novaRodada(); $('#acMais').open = false; contarUso('academia-comecou');
  const p = progEx(acad.ex.id); p.et = Math.max(p.et||0, Math.min(1, acad.comeco));
  acadEstado(acadNoTempo() ? 'tempo' : 'vez'); renderFaixa(); acadBotoes();
  if(acadNoTempo()) iniciarNoTempo(); else acadArmar();
  if(!porToque) acadRolar();
}
// Ao começar pelo botão, a sala sobe para o alto da tela. No celular as etapas saem de cena até parar (.enxuta) e ela sobe até o
// teclado caber, sem esconder a nota da vez. Começando pelo toque num botão do teclado nada se mexe
function acadRolar(){
  if(acadCheia) return;
  $('#acCentro').classList.add('enxuta');
  const alto = areaTeclado() < TECLADO_CELULAR ? 72 : 80, topo = $('#acCentro').getBoundingClientRect().top - alto, nota = $('#acDiz').getBoundingClientRect().top - alto;
  const base = Math.max(...$$('.ac-mao').filter(m=>!m.hidden).map(m=>m.getBoundingClientRect().bottom)) + 8 - innerHeight;
  scrollTo({top: scrollY + Math.max(topo, Math.min(nota, base)), behavior: movReduzido() ? 'auto' : 'smooth'});
}
$('#acStart').onclick = ()=>{
  if(acad.rodando || acad.demo){ acadParar(); acadPrevia(); return; }
  if(!acad.eventos.length) return;
  if(acad.ex.memorizar) acadComecarMemoria();
  else if(acad.comeco<2 && !acad.ex.semTempo){ acadPrevia(); acadTocarDemo(()=>acadIniciar(), true); acadRolar(); }
  else acadIniciar();
};
$('#acOuvirBtn').onclick = ()=>{
  if(acad.demo){ const segue = acad.pula; acadParar(); if(segue) segue(); else acadPrevia(); return; } // Pular
  if(!acad.eventos.length) return;
  if(acad.rodando){ // ouvir de novo a frase, no meio da rodada: depois ela recomeça de onde a luz estava
    clearTimeout(acad.recado); acad.recado = 0; acad.rodando = false;
    acadTocarDemo(()=>{ acad.demo = false; acad.pula = false; acad.rodando = true; acadEstado('vez'); acadArmar(); }, true);
  } else { acadPrevia(); acadTocarDemo(()=>{ acadParar(); acadPrevia(); }, false); }
};
$('#acProx').onclick = ()=>{ if(acad.outro) acad.outro(); };
// O app toca a frase (no tempo, a aula inteira) com a luz acesa e o fole andando; no fim chama depois(). Cada nota sai no seu
// timer, então parar cala na hora. pula: mostra "Pular"
function acadTocarDemo(depois, pula){
  ac(); acad.demo = true; acad.pula = pula ? depois : false; acadEstado('demo');
  const tudo = acad.etapa===3 && !acad.ex.memorizar, f = tudo ? {de:0, ate:acad.grupos.length} : acad.frases[acad.fr], spb = 60/(acad.bpm*acadVel()), t0 = acad.grupos[f.de].inicio;
  const em = (beats, fn)=>acad.timers.push(setTimeout(fn, 300 + (beats-t0)*spb*1000));
  acad.g = f.de; renderFaixa(); acadDica(f.de); acadDiz(); acBando.abrir(acad.foles[f.de].antes, 280);
  const fim = acad.grupos[f.ate-1].inicio + durGrupo(f.ate-1);
  if($('#acMetro').checked && !acad.ex.semTempo) for(let b=Math.ceil(t0-1e-6); b<fim-1e-6; b++) em(b, ()=>clickSound(ac().currentTime, (b+acad.t0)%4===0));
  for(let i=f.de;i<f.ate;i++) em(acad.grupos[i].inicio, ()=>{
    const g = acad.grupos[i]; acad.g = i;
    const fr = acad.frases.findIndex(x=>i>=x.de && i<x.ate); if(fr!==acad.fr){ acad.fr = fr; renderFaixa(); } else acadLampadas();
    if(g.fole!==acad.dir) acadSetDir(g.fole);
    acadDica(i); acadFoleAnda(i, durGrupo(i)*spb*1000);
    evsDe(g).forEach(e=>{ playNote(e.midi, e.duracao*spb*0.92, e.mao); akOf(e.mao).mark(e.botao.id,'down', e.duracao*spb*900); });
  });
  em(fim + .3/spb, depois);
}
// Memorize a sequência: uma nova a cada Começar; o app toca e mostra, tudo apaga e a vez é da pessoa
function acadComecarMemoria(){
  acadParar(); acad.todos = montarEventos(acad.ex); $('#acDe').value = 1; $('#acAte').value = acad.todos.length; aplicarTrecho(); $('#acMais').open = false;
  acadTocarDemo(()=>{ acad.demo = false; acad.timers = []; acadDica(-1); renderFaixa(); acadTitulo(t('Sua vez')); acadFeed(t('Toque de memória.'), 'ok');
    acad.timers.push(setTimeout(()=>acadIniciar(), 700)); }, false);
  acadRolar();
}
const totalTempos = () => Math.max(0, ...acad.eventos.map(e=>e.inicio+e.duracao));
function iniciarNoTempo(){
  const c = ac(), spb = 60/(acad.bpm*acadVel()), t0 = c.currentTime + 0.4, start = t0 + 4*spb;
  acad.spb = spb; acad.bus = c.createGain(); acad.bus.connect(master); acadSetDir(acad.grupos[0].fole); acBando.abrir(acad.foles[0].antes);
  acad.eventos.forEach(e=>{ e.tAlvo = start + e.inicio*spb; });
  const fim = start + totalTempos()*spb;
  for(let bt=t0, k=0; bt < fim-0.01; bt+=spb, k++) if(k<4 || $('#acMetro').checked) clickSound(bt, k<4 || (k-4)%4===0, acad.bus);
  let ultimoG = -1, andou = -1; acadFeed(t('Contagem'));
  const jan = Math.min(0.35, Math.max(0.18, 0.45*spb));
  const tick = ()=>{
    const now = c.currentTime;
    if(now < start) acadTitulo(String(Math.max(1, Math.min(4, 4-Math.floor((now-t0)/spb)))));
    let mudou = false;
    for(const e of acad.eventos){ const r = acad.res[e.k];
      if(!r.julgado && e.tAlvo < now-jan){ r.julgado = true; r.primeira = r.primeira || {perdida:true, certo:false}; acad.erros++; mudou = true; } }
    // o fole anda com o relógio, nota a nota
    while(andou+1 < acad.grupos.length && start + acad.grupos[andou+1].inicio*spb <= now){ andou++; acadFoleAnda(andou, durGrupo(andou)*spb*1000); }
    const up = acad.eventos.find(e=>!acad.res[e.k].julgado && e.tAlvo > now-jan);
    if(up && up.grupo!==ultimoG){ ultimoG = up.grupo; acad.g = up.grupo; const g = acad.grupos[acad.g]; acad.pend = new Set(g.ks);
      if(acadFoleAuto() && g.fole!==acad.dir) acadSetDir(g.fole);
      const fr = acad.frases.findIndex(x=>acad.g>=x.de && acad.g<x.ate); if(fr!==acad.fr && now>=start){ acad.fr = fr; renderFaixa(); }
      mudou = true; acadDica(acad.g); }
    if(now>=start && up && !acadEscondida()) acadTitulo(evsDe(acad.grupos[up.grupo]).map(e=>noteName(e.midi)).join(' + '));
    else if(now>=start && up) acadTitulo(t('Nota {} de {}', up.grupo+1, acad.grupos.length));
    if(mudou) acadLampadas();
    acadAgulha((now-start)/spb);
    if(now > fim + 0.4){ acadFim(); return; }
    acad.raf = requestAnimationFrame(tick);
  };
  acad.raf = requestAnimationFrame(tick);
}
// A linha que passa pelas lâmpadas, no ritmo certo mesmo quando a frase foi espremida
function acadAgulha(tempo){
  const a = $('#acAgulha'), f = acad.frases[acad.fr]; if(!a) return;
  let i = f.de; while(i+1<f.ate && acad.grupos[i+1].inicio<=tempo) i++;
  const g = acad.grupos[i], d = i+1<f.ate ? acad.grupos[i+1].inicio-g.inicio : Math.min(1, durGrupo(i)), k = (tempo-g.inicio)/d, j = i-f.de;
  const x = 4 + 92*(acad.xs[j] + (acad.xs[j+1]-acad.xs[j])*Math.min(1, k));
  a.setAttribute('x1', x+'%'); a.setAttribute('x2', x+'%'); a.style.opacity = k<-.5 || k>1 ? 0 : 1;
}

/* ---------- Relatório ---------- */
function faixas(ns){ // [3,4,5,9] → "3–5, 9"
  const out = []; let a = null, b = null;
  for(const n of ns){ if(a!=null && n===b+1) b = n; else { if(a!=null) out.push(a===b ? `${a}` : `${a}–${b}`); a = b = n; } }
  if(a!=null) out.push(a===b ? `${a}` : `${a}–${b}`);
  return out.join(', ');
}
function acadFim(){
  const noTempo = acadNoTempo(), p = progEx(acad.ex.id);
  acadParar(); akL.clearMarks(); akR.clearMarks(); acad.sortearDeNovo = true;
  const ini = noTempo || !acad.frases[acad.deFrase] ? 0 : acad.frases[acad.deFrase].de; // recomeçou no meio: o relatório é do que foi tocado
  const evs = acad.eventos.filter(e=>e.grupo>=ini), R = acad.res, N = evs.length, de = +$('#acDe').value;
  const num = e => e.k + de; // número da nota no exercício inteiro
  const certas = evs.filter(e=>R[e.k].primeira && R[e.k].primeira.certo);
  const pctNotas = Math.round(100*certas.length/N);
  // o caminho inteiro, até a última luz apagar
  const apagou = !acad.uma && !noTempo && acad.luz.slice(ini).every(l=>l<0), esc = evs.filter(e=>R[e.k].escuro).length, pctEscuro = apagou ? Math.round(100*esc/N) : null;
  const seg = Math.round((performance.now()-acad.inicioMs)/1000);
  const linhas = [], recs = [];
  linhas.push(t('Você executou corretamente {} de {} notas na primeira tentativa ({}%).', certas.length, N, pctNotas));
  if(apagou && acad.modo==='aprender') linhas.push(t('Na primeira vez no escuro, acertou {} de {}.', esc, N));
  // ritmo (só no tempo)
  let pctRitmo = null;
  if(noTempo && certas.length){
    const dts = certas.map(e=>R[e.k].dt), noTempoOk = dts.filter(d=>Math.abs(d)<=tolRitmo()).length;
    pctRitmo = Math.round(100*noTempoOk/certas.length);
    const media = Math.round(1000*dts.reduce((a,b)=>a+b,0)/dts.length);
    linhas.push(t('Ritmo: {}% das notas certas entraram no tempo (±{} ms).', pctRitmo, Math.round(tolRitmo()*1000))
      + (Math.abs(media)>=25 ? ' ' + (media<0 ? t('Em média você adiantou {} ms.', -media) : t('Em média você atrasou {} ms.', media)) : ''));
    if(pctRitmo<80) recs.push(t('Ligue o metrônomo, baixe a velocidade para {}% e toque junto com o clique, sem {}.', Math.max(40, +$('#acVel').value-20), t(media<0 ? 'adiantar' : 'atrasar')));
  }
  // fole
  const comFole = evs.filter(e=>R[e.k].primeira && ['ok','errado'].includes(R[e.k].primeira.fole));
  const errosFole = comFole.filter(e=>R[e.k].primeira.fole==='errado');
  if(comFole.length) linhas.push(t('Direção do fole: {}% certa ({} de {}).', Math.round(100*(comFole.length-errosFole.length)/comFole.length), comFole.length-errosFole.length, comFole.length));
  else if(acadFoleAuto()) linhas.push(t('Direção do fole: automática (não avaliada).'));
  else if(mic.on) linhas.push(t('Direção do fole: não verificada pelo microfone.'));
  // dedo: só afirma quando houve verificação
  const dedos = evs.map(e=>R[e.k].primeira && R[e.k].primeira.dedo).filter(Boolean);
  if(dedos.some(d=>d==='verificado'||d==='incorreto')){
    const ok = dedos.filter(d=>d==='verificado').length, tot = dedos.filter(d=>d==='verificado'||d==='incorreto').length;
    linhas.push(t('Dedilhado verificado: {} de {} certos.', ok, tot));
  } else linhas.push(evs.some(e=>e.dedo!=null) ? t('Dedilhado: apenas sugerido. O app não identifica qual dedo você usou, então ele não entra na nota.') : t('Dedilhado: o app não indica nem confere o dedo neste exercício. Escolha a digitação com o seu professor.'));
  linhas.push(t('Tempo de conclusão: {}.', `${Math.floor(seg/60)}:${String(seg%60).padStart(2,'0')}`));
  // erros, com a diferença entre o pedido e o tocado
  const errados = evs.filter(e=>!(R[e.k].primeira && R[e.k].primeira.certo));
  errados.slice(0,3).forEach(e=>{
    const p = R[e.k].primeira;
    linhas.push(p && !p.perdida ? t('Na nota {} ({}, {}), {}.', num(e), nomeEvento(e), maoNome(e.mao), diferenca(e, p, p.tocado))
      : t('Na nota {} ({}, {}), a nota não foi tocada a tempo.', num(e), nomeEvento(e), maoNome(e.mao)));
  });
  if(errados.length>3) linhas.push(t(plural(errados.length-3, 'E mais {} nota com erro.', 'E mais {} notas com erro.'), errados.length-3));
  // articulação (legato/staccato), medida pelo tempo em que cada botão ficou apertado
  const art = acad.ex.articulacao;
  if(art && (acad.modo!=='aprender' || apagou)){
    const pares = evs.slice(0,-1).map((e,i)=>[e, evs[i+1]]).filter(([a,b])=>a.mao===b.mao && R[a.k].ini!=null && R[b.k].ini!=null);
    const gap = ([a,b]) => R[b.k].ini - (R[a.k].fim ?? R[b.k].ini); // < 0: os dois botões ficaram apertados juntos
    const ruins = pares.filter(p => art==='legato' ? gap(p) > 0.06 : gap(p) < 0.08);
    if(pares.length){
      linhas.push(t('Articulação ({}): {} de {} passagens certas.', t(art), pares.length-ruins.length, pares.length));
      if(ruins.length) recs.push(art==='legato' ? t('Legato: segure cada botão até apertar o próximo. Reveja as passagens das notas {}.', faixas(ruins.map(([a])=>num(a))))
        : t('Staccato: solte o botão antes de apertar o próximo, deixando um pequeno silêncio. Reveja as notas {}.', faixas(ruins.map(([a])=>num(a)))));
    }
  }
  // trocas de fole sem interromper a frase
  if(acad.ex.verificaTroca && noTempo){
    const trocas = acad.grupos.slice(1).map((g,i)=>[acad.grupos[i], g]).filter(([a,b])=>a.fole!==b.fole);
    const buracos = trocas.map(([a,b])=>{ const ea = acad.eventos[a.ks[0]], eb = acad.eventos[b.ks[0]];
      return R[ea.k].fim!=null && R[eb.k].ini!=null ? {nota:num(eb), ms:Math.round(1000*(R[eb.k].ini-R[ea.k].fim))} : null; }).filter(Boolean);
    const longos = buracos.filter(b=>b.ms > 150);
    if(buracos.length) linhas.push(t('Trocas de fole: {} de {} sem interromper a frase.', buracos.length-longos.length, buracos.length));
    if(longos.length) recs.push(t('Na troca de fole antes da nota {}, houve {} ms de silêncio. Prepare a troca no fim da nota anterior e troque junto com o novo botão.', longos[0].nota, longos[0].ms));
  }
  // sincronia das mãos
  if(acad.ex.verificaSincronia && noTempo){
    const difs = acad.grupos.map(g=>g.ks.map(k=>acad.eventos[k])).filter(es=>es.some(e=>e.mao==='left') && es.some(e=>e.mao==='right'))
      .map(es=>{ const tl = es.filter(e=>e.mao==='left').map(e=>R[e.k].tAudio).find(x=>x!=null), tr = es.filter(e=>e.mao==='right').map(e=>R[e.k].tAudio).find(x=>x!=null);
        return tl!=null && tr!=null ? Math.abs(tl-tr)*1000 : null; }).filter(x=>x!=null);
    if(difs.length){ const m = Math.round(difs.reduce((a,b)=>a+b,0)/difs.length);
      linhas.push(t('Sincronia: as mãos entraram com {} ms de diferença em média.', m));
      if(m>60) recs.push(t('Toque devagar (a {}% da velocidade) contando em voz alta e apertando os dois botões no mesmo instante.', Math.max(40, +$('#acVel').value-20))); }
  }
  // trechos para revisar e recomendação principal
  if(errados.length) linhas.push(t('Trechos para revisar: notas {}.', faixas(errados.map(num))));
  const nFole = errados.filter(e=>R[e.k].primeira && R[e.k].primeira.fole==='errado').length;
  if(errados.length && nFole*2 >= errados.length) recs.unshift(t('A maioria dos erros foi de fole. Faça o exercício "{}" do Nível 4 e depois repita esta aula com luz.', t('Alternar a direção')));
  else if(errados.length) recs.unshift(t('Repita as notas {} com luz, a {}% da velocidade, antes de aumentar.', faixas(errados.map(num)), Math.max(40, +$('#acVel').value-20)));
  // progresso e velocidade (No tempo, ela acompanha a sua precisão)
  p.vezes++;
  const nota = pctRitmo==null ? pctNotas : Math.round((pctNotas+pctRitmo)/2), melhora = (m, v)=>{ if(!(p.melhor[m] >= v)) p.melhor[m] = v; };
  melhora(acad.modo, nota);
  if(apagou){ p.escuro = true; p.et = 2; melhora('praticar', pctEscuro); }
  if(noTempo){
    const muda = v => { p.vel = v; $('#acVel').value = v; $('#acVelVal').textContent = v+'%'; };
    if(pctNotas>=90 && pctRitmo>=80 && !recs.length && !errados.length && +$('#acVel').value<120){ muda(Math.min(120, +$('#acVel').value+10)); recs.push(t('Ótimo! Velocidade aumentada para {}%.', p.vel)); }
    else if(pctNotas<70 && +$('#acVel').value>40){ muda(Math.max(40, +$('#acVel').value-10)); recs.push(t('Velocidade reduzida para {}%.', p.vel)); }
  }
  if(!recs.length) recs.push(noTempo || acad.ex.semTempo ? t('Muito bem! Siga para a próxima aula.') : t('Muito bem! Agora toque no tempo.'));
  // o mesmo resultado em forma de dados, para o relatório por link e para a turma (js/professor.js, js/relatorio.js)
  acad.rel = {ex:acad.ex.id, niv:acad.ex.nivel, modo:acad.modo, vel:+$('#acVel').value, de:evs.length ? num(evs[0]) : de, n:N, ok:certas.length, ri:pctRitmo,
    fo:comFole.length ? [comFole.length-errosFole.length, comFole.length] : null, seg, nota,
    notas:evs.map(e=>{ const q = R[e.k].primeira; return !q || q.perdida ? 'p' : q.certo ? '1' : q.fole==='errado' ? 'f' : '0'; }).join(''),
    rec:String(recs[0]||'').replace(/<[^>]+>/g, '').slice(0, 300)};
  if(acad.ex.minha) acad.rel.tit = acad.ex.titulo;
  if(acad.ex.memorizar){
    const antes = p.seq || MEMO_INICIO;
    p.seq = pctNotas === 100 ? Math.min(MEMO_MAX, antes + 1) : pctNotas < 60 ? Math.max(MEMO_MIN, antes - 1) : antes;
    recs.unshift(p.seq > antes ? t('Você lembrou a sequência inteira! A próxima terá {} notas.', p.seq)
      : p.seq < antes ? t('A próxima sequência será mais curta: {} notas.', p.seq) : t('A próxima sequência terá {} notas.', p.seq));
  }
  saveProgress(); renderAulas(); logPractice('academia');
  if(typeof aposRelatorio==='function') setTimeout(aposRelatorio, 0); // botão "Enviar ao professor" (js/professor.js)
  if(apagou || (pctNotas>=90 && !errados.length && (pctRitmo==null || pctRitmo>=80))) comemorar();
  $('#acRelatorio').innerHTML = `<h3>${t('Como foi')}</h3><ul>${linhas.map(l=>`<li>${l}</li>`).join('')}</ul>`
    + `<p class="ac-rec"><b>${t('Recomendação:')}</b> ${recs[0]}</p>` + recs.slice(1).map(r=>`<p class="ac-rec">${r}</p>`).join('')
    + (errados.length && !acad.ex.gerar ? `<div class="row"><button type="button" class="btn sec" id="acRevisar">${t('Repetir o trecho com erros')}</button></div>` : '');
  if($('#acRevisar')) $('#acRevisar').onclick = ()=>{
    const ns = errados.map(num), a = Math.max(1, ns[0]-1), b = Math.min(acad.todos.length, ns[ns.length-1]+1);
    $('#acDe').value = a; $('#acAte').value = b; aplicarTrecho(); $('#acModo [data-modo="aprender"]').click(); $('#acStart').click(); };
  acadResultado({noTempo, apagou, nota, N, certas:certas.length, voltou:[...new Set(evs.filter(e=>R[e.k].tentativas && R[e.k].primeira && !R[e.k].primeira.certo || R[e.k].escuro===false).map(e=>noteName(e.midi)))], linhaRitmo:noTempo && linhas[1]});
  if($('#acRepetir').checked && pctNotas<100 && (noTempo || acad.ex.memorizar)) acad.timers.push(setTimeout(()=>$('#acStart').click(), 2500));
  ganchosFim.forEach(f=>f({tipo:'academia', id:acad.ex.id, certas:certas.length, total:N}));
}
// O fim, no lugar da nota: o resultado, o que pediu ajuda e um só próximo passo em verde
function acadResultado({noTempo, apagou, nota, N, certas, voltou, linhaRitmo}){
  acadEstado('fim'); acad.etapa = noTempo ? 3 : apagou ? 2 : acad.etapa; acadBotoes(); acadLampadas();
  const ex = acad.ex, bom = nota>=80, prox = proximoExercicio(), a = $('#acStart'), o = $('#acProx');
  const proxima = ()=>acadIrPara(prox.id), paraEtapa = e => ()=>{ acad.fr = 0; $(`#acModo [data-etapa="${e}"]`).click(); };
  acadTitulo(apagou ? t('Tudo no escuro') : noTempo ? t('{} de {} no tempo', certas, N) : ex.memorizar ? t(certas===N ? 'Você lembrou tudo' : '{} de {} de memória', certas, N) : t('{} de {} de primeira', certas, N));
  const sub = noTempo && linhaRitmo ? linhaRitmo : voltou.length ? t('Pediram a luz de volta: {}.', voltou.slice(0, 4).join(', ')) : t('Nenhum botão pediu a luz de volta.');
  acadFeedHtml(sub + ` <button type="button" class="link-btn" id="acVerRel">${t('Ver o relatório')}</button>`, bom ? 'ok' : '');
  $('#acVerRel').onclick = ()=>$('#acPos').scrollIntoView({block:'center', behavior: movReduzido()?'auto':'smooth'});
  // o passo seguinte: do escuro para o tempo, do tempo para a próxima aula; se não foi bem, repetir
  const passo = apagou && !ex.semTempo ? [t('Agora no tempo'), paraEtapa(3)] : (apagou || (noTempo && bom)) && prox ? [t('Próxima: {}', t(prox.titulo)), proxima] : null;
  const volta = noTempo && !bom ? [t('Voltar para a luz'), paraEtapa(0)] : null, x = passo || volta;
  a.textContent = ex.memorizar ? t('Mais uma') : passo ? t('Repetir') : t('De novo'); a.className = (passo ? 'btn sec' : 'btn-vai') + ' btn-play';
  o.hidden = !x; o.className = passo ? 'btn-vai' : 'btn sec'; if(x){ o.textContent = x[0]; acad.outro = x[1]; }
}
function proximoExercicio(){
  const lista = todosExercicios().filter(e=>!e.pendente), i = lista.findIndex(e=>e.id===acad.ex.id);
  return lista[i+1] || null;
}

/* ---------- Mais opções, tela cheia e entrada na aba ---------- */
$('#acMic').onchange = async e=>{
  if(e.target.checked){ if(!await micStart()) e.target.checked = false; }
  else micStop();
  $('#micToggle').checked = e.target.checked; acadValidacaoTexto(); acadDica(acadAlvo()); acadDiz();
};
// Ao abrir a aba: teclados no tamanho da sala e a aula salva
function acadMostrar(){
  [akL, akR].forEach(k=>{ if(k.mudouMedida() && !k.el.closest('[hidden]')) k.build(); });
  if(acad.ex){ if(acad.rodando) acadDica(acad.g); else if(!acad.demo && acad.estado!=='fim') acadPrevia(); }
  $('#acMic').checked = mic.on; acadFoleModo(); acadValidacaoTexto();
}
// A largura mudou: as lâmpadas são medidas de novo e a luz volta para o botão da vez
let acadLargura = 0;
new ResizeObserver(()=>{ const w = $('#acStrip').clientWidth; if(!w || w===acadLargura) return; acadLargura = w; if(acad.ex){ renderFaixa(); acadDica(acadAlvo()); } }).observe($('#acStrip'));
// Tela cheia: a sala cobre tudo e o teclado cresce até onde cabe. Usa a tela cheia do navegador quando existe (no iPhone a
// seção cobre a página).
let acadCheiaTimer = 0;
function acadAjustarCheia(){
  if(currentView!=='academia') return;
  [akL, akR].forEach(k=>{ if(!k.el.closest('[hidden]')) k.build(); }); renderFaixa(); acadDica(acadAlvo());
}
function acadEntrarCheia(){
  if(acadCheia) return; acadCheia = true;
  const sec = $('#v-academia'); sec.classList.add('ac-cheia'); document.documentElement.classList.add('tk-cheia-on');
  $('#acCheiaSair').hidden = false; $('#acCheiaBtn').hidden = true; $('#acMais').open = false;
  const fs = sec.requestFullscreen || sec.webkitRequestFullscreen;
  if(fs){ try{ const p = fs.call(sec); if(p && p.then) p.then(()=>deitarTela(true)).catch(()=>{}); }catch(e){} }
  acadAjustarCheia();
}
function acadSairCheia(){
  if(!acadCheia) return; acadCheia = false;
  deitarTela(false); $('#v-academia').classList.remove('ac-cheia'); document.documentElement.classList.remove('tk-cheia-on');
  $('#acCheiaSair').hidden = true; $('#acCheiaBtn').hidden = false;
  if(document.fullscreenElement || document.webkitFullscreenElement){
    const ex = document.exitFullscreen || document.webkitExitFullscreen;
    try{ const p = ex.call(document); if(p && p.catch) p.catch(()=>{}); }catch(e){}
  }
  acadAjustarCheia();
}
$('#acCheiaBtn').onclick = acadEntrarCheia;
$('#acCheiaSair').onclick = acadSairCheia;
['fullscreenchange','webkitfullscreenchange'].forEach(ev=>document.addEventListener(ev, ()=>{
  if(acadCheia && !(document.fullscreenElement || document.webkitFullscreenElement)) acadSairCheia(); else if(acadCheia) acadAjustarCheia(); }));
window.addEventListener('resize', ()=>{ if(acadCheia){ clearTimeout(acadCheiaTimer); acadCheiaTimer = setTimeout(acadAjustarCheia, 180); } });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && acadCheia) acadSairCheia(); });
ganchosAba.push(nova=>{ if(nova!=='academia') acadSairCheia(); });
function acadAoMudarMapa(){ if(acad.ex) carregarExercicio(acad.ex.id); }
// Tela Início: "Continue de onde parou" com a aula atual da Academia (só depois da 1ª tentativa)
function renderContinuar(){
  const el = $('#continuar'); if(!el || typeof acad==='undefined' || !acad.ex) return;
  const usou = Object.keys(state.progress.academia||{}).length > 0;
  el.hidden = !usou; if(!usou) return;
  el.innerHTML = `<div><h2 class="card-tit">${t('Continue de onde parou')}</h2><b>${t('Academia · Nível {}: {}', acad.ex.nivel, t(acad.ex.titulo))}</b>`
    + `<div class="muted">${acad.ex.desc}</div></div>`
    + `<button type="button" class="btn-vai peq" data-go="academia"><svg aria-hidden="true"><use href="#i-play"/></svg>${t('Continuar')}</button>`;
}

// Estado inicial
carregarExercicio(exercicioPorId(store.get('acadEx', '')) ? store.get('acadEx') : 'n1-direita');
renderContinuar();
// Escalas guiadas (o motor fica em Melodias): a Academia tem uma entrada para elas
$('#acAbrirEscalas').onclick = ()=>{ go('melodias'); $('#scaleOpen').click(); };
