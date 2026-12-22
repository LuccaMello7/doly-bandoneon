/* ================== Índice de estudos ================== */
// Tudo o que dá para estudar no app, num fole: cada prega é um assunto e se abre com algo para experimentar, a lista
// (Entender, Praticar, Tocar) e o botão de ir. "Quero tocar" marca nas pregas as paradas até uma música; a busca acende
// só as pregas com resultado; a luz de cada prega é o quanto a pessoa já estudou, lido do progresso de sempre.
// As páginas indice/, es/indice/ e en/indice/ saem desta lista (ferramentas/gerar_indice.py lê uma linha por estudo):
//   ['grupo', 'tipo', 'alvo', 'título', 'onde fica', 'outras palavras da busca']
// Tipos: licao, teoria, acad, desafio, mel, aba, ouvido, esc (escalas guiadas), minhas (partituras da pessoa) e
// ref (página de consulta, que não conta como estudo).
const INDICE = [
{id:'botoes', t:'Primeiros botões', d:'O instrumento, o mapa e o segredo do bandoneon: cada botão dá duas notas.', itens:[
  ['Entender', 'licao', '1', 'O que é o bandoneon', 'Lição 1', 'história origem instrumento'],
  ['Entender', 'licao', '2', 'Anatomia do instrumento', 'Lição 2', 'partes caixa botões correia válvula'],
  ['Entender', 'licao', '3', 'Bisonoro: abrindo e fechando', 'Lição 3', 'duas notas direção fole'],
  ['Praticar', 'acad', 'n1-direita', 'Notas da mão direita', 'Academia 1', 'achar decorar botões'],
  ['Praticar', 'acad', 'n1-direcao', 'Abrindo e fechando', 'Academia 1', 'direção bisonoro fole'],
  ['Praticar', 'acad', 'n2-indicado', 'Botões destacados', 'Academia 2', 'dedos digitação'],
  ['Praticar', 'acad', 'n2-sequencias', 'Sequências simples', 'Academia 2', 'botões vizinhos devagar'],
  ['Praticar', 'desafio', 'find', 'Encontre a nota', 'Desafios', 'decorar botões jogo'],
  ['Praticar', 'aba', 'teclado', 'Teclado livre', 'Tocar', 'experimentar som'],
  ['Praticar', 'ref', 'notas-do-bandoneon/', 'Mapa de notas', 'Consulta', 'decorar todos os botões'],
]},
{id:'fole', t:'Fole', d:'A respiração do instrumento: o volume, a articulação e onde trocar a direção.', itens:[
  ['Entender', 'licao', '4', 'Fole e expressão', 'Lição 4', 'volume força trocar a direção'],
  ['Entender', 'licao', '8', 'Legato, staccato e acentos', 'Lição 8', 'articulação ligado picado'],
  ['Entender', 'teoria', 'dinamica', 'Dinâmica: o fole fala', 'Teoria 6', 'volume forte piano crescendo'],
  ['Praticar', 'acad', 'n4-abrindo', 'Só abrindo', 'Academia 4', 'direção fole'],
  ['Praticar', 'acad', 'n4-fechando', 'Só fechando', 'Academia 4', 'direção fole'],
  ['Praticar', 'acad', 'n4-alternar', 'Alternar a direção', 'Academia 4', 'trocar o fole'],
  ['Praticar', 'acad', 'n3-legato', 'Legato', 'Academia 3', 'ligado articulação'],
  ['Praticar', 'acad', 'n3-staccato', 'Staccato', 'Academia 3', 'picado curto articulação'],
  ['Praticar', 'acad', 'n4-frases', 'Pequenas frases', 'Academia 4', 'trocar o fole'],
  ['Praticar', 'acad', 'n4-sem-interromper', 'Trocar sem interromper', 'Academia 4', 'trocar o fole ligado'],
]},
{id:'esquerda', t:'Mão esquerda', d:'Os baixos que sustentam o tango e a coordenação entre as duas mãos.', itens:[
  ['Entender', 'licao', '10', 'Duas mãos, um fole só', 'Lição 10', 'coordenação mãos juntas'],
  ['Praticar', 'acad', 'n1-esquerda', 'Notas da mão esquerda', 'Academia 1', 'baixos graves decorar'],
  ['Praticar', 'acad', 'n5-alternadas', 'Mãos alternadas', 'Academia 5', 'coordenação mãos juntas'],
  ['Praticar', 'acad', 'n5-acompanhamento', 'Acompanhamento na esquerda', 'Academia 5', 'baixos graves'],
  ['Praticar', 'acad', 'n5-frases', 'Frase com as duas mãos', 'Academia 5', 'coordenação mãos juntas'],
  ['Praticar', 'acad', 'n5-sincronia', 'Sincronia', 'Academia 5', 'coordenação mãos juntas'],
  ['Tocar', 'mel', 'esq-do', 'Escala de Dó na esquerda', 'Melodias', 'baixos graves'],
  ['Tocar', 'mel', 'esq-baixos', 'Baixos em Lá menor', 'Melodias', 'marcato acompanhamento'],
]},
{id:'leitura', t:'Leitura', d:'Da primeira nota na pauta até uma partitura de tango inteira.', itens:[
  ['Entender', 'teoria', 'notas', 'As notas e as oitavas', 'Teoria 1', 'nomes das notas'],
  ['Entender', 'teoria', 'pauta', 'A pauta e as claves', 'Teoria 2', 'clave de sol clave de fá partitura'],
  ['Entender', 'licao', '5', 'Leitura: duas claves', 'Lição 5', 'pauta partitura'],
  ['Entender', 'teoria', 'acidentes', 'Sustenido, bemol e bequadro', 'Teoria 3', 'acidentes'],
  ['Entender', 'teoria', 'figuras', 'Figuras e pausas', 'Teoria 4', 'duração semínima colcheia semicolcheia ponto'],
  ['Entender', 'licao', '11', 'Como ler uma partitura de tango', 'Lição 11', 'leitura pauta'],
  ['Praticar', 'desafio', 'staff', 'Leitura na pauta', 'Desafios', 'ler partitura jogo'],
  ['Praticar', 'desafio', 'pautabot', 'Pauta no bandoneon', 'Desafios', 'ler botões jogo'],
]},
{id:'ritmo', t:'Ritmo', d:'O compasso, o marcato e a síncopa que fazem um tango soar como tango.', itens:[
  ['Entender', 'teoria', 'compasso', 'Compasso e tempo', 'Teoria 5', 'contar metrônomo'],
  ['Entender', 'licao', '6', 'Ritmos do tango', 'Lição 6', 'marcato síncopa arrastre 3-3-2'],
  ['Entender', 'teoria', 'ritmo', 'O ritmo do tango na partitura', 'Teoria 7', 'síncopa marcato ler'],
  ['Praticar', 'aba', 'ritmo', 'Toque junto', 'Ritmo', 'marcato síncopa arrastre 3-3-2'],
  ['Praticar', 'acad', 'n3-repeticao', 'Repetição controlada', 'Academia 3', 'regular metrônomo'],
  ['Praticar', 'acad', 'n5-ritmo', 'Padrão rítmico', 'Academia 5', 'marcato duas mãos'],
]},
{id:'escalas', t:'Escalas', d:'O desenho das notas debaixo dos dedos, em qualquer tonalidade.', itens:[
  ['Entender', 'teoria', 'intervalos', 'Intervalos', 'Teoria 8', 'terça quinta distância'],
  ['Entender', 'teoria', 'escalas', 'A escala maior', 'Teoria 9', 'tonalidade'],
  ['Entender', 'teoria', 'menores', 'As três escalas menores', 'Teoria 10', 'harmônica melódica'],
  ['Entender', 'teoria', 'armadura', 'Armadura e ciclo das quintas', 'Teoria 11', 'tonalidade sustenidos bemóis'],
  ['Entender', 'teoria', 'graus', 'Os graus da escala', 'Teoria 12', 'tonalidade'],
  ['Praticar', 'esc', 'maior', 'Escalas guiadas', 'Melodias', 'todas as tonalidades dedos'],
  ['Praticar', 'acad', 'n3-escada', 'Sobe e desce', 'Academia 3', 'agilidade dedos'],
  ['Praticar', 'acad', 'n3-quatro', 'Padrões de quatro notas', 'Academia 3', 'agilidade dedos'],
  ['Praticar', 'mel', 'cromatica', 'Escala cromática', 'Melodias', 'sustenidos semitom'],
  ['Praticar', 'ref', 'escalas/', 'Mapa de escalas', 'Consulta', 'todas as tonalidades botões'],
]},
{id:'acordes', t:'Acordes', d:'As notas juntas: o acompanhamento e a harmonia que move o tango.', itens:[
  ['Entender', 'licao', '9', 'Acordes no bandoneon', 'Lição 9', 'acompanhar'],
  ['Entender', 'teoria', 'acordes', 'Tríades: maior e menor', 'Teoria 13', 'três notas'],
  ['Entender', 'teoria', 'setima', 'Sétima e inversões', 'Teoria 14', 'dominante'],
  ['Entender', 'teoria', 'funcoes', 'Tônica, subdominante e dominante', 'Teoria 15', 'funções harmonia'],
  ['Entender', 'teoria', 'cadencias', 'Cadências: a harmonia do tango', 'Teoria 16', 'progressão'],
  ['Praticar', 'desafio', 'chords', 'Treino de acordes', 'Acordes', 'jogo'],
  ['Praticar', 'mel', 'arpejos', 'Arpejos: Dó, Lám, Fá, Sol', 'Melodias', 'notas separadas'],
  ['Praticar', 'ref', 'acordes/', 'Mapa de acordes', 'Consulta', 'todas as tonalidades botões'],
]},
{id:'repertorio', t:'Repertório', d:'Tocar música de verdade: lendo, de ouvido ou com a partitura que você trouxer.', itens:[
  ['Praticar', 'aba', 'eco', 'RepeTCHÊ', 'Ouvido', 'ouvir repetir jogo'],
  ['Praticar', 'ouvido', 'nome', 'Qual é a nota?', 'Ouvido', 'ouvir jogo'],
  ['Praticar', 'ouvido', 'som', 'Ache pelo som', 'Ouvido', 'ouvir jogo'],
  ['Praticar', 'acad', 'n2-memorizar', 'Memorize a sequência', 'Academia 2', 'memória tocar de cor'],
  ['Tocar', 'mel', 'estrelinha', 'Brilha, brilha estrelinha', 'Melodias', 'fácil primeira música'],
  ['Tocar', 'mel', 'ode', 'Ode à Alegria', 'Melodias', 'Beethoven'],
  ['Tocar', 'mel', 'ode-duas', 'Ode à Alegria a duas mãos', 'Melodias', 'Beethoven'],
  ['Tocar', 'mel', 'cumparsita', 'La Cumparsita', 'Melodias', 'tango'],
  ['Tocar', 'mel', 'choclo-intro', 'El Choclo (introdução)', 'Melodias', 'tango'],
  ['Tocar', 'mel', 'tico-tico', 'Tico-tico no fubá', 'Melodias', 'choro'],
  ['Tocar', 'mel', 'suipacha', 'Suipacha', 'Melodias', 'tango Arolas 1921'],
  ['Tocar', 'minhas', '7', 'As suas partituras', 'Academia', 'importar MusicXML MIDI'],
]},
];
// O caminho até cada música: o que a partitura dela pede (figuras, acidentes, trocas de fole), na ordem das pregas
const IND_MUSICAS = [
  {id:'estrelinha', t:'Brilha, brilha estrelinha', paradas:['licao-3', 'acad-n1-direcao', 'acad-n2-indicado', 'acad-n2-sequencias']},
  {id:'ode', t:'Ode à Alegria', paradas:['licao-3', 'acad-n2-sequencias', 'acad-n4-frases', 'teoria-figuras', 'teoria-compasso', 'esc-maior']},
  {id:'cumparsita', t:'La Cumparsita', paradas:['licao-3', 'licao-4', 'acad-n4-alternar', 'teoria-acidentes', 'teoria-figuras', 'licao-6', 'mel-cromatica']},
  {id:'choclo-intro', t:'El Choclo', paradas:['licao-3', 'acad-n4-alternar', 'teoria-acidentes', 'teoria-figuras', 'licao-6', 'acad-n3-escada', 'mel-cromatica']},
  {id:'tico-tico', t:'Tico-tico no fubá', paradas:['licao-3', 'acad-n4-sem-interromper', 'teoria-acidentes', 'teoria-figuras', 'acad-n3-repeticao', 'acad-n3-quatro', 'mel-cromatica']},
];
const IND_GRUPOS = ['Entender', 'Praticar', 'Tocar'], IND_SOM = [57, 60, 64, 69, 72, 76, 81, 84]; // a nota que cada prega dá ao abrir (Lá menor subindo)
const indItens = {}; // id ('tipo-alvo') → estudo
INDICE.forEach((a, i)=>{ a.itens = a.itens.map(([g, tipo, alvo, tit, onde, busca])=>{
  const id = tipo==='ref' ? 'ref-' + alvo.replace('/', '') : `${tipo}-${alvo}`;
  return indItens[id] = {id, g, tipo, alvo, t:tit, onde, busca, a:i, conta:tipo!=='ref'}; }); });
