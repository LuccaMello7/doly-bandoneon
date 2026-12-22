/* ================== Lições ================== */
// Cada lição é {title, html, quiz:[{q, o (opções), a (índice da certa)}]}.
// O progresso é salvo pelo ÍNDICE da lição: lições novas devem entrar no FIM da lista.
const LESSONS = [
{ title:'1. O que é o bandoneon', html:`
  <p>O bandoneon é um instrumento de palheta livre e fole, da família da concertina. Foi desenvolvido na Alemanha por volta de 1840 e leva o nome de <b>Heinrich Band</b>, comerciante de instrumentos de Krefeld que ajudou a difundi-lo.</p>
  <p>Era usado originalmente em música religiosa e popular alemã. No fim do século XIX chegou ao Rio da Prata (Buenos Aires e Montevidéu) com os imigrantes e acabou virando <b>a voz do tango</b>.</p>
  <p>Alguns nomes para ouvir: <b>Pedro Maffia, Pedro Laurenz, Aníbal Troilo, Astor Piazzolla, Leopoldo Federico</b> e <b>Dino Saluzzi</b>.</p>`,
  quiz:[{q:'Em qual país o bandoneon foi desenvolvido?',o:['Argentina','Alemanha','Itália','Uruguai'],a:1},
        {q:'Com qual gênero musical o bandoneon ficou mais associado?',o:['Samba','Fado','Tango','Flamenco'],a:2}]},
{ title:'2. Anatomia do instrumento', html:`
  <ul>
    <li><b>Duas caixas</b> (tampas), uma em cada mão, com os <b>botões</b>.</li>
    <li><b>Fole</b> no meio: ao abrir ou fechar, empurra o ar pelas palhetas.</li>
    <li><b>Palhetas (lengüetas)</b>: lâminas de metal que vibram. Em cada nota normalmente soam duas, afinadas em oitava, o que dá o timbre encorpado.</li>
    <li><b>Válvula de ar</b>: alavanca acionada pelo polegar direito. Deixa o ar entrar ou sair sem som, para reposicionar o fole.</li>
    <li><b>Correias</b>: prendem as mãos às caixas.</li>
  </ul>
  <p>No bandoneon "argentino" clássico (sistema Rheinische) são <b>71 botões</b>: 38 na mão direita e 33 na esquerda. Como cada botão dá duas notas, são <b>142 vozes</b>.</p>`,
  quiz:[{q:'Para que serve a válvula de ar?',o:['Afinar o instrumento','Mover o fole sem produzir som','Deixar o som mais alto','Trocar de oitava'],a:1},
        {q:'Por que um bandoneon de 71 botões é chamado de "142 vozes"?',o:['Cada botão dá uma nota abrindo e outra fechando','Ele tem 142 palhetas por botão','São 142 botões ao todo','Por causa das duas oitavas'],a:0}]},
{ title:'3. Bisonoro: abrindo e fechando', html:`
  <p>Esta é a característica que mais assusta quem começa: o bandoneon tradicional é <b>bisonoro</b>. O <b>mesmo botão</b> dá uma nota quando você <b>abre</b> o fole e <b>outra</b> quando <b>fecha</b>.</p>
  <p>Ou seja, você precisa aprender <b>quatro mapas</b>: mão direita abrindo, mão direita fechando, mão esquerda abrindo e mão esquerda fechando.</p>
  <p><b>Exercício:</b> toque 3 botões abrindo, troque a direção e toque 3 fechando. Repare como a nota muda.</p>
  <div id="lessonKbd"></div>`,
  quiz:[{q:'Num bandoneon bisonoro, o que acontece quando você aperta o mesmo botão abrindo e depois fechando?',o:['Toca a mesma nota','Toca notas diferentes','Só funciona abrindo','A nota sobe uma oitava'],a:1}]},
{ title:'4. Fole e expressão', html:`
  <p>O fole é o seu "arco de violino": é ele que controla <b>volume, ataque e expressão</b>. Os dedos só escolhem as notas.</p>
  <ul>
    <li>Mais pressão no fole: som mais forte. Pressão leve: <i>piano</i>.</li>
    <li>Planeje <b>onde trocar a direção</b>, de preferência entre frases ou em pausas, como um cantor planeja a respiração.</li>
    <li>Se o fole chegar ao fim, use a <b>válvula de ar</b> para reposicioná-lo em silêncio.</li>
    <li>Nunca force o fole sem apertar botões nem a válvula, porque isso danifica o instrumento.</li>
  </ul>
  <p>Na aba <a href="#" data-go="teclado">Teclado</a> o fole é simulado: se você tocar muito tempo na mesma direção, ele chega ao fim. Use <kbd>Espaço</kbd> para trocar a direção. Para reposicionar o fole em silêncio, segure <kbd>←</kbd> ou <kbd>A</kbd> (válvula abrindo) e <kbd>→</kbd> ou <kbd>F</kbd> (válvula fechando). Com o teclado do computador tocando notas, use as setas.</p>`,
  quiz:[{q:'O que controla principalmente o volume e a expressão no bandoneon?',o:['A força dos dedos nos botões','O fole','A válvula de ar','As correias'],a:1},
        {q:'O fole está quase todo aberto e a frase ainda não acabou. O melhor seria…',o:['Forçar mais','Ter planejado a troca antes, ou usar a válvula numa pausa','Soltar as correias','Tocar mais rápido'],a:1}]},
{ title:'5. Leitura: duas claves', html:`
  <p>As partituras de bandoneon usam um <b>sistema de duas pautas</b>, como no piano:</p>
  <ul><li><b>Clave de sol</b>: mão direita (agudos).</li><li><b>Clave de fá</b>: mão esquerda (graves).</li></ul>
  <p>Na clave de sol, as linhas de baixo para cima são <b>Mi, Sol, Si, Ré, Fá</b>. Na clave de fá, <b>Sol, Si, Ré, Fá, Lá</b>.</p>
  <p>Treine em <a href="#" data-go="desafios">Desafios → Leitura na pauta</a>.</p>`,
  quiz:[{q:'Qual clave a mão esquerda costuma ler?',o:['Clave de sol','Clave de fá','Clave de dó','Nenhuma'],a:1},
        {q:'Qual nota fica na 2ª linha (de baixo para cima) da clave de sol?',o:['Mi','Sol','Si','Fá'],a:1}]},
{ title:'6. Ritmos do tango', html:`
  <p>O acompanhamento de tango gira em torno de poucos padrões:</p>
  <ul>
    <li><b>Marcato</b>: acordes curtos em cada tempo (em 4) ou nos tempos 1 e 3 (em 2).</li>
    <li><b>Síncopa</b>: acento deslocado para o contratempo, que empurra a música para frente.</li>
    <li><b>3-3-2</b>: as oito colcheias agrupadas em 3+3+2.</li>
    <li><b>Arrastre</b>: um "arrasto" que cresce até o tempo forte.</li>
  </ul>
  <p>Ouça e toque junto na aba <a href="#" data-go="ritmo">Ritmo</a>. Comece devagar (60–70 BPM).</p>`,
  quiz:[{q:'Como se agrupam as 8 colcheias no ritmo 3-3-2?',o:['4+4','2+2+2+2','3+3+2','3+2+3'],a:2},
        {q:'O que caracteriza a síncopa?',o:['Acento no contratempo','Notas longas','Só tempos fortes','Ausência de acentos'],a:0}]},
{ title:'7. Rotina de estudo', html:`
  <p>Uma rotina curta e diária rende mais que horas uma vez por semana. A aba <a href="#" data-go="estudo">Meu estudo</a>, em Aprender, mostra a sua <b>rotina de hoje</b> e quantos dias seguidos você praticou. Sugestão de 20–30 minutos:</p>
  <ol>
    <li><b>5 min</b>: fole. Notas longas abrindo e fechando, com volume estável.</li>
    <li><b>10 min</b>: mapa de botões. Escalas lentas de Dó e Sol maior, uma mão por vez. Use as <a href="#" data-go="melodias">Escalas guiadas</a> no modo Espera e o desafio <i>Encontre a nota</i>.</li>
    <li><b>5 min</b>: ritmo. Marcato e síncopa com metrônomo.</li>
    <li><b>5–10 min</b>: repertório. Uma melodia ou um trecho de tango importado (MusicXML), bem devagar, e os acordes do acompanhamento.</li>
  </ol>
  <p>Um professor presencial é muito importante para postura, correias e mecânica do fole, que um app não consegue corrigir.</p>`,
  quiz:[{q:'O que é mais eficiente no começo?',o:['Uma sessão longa por semana','Prática curta e diária','Só tocar músicas rápidas','Só teoria'],a:1}]},
{ title:'8. Articulação: legato, staccato e acentos', html:`
  <p>No bandoneon, a articulação vem da combinação entre <b>dedos</b> e <b>fole</b>:</p>
  <ul>
    <li><b>Legato</b> (ligado): uma nota emenda na outra, sem silêncio. O fole continua andando sem parar e os dedos trocam de botão no momento exato. É mais fácil quando as notas da frase estão na <b>mesma direção</b> do fole.</li>
    <li><b>Staccato</b> (destacado): notas curtas, com silêncio entre elas. O dedo solta o botão rápido; o fole pode continuar em movimento suave.</li>
    <li><b>Acento</b>: um impulso rápido do fole no início da nota (ou do acorde) faz ela soar mais forte. É o que dá peso ao <i>marcato</i>.</li>
    <li><b>Arrastre</b>: o som começa um pouco antes do tempo e cresce até o acento. Sai de um movimento de fole que acelera até o tempo forte.</li>
  </ul>
  <p>Experimente na aba <a href="#" data-go="teclado">Teclado</a>: toque uma escala ligada e depois destacada. Na aba <a href="#" data-go="ritmo">Ritmo</a>, ouça o padrão "Marcato com arrastre".</p>`,
  quiz:[{q:'O que produz o acento de um acorde no bandoneon?',o:['Apertar o botão com mais força','Um impulso rápido do fole','A válvula de ar','Trocar de mão'],a:1},
        {q:'Por que o legato é mais fácil com as notas na mesma direção do fole?',o:['Porque o fole não precisa parar para inverter','Porque as notas ficam mais agudas','Porque usa menos botões','Não faz diferença'],a:0}]},
{ title:'9. Acordes no bandoneon', html:`
  <p>Um acorde é formado por notas empilhadas em terças. O <b>maior</b> tem fundamental, terça maior e quinta (Dó-Mi-Sol). O <b>menor</b> tem a terça menor (Lá-Dó-Mi). O de <b>sétima</b> (dominante) acrescenta a sétima menor (Sol-Si-Ré-Fá) e "pede" para resolver no acorde seguinte.</p>
  <p>No bandoneon bisonoro, <b>cada acorde tem uma forma abrindo e outra fechando</b>, com botões diferentes. Por isso vale aprender os acordes mais usados nas duas direções.</p>
  <p>No acompanhamento de tango, a mão esquerda costuma tocar o <b>baixo</b> (fundamental) no tempo forte e o <b>acorde</b> nos outros tempos, ou o acorde inteiro em marcato.</p>
  <p>Na aba <a href="#" data-go="acordes">Acordes</a> você vê as formas de cada acorde no teclado, ouve e treina. Comece por Lám, Rém, Mi7 e Dó, muito comuns em tangos em Lá menor.</p>`,
  quiz:[{q:'Quais notas formam o acorde de Lá menor?',o:['Lá, Dó♯, Mi','Lá, Dó, Mi','Lá, Ré, Fá','Lá, Si, Dó'],a:1},
        {q:'No bandoneon bisonoro, um mesmo acorde…',o:['Usa sempre os mesmos botões','Tem uma forma abrindo e outra fechando','Só pode ser tocado abrindo','Só existe na mão direita'],a:1}]},
{ title:'10. Duas mãos, um fole só', html:`
  <p>As duas mãos dividem o <b>mesmo fole</b>. Isso tem duas consequências importantes:</p>
  <ol>
    <li>Num dado momento, <b>as duas mãos tocam na mesma direção</b>. Uma nota da melodia e um baixo tocados juntos precisam existir na mesma direção.</li>
    <li>Enquanto uma nota está <b>soando</b>, o fole não pode inverter, ou ela muda de altura no meio. Por isso a troca de direção acontece quando as duas mãos atacam juntas ou numa pausa.</li>
  </ol>
  <p>Como estudar: primeiro cada mão sozinha, depois as duas juntas bem devagar. Na aba <a href="#" data-go="melodias">Melodias</a>, abra a <i>Ode à Alegria a duas mãos</i> no modo Espera. O app planeja o fole para as duas mãos e mostra a partitura em pauta dupla.</p>`,
  quiz:[{q:'Melodia e baixo tocados ao mesmo tempo precisam estar…',o:['Em direções opostas do fole','Na mesma direção do fole','Na mesma mão','Em oitavas iguais'],a:1},
        {q:'O que acontece se o fole inverter enquanto uma nota está soando?',o:['Nada','A nota muda de altura','O som fica mais forte','O fole trava'],a:1}]},
{ title:'11. Como ler uma partitura de tango', html:`
  <p>Partituras para bandoneon solo geralmente usam <b>duas pautas</b> (sol para a direita, fá para a esquerda), como no piano. Nas partes de orquestra típica, o bandoneon muitas vezes tem <b>uma pauta só</b>, em clave de sol, com a melodia ou um contracanto. Os baixos ficam com o contrabaixo e o piano.</p>
  <p>O que procurar ao abrir um tango:</p>
  <ul>
    <li><b>Forma</b>: os tangos tradicionais costumam ter duas partes (A e B), e os mais antigos às vezes uma terceira (trio). Ache onde cada parte começa.</li>
    <li><b>Repetições</b>: barras de ritornelo, <i>D.C.</i> (volta ao começo), <i>D.S.</i> (volta ao sinal 𝄋), <i>Coda</i> (𝄌) e <i>Fine</i> (fim).</li>
    <li><b>Tonalidade e compasso</b>: muitos tangos estão em tom menor e em 2/4 ou 4/4.</li>
    <li><b>Indicações de caráter</b>: <i>marcato</i>, <i>legato</i>, <i>rall.</i> (desacelerando), <i>a tempo</i>, e dinâmicas como <i>p</i>, <i>f</i> e <i>sfz</i>.</li>
  </ul>
  <p>Dica: com uma partitura digital (MuseScore), exporte em MusicXML e use <a href="#" data-go="melodias">Melodias → Importar uma música</a> para praticar trecho a trecho. Prefira obras em domínio público ou partituras que você tem direito de usar.</p>`,
  quiz:[{q:'O que significa "D.C." numa partitura?',o:['Diminuir o volume','Voltar ao começo','Dobrar o compasso','Tocar com a mão direita'],a:1},
        {q:'Numa parte de orquestra típica, o bandoneon muitas vezes…',o:['Tem uma pauta só, em clave de sol','Não tem partitura','Lê só cifras','Usa clave de dó'],a:0}]},
];
// Tarefas tocadas dentro das lições ("toque agora…"). Cada passo é {mao, dir, midi}; midi null = qualquer
// botão daquela mão. Ficam fora do texto da lição para valer nos três idiomas sem repetir o HTML.
const TAREFAS_LICAO = {
  0: {passos:[{mao:'right', dir:'open', midi:69}]},
  1: {passos:[{mao:'left', dir:'open', midi:null}, {mao:'right', dir:'open', midi:null}]},
  3: {passos:[{mao:'right', dir:'open', midi:67}, {mao:'right', dir:'close', midi:67}]},
  4: {passos:[{mao:'right', dir:'open', midi:67}]},
  8: {passos:[{mao:'left', dir:'open', midi:57}, {mao:'left', dir:'open', midi:60}, {mao:'left', dir:'open', midi:64}]},
  9: {passos:[{mao:'left', dir:'open', midi:48}, {mao:'right', dir:'open', midi:60}]},
};
state.progress.tarefas = state.progress.tarefas || {};
const textoPasso = p => p.midi==null ? `Toque qualquer botão da ${p.mao==='left'?'mão esquerda':'mão direita'}`
  : `Toque ${noteName(p.midi)} ${p.dir==='open'?'abrindo':'fechando'} na ${p.mao==='left'?'mão esquerda':'mão direita'}`;