IND_MUSICAS.forEach(m=>{ const ordem = Object.keys(indItens); m.paradas = [...m.paradas, 'mel-' + m.id].sort((a, b)=>ordem.indexOf(a) - ordem.indexOf(b)); });
const IND_TOTAL = Object.values(indItens).filter(x=>x.conta).length;

// Feito? Sempre pelo progresso salvo: nada é marcado à mão (as mesmas regras do caminho de estudo, js/trilha.js)
const IND_FEITO = {
  licao: a=>licaoFeita(a-1), teoria: a=>!!(state.progress.teoria||{})[a], acad: a=>acadConcluido(a),
  desafio: a=>a==='chords' ? state.progress.chords!=null : (state.progress[a]||0)>=5,
  mel: a=>melodiasFeitas()[a]!=null, minhas: ()=>minhasMusicas().length>0,
  esc: ()=>Object.keys(melodiasFeitas()).some(k=>k.startsWith('esc:')),
  aba: a=>a==='teclado' ? !!state.progress.marcos.teclado : a==='ritmo' ? state.progress.rhythm!=null : Object.keys(state.progress.eco||{}).length>0,
  ouvido: a=>a==='som' ? (state.progress.ouvido||0)>=5 : (state.progress.qualnota||{}).melhor!=null, ref: ()=>false,
};
const IND_IR = {
  licao: a=>abrirLicao(a-1), teoria: a=>abrirTeoria(a), acad: a=>{ go('academia'); carregarExercicio(a); }, minhas: a=>abrirNivel(a),
  desafio: a=>{ if(a==='chords') go('acordes'); else abrirDesafio(a); }, aba: a=>go(a), ouvido: a=>{ go('qualnota'); ouvidoModo(a); },
  mel: a=>{ go('melodias'); loadMelody(a); },
  esc: a=>{ go('melodias'); loadScale(a, 0, 'right', 1, validStarts(a, 0, 'right', 1)[0], 'updown'); },
  ref: a=>{ location.href = a + (location.protocol==='file:' ? 'index.html' : ''); },
};
const indFeito = x => !!IND_FEITO[x.tipo](x.alvo);
function indAbrirEstudo(id){ const x = indItens[id]; if(x){ indParar(); IND_IR[x.tipo](x.alvo); } } // também pelo endereço: #ir-licao-3 (js/init.js)
const indConta = a => { const its = a.itens.filter(x=>x.conta); return {n:its.filter(indFeito).length, de:its.length}; };

const ind = {aberta:-1, rota:null, busca:'', pregas:[], provas:[], tempos:[], parar:null, som:store.get('indSom', true)};
const IND_CERTO = '<svg aria-hidden="true"><use href="#i-check"/></svg>', IND_SETA = '<svg aria-hidden="true"><use href="#i-arrow"/></svg>';
const indSemAcento = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const indBate = x => { const alvo = indSemAcento(`${t(x.t)} ${t(x.onde)} ${t(x.busca)} ${t(INDICE[x.a].t)}`); return ind.busca.split(/\s+/).every(p=>alvo.includes(p)); };
const indCelular = () => innerWidth<1200;

function indMontar(){
  $('#indPregas').innerHTML = INDICE.map((a, i)=>`<section class="ind-prega"><div class="ind-luz"></div>
    <h3 class="ind-cab"><button type="button" class="ind-b" id="indB${i}" aria-controls="indD${i}"><span class="ind-nome"></span><span class="ind-paradas"></span><span class="ind-conta"></span></button></h3>
    <div class="ind-dentro" id="indD${i}" role="region" aria-labelledby="indB${i}"><div class="ind-lado"><div><p class="ind-tit"></p><p class="ind-oq"></p></div><div class="ind-prova" hidden></div><button type="button" class="btn-vai ind-vai"></button></div><div class="ind-lista"></div></div></section>`).join('');
  ind.pregas = $$('#indPregas .ind-prega').map((s, i)=>{
    const q = c=>s.querySelector(c), p = {s, luz:q('.ind-luz'), b:q('.ind-b'), nome:q('.ind-nome'), paradas:q('.ind-paradas'), conta:q('.ind-conta'), tit:q('.ind-tit'), oq:q('.ind-oq'), prova:q('.ind-prova'), vai:q('.ind-vai'), lista:q('.ind-lista')};
    p.b.onclick = ()=>indAbrir(i, true); p.vai.onclick = ()=>indVai(i); return p; });
  $('#indMusicas').innerHTML = IND_MUSICAS.map(m=>`<button type="button" class="ind-mus" data-musica="${m.id}" aria-pressed="false"></button>`).join('');
}