// O palco das lições (js/cenas.js) é montado na primeira visita à aba; o roteiro das cenas está em js/licoes-cenas.js.
let curLesson = 0, palcoLicoes = null, licaoPedida = false;
const lessonTr = i => (typeof LICOES_TRAD!=='undefined' && LICOES_TRAD[state.lang] && LICOES_TRAD[state.lang][i]) || LESSONS[i];
const tituloLicao = i => lessonTr(i).title.replace(/^\d+\.\s*/, '');
// Uma pergunta da lição vira cena: a resposta em faixas embaralhadas, nos países do mapa ou tocada nos botões (s.toca). A certa
// explica em uma frase; cada errada tem o seu comentário (LICOES_ERROS, em js/aulas-dados.js). fim(deUma): só na revisão,
// devolve uma frase a mais; deUma diz se a pessoa acertou de primeira.
function cenaPergunta(i, s, fim){
  const T = lessonTr(i).quiz[s.q], certa = LESSONS[i].quiz[s.q].a, erros = LICOES_ERROS[i][s.q], ordem = T.o.map((_, k)=>k); let errou = false, foi = false;
  for(let k=ordem.length-1; k>0; k--){ const j = Math.floor(Math.random()*(k+1)); [ordem[k], ordem[j]] = [ordem[j], ordem[k]]; }
  const responde = (ok, k)=>{
    const c = palcoLicoes.ctx; vibrar(ok ? 'ok' : 'erro');
    if(!ok){ errou = true; c.diz(cnRico(cnTexto(erros[k] || erros.outra || t('Ainda não. Tente outra.'))), false); return; }
    c.luz('certo', 2200); if(foi) return; foi = true; c.diz(cnRico(cnTexto(s.t)) + (fim ? ` <span class="cn-dura">${fim(!errou)}</span>` : '')); c.feito(); };
  const base = {exige:1, h:()=>T.q, p:fim && (()=>t('Da lição {}: {}', i+1, tituloLicao(i)))};
  if(s.toca) return {...base, v:'teclas', d:()=>t(s.toca.length > 1 ? 'Responda tocando as notas, em qualquer ordem.' : 'Responda tocando a nota.'), o:{mao:s.mao, dir:'open', resp:{toca:s.toca, responde}}};
  return {...base, v:s.v || 'faixas', o:{ops:s.ops ? s.ops(T.o) : T.o, a:certa, ordem, responde}};
}
// a revisão de uma lição: uma das perguntas dela, sorteada
const revisaoLicao = (i, fim) => { const qs = LICOES_CENAS[i].filter(s=>s.q!=null), s = qs[Math.floor(Math.random()*qs.length)]; return s ? cenaPergunta(i, s, fim) : null; };
// A lição é concluída quando todas as perguntas foram acertadas (e, na lição 3, o exercício feito)
function concluirLicao(i){
  const r = revLe('l' + i); revPoe('l' + i, r ? r.k : 0); // refazer a lição também acende a lâmpada dela
  if(state.progress.lessons[i]) return;
  state.progress.lessons[i] = true; saveProgress(); logPractice('licao'); comemorar();
}
function montarPalcoLicoes(){
  if(palcoLicoes) return palcoLicoes;
  return palcoLicoes = criarPalco($('#licoesApp'), {
    tipo:'licoes', total:LESSONS.length, tit:()=>t('Lições'), titulo:tituloLicao, rotulo:i=>t('Lição {} de {}', i+1, LESSONS.length),
    grupos:()=>[{itens:LESSONS.map((_, i)=>i)}], feito:i=>!!state.progress.lessons[i], concluir:concluirLicao, aoAbrir:i=>{ curLesson = i; },
    cenas:i=>[...LICOES_CENAS[i].map(s=>s.q==null ? s : cenaPergunta(i, s)), {v:'resumo', fim:1, t:[LICOES_FIM[0][i], LICOES_FIM[1][i], LICOES_FIM[2][i]]}],
    completo:i=>lessonTr(i).html.replace(/<div id="lessonKbd"><\/div>/, ''),
    pratica:i=>(LICOES_PRATICA[i] || []).map(([nome, f])=>[cnTexto(nome), f]), id:i=>'l' + i, revisao:revisaoLicao, ponte:cnPonteLicao
  });
}
// Abre a lição curLesson na primeira cena. Chamada também antes de a aba aparecer: aí ela só fica marcada.
function renderLesson(){ licaoPedida = true; if(currentView==='licoes') mostrarLicoes(); }
function mostrarLicoes(){
  if(typeof criarPalco !== 'function' || typeof LICOES_CENAS === 'undefined'){ abrirAula($('#licoesApp'), 'licoes', LICOES_ARQUIVOS, mostrarLicoes); return; }
  const P = montarPalcoLicoes(), direto = licaoPedida, comecou = store.get('cenas', {}).licoes || Object.values(state.progress.lessons).some(Boolean); licaoPedida = false;
  if(direto || !comecou) P.abre(curLesson); else if(P.modo) P.volta(); else P.lista(); // quem já começou vê a lista com o próximo passo
}
ganchosAba.push((v, antes)=>{ if(v==='licoes') mostrarLicoes(); else if(antes==='licoes' && palcoLicoes) palcoLicoes.sai(); });