// O próximo estudo: o primeiro resultado da busca, a próxima parada do caminho ou o primeiro que falta neste assunto
function indProximo(i){
  if(ind.busca) return INDICE[i].itens.find(indBate) || null;
  if(ind.rota){ const id = ind.rota.paradas.find(p=>!indFeito(indItens[p])); return id ? indItens[id] : null; }
  return INDICE[i].itens.find(x=>x.conta && !indFeito(x)) || null;
}
function indBola(x, anima){
  const k = ind.rota.paradas.indexOf(x.id), ok = indFeito(x), vez = !ind.busca && indProximo(0)===x;
  return `<i class="ind-num${ok ? ' feito' : vez ? ' vez' : ''}${anima ? ' entra' : ''}"${anima ? ` style="animation-delay:${k*140}ms"` : ''}>${ok ? IND_CERTO : k+1}</i>`;
}
function indMarcaBusca(txt){
  const p = ind.busca.split(/\s+/)[0], i = indSemAcento(txt).indexOf(p);
  return i<0 ? escHtml(txt) : escHtml(txt.slice(0, i)) + '<mark>' + escHtml(txt.slice(i, i+p.length)) + '</mark>' + escHtml(txt.slice(i+p.length));
}

function renderIndice(anima){
  if(!ind.pregas.length) return;
  const feitos = Object.values(indItens).filter(x=>x.conta && indFeito(x)).length;
  $('#indSub').textContent = t('São {} estudos em {} assuntos, do primeiro botão a um tango inteiro. Abra uma prega e experimente.', IND_TOTAL, INDICE.length);
  $$('#indMusicas [data-musica]').forEach((b, i)=>{ b.textContent = t(IND_MUSICAS[i].t); b.setAttribute('aria-pressed', ind.rota===IND_MUSICAS[i]); });
  INDICE.forEach((a, i)=>{
    const p = ind.pregas[i], c = indConta(a), aberta = i===ind.aberta, nome = t(a.t), vez = indProximo(i);
    const achados = ind.busca ? a.itens.filter(indBate) : [], paradas = ind.rota && !ind.busca ? a.itens.filter(x=>ind.rota.paradas.includes(x.id)) : [];
    p.s.classList.toggle('aberta', aberta); p.b.setAttribute('aria-expanded', aberta);
    p.luz.style.setProperty('--p', c.n/c.de); p.luz.classList.toggle('apagada', !c.n);
    p.s.classList.toggle('fora', !aberta && (ind.busca ? !achados.length : !!ind.rota && !paradas.length));
    p.nome.textContent = p.tit.textContent = nome; p.oq.textContent = t(a.d);
    p.paradas.innerHTML = ind.busca ? (achados.length ? `<i class="ind-num">${achados.length}</i>` : '') : paradas.map(x=>indBola(x, anima)).join('');
    p.conta.textContent = ind.rota || ind.busca ? '' : `${c.n}/${c.de}`;
    p.b.setAttribute('aria-label', `${nome}: ${t('{} de {} feitos', c.n, c.de)}` + (ind.busca ? `, ${t(plural(achados.length, '{} estudo encontrado', '{} estudos encontrados'), achados.length)}` : paradas.length ? `, ${t(plural(paradas.length, '{} parada do caminho', '{} paradas do caminho'), paradas.length)}` : ''));
    p.lista.innerHTML = IND_GRUPOS.map(g=>{ const its = a.itens.filter(x=>x.g===g); if(!its.length) return '';
      return `<div class="ind-grupo"><p>${t(g)}</p><ul>${its.map(x=>{
        const ok = indFeito(x), parada = paradas.includes(x), bate = !!ind.busca && indBate(x), nomeX = t(x.t);
        return `<li><button type="button" class="ind-it${ok ? ' ok' : ''}${(ind.busca ? !bate : ind.rota && !parada) ? ' apaga' : ''}${vez===x ? ' vez' : ''}" data-estudo="${x.id}">${parada ? indBola(x) : x.conta ? `<span class="ind-m">${IND_CERTO}</span>` : '<span class="ind-ref"><svg aria-hidden="true"><use href="#i-file"/></svg></span>'}<span class="ind-t">${bate ? indMarcaBusca(nomeX) : escHtml(nomeX)}</span><span class="ind-onde">${escHtml(t(x.onde))}</span>${ok ? `<span class="so-leitor">${t('feito')}</span>` : ''}</button></li>`; }).join('')}</ul></div>`; }).join('');
    const r = !vez ? (ind.busca || i===INDICE.length-1 && !ind.rota ? '' : t('Próximo assunto: {}', t(INDICE[(i+1)%INDICE.length].t)))
      : ind.busca ? t('Abrir: {}', t(vez.t)) : ind.rota && vez.a!==i ? t('Ir para a parada {}', ind.rota.paradas.indexOf(vez.id)+1) : t(feitos ? 'Continuar: {}' : 'Começar: {}', t(vez.t));
    p.vai.hidden = !r; p.vai.innerHTML = `<span>${escHtml(r)}</span>${IND_SETA}`;
  });
  const f = $('#indFaixa'), par = (a, b)=>{ f.innerHTML = `<b>${escHtml(a)}</b> ${escHtml(b)}`; };
  $('#indTira').hidden = !ind.rota || !!ind.busca;
  if(ind.busca){ const n = Object.values(indItens).filter(indBate).length;
    if(n) par(t(plural(n, '{} estudo encontrado.', '{} estudos encontrados.'), n), t('As pregas acesas têm resultado.')); else par(t('Nada com esse nome.'), t('Tente “fole”, “ouvido” ou o nome de uma música.')); }
  else if(ind.rota){ const q = ind.rota.paradas.filter(p=>indFeito(indItens[p])).length, v = indProximo(0);
    par(t('{}: {} de {} paradas feitas.', t(ind.rota.t), q, ind.rota.paradas.length), v ? t('A próxima é {}.', t(v.t)) : t('Você chegou.')); }
  else if(feitos) par(t('{} de {} estudos feitos.', feitos, IND_TOTAL), t('A luz de cada prega é o quanto você já estudou.'));
  else par(t('O fole ainda está no escuro.'), t('Cada estudo feito acende um pedaço da prega.'));
}

function indAbrir(i, toque){
  const mudou = i!==ind.aberta; ind.aberta = i; if(mudou) indParar();
  renderIndice(); indMontarProva(i);
  if(toque && mudou && ind.som) playNote(IND_SOM[i], .4, null, null, .09);
  if(toque && indCelular()) setTimeout(()=>{ // a prega aberta sobe para logo abaixo do menu do topo
    const topo = $('.app-shell>header').getBoundingClientRect().bottom + 8, y = ind.pregas[i].s.getBoundingClientRect().top;
    if(y<topo || y>innerHeight*.4) window.scrollTo({top:scrollY + y - topo, behavior:movReduzido() ? 'auto' : 'smooth'}); }, movReduzido() ? 0 : 640);
}
function indVai(i){
  const v = indProximo(i);
  if(!v) indAbrir((i+1)%INDICE.length, true); else if(v.a!==i) indAbrir(v.a, true); else indAbrirEstudo(v.id);
}
// "Quero tocar": cada parada acende com uma nota do começo da música
function indEscolher(m){
  indParar(); ind.rota = m; ind.busca = ''; $('#indBusca').value = ''; $('#indLimpa').hidden = true;
  if(m){ const v = indProximo(0); if(v) ind.aberta = v.a; contarUso('indice-musica/' + m.id);
    if(ind.som) indMusica(m.id).filter(n=>!n.rest).slice(0, m.paradas.length).forEach((n, k)=>indEm(k*140 + 60, ()=>playNote(n.midi, .28, n.hand, null, .1))); }
  renderIndice(!!m && !movReduzido()); indMontarProva(ind.aberta);
  if(m && indCelular()){ const l = $('#indMusicas'), b = l.querySelector(`[data-musica="${m.id}"]`); l.scrollTo({left:b.offsetLeft - l.offsetLeft - 16, behavior:movReduzido() ? 'auto' : 'smooth'}); }
}

/* ---------- algo para experimentar em cada assunto ---------- */
const indEm = (ms, f) => ind.tempos.push(setTimeout(f, ms));
function indParar(){ ind.tempos.forEach(clearTimeout); ind.tempos = []; if(ind.parar){ const f = ind.parar; ind.parar = null; f(); } }
const indMusicas = {};
function indMusica(id){ // as notas com o botão e o fole de cada uma, como em Melodias
  if(!indMusicas[id]){ const m = parseMelody(melodiaPronta(id)); fingerMelody(m); indMusicas[id] = m; }
  return indMusicas[id].notes;
}
const indDiz = s => { const p = document.createElement('p'); p.className = 'ind-diz'; p.textContent = t(s); return p; };
function indBotao(cls, txt, f){ const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t(txt); b.onclick = f; return b; }
function indCaixa(cls, ...filhos){ const d = document.createElement('div'); d.className = cls; d.append(...filhos); return d; }
function indTocarBotao(rotulo, tocar){ // o botão de ouvir vira "Parar" enquanto toca
  const b = indBotao('btn btn-play', rotulo, ()=>{ const toca = b.classList.contains('rodando'); indParar(); if(toca) return;
    b.classList.add('rodando'); b.textContent = t('Parar'); ind.parar = ()=>{ b.classList.remove('rodando'); b.textContent = t(rotulo); }; tocar(); });
  return b;
}
// Teclado de uma mão, com os nomes das notas sempre à vista: eles mudam quando o fole troca de direção
function indTeclado(prova, mao){
  const x = {dir:'open', larg:300}, area = document.createElement('div'), sw = document.createElement('div');
  sw.className = 'ind-chave'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', t('Direção do fole'));
  for(const [d, r] of [['open', 'Abrindo'], ['close', 'Fechando']]){ const b = indBotao(d==='open' ? 'abre' : 'fecha', r, ()=>{ indParar(); x.trocar(d); }); b.dataset.fole = d; sw.append(b); }
  x.trocar = d => { if(d) x.dir = d; sw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.fole===x.dir)); if(x.k){ x.k.refresh(); x.k.retune(); } };
  x.area = area; x.sw = sw; prova.append(area);
  x.k = kb(area, mao, {perRow:1, esticar:1.3, getDir:()=>x.dir, showLabels:()=>true, caixa:()=>{ const l = prova.clientWidth - 16; if(l>120) x.larg = Math.min(l, 460); return x.larg; }});
  x.trocar(); prova.trocarFole = d => x.trocar(d || (x.dir==='open' ? 'close' : 'open'));
  // toca uma lista de notas acendendo os botões na cor do fole
  x.tocar = (notas, bpm)=>{ const q = 60000/bpm; let fim = 0;
    for(const n of notas){ fim = Math.max(fim, (n.t + n.beats)*q); if(n.rest || !n.btn) continue;
      indEm(n.t*q + 60, ()=>{ if(n.dir!==x.dir) x.trocar(n.dir); x.k.mark(n.btn.id, 'down', n.beats*q*.85); playNote(n.midi, n.beats*q*.85/1000, n.hand); }); }
    indEm(fim + 200, indParar); };
  return x;
}
function indProvaMusica(mao, frase, id, corte){
  return p=>{ const f = indDiz(frase), x = (p.append(f), indTeclado(p, mao));
    p.append(indCaixa('ind-comandos', x.sw, indTocarBotao('Ouvir', ()=>{ const id2 = p.musica || id; x.tocar(indMusica(id2).filter(n=>n.t<corte), indMusicas[id2].bpm); })));
    p.frase = f; };
}
const IND_PROVAS = {
  botoes(p){ // um botão, duas notas
    const b = state.layout.right.find(x=>x.id==='right-37') || state.layout.right[0], g = indBotao('ind-grande chama', '', ()=>{
      const d = p.dir = p.dir==='open' ? 'close' : 'open'; g.classList.remove('chama', 'open', 'close'); void g.offsetWidth; g.classList.add(d);
      g.innerHTML = `<b>${noteName(b[d])}</b><small>${t(d==='open' ? 'abrindo' : 'fechando')}</small>`; playNote(b[d], .5, 'right'); });
    g.innerHTML = `<b>${noteName(b.open)}</b>`; g.setAttribute('aria-label', t('Tocar o botão')); p.append(indDiz('Toque duas vezes no mesmo botão e escute.'), g); },
  fole(p){ // segurar e puxar: quanto mais aberto o gesto, mais forte
    const a = document.createElement('div'), v = document.createElement('p'), nomes = ['bem fraco', 'fraco', 'médio', 'forte', 'bem forte']; let seg = false, forca = 0;
    a.className = 'ind-ar'; a.innerHTML = '<i></i>'; a.tabIndex = 0; v.className = 'ind-visor'; v.textContent = t('em silêncio');
    for(const [k, s] of [['role', 'slider'], ['aria-label', t('Força do fole')], ['aria-valuemin', 0], ['aria-valuemax', 100], ['aria-valuenow', 0]]) a.setAttribute(k, s);
    const poe = x=>{ forca = Math.max(0, Math.min(1, x)); a.style.setProperty('--ar', forca); a.setAttribute('aria-valuenow', Math.round(forca*100)); v.textContent = t(nomes[Math.min(4, Math.floor(forca*5))]);
      const voz = voices['ind-fole']; if(voz) voz.out.gain.setTargetAtTime(.02 + .22*forca, ac().currentTime, .05); };
    const larg = e=>{ const r = a.getBoundingClientRect(); return (Math.abs(e.clientX - r.left - r.width/2)/(r.width/2) - .2)/.75; };
    const solta = ()=>{ if(!seg) return; seg = false; stopVoice('ind-fole'); a.style.setProperty('--ar', 0); a.setAttribute('aria-valuenow', 0); v.textContent = t('em silêncio'); };
    a.addEventListener('pointerdown', e=>{ indParar(); a.setPointerCapture(e.pointerId); seg = true; startVoice('ind-fole', 62, 'right', .05); poe(larg(e)); ind.parar = solta; });
    a.addEventListener('pointermove', e=>{ if(seg) poe(larg(e)); }); for(const ev of ['pointerup', 'pointercancel']) a.addEventListener(ev, solta);
    a.addEventListener('keydown', e=>{ const d = {ArrowRight:.2, ArrowUp:.2, ArrowLeft:-.2, ArrowDown:-.2}[e.key]; if(d){ e.preventDefault(); poe(forca + d); playNote(62, .5, 'right', null, .02 + .22*forca); } });
    p.append(indDiz('Segure no fole e puxe para os lados.'), a, v); },
  esquerda: indProvaMusica('left', 'Quatro compassos de baixos em Lá menor.', 'esq-baixos', 16),
  leitura(p){ // arrastar a nota pela clave de sol: Ré4 a Sol5
    const NOTAS = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], y = k=>104 - k*8, v = document.createElement('p'), box = document.createElement('div'); let i = 5, seg = false;
    v.className = 'ind-visor'; box.className = 'ind-pauta'; box.tabIndex = 0; for(const [k, s] of [['role', 'slider'], ['aria-label', t('Nota na pauta')], ['aria-valuemin', 0], ['aria-valuemax', NOTAS.length-1]]) box.setAttribute(k, s);
    box.innerHTML = `<svg viewBox="0 0 240 128" aria-hidden="true">${[1, 3, 5, 7, 9].map(k=>`<path class="l" d="M8 ${y(k)}H232"/>`).join('')}<text x="16" y="${y(3)+15}" font-size="62">&#x1D11E;</text><g><ellipse rx="10.5" ry="7.5" transform="rotate(-18)"/><path class="h" d="M9.6 -3V-46"/></g></svg>`;
    const g = box.querySelector('g'), poe = (k, som)=>{ k = Math.max(0, Math.min(NOTAS.length-1, k)); const mudou = k!==i; i = k; g.setAttribute('transform', `translate(150 ${y(i)})`);
      v.textContent = noteName(NOTAS[i]); box.setAttribute('aria-valuenow', i); box.setAttribute('aria-valuetext', noteName(NOTAS[i])); if(som===2 || som && mudou) playNote(NOTAS[i], .4, 'right'); };
    const de = e=>{ const r = box.firstElementChild.getBoundingClientRect(); return Math.round((104 - (e.clientY - r.top)*128/r.height)/8); };
    box.addEventListener('pointerdown', e=>{ box.setPointerCapture(e.pointerId); seg = true; poe(de(e), 2); }); box.addEventListener('pointermove', e=>{ if(seg) poe(de(e), 1); });
    for(const ev of ['pointerup', 'pointercancel']) box.addEventListener(ev, ()=>{ seg = false; });
    box.addEventListener('keydown', e=>{ const d = {ArrowUp:1, ArrowDown:-1}[e.key]; if(d){ e.preventDefault(); poe(i + d, 1); } });
    p.append(indDiz('Arraste a nota para cima e para baixo.'), box, v); poe(5); p.refazer = ()=>poe(i); },
  ritmo(p){ // os mesmos padrões da aba Ritmo
    let qual = 'marcato4'; const barras = document.createElement('div'); barras.className = 'ind-tempo'; barras.setAttribute('aria-hidden', 'true');
    barras.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(k=>`<span><i></i>${k%2 ? '·' : k/2+1}</span>`).join('');
    const cs = [...barras.children], pinta = ()=>cs.forEach((c, k)=>{ c.dataset.f = PATTERNS[qual].hits[k] || 0; });
    const seg = indCaixa('ind-seg', ...['marcato4', 'sincopa'].map(k=>{ const b = indBotao('', PATTERNS[k].name, ()=>{ qual = k; seg.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed', o===b)); pinta(); }); b.setAttribute('aria-pressed', k===qual); return b; }));
    p.append(seg, barras, indTocarBotao('Ouvir', ()=>{ let k = 0; const fim = ind.parar; ind.parar = ()=>{ fim(); cs.forEach(c=>c.classList.remove('ja')); };
      const passo = ()=>{ if(currentView!=='indice') return; cs.forEach((c, j)=>c.classList.toggle('ja', j===k)); const f = PATTERNS[qual].hits[k]; if(f) for(const m of [45, 52, 57]) playNote(m, f>1 ? .15 : .1, 'left', null, f>1 ? .13 : .06); k = (k+1)%8; indEm(260, passo); }; passo(); })); pinta(); },
  escalas: indProvaMusica('right', 'Veja a escala de Dó maior andar pelo teclado.', 'esc-do', 16),
  acordes(p){ // a terça desce meio tom; os botões saem do mapa, na direção do fole escolhida
    const ACORDES = [['Dó maior', [60, 64, 67]], ['Dó menor', [60, 63, 67]]]; p.append(indDiz('Só o Mi muda: desce para Mi♭ (no mapa, Ré♯).')); const x = indTeclado(p, 'right');
    const seg = indCaixa('ind-seg', ...ACORDES.map(([nome, notas])=>{ const b = indBotao('', nome, ()=>{ seg.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed', o===b));
      for(const m of notas){ const bt = state.layout.right.find(k=>k[x.dir]===m); if(bt) x.k.mark(bt.id, 'down', 1100); playNote(m, 1.1, 'right', null, .1); } }); b.setAttribute('aria-pressed', false); return b; }));
    p.append(x.sw, seg); },
  repertorio: indProvaMusica('right', '', 'choclo-intro', 8),
};
function indMontarProva(i){
  ind.pregas.forEach((p, k)=>{ p.prova.hidden = k!==i; }); if(i<0) return; // escondida, uma prova não responde ao teclado do computador
  const p = ind.pregas[i].prova, id = INDICE[i].id;
  if(!p.pronta){ p.pronta = true; IND_PROVAS[id](p); }
  if(id==='repertorio'){ const m = ind.rota || IND_MUSICAS[3]; p.musica = m.id; p.frase.textContent = t('{}: ouça o começo e veja os botões acenderem.', t(m.t)); }
  construirPendentes();
}
// Espaço e pedal MIDI trocam o fole do teclado que está aberto (js/atalhos.js, js/controles.js)
function indTrocarFole(d){ const p = ind.pregas[ind.aberta]; if(p && p.prova.trocarFole) p.prova.trocarFole(d); }

/* ---------- entrar, sair e os botões ---------- */
let indIdioma = null, indEntrou = false;
function indEntrar(){
  if(!ind.pregas.length) indMontar();
  if(indIdioma!==state.lang + state.names){ indIdioma = state.lang + state.names; indLimparTeclados(); ind.pregas.forEach(p=>{ p.prova.pronta = false; p.prova.trocarFole = null; p.prova.innerHTML = ''; }); }
  const i = ind.aberta>=0 ? ind.aberta : Math.max(0, INDICE.findIndex(a=>{ const c = indConta(a); return c.n<c.de; }));
  if(indEntrou || movReduzido() || indCelular()){ indEntrou = true; indAbrir(i); return; }
  // a primeira vez: o fole chega fechado e se abre
  indEntrou = true; ind.aberta = -1; $('#indFole').classList.add('fechado'); renderIndice();
  setTimeout(()=>{ $('#indFole').classList.remove('fechado'); setTimeout(()=>{ if(ind.aberta<0) indAbrir(i); }, 380); }, 260);
}
// as provas são refeitas quando muda o idioma: os teclados antigos saem da lista
function indLimparTeclados(){ for(let k=allKeyboards.length-1;k>=0;k--) if(allKeyboards[k].el.closest('#indPregas')) allKeyboards.splice(k, 1); }
ganchosAba.push((v, antes)=>{ if(v==='indice') indEntrar(); else if(antes==='indice') indParar(); if(v==='inicio') renderPortaIndice(); });
$('#indPregas').addEventListener('click', e=>{ const b = e.target.closest('[data-estudo]'); if(b) indAbrirEstudo(b.dataset.estudo); });
$('#indPregas').addEventListener('keydown', e=>{ // setas andam de prega em prega
  if(!e.target.classList.contains('ind-b')) return; const d = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]; if(!d) return;
  e.preventDefault(); const i = (ind.aberta + d + INDICE.length)%INDICE.length; ind.pregas[i].b.focus(); indAbrir(i, true); });
$('#indMusicas').addEventListener('click', e=>{ const b = e.target.closest('[data-musica]'); if(!b) return; const m = IND_MUSICAS.find(x=>x.id===b.dataset.musica); indEscolher(ind.rota===m ? null : m); });
$('#indTira').onclick = ()=>indEscolher(null);
$('#indAnt').onclick = ()=>indAbrir((ind.aberta + INDICE.length - 1)%INDICE.length, true);
$('#indProx').onclick = ()=>indAbrir((ind.aberta + 1)%INDICE.length, true);
$('#indBusca').addEventListener('input', e=>{ ind.busca = indSemAcento(e.target.value.trim()); $('#indLimpa').hidden = !e.target.value;
  if(ind.busca && !(INDICE[ind.aberta] && INDICE[ind.aberta].itens.some(indBate))){ const i = INDICE.findIndex(a=>a.itens.some(indBate)); if(i>=0){ indAbrir(i); return; } }
  renderIndice(); });
$('#indBusca').addEventListener('keydown', e=>{ if(e.key==='Escape') $('#indLimpa').click(); });
$('#indLimpa').onclick = ()=>{ $('#indBusca').value = ''; ind.busca = ''; $('#indLimpa').hidden = true; renderIndice(); $('#indBusca').focus(); };
function indBotaoSom(){ $('#indSom').setAttribute('aria-pressed', ind.som); $('#indSom').setAttribute('aria-label', ind.som ? 'Som ao abrir as pregas: ligado' : 'Som ao abrir as pregas: desligado'); $('#indSomTxt').textContent = ind.som ? 'Som ao abrir' : 'Sem som ao abrir'; }
$('#indSom').onclick = ()=>{ ind.som = !ind.som; store.set('indSom', ind.som); indBotaoSom(); };
indBotaoSom();
// A porta no Início: um fole pequeno com a luz de cada assunto
function renderPortaIndice(){ $$('.ind-porta-fole').forEach(f=>{ f.innerHTML = INDICE.map(a=>{ const c = indConta(a); return `<i style="--p:${c.n/c.de}"></i>`; }).join(''); }); }
renderPortaIndice();
