// Testes automáticos: rode com  python tests/rodar_testes.py
const TESTES = [];
const teste = (nome, fn) => TESTES.push({nome, fn});
const ok = (cond, msg) => { if(!cond) throw new Error(msg || 'condição falsa'); };
const igual = (a, b, msg) => {
  if(JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg ? msg + ': ' : ''}esperado ${JSON.stringify(b)}, obtido ${JSON.stringify(a)}`);
};
// avança a simulação do fole sem depender de requestAnimationFrame (headless)
const passarTempoFole = ms => { for(let t=0; t<ms; t+=50) bellowsLoop(bel.last + 50); };
const tecla = (tipo, code) => document.dispatchEvent(new KeyboardEvent(tipo, {code, bubbles:true}));
const tocarEspera = () => { let n=0; while(mel.running && n++<5000){ const c=pendingNotes()[0]; melPress(c.btn, c.midi, c.dir); } };

/* ---------- Base ---------- */
teste('página carrega sem erros de JavaScript', () => igual(window.__erros, []));
teste('mapa Rheinische 142: 38 + 33 botões', () => {
  igual(state.layout.right.length, 38); igual(state.layout.left.length, 33);
});
teste('nomes de notas e leitura de notas digitadas', () => {
  igual(parseNote('Dó4'), 60); igual(parseNote('F#3'), 54); igual(parseNote('Sib4'), 70); igual(parseNote('b4'), 71);
  igual(noteName(61), state.names==='pt' ? 'Dó♯4' : 'C♯4');
});

/* ---------- Fole e válvula ---------- */
teste('válvula: A abre e F fecha sem mudar a direção', () => {
  ligarPc(false); go('teclado'); bel.level = 0.5; setDir('open');
  tecla('keydown','KeyF'); passarTempoFole(400); tecla('keyup','KeyF');
  ok(bel.level < 0.5, 'F deveria fechar'); igual(state.dir, 'open');
  const l = bel.level; tecla('keydown','KeyA'); passarTempoFole(400); tecla('keyup','KeyA');
  ok(bel.level > l, 'A deveria abrir'); igual(bel.valve, null);
});
teste('setas seguram a válvula mesmo com o teclado do computador tocando notas', () => {
  const antes = pc.ligado; ligarPc(true); go('teclado'); bel.level = 0.5; setDir('open');
  tecla('keydown','ArrowRight'); passarTempoFole(400); tecla('keyup','ArrowRight');
  ok(bel.level < 0.5, '→ deveria fechar'); igual(bel.valve, null); ligarPc(antes);
});
teste('fole no limite bloqueia e a válvula libera', () => {
  ligarPc(false);
  bel.level = 1; setDir('open'); bel.blocked = true;
  tecla('keydown','KeyF'); passarTempoFole(200); tecla('keyup','KeyF');
  igual(bel.blocked, false);
});

/* ---------- Melodias ---------- */
teste('todas as melodias prontas têm todas as notas no mapa', () => {
  for(const x of BUILTIN_MELODIES){
    const m = parseMelody(x.text); fingerMelody(m);
    igual(m.bad, [], x.id); igual(m.notes.filter(n=>n.error).length, 0, x.id);
  }
});
teste('formato de texto: tercinas, pontos, ligaduras e pausas', () => {
  const m = parseMelody('título: t\nDó4:8t Ré4:8t Mi4:8t Fá4:4. Sol4:8 | Lá4:2~ | Lá4:4 p:4');
  igual(m.notes.map(n=>+n.beats.toFixed(3)), [0.333,0.333,0.333,1.5,0.5,3,1]);
});
teste('modo Espera completo registra 100%', () => {
  go('melodias'); loadMelody('ode'); $('#melMode').value='wait'; $('#melAuto').checked=true; $('#melStart').click();
  tocarEspera(); ok(/100%/.test($('#melFeed').textContent), $('#melFeed').textContent);
});
teste('dedilhado escala para 1200 notas em menos de 500 ms', () => {
  const m = parseMelody('título: x\n' + Array(150).fill('Dó4:8 Ré4:8 Mi4:8 Fá4:8 Sol4:8 Lá4:8 Si4:8 Dó5:8').join(' '));
  const t0 = performance.now(); fingerMelody(m); ok(performance.now()-t0 < 500);
});

/* ---------- MusicXML ---------- */
const XML_TESTE = `<?xml version="1.0"?><score-partwise version="3.1"><work><work-title>T</work-title></work>
<part-list><score-part id="P1"><part-name>Band</part-name></score-part></part-list><part id="P1">
<measure number="1"><attributes><divisions>6</divisions><staves>2</staves></attributes><direction><sound tempo="100"/></direction>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>6</duration><staff>1</staff></note>
<note><chord/><pitch><step>E</step><octave>5</octave></pitch><duration>6</duration><staff>1</staff></note>
<note><grace/><pitch><step>A</step><octave>5</octave></pitch><staff>1</staff></note>
<note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><staff>1</staff></note>
<note><pitch><step>F</step><alter>1</alter><octave>5</octave></pitch><duration>2</duration><staff>1</staff></note>
<note><pitch><step>G</step><octave>5</octave></pitch><duration>2</duration><staff>1</staff></note>
<note><pitch><step>B</step><alter>-1</alter><octave>5</octave></pitch><duration>12</duration><tie type="start"/><staff>1</staff></note>
<backup><duration>24</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>24</duration><staff>2</staff></note></measure>
<measure number="2"><note><pitch><step>B</step><alter>-1</alter><octave>5</octave></pitch><duration>6</duration><tie type="stop"/><staff>1</staff></note>
<note><rest/><duration>18</duration><staff>1</staff></note><backup><duration>24</duration></backup>
<note><pitch><step>A</step><octave>2</octave></pitch><duration>24</duration><staff>2</staff></note></measure></part></score-partwise>`;
teste('MusicXML: acorde, enfeite, tercina e ligadura', () => {
  const sc = parseMusicXML(XML_TESTE); igual(sc.tempo, 100); igual(sc.parts[0].staves, 2);
  const r = melodyFromScore(sc, {part:0, staff:'1', pick:'high', hand:'right', fitOctave:false});
  ok(r.text.includes('Mi5:4 Mi5:8t Fá#5:8t Sol5:8t Lá#5:2~ | Lá#5:4'), r.text);
  const m = parseMelody(r.text);
  igual(m.notes.filter(n=>!n.rest).map(n=>n.beats.toFixed(2)), ['1.00','0.33','0.33','0.33','3.00']);
});

/* ---------- Escalas ---------- */
teste('escalas: grafia correta', () => {
  const nomes = (t,pc) => scaleNotes(t,pc,validStarts(t,pc,'right',1)[0],1,'up').map(n=>spellName(n)).join(' ');
  if(state.names==='pt'){
    igual(nomes('maior',5), 'Fá Sol Lá Si♭ Dó Ré Mi Fá');
    igual(nomes('harmonica',9), 'Lá Si Dó Ré Mi Fá Sol♯ Lá');
  }
});
teste('escalas: pelo menos 231 das 240 combinações cabem no instrumento', () => {
  let n = 0;
  for(const t in SCALE_TYPES) for(const h of ['right','left']) for(const o of [1,2]) for(let pc=0; pc<12; pc++) if(validStarts(t,pc,h,o).length) n++;
  ok(n >= 231, n + ' combinações');
});

/* ---------- Som ---------- */
teste('som: o arquivo de amostras chega depois e toda nota do mapa tem amostra (transposição até 7 semitons)', async () => {
  await carregarSons(); ok(SF, 'amostras não carregaram');
  for(const h of ['left','right']) for(const b of state.layout[h]) for(const d of ['open','close']){
    const z = sfZone(b[d]); ok(Math.abs(b[d]-z.root) <= 7, 'nota ' + b[d]);
  }
});


/* ---------- Ajustes ---------- */
teste('afinação muda a velocidade das amostras e a frequência do sintetizado', async () => {
  await carregarSons(); ac();
  const antes = state.tuning;
  state.tuning = 443; const r443 = makeSampleVoice(69, 0, AC.currentTime).oscs[0].playbackRate.value;
  state.tuning = 440; const r440 = makeSampleVoice(69, 0, AC.currentTime).oscs[0].playbackRate.value;
  ok(Math.abs(r440/r443 - 440/443) < 1e-6); igual(Math.round(freq(69)), 440);
  state.tuning = antes;
});
teste('aba Ajustes existe e o cabeçalho não tem mais seletores', () => {
  go('ajustes'); ok($('#v-ajustes').classList.contains('active')); ok(!document.querySelector('header select'));
  ok($('#subnav [data-v="ajustes"]').hasAttribute('aria-current')); ok($('#contaTopo').classList.contains('on'), 'Ajustes fica na área da conta: o botão da conta no topo acende');
  go('professor'); ok($('#nav [data-area="professores"]').hasAttribute('aria-current'), 'Professores é uma área do menu'); ok(!$('#subnav [data-v="relatorios"]').hidden, 'com as abas Mandar tarefa e Relatórios');
});
teste('botões do teclado têm descrição para leitores de tela', () => {
  ok(/abrindo, .* fechando/.test(document.querySelector('#kbRight .key').getAttribute('aria-label')));
});


/* ---------- Celular ---------- */
teste('tamanho dos botões se adapta à largura da tela', () => {
  const W = document.documentElement.clientWidth;
  const s = autoKeySize(7.43, 2); ok(s>=30 && s<=48, 'tamanho '+s);
  if(W>=1000) igual(s, 48, 'na tela larga deve usar o tamanho máximo');
});


/* ---------- Melodias: interface ---------- */
teste('seletor de melodias lista as prontas e abre a escolhida', () => {
  go('melodias'); stopMelody();
  igual($$('#melSelect optgroup[label="Prontas"] option').length, BUILTIN_MELODIES.length);
  $('#melSelect').value='estrelinha'; $('#melSelect').dispatchEvent(new Event('change'));
  igual(mel.cur.id, 'estrelinha');
});
teste('escala guiada aparece no seletor e o gerador fecha', () => {
  $('#scaleOpen').click(); igual($('#scaleCard').style.display, 'block');
  $('#scGo').click(); igual($('#scaleCard').style.display, 'none');
  ok($('#melSelect').value.startsWith('esc:'), $('#melSelect').value);
});


/* ---------- Microfone ---------- */
const senoide = (f, sr, n, harm=[1]) => { const b=new Float32Array(n);
  for(let i=0;i<n;i++) b[i]=harm.reduce((s,a,k)=>s+a*Math.sin(2*Math.PI*f*(k+1)*i/sr),0)*0.3; return b; };
teste('detecção de altura: senoides e timbres com harmônicos', () => {
  const sr=48000, a=state.tuning; state.tuning=440;
  for(const [f,m] of [[440,69],[65.41,36],[987.77,83],[130.81,48]]){
    const r=detectPitch(senoide(f,sr,2048,[1,0.6,0.4,0.3,0.2]),sr); ok(r, 'sem detecção em '+f);
    igual(Math.round(freqToMidi(r.freq)), m, f+' Hz');
  }
  igual(detectPitch(new Float32Array(2048),sr), null, 'silêncio');
  state.tuning=a;
});
teste('detecção de altura no som gravado do bandoneon (todas as amostras)', async () => {
  await carregarSons(); ac(); if(!SF) throw new Error('amostras não carregaram'); const a=state.tuning; state.tuning=443;
  SF.samples.forEach((s,i)=>{
    const ch=sfBuffer(i).getChannelData(0), z=SF.zones.find(z=>z.s===i);
    const r=detectPitch(ch.slice(s.loopStart, s.loopStart+2048), s.rate); ok(r, s.name+' sem detecção');
    const m=Math.round(freqToMidi(r.freq)); ok(micMatches(m, z.root), `${s.name}: ouvi ${m}, raiz ${z.root}`);
  });
  state.tuning=a;
});
teste('microfone no modo Espera completa a melodia', () => {
  go('melodias'); loadMelody('esc-do'); $('#melMode').value='wait'; $('#melStart').click();
  let n=0; while(mel.running && n++<100) onMicNote(pendingNotes()[0].midi + (n%2?12:0));
  ok(/100%/.test($('#melFeed').textContent), $('#melFeed').textContent);
});


/* ---------- Acordes ---------- */
teste('todo acorde (12 tônicas × 6 tipos) tem posição na mão esquerda em pelo menos uma direção', () => {
  const faltam=[];
  for(const t in CHORD_TYPES) for(let pc=0;pc<12;pc++)
    if(!chordVoicings('left','open',pc,t).length && !chordVoicings('left','close',pc,t).length) faltam.push(chordName(pc,t));
  igual(faltam, []);
});
teste('posições de acorde só usam notas do acorde e cabem na mão', () => {
  for(const t in CHORD_TYPES) for(let pc=0;pc<12;pc++) for(const d of ['open','close']) for(const v of chordVoicings('left',d,pc,t)){
    const need=CHORD_TYPES[t].iv.map(i=>(pc+i)%12);
    v.btns.forEach(b=>ok(need.includes(b[d]%12), chordName(pc,t)));
  }
});
teste('Acordes: no treino, cada nota certa acende uma estrela, em qualquer mão e nas duas direções; engano e ajuda tiram pontos', () => {
  go('acordes'); setMostrarNomes(true); $('#chTrain').click();
  const botao = (mao, pc)=>state.layout[mao].find(b=>b[ch.dir]%12===pc), pcs = ()=>notasDoAcorde(...ch.lista[ch.round]).map(n=>n.pc), monta = ()=>pcs().forEach((pc,i)=>{ const m = i%2 ? 'right' : 'left'; chordPress(botao(m, pc), m); });
  igual(ch.lista.length, 5); ok($('#chExplore').hidden && !$('#chTrainBox').hidden, 'o treino toma o lugar do menu'); igual($$('#tcTela .falta').length, pcs().length, 'as estrelas começam apagadas');
  ok($$('#ckLeft .key').every((k,i)=>k.textContent===noteName(state.layout.left[i][ch.dir])), 'os nomes continuam nos botões');
  chordPress(botao('left', pcs()[0]), 'left'); igual($$('#tcTela .achou').length, 1); chordPress(botao('right', pcs()[0]), 'right'); igual(ch.achou.size, 1, 'a mesma nota não conta duas vezes');
  chDirecao(ch.dir==='open' ? 'close' : 'open'); igual(ch.achou.size, 1, 'virar o fole não apaga o que já foi achado'); monta(); ok(ch.trava); igual(ch.score, 2, 'sem engano: 2 pontos');
  chProxima(); const n = noteName(state.layout.left.find(b=>!pcs().includes(b[ch.dir]%12))[ch.dir]); chordPress(state.layout.left.find(b=>!pcs().includes(b[ch.dir]%12)), 'left');
  ok($('#chFeed').textContent.startsWith(n), 'diz a nota que não é do acorde'); igual(ch.achou.size, 0); monta(); igual(ch.score, 3, 'com engano: 1 ponto');
  chProxima(); $('#chDica').click(); if(ch.ajuda){ ok($('#v-acordes .key.hint'), 'a ajuda mostra um jeito'); monta(); igual(ch.score, 3, 'com ajuda: nenhum ponto'); }
  const rec = state.progress.chords; ch.round = 4; ch.score = 0; ch.total = 1; chProxima(); ok(!ch.training); igual($('#tcTit').textContent, t('Cinco acordes!')); state.progress.chords = rec; saveProgress(); go('inicio');
});

/* ---------- Duas mãos e partitura ---------- */
teste('duas mãos: notas simultâneas agrupadas e mesma direção de fole', () => {
  const m = parseMelody(BUILTIN_MELODIES.find(x=>x.id==='ode-duas').text); fingerMelody(m);
  igual(m.hand, 'both'); igual(m.notes.filter(n=>n.error).length, 0, 'notas com erro');
  const g0 = m.groups[0]; igual(g0.idxs.map(i=>m.notes[i].hand), ['right','left']);
  for(const g of m.groups) if(!g.rest){ const ds=new Set(g.idxs.map(i=>m.notes[i].dir)); igual(ds.size, 1, 'grupo com duas direções'); }
});
teste('duas mãos: fole não inverte com nota segurada', () => {
  const m = parseMelody(BUILTIN_MELODIES.find(x=>x.id==='ode-duas').text); fingerMelody(m);
  const ns = m.notes.filter(n=>!n.rest && !n.error);
  for(const g of m.groups){ if(g.rest||!g.dir) continue;
    const segurada = ns.find(n=>n.t < g.t-1e-6 && n.t+n.beats > g.t+1e-6);
    if(segurada) igual(g.dir, segurada.dir, 'inverteu com nota soando em '+g.t); }
});
teste('duas mãos: modo Espera exige as duas notas de cada momento', () => {
  go('melodias'); loadMelody('ode-duas'); $('#melMode').value='wait'; $('#melAuto').checked=true; $('#melStart').click();
  igual(pendingNotes().length, 2);
  const [a] = pendingNotes(); melPress(a.btn, a.midi, a.dir); igual(pendingNotes().length, 1, 'deve faltar uma');
  tocarEspera(); ok(/100%/.test($('#melFeed').textContent), $('#melFeed').textContent);
});
teste('partitura desenha uma cabeça de nota por nota tocável', () => {
  $('#melStaffOn').checked=true; loadMelody('ode-duas');
  igual($$('#melStaff .nh').length, mel.cur.notes.filter(n=>!n.rest).length);
});
teste('MusicXML: importação a duas mãos mantém a sincronia', () => {
  const sc = parseMusicXML(XML_TESTE);
  const r = melodyFromScore(sc, {part:0, staff:'hands', fitOctave:false});
  const m = parseMelody(r.text); igual(m.hand, 'both');
  const fim = h => Math.max(...m.notes.filter(n=>n.hand===h).map(n=>n.t+n.beats));
  igual(fim('right'), fim('left'));
});

/* ---------- Revisão inteligente e rotina ---------- */
teste('sorteio inteligente favorece os botões mais errados', () => {
  const salvo = JSON.stringify(state.progress.btnStats);
  state.progress.btnStats = {};
  const L = state.layout.right, alvo = L[5];
  L.forEach(b=>state.progress.btnStats[statKey('right',b.id,'open')] = {ok:10, err:0});
  state.progress.btnStats[statKey('right',alvo.id,'open')] = {ok:0, err:10};
  fEscolher('fMode', 'smart'); fq.answer=null;
  let n=0; for(let i=0;i<2000;i++) if(pickFindTarget('right','open')===alvo) n++;
  state.progress.btnStats = JSON.parse(salvo);
  ok(n/2000 > 0.15, 'frequência '+(n/2000).toFixed(3)+' (sorteio puro seria 0,026)');
});
teste('mapa de erros pinta os botões e some ao desligar', () => {
  go('desafios'); const b=state.layout.right[0];
  state.progress.btnStats[statKey('right',b.id,'open')] = {ok:0, err:3};
  fEscolher('fDir', 'open'); toggleHeat();
  ok(document.querySelector('#fkRight .key').style.background.includes('rgb'), 'sem cor');
  toggleHeat(); igual(document.querySelector('#fkRight .key').style.background, '');
  delete state.progress.btnStats[statKey('right',b.id,'open')];
});
teste('rotina: atividades marcam o dia e contam a sequência', () => {
  const salvo = JSON.stringify(state.progress.days);
  state.progress.days = {};
  const ontem = new Date(); ontem.setDate(ontem.getDate()-1);
  const anteontem = new Date(); anteontem.setDate(anteontem.getDate()-2);
  state.progress.days[dayKey(ontem)] = {ritmo:true}; state.progress.days[dayKey(anteontem)] = {fole:true};
  igual(streak(), 2, 'sequência antes de praticar hoje');
  logPractice('acordes'); igual(streak(), 3);
  ok(document.querySelectorAll('#routine .ritem.done').length===1, 'item de repertório marcado');
  state.progress.days = JSON.parse(salvo); renderRoutine();
});
teste('escala do dia sempre cabe na mão direita', () => {
  for(let k=0;k<24;k++){ const d=new Date(2026,0,1+k), {pc,type}=dailyScale(d); ok(validStarts(type,pc,'right',1).length, type+' '+pc); }
});

/* ---------- Lições ---------- */
teste('11 lições, todas com quiz de resposta válida', () => {
  igual(LESSONS.length, 11);
  LESSONS.forEach(l=>{ ok(l.quiz.length, l.title); l.quiz.forEach(q=>ok(q.a>=0 && q.a<q.o.length, l.title)); });
});
teste('links internos das lições apontam para abas existentes', () => {
  const abas = $$('main>section').map(s=>s.id.slice(2));
  LESSONS.forEach(l=>[...l.html.matchAll(/data-go="([^"]+)"/g)].forEach(m=>ok(abas.includes(m[1]), l.title+' → '+m[1])));
});


/* ---------- Idiomas ---------- */
const esperar = () => new Promise(r=>setTimeout(r,0)); // o tradutor roda logo depois de cada mudança
const PARECE_PT = /[ãõçêâôÃÕÇÊÂÔ]|\b(você|fole|Toque|Ouvir|Certo|Rodada|Acertos|Sobe|Desce|direita|esquerda|botão|botões|mão|mãos|Começar|Lições|Escolher|Parar|Abrindo|Fechando|abrindo|fechando)\b/;
function textosEmPortugues(){
  const achados = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for(let n=w.nextNode(); n; n=w.nextNode()){
    const p = n.parentNode;
    if(['SCRIPT','STYLE','TEXTAREA','CODE'].includes(p.nodeName) || p.closest('[translate="no"],#resultado-testes')) continue;
    // nomes próprios (cidades, prêmios, festivais) ficam em português em qualquer idioma
    const s = n.nodeValue.replace(/\s+/g,' ').trim().replace(/Caçapava do Sul|Simões Lopes Neto|Moenda da Canção|Tafona da Canção Nativa|Santo Antônio da Patrulha|Orquestra Sinfônica de Porto Alegre|Rádio|RepeTCHÊ/g,'');
    if(s && PARECE_PT.test(s)) achados.add(s);
  }
  return [...achados];
}
async function percorrerApp(){
  // Gravar e o recital: a janela com gravações e a estante com e sem músicas prontas
  { const l = gvLe, m = state.progress.melodies, g = {mus:'livre', nome:'Tocar livre', quando:Date.now(), dur:65, fonte:'mic', tipo:'audio/webm', som:new ArrayBuffer(4)}; gvLe = async()=>{ gv.lista = [{...g, id:3}, {...g, id:2, fonte:'tela'}, {...g, id:1, mus:'ode', nome:'Ode à Alegria (Beethoven)'}]; };
    go('teclado'); await gvAbre(); await esperar(); $('#gvFonte [data-f="mic"]').click(); await esperar(); $('#gvFonte [data-f="tela"]').click(); await esperar(); $('#gvDlg').close(); gv.lista = []; gvLista(); await esperar(); gvLe = l;
    go('melodias'); for(const p of [{}, {ode:90, elise:85}, {ode:90, elise:85, minueto:100}]){ state.progress.melodies = p; repTela('estante'); recEstante(); await esperar(); } recComeca(['ode', 'elise', 'minueto']); await esperar(); recSai(); tcFimFora(); state.progress.melodies = m; repTela('estante'); }
  // Índice: cada prega com a sua prova, um caminho, uma busca com e sem resultado
  { go('indice'); for(let i=0;i<INDICE.length;i++){ indAbrir(i); await esperar(); }
    indEscolher(IND_MUSICAS[2]); await esperar();
    for(const s of ['tango', 'zzzz', '']){ $('#indBusca').value = s; $('#indBusca').dispatchEvent(new Event('input')); await esperar(); }
    indEscolher(null); $('#indSom').click(); await esperar(); $('#indSom').click(); }
  for(const v of ['inicio','estudo','teoria','teclado','desafios','melodias','acordes','qualnota','eco','ritmo','ajustes','academia','microfone','perfil','professor','conta','relatorios','turmas','mapas']){ go(v); await esperar(); }
  // Mapas: a nota, o botão, a nota que falta numa direção, o acorde e a escala
  { const e = {...mp, pos:{...mp.pos}, casa:null}; go('mapas'); mpMapa('notas'); for(const f of ['open', 'close', 'both']){ mpFole(f); for(const m of [36, 60, 95]) mpNota(m); await esperar(); } mpBotao(state.layout.left[3], 'left'); await esperar();
    mpMapa('acordes', 0, 'dom7'); await esperar(); mpMapa('escalas', 9, 'harmonica'); await esperar(); mpPara(); tcCala(); Object.assign(mp, {modo:e.modo, fole:e.fole, nota:e.nota, bot:e.bot, pc:e.pc, tipo:e.tipo, harm:e.harm, pos:e.pos, mao:e.mao}); }
  // Professores: um plano montado, um relatório de exemplo e uma turma com alunos passam pela tradução
  { go('professor'); $('#prAdd').click(); await esperar(); prPlano = []; renderPlano();
    go('relatorios'); $('#relVerExemplo').click(); await esperar(); relExemplo = false;
    const u = contaUsuario, c = carregarTurmasProf; carregarTurmasProf = ()=>{}; contaUsuario = {id:'prof', email:'p@exemplo.com'};
    turmasProf = [{id:'t1', nome:'Turma', professor_nome:'Prof', codigo:'ABC', tarefa:{v:1, ex:'n3-escada', modo:'praticar', vel:70}, tarefa_em:'2026-11-08T12:00:00Z'}];
    turmaAlunosProf = [{turma_id:'t1', aluno_id:'a1', nome:'Ana', atualizado:'2026-11-09T10:00:00Z', resumo:{dias:[dayKey()], tarefa:null}}]; turmaAberta = 't1';
    go('turmas'); renderTurmas(); await esperar();
    contaUsuario = u; turmasProf = []; turmaAlunosProf = []; turmaAberta = null; renderTurmas(); renderConta(); carregarTurmasProf = c; }

  // Qual é a nota: pergunta, dicas, resposta errada e a tela do fim passam pela tradução
  { const antes = JSON.stringify(state.progress.qualnota || null); go('qualnota');
    Object.assign(qn, {ativo:true, rodada:0, acertos:0, semDica:0, hist:[], alvo:null}); $('#qnRef').checked = true; qnPergunta(); await esperar();
    $('#qnRefSeguir').click(); qnDica(); qnDica(); qnDica(); await esperar();
    qnResponder(qn.opcoes.find(m=>m!==qn.alvo.midi && !qn.riscadas.includes(m)) ?? qn.alvo.midi); await esperar();
    qn.rodada = QN_RODADAS; qnPergunta(); await esperar(); $('#qnMudar').click(); qnSair(); Object.assign(qn, {ativo:false, alvo:null}); qnRenderOpcoes(); qnRenderDicas();
    if(antes==='null') delete state.progress.qualnota; else state.progress.qualnota = JSON.parse(antes); }
  // Eco: a faixa, o placar e a tela do fim passam pela tradução
  { const prog = JSON.stringify(state.progress), cfg = {...ecoCfg}; go('eco'); $('#ecoJeito').click(); await esperar(); ecoCfg.tocar = 'instrumento'; ecoSala(); await esperar(); ecoCfg.tocar = 'tela'; $('#ecoJeito').click();
    ecoAjusta('errar', 'cuias'); ecoComecar(); await esperar(); ecoLimpar(); ecoRodada(); await esperar(); ecoSuaVez(); await esperar(); ecoPedirAjuda(); await esperar();
    { const n = eco.seq[eco.pos], b = state.layout[eco.hand].find(x=>x[n.dir]!==n.midi); ecoPress(b, b[n.dir], ecoKb()); await esperar(); }
    ecoSuaVez(); ecoRodadaFeita(); await esperar(); ecoFim(false); await esperar(); ecoFim(); await esperar(); ecoParar(); await esperar();
    eco.modo = 'livre'; ecoSala(); await esperar(); ecoLivre(); ecoLimpar(); eco.sabe = 4; ecoFim(false); await esperar(); ecoParar(); eco.modo = 'musica';
    Object.assign(ecoCfg, cfg); store.set('ecoErrar', cfg.errar); state.progress = JSON.parse(prog); saveProgress(); ecoSala(); }
  abrirControles(); await esperar(); ligarPc(true); await esperar(); ligarPc(false); $('#ctlDialog').close();
  abrirSugestao(); await esperar(); $('#sugDialog').close(); compartilhar(t('Relatório do BanDoly'), 'x'); await esperar(); $('#partilha').close();
  store.set('tarefa', {ex:'n3-escada', modo:'praticar', vel:70, prof:'', msg:''}); renderTarefa(); await esperar(); store.set('tarefa', null); renderTarefa();
  $('#prGerar').click(); await esperar();
  contaUsuario = {id:'teste', email:'aluno@exemplo.com'}; contaUltima = new Date(); renderConta(); await esperar(); contaUsuario = null; contaUltima = null; renderConta();
  { const s0 = store.get('sessao', null), dias0 = JSON.stringify(state.progress.days); store.set('sessao', null); sessaoComecar(); await esperar();
    for(const n of [1,2,3]){ store.set('sessao', {...sessaoHoje(), feitas:n, res:sessaoHoje().plano.map(p=>sessaoTexto(p))}); sessaoJanela(); await esperar(); $('#sessDlg').close(); renderSessao(); await esperar(); }
    sessaoLargar(); store.set('sessao', s0); state.progress.days = JSON.parse(dias0); renderSessao(); go('inicio'); }
  abrirBoasVindas(); await esperar(); $('#boasVindas').close(); trilhaAberta = true; renderTrilha(); await esperar(); trilhaAberta = false;
  mcMostrar(69, 4, 0.1); await esperar(); mcMostrar(70, -30, 0.1); await esperar();
  avisar('<b>Conquista nova: Bisonoro</b>'); await esperar();
  // as aulas têm as três línguas no próprio roteiro (translate="no"): aqui só a lista e uma aula; o resto está nos testes das cenas
  await baixarArquivos(LICOES_ARQUIVOS); go('licoes'); palcoLicoes.lista(); await esperar(); palcoLicoes.abre(0); await esperar();
  go('desafios'); $('#fStart').click(); await esperar(); $('#sStart').click(); await esperar();
  $('[data-ch="pautabot"]').click(); $('#pStart').click(); await esperar();
  { const b = state.layout[pq.hand].find(x=>x[pq.dir]!==pq.target); pautaPress(b, b[pq.dir], pq.hand==='left'?pkL:pkR); } await esperar(); pq.round = 10; nextPauta(); await esperar();
  await carregarTeoria(); go('teoria');
  for(let i=0;i<TEORIA.length;i++){ abrirTopicoNoTeste(i); await esperar(); const T = tqTopicoCtx.teste; await responderTeoria(T.box, T.qz.qs[0], false); await esperar(); }
  pararRelogiosT(); go('desafios');
  go('qualnota'); ouvidoModo('som'); $('#eStart').click(); await esperar();
  { const b = state.layout[eq.hand].find(x=>x[eq.dir]!==eq.target); earPress(b, b[eq.dir], eq.hand==='left'?ekL:ekR); } await esperar();
  eq.round = 10; nextEar(); await esperar(); ouvidoModo('nome'); go('desafios'); $('[data-ch="find"]').click();
  go('melodias'); $('#scaleOpen').click(); $('#scGo').click(); $('#melMode').value='wait'; $('#melStart').click(); await esperar();
  { const c=pendingNotes()[0]; melPress(c.btn,c.midi,c.dir); } await esperar(); stopMelody();
  loadMelody('ode-duas'); $('#melStart').click(); await esperar(); stopMelody();
  // as três telas de Melodias, os dois erros do importador e o painel com cada escolha
  { const par = store.get('acadPartituras', []); repTela('estante'); await esperar(); $('#repOuvir').click(); await esperar(); repParar();
    repTela('importar'); await esperar(); await repRecebe(new File(['x'], 'a.pdf')); await esperar(); await repRecebe(new File(['x'], 'a.xml')); await esperar();
    $('#repExemplo').click(); for(let i=0;i<9;i++) await esperar(); repTela('estante'); await esperar();
    for(const id of ['suipacha', 'choclo-intro']){ loadMelody(id); await esperar(); $('#mfTrecho [data-v="1"]').click(); $('#mfTom [data-v="1"]').click(); await esperar(); }
    store.set('acadPartituras', par); rep.score = null; }
  go('acordes'); showChord(); $('#chTrain').click(); await esperar(); { chordPress(state.layout.left.find(b=>!notasDoAcorde(...ch.lista[0]).some(n=>n.pc===b[ch.dir]%12)), 'left'); } await esperar(); chSair(); $('#tcToca').click(); await esperar(); chSeqPara(); await esperar();
  // o palco: Livre com e sem notas, Melodias tocando e repetindo, a página de Suipacha e o Afinador
  go('teclado'); await esperar(); tkR.tocar(state.layout.right[3].id); await esperar(); tkR.soltar(state.layout.right[3].id); await esperar(); $('#tcLimpa').click(); await esperar(); tc.hist = null;
  await comTeclas(async () => { tpEscolhe(null); await esperar(); bate('KeyL'); await esperar(); bate('KeyL', 'keyup'); await esperar(); $('#tpMusicas').click(); await esperar(); $('#tpLista').close(); tpEscolhe(tpMontada('ode')); await esperar(); bate('KeyZ'); await esperar(); bate('KeyZ', 'keyup'); $('#tpLetras').click(); await esperar(); tpEscolhe(tpMontada('ode-duas')); await esperar(); tp.i = tp.mus.passos.length-1; tpVolta(tp.i); teclasDaVez().forEach(c=>{ bate(c); bate(c, 'keyup'); }); await esperar(); tpTempoComeca(); await esperar(); tpTempoFim(); await esperar(); tpPedaco([0, 8]); await esperar(); tp.i = 7; tpVolta(7); tp.erros = {}; teclasDaVez().forEach(c=>{ bate(c); bate(c, 'keyup'); }); await esperar(); }); go('teclado');
  rep.tela = 'estudo'; go('melodias'); loadMelody('suipacha'); $('#tcAj').click(); await esperar(); $('#tcAj').click(); repPoeTrecho(0); await esperar(); repPoeTrecho(-1); $('#tcTom').click(); await esperar(); $('#tcTom').click(); $('#tcPag').click(); await esperar(); $('#tcPaginaX').click();
  go('microfone'); for(const c of [0, 15, -15, 40, -40]){ mcUltima = null; mcMostrar(69, c, .1); await esperar(); }
  go('ritmo'); renderSteps();
  // Academia: os 7 níveis, as quatro etapas, dois tipos de erro, um relatório e a contagem do tempo
  go('academia');
  for(const n of ACADEMIA){ acadAbrirNivel(n.nivel); await esperar(); }
  carregarExercicio('n3-legato'); for(const b of $$('#acModo [data-etapa]')){ b.click(); await esperar(); } $('#acModo [data-modo="praticar"]').click(); $('#acAuto').checked = true; acadIniciar();
  { const e = acad.eventos[[...acad.pend][0]], b = state.layout[e.mao].find(x=>x[e.fole]!==e.midi); acadToque(b, b[e.fole], e.fole, akOf(e.mao)); }
  await esperar(); acadCompletar(); await esperar();
  carregarExercicio('n4-alternar'); $('#acAuto').checked = false; $('#acModo [data-modo="aprender"]').click(); acadIniciar();
  { const e = acad.eventos[[...acad.pend][0]], o = e.fole==='open'?'close':'open'; acadToque(e.botao, e.botao[o], o, akOf(e.mao)); }
  await esperar(); acadParar(); $('#acStart').click(); await esperar(); acadParar();
  carregarExercicio('n2-memorizar'); await esperar();
  carregarExercicio('n5-sincronia'); $('#acModo [data-modo="desafio"]').click(); $('#acStart').click(); await esperar(); acadParar();
  go('inicio'); await esperar();
}
for(const lang of ['es','en']) teste(`tradução completa (${lang}): nenhum texto em português na tela`, async () => {
  setLang(lang); await esperar(); await percorrerApp();
  const pt = textosEmPortugues(); setLang('pt'); await esperar();
  igual(pt.slice(0,40), []);
});
teste('voltar ao português restaura os textos originais', async () => {
  setLang('es'); await esperar(); setLang('pt'); await esperar();
  igual($('#subnav [data-v="licoes"]').textContent, 'Lições'); igual(document.documentElement.lang, 'pt-BR');
});
teste('formato de texto aceita palavras-chave em espanhol e inglês', () => {
  const m = parseMelody('title: X\nhand: left\nbpm: 90\nderecha: Do4 Re4\nizquierda: Do3:2');
  igual(m.title, 'X'); igual(m.bpm, 90); igual(m.hand, 'both');
  igual(m.notes.filter(n=>n.hand==='left').length, 1);
});
teste('t() traduz modelos com valores', () => {
  const l = state.lang; state.lang='es'; igual(t('Rodada {}/10 · Acertos: {}', 3, 2), 'Ronda 3/10 · Aciertos: 2');
  state.lang='en'; igual(t('Esse é {}.', 'E4'), 'That is E4.'); state.lang=l;
});

// Academia: toca o momento atual com o botão e o fole pedidos
function acadTocarCerto(){ const e = acad.eventos[[...acad.pend][0]]; acadToque(e.botao, e.botao[e.fole], e.fole, akOf(e.mao)); }
function acadCompletar(){ let n = 0; while(acad.rodando && n++ < 500) acadTocarCerto(); }
teste('Academia: os exercícios fazem o que a descrição promete', () => {
  // Abrindo e fechando: cada par é o mesmo botão, com notas diferentes nas duas direções
  for(let r = 0; r < 5; r++){ const evs = montarEventos(exercicioPorId('n1-direcao'));
    for(let i = 0; i < evs.length; i += 2){ ok(evs[i].botao === evs[i+1].botao, 'mesmo botão'); ok(evs[i].midi !== evs[i+1].midi, 'duas notas diferentes'); } }
  // Alternar a direção: a mesma nota abrindo e fechando, em botões diferentes
  const alt = montarEventos(exercicioPorId('n4-alternar'));
  for(let i = 0; i < alt.length; i += 2){ igual(alt[i].midi, alt[i+1].midi); ok(alt[i].botao !== alt[i+1].botao, 'botões diferentes'); ok(alt[i].fole !== alt[i+1].fole); }
  // nenhum exercício pede notas que soam juntas em direções diferentes do fole
  for(const ex of todosExercicios().filter(e=>!e.pendente)){ const evs = montarEventos(ex);
    for(const a of evs) for(const c of evs) if(a.k < c.k && c.inicio < a.inicio + a.duracao - 1e-6 && a.inicio < c.inicio + c.duracao - 1e-6) igual(a.fole, c.fole, ex.id); }
  // sem digitação definida, nenhum texto promete um dedo
  ok(!/dedo indicado|digitação guiada/.test(todosExercicios().map(e=>e.desc).join(' ')));
  // de memória, errar não entrega a nota pedida
  go('academia'); carregarExercicio('n2-memorizar'); $('#acModo [data-modo="aprender"]').click(); acadIniciar();
  const e = acad.eventos[0], outro = state.layout.right.find(b=>b.open !== e.midi);
  acadToque(outro, outro.open, 'open', {hand:'right'});
  ok(!$('#acFeed').textContent.includes(noteName(e.midi)), 'a mensagem de erro não diz a nota');
  acadParar(); carregarExercicio('n1-direita'); go('inicio');
});
teste('Academia: Memorize a sequência toca antes de esconder, sorteia e cresce a cada acerto', async () => {
  go('academia'); const p0 = JSON.stringify(state.progress.academia['n2-memorizar'] || null);
  carregarExercicio('n2-memorizar'); $('#acModo [data-modo="aprender"]').click();
  ok($('#acOuvirBtn').hidden, 'sem o botão Ouvir: o Começar já toca');
  ok($$('#acStrip .ac-lamp').every(c=>c.textContent.startsWith('?')), 'antes de ouvir, a sequência fica escondida');
  igual(acadComecarPorToque(), false, 'tocar um botão não pula a escuta');
  // a sequência: notas vizinhas, mão direita, fole abrindo, tamanho do progresso
  for(let i = 0; i < 20; i++){ const m = acadSequenciaMemoria(5);
    igual(m.notes.length, 5); ok(m.notes.every(n=>n.hand==='right' && n.force==='open'));
    ok(m.notes.every((n, k)=>!k || Math.abs(n.midi - m.notes[k-1].midi) <= 4), 'no máximo dois graus de distância'); }
  // Começar: primeiro o app toca, com a faixa à mostra
  $('#acStart').click();
  ok(acad.demo && !acad.rodando, 'Começar toca a sequência primeiro'); ok(!$$('#acStrip .ac-lamp')[0].textContent.startsWith('?'), 'enquanto toca, a faixa aparece');
  // depois da escuta, a faixa some e a vez é da pessoa
  acadParar(); acadIniciar();
  ok(acad.rodando && $$('#acStrip .ac-lamp').every(c=>c.textContent.startsWith('?')), 'tocando de memória, a faixa fica escondida');
  const antes = tamanhoMemoria(); acadCompletar(); await new Promise(r=>setTimeout(r, 10));
  igual(tamanhoMemoria(), Math.min(8, antes + 1), 'acertou tudo: a próxima tem uma nota a mais');
  ok(!$('#acRevisar'), 'sem "repetir o trecho com erros": a próxima é outra sequência');
  state.progress.academia['n2-memorizar'] = JSON.parse(p0); if(!state.progress.academia['n2-memorizar']) delete state.progress.academia['n2-memorizar'];
  saveProgress(); acadParar(); carregarExercicio('n1-direita'); go('inicio');
});
teste('Academia: exercícios funcionais nos 6 níveis, todos dentro do mapa', () => {
  // nível 7 = partituras importadas pelo usuário (começa vazio; testado em "Minhas partituras")
  igual(ACADEMIA.map(n=>n.nivel), [1,2,3,4,5,6,7]);
  for(const n of ACADEMIA.filter(n=>n.nivel<=6)){
    const f = n.exercicios.filter(e=>!e.pendente);
    if(f.length < 3) throw new Error('nível ' + n.nivel + ' com poucos exercícios');
    for(const e of f){
      const evs = montarEventos(e);
      if(evs.length < 4) throw new Error(e.id + ' sem notas suficientes');
      for(const v of evs) if(v.botao[v.fole]!==v.midi || !state.layout[v.mao].includes(v.botao)) throw new Error(e.id + ': nota fora do mapa');
    }
  }
});
teste('Academia: Aprender completo gera relatório e não afirma o dedo', () => {
  go('academia'); carregarExercicio('n2-sequencias'); $('#acModo [data-modo="aprender"]').click(); $('#acAuto').checked = true;
  acadIniciar(); acadCompletar();
  const rel = $('#acRelatorio').textContent;
  igual(/100%/.test(rel), true, 'precisão'); igual(/Dedilhado verificado/.test(rel), false, 'dedo verificado');
  igual(/não indica nem confere o dedo/.test(rel), true, 'sem dedo de referência'); go('inicio');
});
teste('Academia: o erro mostra a diferença entre o pedido e o tocado', () => {
  go('academia'); carregarExercicio('n4-alternar'); $('#acModo [data-modo="aprender"]').click(); $('#acAuto').checked = false;
  acadIniciar(); acadSetDir(acad.grupos[0].fole);
  const e = acad.eventos[[...acad.pend][0]], outro = e.fole==='open' ? 'close' : 'open';
  acadToque(e.botao, e.botao[outro], outro, akOf(e.mao));
  igual($('#acFeed').textContent, t('O botão é esse, com o fole {}. Vire o fole e toque de novo.', dirLabel(e.fole).toLowerCase()));
  const o = state.layout[e.mao].find(b=>rumo(b, e.botao)==='abaixo e à esquerda'); acadToque(o, o[e.fole], e.fole, akOf(e.mao));
  ok($('#acFeed').textContent.includes(t('O {} fica {}.', noteName(e.midi), t('abaixo e à esquerda'))), 'diz para que lado fica o certo'); acadParar(); go('inicio');
});
teste('Academia: dedo sugerido aparece no botão; com validador ele passa a ser verificado', () => {
  go('academia'); carregarExercicio('n2-indicado');
  acad.todos.forEach((e,i)=>{ e.dedo = 2 + i%2; e.alternativas = [3]; }); aplicarTrecho();
  $('#acModo [data-modo="aprender"]').click(); $('#acAuto').checked = true; acadIniciar();
  igual(document.querySelector('#acKbRight .key[data-dedo]') != null, true, 'número no botão');
  registrarValidadorDeDedos({dedoUsado: e => e.dedo}); acadCompletar();
  igual(/Dedilhado verificado: \d+ de \d+ certos/.test($('#acRelatorio').textContent), true);
  registrarValidadorDeDedos(null); go('inicio');
});
teste('formato de texto: dedo recomendado e alternativos (@)', () => {
  const m = parseMelody('Mi4:8/a@3,2~ Mi4:8 Ré4');
  igual([m.notes[0].dedo, m.notes[0].alt, m.notes[0].beats, m.notes[0].force, m.notes[1].dedo], [3, [2], 1, 'open', null]);
});
teste('tela Início leva à página própria de Doly Costa', () => {
  igual($('.doly-link').getAttribute('href').startsWith('doly-costa/'), true); // index.html no fim quando aberto do computador
});

/* ---------- Academia · Minhas partituras ---------- */
// MIDI mínimo, montado aqui: 120 BPM, Dó4 (semínima), pausa (semínima), Mi4 (mínima)
const midiTeste = () => {
  const faixa = [0,0xff,0x51,3,0x07,0xa1,0x20, 0,0x90,60,100, 0x83,0x60,0x80,60,64, 0x83,0x60,0x90,64,100, 0x87,0x40,0x80,64,64, 0,0xff,0x2f,0];
  const n = faixa.length;
  return new Uint8Array([0x4d,0x54,0x68,0x64, 0,0,0,6, 0,0, 0,1, 0x01,0xe0,
                         0x4d,0x54,0x72,0x6b, 0,0,(n>>8)&255,n&255, ...faixa]).buffer;
};
const transcreverTeste = () => melodyFromScore(parseMidi(midiTeste()), {part:0, staff:'1', pick:'high', hand:'right', fitOctave:false});
teste('MIDI: notas, pausa e andamento', () => {
  const s = parseMidi(midiTeste());
  igual(s.tempo, 120);
  igual(s.parts[0].notes.map(n=>[n.start, n.dur, n.midi]), [[0,1,60], [2,2,64]]);
  ok(/p:4/.test(transcreverTeste().text), 'a pausa entre as notas deve aparecer no texto');
});
teste('Minhas partituras: a partitura importada vira exercício com botão, fole e pausa', () => {
  const antes = minhasPartituras().length, exAntes = acad.ex.id;
  igual(salvarPartitura('Teste', transcreverTeste().text, 'teste.mid'), {notas:2, fora:0});
  igual(acad.ex.nivel, 7); igual(acad.todos.length, 2);
  ok(acad.todos.every(e=>e.botao && e.fole), 'cada nota precisa de botão e fole');
  igual(acad.todos[1].inicio, 2, 'a segunda nota começa depois da pausa');
  abrirTranscricao(true);
  ok($('#acTranscricao tr.pausa'), 'a transcrição mostra a pausa');
  igual($$('#acTranscricao tr[data-i]').length, 2);
  abrirTranscricao(false);
  const conf = window.confirm; window.confirm = () => true;
  removerPartitura(acad.ex.id); window.confirm = conf;
  igual(minhasPartituras().length, antes);
  carregarExercicio(exAntes);
});

/* ---------- Melodias: estante, importador e estudo (js/repertorio.js) ---------- */
const telaAberta = () => ['repEstante','repImportar','repEstudo'].filter(id=>!$('#'+id).hidden).join();
teste('Melodias: três telas, uma por vez; a aba volta para onde estava e, tocada de novo, abre a estante', () => {
  go('inicio'); rep.tela = 'estante'; go('melodias'); igual(telaAberta(), 'repEstante');
  $('.rep-mus[data-mel="cumparsita"]').click(); igual(telaAberta(), 'repEstudo'); igual(mel.cur.id, 'cumparsita');
  go('teclado'); go('melodias'); igual(telaAberta(), 'repEstudo', 'voltar de outra aba continua onde estava');
  go('melodias'); igual(telaAberta(), 'repEstante', 'tocar em Melodias de novo volta à estante');
  $('#scaleOpen').click(); igual(telaAberta(), 'repEstudo'); igual($('#scaleCard').style.display, 'block'); $('#scClose').click(); igual(telaAberta(), 'repEstante');
  $('#melNew').click(); igual($('#melEditor').style.display, 'block'); $('#melCancel').click(); igual(telaAberta(), 'repEstante');
  ok([...$$('.rep-mus .rep-n')].every(x=>/\d+ notas, \d+ trocas? de fole/.test(x.textContent)), 'os cartões contam notas e trocas');
  for(const id of ['repEstante','repImportar','repEstudo']) ok($$(`#${id} :is(.btn-vai,.btn-grande)`).length<=1, id + ': um verde só');
  ok($$('[data-estudo]').length>=14 && [...$$('[data-estudo]')].every(b=>indItens[b.dataset.estudo]), 'todo "Estude antes" leva a um estudo que existe');
  $('[data-estudo="acad-n3-legato"]').click(); igual(currentView, 'academia'); igual(acad.ex.id, 'n3-legato'); go('inicio');
});
teste('Suipacha: 16 compassos de dois tempos, um para cada compasso da página impressa', () => {
  igual(repCompassos(melodiaPronta('suipacha')), Array.from({length:17}, (_,i)=>i*2));
  igual(REP_PAPEL.suipacha.linhas.reduce((s,l)=>s+l[2].length-1, 0), 16);
  go('melodias'); loadMelody('suipacha'); repTela('estudo'); ok(!$('#tcPag').hidden, 'a página impressa a um toque'); $('#tcPag').click(); ok($('#tcPagina').open); $('#tcPaginaX').click(); ok(!$('#melPapel').hidden && $('#melStaff').style.display==='none', 'a página no lugar da pauta');
  const ultimo = mel.cur.notes.length-1; markCur(ultimo); ok($('#melPapel .rep-folha i.on'), 'o compasso acompanha'); igual(repCompassoDe(mel.cur.notes[ultimo].t), 15);
  markCur(-1); ok(!$('#melPapel .rep-folha i.on')); loadMelody('ode'); ok($('#tcPag').hidden, 'só Suipacha tem página'); go('inicio');
});
teste('Compassos: valem as barras da primeira mão; sem barras, de 4 em 4 tempos', () => {
  igual(repCompassos('título: x\nbpm: 90\ndireita: Dó4 Ré4 | Mi4:2 |\nesquerda: Dó3:1 |'), [0,2,4]);
  igual(repCompassos('title: x\nleft: C3:2 C3:2 |\nright: C4 D4 | E4 F4 |\nleft: C3:1 |'), [0,4,8]);
  igual(repCompassos('título: x\nDó4 Ré4 Mi4 Fá4 Sol4 Lá4'), [0,4,6]);
});
teste('Deixar mais fácil: trecho, mão, tom e velocidade refazem a música sem mudar a guardada', () => {
  const v0 = $('#melSpeed').value, vel = v=>{ $('#melSpeed').value = v; $('#melSpeed').dispatchEvent(new Event('input')); $('#melSpeed').dispatchEvent(new Event('change')); };
  go('melodias'); vel('100'); loadMelody('ode-duas'); const n = playableNotes().length, texto = mel.cur.text;
  ok(!$('#mfMaosBox').hidden); $('#mfMaos [data-v="right"]').click(); igual(mel.cur.hand, 'right'); ok(playableNotes().length<n && playableNotes().every(x=>x.hand==='right'));
  $('#mfTrecho [data-v="1"]').click(); igual(mel.cur.totalBeats, 32, 'a música continua inteira na paisagem'); igual(repVolta(), [16, 32]); igual(mel.pos, 16, 'começa no trecho'); igual($('#mfTrecho .on').textContent, '5–8');
  const rec = state.progress.melodies['ode-duas']; mel.running = true; finishMel('fim', 100); igual(state.progress.melodies['ode-duas'], rec, 'treino de um trecho não vira recorde');
  igual(mel.cur.text, texto, 'o texto guardado não muda');
  loadMelody('choclo-intro'); const a = playableNotes()[0].midi; ok($('#mfMaosBox').hidden, 'uma mão só: sem a escolha'); $('#mfTom [data-v="1"]').click();
  igual(playableNotes()[0].midi, a + mel.cur.semis); ok(mel.cur.semis!==0 && mel.cur.notes.every(x=>x.rest || x.btn), 'nenhuma nota se perde no tom novo');
  loadMelody('choclo-intro'); igual(mel.cur.semis, 0, 'abrir de novo volta ao original'); const t100 = countChanges(); vel('40'); ok(countChanges()>t100, 'mais devagar, mais trocas de fole'); ok(!$('#mfObs').hidden);
  vel(v0); loadMelody(BUILTIN_MELODIES[0].id); go('inicio');
});
teste('Importar: uma porta só, para MusicXML e MIDI; a Academia usa a mesma e volta com o exercício', async () => {
  const antes = store.get('acadPartituras', []), ex0 = acad.ex.id;
  igual($$('input[type=file][accept*=".mid"]').length, 1); ok(!$('#acImp') && !$('#melImport'));
  go('melodias'); $('[data-rep="importar"]').click(); igual(telaAberta(), 'repImportar');
  igual(await repRecebe(new File(['x'], 'tango.pdf')), null); ok(/PDF/.test($('#repMsg.erro').textContent) && telaAberta()==='repImportar', 'diz por que não abre');
  igual(await repRecebe(new File(['isto não é música'], 'errado.xml')), null); ok(/MusicXML/.test($('#repMsg.erro').textContent));
  igual(store.get('acadPartituras', []).length, antes.length, 'erro não guarda nada');
  $('#repExemplo').click(); for(let i=0; i<40 && telaAberta()!=='repEstudo'; i++) await esperar();
  igual(mel.cur.id, 'p-exemplo'); igual(mel.cur.hand, 'right', 'começa pela melodia'); $('#mfMaos [data-v="both"]').click(); igual(mel.cur.hand, 'both');
  await repRecebe(new File([repXml(melodiaPronta('ode-duas'), 2, 'Ode')], 'ode.musicxml'), 'p-exemplo'); igual(store.get('acadPartituras', []).length, antes.length+1, 'o exemplo não se repete');
  go('melodias'); ok(!$('#repSuas').hidden && $('#repSuasLista [data-mel="p-exemplo"]'), 'aparece em Suas músicas');
  go('academia'); $('#acImportar').click(); igual(telaAberta(), 'repImportar'); const id = await repRecebe(new File([midiTeste()], 'teste.mid'));
  igual(currentView, 'academia'); igual(acad.ex.id, id); ok(!$('#acTranscricao').hidden && $('#acImpMsg').textContent); abrirTranscricao(false); acMsg('');
  store.set('acadPartituras', antes); rep.score = null; carregarExercicio(ex0); loadMelody(BUILTIN_MELODIES[0].id); go('inicio');
});
teste('Importar: duas faixas de MIDI viram duas mãos, e a parte se troca enquanto a partitura está na memória', async () => {
  const antes = store.get('acadPartituras', []), ns = (g, st)=>[0,1,2,3].map(i=>({start:i, dur:1, midi:g+i, staff:st}));
  const parte = (name, g)=>({name, notes:ns(g, 1), measures:[0,4], staves:1, midi:true}), ler = lerPartitura;
  lerPartitura = async()=>({title:'Duas\nfaixas', tempo:90, parts:[parte('Canto', 72), parte('Baixo', 45)]});
  try{
    go('melodias'); const id = await repRecebe(new File(['x'], 'duas.mid')); igual($$('#mfParte option').length, 3); igual(mel.cur.title, 'Duas faixas'); igual(parseMelody(mel.cur.text).hand, 'both');
    $('#mfParte').value = '1'; $('#mfParte').onchange({target:$('#mfParte')}); igual(mel.cur.hand, 'left', 'a parte grave vai para a esquerda'); igual(minhasPartituras().find(p=>p.id===id).texto, mel.cur.text);
    loadMelody('ode'); ok($('#mfParteBox').hidden, 'outra música, outra história');
  } finally { lerPartitura = ler; store.set('acadPartituras', antes); rep.score = null; loadMelody(BUILTIN_MELODIES[0].id); go('inicio'); }
});
teste('Chacarera e estante: a melodia apoia em 1 e 4, a base em 3 e 5; um som por vez, e sair da aba para tudo', async () => {
  for(const k of [1,2]) igual([...$$(`.rep-lin[data-parte="${k}"] i`)].map((c,i)=>c.classList.contains('bate') ? i+1 : 0).filter(Boolean), REP_CHAC[k].tempos);
  go('inicio'); rep.tela = 'estante'; go('melodias'); await carregarSons(); $('#repChacToca').click(); ok($('#repChacToca').classList.contains('rodando'));
  $('#repOuvir').click(); ok(!$('#repChacToca').classList.contains('rodando') && $('#repOuvir').classList.contains('rodando'), 'um som por vez');
  go('teclado'); ok(!$('#repOuvir').classList.contains('rodando') && !rep.tempos.length && $('#repOuvir').textContent==='Ouvir'); go('inicio');
});

/* ---------- Execução ---------- */
(async () => {
  // os testes conferem textos em português: começa em pt mesmo se o navegador estiver em outro idioma
  setLang('pt'); await esperar();
  const linhas = [];
  // o executor abre a página em partes ao mesmo tempo: cada uma faz a sua fatia (window.__fatia = [qual, de quantas])
  const [qual, de] = window.__fatia || [0, 1], tam = Math.ceil(TESTES.length/de), meus = TESTES.slice(qual*tam, (qual+1)*tam)
    .filter(t=>!window.__so || t.nome.toLowerCase().includes(window.__so.toLowerCase()));
  for(const t of meus){
    console.log('TESTE ' + t.nome); // se a página travar, o executor diz em qual teste foi
    try{ await Promise.race([t.fn(), new Promise((_, nao)=>setTimeout(()=>nao(new Error('não terminou em 15 s')), 15000))]); linhas.push('OK     ' + t.nome); }
    catch(e){ linhas.push('FALHA  ' + t.nome + ' → ' + e.message); }
  }
  const falhas = linhas.filter(l=>l.startsWith('FALHA')).length;
  linhas.push(`FATIA ${meus.length - falhas}/${meus.length}`);
  const pre = document.createElement('pre'); pre.id = 'resultado-testes'; pre.textContent = linhas.join('\n');
  document.body.prepend(pre); document.title = 'TESTES-FIM';
})();

/* ---------- Etapa 3: áreas, caminho, conquistas, ouvido, notas caindo, microfone ---------- */
teste('navegação por áreas: cada área mostra só as suas abas e volta à última usada', () => {
  go('acordes');
  igual($('#nav [data-area].active').dataset.area, 'tocar');
  igual($$('#subnav [data-v]').filter(b=>!b.hidden).map(b=>b.dataset.v), ['teclado','melodias','acordes','microfone']);
  go('licoes'); $('#nav [data-area="tocar"]').click(); igual(currentView, 'acordes');
  igual($$('#subnav [data-area="aprender"]').map(b=>b.dataset.v), ['indice','estudo','academia','licoes','teoria']);
  go('teoria'); ok($('#subnav [data-v="teoria"]').classList.contains('active'), 'Teoria acende a própria aba'); go('licoes'); go('acordes');
  $('#nav [data-area="aprender"]').click(); igual(currentView, 'licoes');
  go('inicio'); ok($('#subnav').hidden, 'o Início não tem abas');
});
/* ---------- Mapas ---------- */
const mpEstado = ()=>{ const e = {modo:mp.modo, fole:mp.fole, nota:mp.nota, bot:mp.bot, pc:mp.pc, tipo:mp.tipo, harm:mp.harm, pos:{...mp.pos}, mao:mp.mao, repete:mp.repete}, v = tcVels.mapas; return ()=>{ mpPara(); tcCala(); Object.assign(mp, e); tcVels.mapas = v; go('teclado'); }; };
const mpAcesos = (h, d)=>state.layout[h].filter(b=>{ const e = mpTecla(h, b); return e && e.classList.contains('mp-'+d); });
teste('Mapas: área própria no menu, sem abas, com endereços para cada mapa', () => {
  const volta = mpEstado(); $('#nav [data-area="mapas"]').click(); igual(currentView, 'mapas'); ok($('#subnav').hidden, 'uma sala só');
  igual($$('#nav [data-area]').map(b=>b.dataset.area), ['inicio','aprender','tocar','mapas','treinar','professores']);
  go('inicio'); ok(mpPeloEndereco('mapa-acordes-7-dom7')); igual([currentView, mp.modo, mp.pc, mp.tipo], ['mapas', 'acordes', 7, 'dom7']); igual($('#mpTit').textContent, chordName(7, 'dom7'));
  ok(mpPeloEndereco('mapa-escalas-9-harmonica')); igual([mp.modo, mpEsc()], ['escalas', 'harmonica']);
  ok(mpPeloEndereco('mapa-notas') && !mpPeloEndereco('mapa-xis') && !mpPeloEndereco('mapas')); igual(mp.modo, 'notas');
  mpPeloEndereco('mapa-acordes-99-dom7'); ok(mp.pc<12, 'endereço estragado não quebra'); volta();
});
teste('Mapas: a nota acende todos os botões que a dão, e o botão mostra as suas duas notas', () => {
  const volta = mpEstado(); go('mapas'); mpMapa('notas'); mpFole('both');
  for(const m of [38, 60, 67, 85]){ mp.mao = 'right'; mpNota(m); // no celular só a mão da tela está desenhada: conta as desenhadas
    for(const h of ['left','right']) if(!mp.k[h].pendente) for(const d of ['open','close']) igual(mpAcesos(h, d).map(b=>b.id), state.layout[h].filter(b=>b[d]===m).map(b=>b.id), `${noteName(m)} ${h} ${d}`);
    igual($$('#mpOnde li').length, ['left','right'].reduce((s, h)=>s + state.layout[h].reduce((q, b)=>q + (b.open===m) + (b.close===m), 0), 0), 'a lista diz todos os lugares'); }
  mpFole('open'); $$('#mpKD .key,#mpKE .key').forEach(k=>ok(/^[^\d]+\d$/.test(k.textContent.trim()), 'todo botão com nome e oitava: '+k.textContent));
  mpFole('both'); const b = state.layout.right[5]; mpBotao(b, 'right'); ok($('#mpTit').textContent.includes(noteName(b.open)) && $('#mpTit').textContent.includes(noteName(b.close)));
  ok(mp.piano[b.open].classList.contains('mp-open') && mp.piano[b.close].classList.contains('mp-close'), 'o piano mostra as duas'); volta();
});
teste('Mapas: o acorde acende só notas dele, a volta leva ao IV e ao V7, e a posição troca a forma', () => {
  const volta = mpEstado(); go('mapas'); mpFole('open');
  for(const [pc, tipo] of [[0,'maior'],[9,'menor'],[3,'dom7'],[8,'maior']]){ mpMapa('acordes', pc, tipo); mp.fole = 'open'; mpPinta(); const pcs = CHORD_TYPES[tipo].iv.map(i=>(pc+i) % 12);
    for(const h of ['left','right']) if(!mp.k[h].pendente){ const A = mpAcesos(h, 'open'); ok(A.length>=3 && A.every(b=>pcs.includes(b.open % 12)), chordName(pc, tipo)); igual(A.map(b=>b.id).sort(), chordVoicings(h, 'open', pc, tipo)[0].btns.map(b=>b.id).sort()); } }
  ok($$('#mpKD .key').some(k=>k.textContent.startsWith(rootName(3))), 'grafia do acorde: Mi♭, e não Ré♯');
  igual(mpVolta({pc:9, tipo:'menor'}), [[9,'menor'],[2,'menor'],[4,'dom7']]); igual(mpVolta({pc:7, tipo:'dom7'}), [[7,'maior'],[0,'maior'],[2,'dom7']]);
  mpMapa('acordes', 9, 'menor'); igual($$('#mpRoda .mp-fat.par').length, 2, 'dois acordes ligados ao escolhido'); igual($$('#mpRoda .mp-fat').length, 36);
  const antes = mpForma('right', 'open').v.btns.map(b=>b.id).join(); $('#mpPosD [data-p="1"]').click(); ok(mpForma('right', 'open').v.btns.map(b=>b.id).join()!==antes, 'outra posição'); volta();
});
teste('Mapas: a escala é a mesma das páginas abertas e a harmônica sobe o 7º grau', () => {
  const volta = mpEstado(); go('mapas'); mpMapa('escalas', 9, 'menor'); mpFole('open'); ok(!$('#mpHarmL').hidden, 'nos menores há a harmônica');
  const nat = mpCaminho('right', 'open').map(n=>n.midi); $('#mpHarm').click(); const har = mpCaminho('right', 'open').map(n=>n.midi); igual(har.map((m, i)=>m - nat[i]), [0,0,0,0,0,0,1,0]);
  mpMapa('escalas', 5, 'maior'); ok($('#mpHarmL').hidden, 'no maior não');
  for(let pc=0; pc<12; pc++) for(const h of ['left','right']) for(const d of ['open','close']){ mp.pc = pc; const L = mpCaminho(h, d); igual(L.length, 8); ok(L.every(n=>n.btn[n.dir]===n.midi && (n.dir===d || !state.layout[h].some(b=>b[d]===n.midi))), 'o fole só vira onde a nota não existe'); }
  volta();
});
teste('Mapas: Ouvir toca na velocidade escolhida, repete e para', async () => {
  const volta = mpEstado(), orig = tcSoa, sons = []; await carregarSons(); go('mapas'); mpMapa('escalas', 0, 'maior'); mpFole('open'); mp.repete = false;
  igual($$('#mpVels button').map(b=>+b.dataset.v), [.5, .75, 1, 1.5, 2]); $('#mpVels [data-v="2"]').click(); igual(mpVel(), 2); igual(store.get('tcVels', {}).mapas, 2, 'guarda a velocidade');
  tcSoa = (m, s)=>{ sons.push([performance.now(), m, s]); };
  try{
    $('#mpOuvir').click(); await new Promise(r=>setTimeout(r, 900)); ok($('#mpOuvir').classList.contains('rodando') && sons.length>=3, 'toca'); ok($('#mpSala .key.mp-agora'), 'mostra a nota da vez');
    const passo = (sons[2][0] - sons[0][0])/2; ok(passo>200 && passo<320, 'a 2× cada nota dura 250 ms: '+passo); ok(Math.abs(sons[0][2] - .235)<.01, 'e o som encurta junto');
    $('#mpOuvir').click(); const n = sons.length; await new Promise(r=>setTimeout(r, 400)); igual(sons.length, n, 'parou'); ok(!$('#mpSala .mp-agora') && !mp.toca);
    mpMapa('acordes', 9, 'menor'); igual(mpPassos.length, 0); mp.casa = {pc:9, tipo:'menor'}; igual(mpPassos().ida.length, 3); mp.casa = null;
    $('#mpOuvir').click(); await new Promise(r=>setTimeout(r, 900)); igual([mp.pc, mp.tipo], [2, 'menor'], 'a volta foi ao segundo acorde'); go('teclado'); ok(!mp.toca && mp.pc===9, 'sair da sala para e volta ao acorde escolhido');
  } finally { tcSoa = orig; volta(); store.set('tcVels', tcVels); }
});
teste('caminho de estudo segue as respostas das perguntas iniciais', () => {
  const antes = store.get('perfilAluno', null);
  store.set('perfilAluno', {exp:'bandoneon', inst:'sim', obj:'conhecer'});
  let ids = etapasDoAluno().map(e=>e.id);
  ok(!ids.includes('conhecer') && !ids.includes('teclado') && !ids.includes('duas'), ids.join());
  ok(ids.includes('microfone')); igual(etapasDoAluno().pop().t, 'Quem inspirou o nome');
  store.set('perfilAluno', {exp:'nunca', inst:'nao', obj:'tango'});
  ids = etapasDoAluno().map(e=>e.id);
  ok(ids.includes('conhecer') && !ids.includes('microfone') && ids.includes('duas'));
  renderTrilha(); igual($$('#trilha .etapa').length, ids.length); ok($('#trilha .etapa.atual') || $$('#trilha .etapa.feita').length===ids.length);
  store.set('perfilAluno', antes);
});
teste('treino de ouvido: acerto conta ponto e o erro diz se é mais aguda ou mais grave', () => {
  go('qualnota'); ouvidoModo('som'); $('#eStart').click();
  const k = eq.hand==='left' ? ekL : ekR, errado = state.layout[eq.hand].find(b=>b[eq.dir]!==eq.target);
  earPress(errado, errado[eq.dir], k); ok(/mais (aguda|grave)/.test($('#eFeed').textContent), $('#eFeed').textContent);
  igual(eq.errors, 1);
  eq.errors = 0; earPress(eq.answer, eq.target, k); igual(eq.score, 1); igual(eq.round, 1);
  pararEar(); ouvidoModo('nome');
});
teste('conquistas: recorde novo ganha a insígnia e o cartão de compartilhar tem 1080 px', () => {
  const antes = state.progress.find, tinha = state.progress.insignias.memoria;
  delete state.progress.insignias.memoria; state.progress.find = 8; saveProgress();
  ok(state.progress.insignias.memoria, 'insígnia registrada');
  go('perfil'); ok($('#insignias .insignia.ganha [data-partilhar="memoria"]'), 'botão de compartilhar');
  igual(desenharCartao(INSIGNIAS.find(x=>x.id==='memoria')).width, 1080);
  state.progress.find = antes; if(tinha) state.progress.insignias.memoria = tinha; else delete state.progress.insignias.memoria;
  saveProgress(); go('inicio');
});
/* ---------- Aulas em cena (js/cenas.js): Lições e Teoria ---------- */
// Guarda o progresso das aulas e devolve uma função que põe tudo de volta
function guardaAulas(){
  const rv = JSON.stringify(state.progress.revisao || {}), dia = store.get('revisaDia', null), ta = JSON.stringify(state.progress.tarefas), l = JSON.stringify(state.progress.lessons), te = JSON.stringify(state.progress.teoria), c = store.get('cenas', null), le = store.get('leitura', null), ling = state.lang;
  return ()=>{ state.progress.revisao = JSON.parse(rv); store.set('revisaDia', dia); state.progress.tarefas = JSON.parse(ta); state.progress.lessons = JSON.parse(l); state.progress.teoria = JSON.parse(te); saveProgress(); store.set('cenas', c); store.set('leitura', le); cnLetra(1); if(state.lang!==ling){ state.lang = ling; rerenderTextos(); } go('inicio'); };
}
const abreLicoes = async () => { await baixarArquivos(LICOES_ARQUIVOS); go('licoes'); await esperar(); };
const botaoCena = (raiz, m) => [...raiz.querySelectorAll('.cn-teclas .ct:not(.fora)')].find(k=>k.textContent===noteName(m));
teste('aulas em cena: toda cena monta nos três idiomas, com título e sem português sobrando', async () => {
  await carregarTeoria(); await abreLicoes(); go('teoria'); await esperar(); const volta = guardaAulas(), erros = [];
  igual(LICOES_CENAS.length, LESSONS.length); igual(Object.keys(TEORIA_CENAS).sort(), TEORIA.map(x=>x.id).sort());
  for(const l of ['pt','es','en']){
    state.lang = l;
    for(const [aba, P] of [['licoes', palcoLicoes], ['teoria', palcoTeoria]]){
      go(aba);
      for(let i=0; i<P.cfg.total; i++){ P.abre(i); let n = 0;
        for(let k=0; k<P.cenas.length; k++){ P.vai(k); const h = P.raiz.querySelector('.cn-texto .cn-h'), onde = `${aba} ${i+1}, cena ${k+1} (${l})`; n++;
          ok(h && h.textContent.trim(), onde + ': título'); const tx = P.raiz.querySelector('.cn-texto').textContent;
          if(/undefined|NaN|\{\}|\[object|\[\d/.test(tx)) erros.push(onde + ': ' + tx.slice(0, 80));
          if(l!=='pt' && PARECE_PT.test(tx + P.peca.el.textContent)) erros.push(onde + ' em português: ' + (tx + P.peca.el.textContent).match(new RegExp('.{0,20}(?:' + PARECE_PT.source + ').{0,20}'))[0]); }
        ok(n >= 4, `${aba} ${i+1}: pelo menos quatro cenas`); }
      pararRelogiosT();
    }
  }
  volta(); igual(erros, []);
});
teste('aulas em cena: a tarefa pede a nota certa, as perguntas concluem a lição e pular não conta como feita', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz; delete state.progress.lessons[0]; state.progress.revisao = {};
  P.abre(0); P.vai(4); const errado = botaoCena(r, 72), certo = botaoCena(r, 69);
  errado.click(); ok(r.querySelector('.cn-pq').classList.contains('nao') && r.querySelector('.cn-pq').textContent.includes(noteName(72)), 'diz qual nota era');
  certo.click(); ok(!r.querySelector('.cn-pq').classList.contains('nao'), 'a certa vira lilás');
  P.vai(P.cenas.length - 1); ok(!state.progress.lessons[0], 'ver o fim não conclui'); ok(r.querySelector('.cn-texto').textContent.includes('Faltam 2 respostas'), 'diz o que falta');
  P.vai(5); const paises = r.querySelectorAll('.cm-pais'), a = LESSONS[0].quiz[0].a; paises[(a+1) % paises.length].dispatchEvent(new MouseEvent('click', {bubbles:true})); ok(!P.ok.has(5), 'país errado não conta');
  paises[a].dispatchEvent(new MouseEvent('click', {bubbles:true})); ok(P.ok.has(5), 'país certo');
  P.vai(6); r.querySelector(`.cn-faixas button[data-k="${LESSONS[0].quiz[1].a}"]`).click(); ok(state.progress.lessons[0], 'com as duas perguntas, a lição conta');
  P.vai(P.cenas.length - 1); r.querySelector('.cn-acoes .btn-vai').click(); igual(curLesson, 1, 'o verde leva à próxima'); igual(P.n, 0);
  volta();
});
teste('aulas em cena: na lista, o que falta fica à vista e há um verde só; Continuar volta para a mesma cena', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz; state.progress.lessons = {0:true};
  P.abre(1, 2); P.lista(); igual(r.querySelectorAll('.cn-rol [data-i]').length, LESSONS.length, 'todas as lições'); igual(r.querySelectorAll('.cn-rol .feito').length, 1);
  igual($$('#v-licoes .btn-vai').filter(b=>b.offsetParent).length, 1, 'um verde só'); r.querySelector('.cn-segue').click(); igual([P.modo, P.i, P.n], ['cena', 1, 2]);
  go('teclado'); go('licoes'); igual([P.modo, P.i, P.n], ['cena', 1, 2], 'sair e voltar não perde o lugar'); volta();
});
teste('aulas em cena: o texto completo aparece de verdade, as notas tocam e a letra e a noite ficam guardadas', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz;
  P.abre(4); r.querySelector('.cn-abre-ler').click(); const art = r.querySelector('.cn-ler article');
  ok(art.offsetHeight > 100, 'a leitura está na tela'); ok(art.textContent.includes('sistema de duas pautas'), 'o texto inteiro da lição');
  const notas = [...art.querySelectorAll('.cn-toca')]; igual(notas.slice(0, 5).map(b=>+b.dataset.ms), [64, 67, 71, 74, 77], 'as linhas da clave de sol'); igual(notas.slice(5, 10).map(b=>+b.dataset.ms), [43, 47, 50, 53, 57], 'as da clave de fá');
  const px = ()=>parseFloat(getComputedStyle(art).fontSize), antes = px(); r.querySelectorAll('.cn-tam')[2].click(); ok(px() > antes*1.3, 'a letra cresce'); igual(store.get('leitura').letra, 3);
  r.querySelector('.cn-noite').click(); ok(store.get('leitura').noite, 'a noite fica guardada'); r.querySelector('.cn-noite').click();
  r.querySelector('.cn-ler-sai').click(); igual(P.modo, 'cena'); volta();
});
teste('aulas em cena: os teclados mostram sempre o nome das notas, e o teclado do computador toca neles', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes; P.abre(2, 1);
  igual([...P.raiz.querySelectorAll('.cn-teclas .ct:not(.fora)')].filter(k=>!k.textContent.trim()).length, 0, 'nenhum botão sem nome');
  const k = tecladoVisivel('right'); ok(k && k.el.classList.contains('cn-teclas'), 'o teclado da cena é o da vez'); k.tocar(state.layout.right[3].id, .8); ok(P.raiz.querySelector('.cn-pq').textContent.length > 3, 'a cena responde');
  go('inicio'); igual(allKeyboards.filter(x=>x.el.classList && x.el.classList.contains('cn-teclas')).length, 0, 'fora da aba, ele sai da conta'); volta();
});
teste('aulas: toda resposta errada tem o seu comentário nas três línguas, e as opções mudam de lugar', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes; igual(LICOES_ERROS.length, LESSONS.length); const tres = (x, onde)=>ok(Array.isArray(x) && x.length===3 && x.every(y=>y && y.trim()), onde);
  LESSONS.forEach((L, i)=>L.quiz.forEach((q, k)=>{ const E = LICOES_ERROS[i][k], s = LICOES_CENAS[i].find(x=>x.q===k), onde = `lição ${i+1}, pergunta ${k+1}`;
    if(s.toca){ tres(E.outra, onde); Object.keys(E).forEach(c=>{ tres(E[c], onde); ok(!s.toca.includes(+c), onde + ': comentário numa nota certa'); }); }
    else { igual(E.length, q.o.length, onde); E.forEach((x, j)=>{ if(j===q.a) igual(x, null, onde + ': a certa não tem comentário de erro'); else tres(x, onde + `, opção ${j+1}`); }); } }));
  const n = LICOES_CENAS[5].findIndex(s=>s.q===0), lugares = new Set(); for(let v=0; v<30; v++){ P.abre(5, n); lugares.add([...P.raiz.querySelectorAll('.cn-faixas button')].findIndex(b=>+b.dataset.k===LESSONS[5].quiz[0].a)); } ok(lugares.size > 1, 'a certa não fica sempre no mesmo lugar');
  P.raiz.querySelector('.cn-faixas button[data-k="3"]').click(); igual(P.raiz.querySelector('.cn-pq').textContent, LICOES_ERROS[5][0][3][0]); volta();
});
teste('aulas: a pergunta tocada aceita as notas em qualquer ordem e explica a errada', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz; delete state.progress.lessons[8]; P.abre(8, LICOES_CENAS[8].findIndex(s=>s.toca)); const toca = pc=>[...r.querySelectorAll('.cn-teclas .ct:not(.fora)')].find(k=>k.textContent.replace(/\d$/, '')===noteName(pc + 60).replace(/\d$/, '')).click();
  toca(1); ok(r.querySelector('.cn-pq').textContent.includes('Lá maior'), 'Dó♯: explica que vira maior'); toca(4); ok(r.querySelector('.cn-pq').textContent.includes('1 de 3')); toca(9); ok(!P.ok.has(P.n)); toca(0); ok(P.ok.has(P.n), 'com as três, conta'); volta();
});
teste('aulas: o microfone vale como o botão da nota, só quando a cena pede uma nota e o app está calado', async () => {
  await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes; delete state.progress.tarefas[0]; P.abre(0, 4); const antes = cnMic.mudoAte;
  ok(cnMic.f, 'a cena da tarefa ouve'); cnMic.mudoAte = performance.now() + 5000; onMicNote(69); ok(!state.progress.tarefas[0], 'com o app soando, não conta');
  cnMic.mudoAte = 0; onMicNote(72); ok(!state.progress.tarefas[0]); ok(!P.raiz.querySelector('.cn-pq').classList.contains('nao'), 'nota errada no microfone não vira erro'); onMicNote(69); ok(state.progress.tarefas[0], 'o Lá conta');
  P.vai(1); ok(!cnMic.f && !cnMic.dono, 'fora da cena, ninguém ouve'); cnMic.mudoAte = antes; volta();
});
teste('aulas: a lâmpada enfraquece, a revisão volta no dia certo e não tira a aula das feitas', async () => {
  await carregarTeoria(); await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz; state.progress.lessons = {0:true, 1:true}; state.progress.revisao = {}; store.set('revisaDia', {}); store.set('cenas', {});
  P.lista(); ok(revLe('l0') && revLe('l1') && !revLe('l2'), 'as feitas ganham lâmpada'); igual(revDevidas(P.cfg).length, 0, 'ninguém vence no primeiro dia'); ok(!r.querySelector('.cn-revisa'));
  revPoe('l0', 1, diaN() - 3); revPoe('l1', 2, diaN() - 2); igual(revDevidas(P.cfg), [0], 'três dias depois, a primeira volta'); ok(revLuz('l0') < revLuz('l1') && revLuz('l1') < 1);
  P.lista(); r.querySelector('.cn-segue').click(); ok(P.rev && P.cenas.length===1, 'aquecimento antes da aula nova'); igual(store.get('cenas'), {}, 'o aquecimento não muda onde a pessoa parou');
  const o = P.atual().o; if(P.atual().v==='mapa') r.querySelectorAll('.cm-pais')[o.a].dispatchEvent(new MouseEvent('click', {bubbles:true})); else r.querySelector(`.cn-faixas button[data-k="${o.a}"]`).click();
  igual(revLe('l0'), {dia:diaN(), k:2}, 'acertar de primeira: a luz dura mais'); r.querySelector('.cn-prox').click(); igual([P.i, P.n, P.rev], [2, 0, null], 'e a aula começa');
  revPoe('l0', 3, diaN() - 20); P.revisa([{i:0, cena:()=>P.cfg.revisao(0, d=>{ revPoe('l0', d ? 4 : 0); return 'x'; })}], ()=>P.lista()); const p = P.atual().o; const errada = p.ops.findIndex((_, k)=>k!==p.a);
  if(P.atual().v==='mapa'){ const q = r.querySelectorAll('.cm-pais'); q[errada].dispatchEvent(new MouseEvent('click', {bubbles:true})); q[p.a].dispatchEvent(new MouseEvent('click', {bubbles:true})); } else { r.querySelector(`.cn-faixas button[data-k="${errada}"]`).click(); r.querySelector(`.cn-faixas button[data-k="${p.a}"]`).click(); }
  igual(revFalta('l0'), 1, 'errar: volta amanhã'); ok(state.progress.lessons[0], 'a lição continua feita'); P.lista(); ok(!P.rev);
  go('teoria'); await esperar(); for(let i=0; i<TEORIA.length; i++) for(let k=0; k<4; k++){ const c = palcoTeoria.cfg.revisao(i, ()=>''); ok(c && c.h() && c.o.ops[c.o.a]!=null, `${TEORIA[i].id}: há pergunta para revisar`); } volta();
});
teste('aulas: juntar dois aparelhos fica com a revisão mais recente', () => {
  const j = juntarProgresso({revisao:{l0:208091, l1:208104}}, {revisao:{l0:208100, l2:208110}}); igual(j.revisao, {l0:208100, l1:208104, l2:208110});
});
teste('teoria: os trechos de música dizem a verdade, nota por nota', async () => {
  await carregarTeoria(); const er = [];
  for(const id in MUSICA_TEORIA){ const o = MUSICA_TEORIA[id], T = cnTrecho(o), pcs = c=>new Set(T.notas.filter(n=>n.t >= c[0] - EPS && n.t < c[1] - EPS).map(n=>n.midi%12)), dito = s=>[...String(s).matchAll(/\[b?(\d+)\]/g)].map(m=>+m[1]%12);
    ok(TEORIA.some(x=>x.id===id), id); if(!T.notas.length) er.push(id + ': trecho vazio');
    for(const l of [0,1,2]){ dito(o.t[l]).forEach(p=>{ if(!pcs(o.c).has(p)) er.push(`${id}: o texto cita ${p} fora do trecho`); }); igual(dito(o.t[l]), dito(o.t[0]), id); }
    for(const m of o.marcas){ if(m.c[0] < o.c[0] || m.c[1] > o.c[1] || !pcs(m.c).size) er.push(`${id}: marca fora do trecho`); for(const l of [0,1,2]) igual(dito(m.d[l]), dito(m.d[0]), id); dito(m.d[0]).slice(0, 1).forEach(p=>{ if(!pcs(m.c).has(p)) er.push(`${id}: a marca cita ${p}, que não soa nela`); }); if(m.ac && id!=='cadencias') pcs(m.c).forEach(p=>{ if(!m.ac.some(a=>a%12===p)) er.push(`${id}: ${p} não é do acorde da marca`); }); } }
  igual(er, []); const cinco = cnTrecho(MUSICA_TEORIA.notas).notas; igual([...new Set(cinco.map(n=>n.midi))].sort(), [60, 62, 64, 65, 67]); igual(new Set(cnTrecho(MUSICA_TEORIA.menores).notas.map(n=>n.midi%12)).size, 7, 'as sete da menor harmônica');
});
teste('aulas: as palavras do glossário se explicam no toque, as pontes levam à outra aba e o fim resume', async () => {
  await carregarTeoria(); await abreLicoes(); const volta = guardaAulas(), P = palcoLicoes, r = P.raiz; GLOSSARIO.forEach(g=>ok([g.re, g.t, g.d].every(x=>x.length===3 && x.every(Boolean)), g.t[0]));
  P.abre(0); const b = r.querySelector('.cn-p .cn-termo'); ok(b, 'palheta livre'); b.click(); ok(r.querySelector('.cn-verbete').textContent.includes('lâmina')); igual(b.getAttribute('aria-expanded'), 'true'); b.click(); ok(!r.querySelector('.cn-verbete'), 'outro toque fecha');
  state.progress.lessons = {}; P.abre(3, 99); igual(r.querySelectorAll('.cr-ideias button').length, P.cenas.filter(s=>!s.fim && !s.exige).length); igual(r.querySelectorAll('.cr-lamp').length, 2); igual(r.querySelectorAll('.cr-lamp.on').length, 0); r.querySelector('.cr-lamp').click(); ok(P.atual().exige, 'a lâmpada apagada leva à pergunta');
  for(const p of PONTES){ ok(cnPonteLicao(p.l) && cnPonteTeoria(p.t) && TEORIA.some(x=>x.id===p.t)); state.progress.lessons = {}; ok(!cnAntesTeoria(p.t)); state.progress.lessons = {[p.l]:true}; ok(cnAntesTeoria(p.t)); } volta();
});
teste('notas caindo desenham a melodia no quadro', () => {
  go('melodias'); loadMelody('ode'); $('#melRollOn').checked = true; $('#melRollOn').dispatchEvent(new Event('change'));
  rollQuadro(); ok($('#melRollCv').width > 0, 'o quadro tem tamanho');
  $('#melRollOn').checked = false; $('#melRollOn').dispatchEvent(new Event('change')); go('inicio');
});
teste('Bandoneon real: a nota ouvida acende os botões que dão essa nota', () => {
  go('microfone'); ok(!$('#mcDir') && !$('.mc-menu .menu-seg'), 'o Afinador não pede a direção do fole');
  mcUltima = null; mcMostrar(69, 3, 0.1);
  igual($('#mcNota').textContent, noteName(69));
  // sem escolher o fole: a nota acende onde sai abrindo (azul) e onde sai fechando (laranja), com o nome nos botões acesos
  ok($('#mcRight .key.mc-abre') && $('#mcRight .key.mc-fecha'), 'as duas direções acesas');
  ok($$('#mcRight .key.mc-abre, #mcRight .key.mc-fecha').every(k=>!state.showLabels || k.textContent.replace(/-?\d/g,'')===noteName(69).replace(/-?\d/g,'')), 'os botões acesos mostram o nome da nota ouvida');
  ok(/abrindo/.test($('#mcOnde').textContent) && /fechando/.test($('#mcOnde').textContent), 'diz quantos botões em cada direção');
  ok($('#mcAfinador').classList.contains('afinado'));
  go('inicio');
});
teste('Afinador: com "Nomes das notas" ligado, todo botão mostra as duas notas (abrindo e fechando)', () => {
  const antes = state.showLabels; go('microfone'); mcUltima = null; mcAcesos = {}; mcMostrar(null); setMostrarNomes(true);
  const b = state.layout.right.find(x=>x.open!==x.close), k = $$('#mcRight .key')[state.layout.right.indexOf(b)];
  igual(k.querySelector('.mc-duas .a').textContent, noteName(b.open), 'a nota de abrindo em cima');
  igual(k.querySelector('.mc-duas .f').textContent, noteName(b.close), 'a de fechando embaixo');
  const i = state.layout.right.findIndex(x=>x.open===x.close); if(i >= 0) igual($$('#mcRight .key')[i].textContent, noteName(state.layout.right[i].open), 'nota igual nas duas direções: um nome só');
  mcMostrar(b.open, 0, 0.1); ok(!k.querySelector('.mc-duas') && k.textContent===noteName(b.open), 'aceso: só a nota ouvida');
  setMostrarNomes(false); igual(k.textContent, '', 'desligado: sem nomes');
  setMostrarNomes(antes); mcUltima = null; mcAcesos = {}; go('inicio');
});
teste('vibração e animações: Ajustes liga e desliga', () => {
  $('#movSel').value = 'reduzido'; $('#movSel').dispatchEvent(new Event('change')); ok(document.documentElement.classList.contains('sem-mov'));
  $('#movSel').value = 'normal'; $('#movSel').dispatchEvent(new Event('change'));
  igual(document.documentElement.classList.contains('sem-mov'), movReduzido());
});

teste('Academia: tocar o botão aceso começa o exercício com a nota mostrada', () => {
  go('academia'); carregarExercicio('n1-direita'); $('#acModo [data-modo="aprender"]').click(); $('#acAuto').checked = true;
  ok(!acad.rodando, 'ainda parado');
  const e = acad.eventos[acad.grupos[0].ks[0]];
  ok(document.querySelector(`#acKbRight .key.guia`), 'o primeiro botão já está aceso antes de começar');
  acadToque(e.botao, e.botao[e.fole], e.fole, akOf(e.mao));
  ok(acad.rodando, 'começou'); igual(acad.g, 1, 'avançou para a segunda nota'); ok(acad.res[0].ok, 'a primeira nota contou');
  ok($('#acStrip .ac-lamp.vez').dataset.g==='1' && $('#acStrip .ac-lamp').classList.contains('l1'), 'a primeira lâmpada enfraqueceu e a vez passou para a segunda');
  acadParar(); go('inicio');
});
teste('Academia: dicas de posição vêm do mapa e nunca citam um dedo', () => {
  go('academia'); carregarExercicio('n3-escada');
  for(let i=0;i<acad.grupos.length;i++){
    const ds = dicasPosicao(i); ok(ds.length>0, 'momento '+i+' sem dica');
    ok(ds.every(d=>!/dedo/i.test(d.txt)), ds.map(d=>d.txt).join(' | '));
  }
  go('inicio');
});

/* ---------- Controles: teclado do computador, MIDI, pressão; professores; sugestão ---------- */
teste('teclado do computador: o mapa padrão cobre as duas mãos e a tecla toca o botão', () => {
  const mapa = mapaPcPadrao(), botoes = Object.values(mapa);
  ok(botoes.filter(b=>b.mao==='left').length >= 18 && botoes.filter(b=>b.mao==='right').length >= 24, 'teclas mapeadas');
  igual(new Set(botoes.map(b=>b.mao+b.id)).size, botoes.length, 'uma tecla por botão');
  go('teclado'); const antes = pc.ligado, mapaAntes = pc.mapa; pc.mapa = mapa; ligarPc(true);
  const cod = Object.keys(mapa).find(c=>mapa[c].mao==='right'), alvo = mapa[cod];
  document.dispatchEvent(new KeyboardEvent('keydown', {code:cod, bubbles:true}));
  ok(tkR.held.has(alvo.id), 'botão apertado'); ok(document.querySelector(`#kbRight .key[data-tecla]`), 'letra da tecla no botão');
  document.dispatchEvent(new KeyboardEvent('keyup', {code:cod, bubbles:true}));
  ok(!tkR.held.has(alvo.id), 'botão solto');
  pc.mapa = mapaAntes; ligarPc(antes); go('inicio');
});
teste('teclado do computador: editar o mapa troca a tecla de um botão', () => {
  go('teclado'); const mapaAntes = JSON.stringify(pc.mapa), antes = pc.ligado;
  comecarAtribuir(); const b = state.layout.left[0];
  tkL.tocar(b.id); ok(!tkL.held.has(b.id), 'no modo editar, o toque não toca');
  document.dispatchEvent(new KeyboardEvent('keydown', {code:'KeyJ', bubbles:true}));
  igual(pc.mapa.KeyJ, {mao:'left', id:b.id});
  pararAtribuir(); pc.mapa = JSON.parse(mapaAntes); salvarMapaPc(); ligarPc(antes); go('inicio');
});
/* ---------- Livre com o teclado do computador (js/teclas.js) ---------- */
// os testes rodam em janela estreita: aqui o teclado desenhado vale mesmo assim, e as escolhas da pessoa voltam no fim
async function comTeclas(faz){
  const lig = tpLigado, pcAntes = pc.ligado, mapa = pc.mapa, mao = tp.mao, livre = bel.livre, dias = JSON.stringify(state.progress.days), hist = tc.hist, nivel = bel.level;
  pc.mapa = mapaPcPadrao(); tpMudouMapa(); tp.mao = 'duas'; tpLigado = ()=>pc.ligado && !tkCheia; ligarPc(true); setFoleLivre(true); go('teclado'); await esperar();
  const st = document.createElement('style'); st.textContent = '.tp-on #tkInstrumento>.side{display:block!important}'; document.head.appendChild(st); // na tela estreita só uma mão aparece; no computador, as duas
  try{ await faz(); } finally { st.remove(); tpEscolhe(null); tpLigado = lig; pc.mapa = mapa; tpMudouMapa(); tp.mao = mao; setFoleLivre(livre); state.progress.days = JSON.parse(dias); saveProgress(); ligarPc(pcAntes); tc.hist = hist; bel.level = nivel; go('inicio'); }
}
const bate = (code, tipo='keydown')=>document.dispatchEvent(new KeyboardEvent(tipo, {code, bubbles:true, cancelable:true}));
const teclasDaVez = ()=>{ const p = tp.mus.passos[tp.i]; return tp.pend.map(k=>tpTecla(p.ns[k].b.id)); };
teste('Teclas: uma mão no teclado inteiro cobre todos os botões, cada fileira na sua', () => {
  for(const mao of ['left', 'right']){
    const m = tpUma(mao), cods = Object.keys(m); igual(new Set(cods.map(c=>m[c].id)).size, state.layout[mao].length, 'todos os botões da ' + mao);
    for(const [, teclas] of TP_UMA[mao]){ const xs = teclas.split(' ').map(c=>state.layout[mao].find(b=>b.id===m[c].id).x); ok(xs.every((x, i)=>!i || x>xs[i-1]), teclas + ': da esquerda para a direita, como no bandoneon'); }
  }
  const antes = state.layout.right; state.layout.right = antes.map((b, i)=>({...b, id:'outro'+i})); igual(Object.keys(tpUma('right')).length, antes.length, 'mapa importado também cabe'); state.layout.right = antes;
});
teste('Teclas: todas as músicas prontas cabem no teclado e tocam até o fim só com as teclas', () => comTeclas(async () => {
  const desenha = tcLivre; tcLivre = ()=>{}; // são quase 500 notas: o desenho é conferido nos outros testes
  try{ for(const x of BUILTIN_MELODIES){
    const m = tpMontada(x.id); ok(m, x.id + ' cabe'); tpEscolhe(m); let n = 0;
    while(!tp.fim && n++<300){ const cs = teclasDaVez(); ok(cs.every(Boolean), x.id + ': toda nota tem tecla'); cs.forEach(c=>bate(c)); cs.forEach(c=>bate(c, 'keyup')); }
    ok(tp.fim, x.id + ' chega ao fim'); igual(tp.certo, m.passos.length, x.id);
  } } finally { tcLivre = desenha; }
  ok(!$('#tcFim').hidden && $('#tcFimTxt').textContent.includes('inteira'), 'o fim aparece');
}));
teste('Teclas: no Livre, a tecla acende o botão, a tecla desenhada e o fio, e a nota vai para o céu', () => comTeclas(async () => {
  tpEscolhe(null); setDir('open'); ok($('#tpCeu') && !$('#tpCeu').hidden && $$('#tpAnda .tp-nota').length>5, 'antes de tocar, a fileira do meio ensina a ler'); ok($$('#tcFx [data-tp-mus]').length===4, 'a faixa oferece músicas');
  igual($$('#tpTeclas .tp-t[data-id]').length, Object.keys(pc.mapa).length, 'uma tecla desenhada para cada tecla do mapa');
  const id = pc.mapa.KeyL.id, b = tpBotao(id); bate('KeyL'); ok(tkR.held.has(id) && tpEl(id).classList.contains('down') && $('#tpFio path.open'), 'aceso dos dois lados, com o fio');
  igual($('#tpAnda .vez .tp-cap').textContent, 'L'); igual($('#tpAnda .vez b').textContent, tcNome(b.open), 'a nota verdadeira embaixo'); igual(tpEl(id).querySelector('small').textContent, noteName(b.open));
  bate('KeyL', 'keyup'); ok(!tkR.held.size && !tpEl(id).classList.contains('down') && !$('#tpFio path'), 'soltou, apagou'); ok(!$('#tcGuarda').disabled, 'o que se toca pode ser guardado');
  setDir('close'); igual(tpEl(id).querySelector('small').textContent, noteName(b.close), 'o fole muda as notas do teclado desenhado');
  $('#tpMaos [data-m="right"]').click(); igual($('#tkInstrumento').dataset.tp, 'right'); igual(Object.keys(tpMapaAgora()).length, state.layout.right.length, 'só a direita: o teclado inteiro');
  $('#tpLetras').click(); ok(!$('#tpTeclas .tp-t[data-id] b') && !$('#kbRight .key[data-tecla]'), 'sem letras ficam só as notas'); $('#tpLetras').click();
}));
teste('Teclas: numa música, errar explica, o fole vira na hora certa e quem toca ligado não leva erro', () => comTeclas(async () => {
  tpEscolhe(tpMontada('estrelinha')); const M = tp.mus, certa = teclasDaVez()[0]; ok(tpEl(M.passos[0].ns[0].b.id).classList.contains('guia'), 'a tecla da vez brilha');
  const outra = Object.keys(M.mapa).find(c=>tpBotao(M.mapa[c].id)[state.dir]!==M.passos[0].ns[0].m); bate(outra); bate(outra, 'keyup'); igual(tp.i, 0, 'errou: espera'); ok(tp.msg.includes(tpLetra(M.passos[0].ns[0].b.id)), tp.msg);
  bate(certa); bate(certa, 'keyup'); igual([tp.i, tp.certo], [1, 0], 'acertou depois de errar: segue, mas não conta de primeira');
  // ligado: a próxima desce antes de a anterior subir, também quando o fole vira
  let ant = null, n = 0; tpComeca(); while(!tp.fim && n++<200){ const c = teclasDaVez()[0]; if(c===ant){ bate(ant, 'keyup'); ant = null; } bate(c); if(ant) bate(ant, 'keyup'); ant = c; } if(ant) bate(ant, 'keyup'); igual(tp.certo, M.passos.length, 'tudo certo tocando ligado');
  // com o fole na mão, é a pessoa que vira
  setFoleLivre(false); tpComeca(); const vira = M.passos.findIndex(p=>p.dir!==M.passos[0].dir); for(let i=0; i<vira; i++){ const c = teclasDaVez()[0]; bate(c); bate(c, 'keyup'); }
  igual([tp.i, state.dir], [vira, M.passos[0].dir], 'o fole não vira sozinho'); ok($('#dirPill').classList.contains('guia') && /Espaço/.test(tp.msg), 'e a barra de espaço chama'); bate('Space'); igual(state.dir, M.passos[vira].dir); ok(!$('#dirPill').classList.contains('guia'));
}));
teste('Teclas: Ouvir acende as teclas e volta ao ponto; sair da aba cala; o mapa da pessoa é respeitado', () => comTeclas(async () => {
  const soa = tcSoa, sons = []; tcSoa = m=>sons.push(m); try{
    tpEscolhe(tpMontada('ode')); ok($('#tcToca').classList.contains('vai'), 'Ouvir é o verde'); tcPoeVel(2); $('#tcToca').click(); ok(tp.toca && sons.length===1 && $('#tpTeclas .down'), 'soou e acendeu'); await new Promise(r=>setTimeout(r, 800)); ok(sons.length>=3, 'segue sozinha'); igual(sons.slice(0, 3), tp.mus.passos.slice(0, 3).map(p=>p.ns[0].m));
    $('#tcToca').click(); ok(!tp.toca && !$('#tpTeclas .down'), 'parou e apagou'); $('#tcToca').click(); go('mapas'); ok(!tp.toca && !document.body.classList.contains('tp-on'), 'sair da aba para'); go('teclado'); igual(tp.mus.id, 'ode', 'a música continua escolhida'); tcPoeVel(1);
  } finally { tcSoa = soa; }
  const ids = [...new Set(tpMontada('ode').passos.map(p=>p.ns[0].b.id))], meu = {}; ids.forEach((id, i)=>{ meu[TP_FILEIRAS[2][i]] = {mao:'right', id}; }); pc.mapa = meu; tpMudouMapa(); igual(tpMontada('ode').mapa, meu, 'mapa editado que basta: vale o da pessoa');
  comecarAtribuir(); ok(!tp.mus && $('#tkInstrumento').dataset.tp==='duas', 'editar o mapa sai da música'); pararAtribuir();
}));
const fimAcoes = ()=>$$('#tcFimAcoes button').map(b=>b.textContent), fimToca = txt=>{ const b = $$('#tcFimAcoes button').find(x=>x.textContent.includes(txt)); ok(b, 'botão ' + txt + ' em ' + fimAcoes()); b.click(); };
const tocaPasso = ()=>{ const cs = teclasDaVez(); cs.forEach(c=>bate(c)); cs.forEach(c=>bate(c, 'keyup')); };
teste('tcPior: acha o pedaço com mais erros e não oferece treino sem erro ou em música curta', () => {
  igual(tcPior({}, 40), null); igual(tcPior({3:2}, 9), null); const r = tcPior({2:1, 20:1, 22:2, 24:1}, 42); ok(r[0]<=20 && r[1]>24 && r[1]-r[0]===8, String(r)); igual(tcPior({41:3}, 42), [34, 42]); igual(tcPior({0:1}, 42), [0, 8]);
});
teste('Teclas: os erros viram o pedaço difícil, que repete até sair limpo e volta para a música', () => comTeclas(async () => {
  const antes = JSON.stringify(state.progress.melodies); try{
    tpEscolhe(tpMontada('estrelinha')); const M = tp.mus, erra = ()=>{ const c = Object.keys(M.mapa).find(x=>!M.passos[tp.i].ns.some(n=>n.m===tpBotao(M.mapa[x].id)[state.dir])); bate(c); bate(c, 'keyup'); };
    delete state.progress.melodies.estrelinha; while(!tp.fim){ if([20,22].includes(tp.i)) erra(); tocaPasso(); }
    igual(state.progress.melodies.estrelinha, Math.round(100*40/42), 'vale como nas Melodias'); igual($$('#tcFx .n.err').length, 2, 'os erros aparecem na faixa'); fimToca('pedaço');
    ok(tp.tr && tp.tr[0]<=20 && tp.tr[1]>22 && tp.i===tp.tr[0], 'começa no pedaço'); ok($$('#tcFx .sb').length===2 && $('#tpAnda .fora'), 'o resto escurece');
    erra(); for(let k=tp.tr[0]; k<tp.tr[1]; k++) tocaPasso(); ok(!tp.fim && tp.i===tp.tr[0] && tp.msg, 'com erro, o mesmo pedaço de novo'); for(let k=tp.tr[0]; k<tp.tr[1]; k++) tocaPasso(); ok(tp.fim && !$('#tcFim').hidden, 'limpo');
    igual(state.progress.melodies.estrelinha, Math.round(100*40/42), 'o pedaço não vira recorde'); fimToca('inteira'); igual([tp.tr, tp.i, tp.fim], [null, 0, false]);
  } finally { state.progress.melodies = JSON.parse(antes); }
}));
teste('Teclas: no tempo, a música anda sozinha, julga cada nota e sugere a velocidade', () => comTeclas(async () => {
  const antes = JSON.stringify(state.progress.melodies), relogio = tpAgora; let agora = 0; tpAgora = ()=>agora; try{
    tcPoeVel(.75); tpEscolhe(tpMontada('ode')); $('#tpTempo').click(); const n = tp.mus.passos.length; let T = tp.tempo; ok(T && $('#tpTempo').getAttribute('aria-pressed')==='true' && $('#tcToca').textContent.includes('Parar'));
    const toca = (k, dt=0)=>{ agora = tpTempoDe(k)+dt; tpTempoAnda(); if(!tp.tempo) return; const cs = tp.mus.passos[k].ns.map(x=>tpTecla(x.b.id)); cs.forEach(c=>bate(c)); cs.forEach(c=>bate(c, 'keyup')); };
    toca(0, -.1); igual([T.ok, tp.msg], [1, 'Certa, um pouco antes.']); toca(1, .02); igual(tp.msg, 'No tempo!'); agora = tpTempoDe(3)+.02; tpTempoAnda(); igual(T.res[2], 'erro', 'a que passou sem tocar'); for(let k=3; k<n; k++) toca(k, .03);
    agora = T.fim+1; tpTempoAnda(); ok(!tp.tempo && tp.fim, 'acabou'); ok($('#tcFimTxt').textContent.includes((n-1)+' de '+n), $('#tcFimTxt').textContent); fimToca('Agora em 1×'); igual(tcVel(), 1); T = tp.tempo; ok(T, 'recomeça na velocidade nova');
    agora = T.fim+1; tpTempoAnda(); ok(fimAcoes()[0].includes('0,75'), 'nenhuma nota: mais devagar'); $('#tpTempo').click(); $('#tcToca').click(); ok(!tp.tempo && !tp.toca && !tp.fim, 'Parar volta a esperar'); $('#tpTempo').click(); go('mapas'); ok(!tp.tempo, 'sair da aba para');
  } finally { tpAgora = relogio; state.progress.melodies = JSON.parse(antes); tcVels.teclado = 1; store.set('tcVels', tcVels); }
}));
teste('Melodias: no fim, treinar os compassos com mais erros e depois a música inteira', async () => {
  const antes = JSON.stringify(state.progress.melodies), dias = JSON.stringify(state.progress.days), modo = $('#melMode').value; try{
    go('melodias'); loadMelody('estrelinha'); melComecar('wait'); const passa = ()=>pendingNotes().forEach(x=>melPress(x.btn, x.midi, x.dir)); let k = 0;
    while(mel.running){ const g = mel.cur.groups[mel.g]; if(Math.floor(repCompassoDe(g.t)/REP_BARRAS)===1 && k++<2) melPress(state.layout.right[0], 1, mel.dir); passa(); }
    fimToca('compassos 5 a 8'); igual([rep.tr, mel.running, rep.pior], [1, true, true]); let n = 0; while(mel.running && n++<40) passa(); ok(!$('#tcFim').hidden && $('#tcFimTxt').textContent.includes('sem erros'), 'limpo'); fimToca('inteira'); igual([rep.tr, mel.running], [-1, true]); stopMelody();
    ok($('#tcFim').hidden); melComecar('wait'); while(mel.running) passa(); ok(!fimAcoes().some(x=>x.includes('compassos')) && fimAcoes()[0]==='Agora no tempo', 'sem erros, o próximo é no tempo'); go('acordes'); ok($('#tcFim').hidden, 'outra aba, sem painel');
  } finally { stopMelody(); tcFimFora(); state.progress.melodies = JSON.parse(antes); state.progress.days = JSON.parse(dias); saveProgress(); $('#melMode').value = modo; loadMelody('cumparsita'); repTela('estante'); go('inicio'); }
});
/* ---------- Gravar e se ouvir (js/gravar.js) ---------- */
teste('Gravar: guarda no aparelho, mostra só o que é da música, compara antes e agora e apaga', async () => {
  // o navegador dos testes não abre o banco: aqui ele é uma lista (o de verdade é conferido à parte)
  const banco = new Map(), [le, guarda, apagaG] = [gvLe, gvGuarda, gvApaga]; let seq = 0; gvLe = async()=>gv.lista = [...banco.values()].sort((x,y)=>y.quando-x.quando); gvGuarda = async g=>{ banco.set(++seq, {...g, id:seq}); return seq; }; gvApaga = async id=>{ banco.delete(id); };
  const sim = window.confirm, base = {fonte:'tela', tipo:'audio/webm', som:new ArrayBuffer(8)}, tocou = [], toca = gvToca; window.confirm = ()=>true; try{
    go('melodias'); loadMelody('ode'); ok(!$('#gvAbre').hidden, 'o botão aparece em Melodias'); const mus = 'ode', nome = mel.cur.title;
    const a = await gvGuarda({...base, mus, nome, quando:1000, dur:12}), b = await gvGuarda({...base, mus, nome, quando:Date.now(), dur:9}), c = await gvGuarda({...base, mus:'zz<b>', nome:'<b>x</b>', quando:5, dur:70});
    await gvAbre(); ok($('#gvDlg').open && $('#gvBox [data-gv=duas]'), 'duas da mesma música: dá para comparar'); ok($('#gvBox h3') && !$('#gvBox b b') && $(`#gvBox [data-id="${c}"] small`).textContent.includes('1:10'), 'as outras ficam embaixo, sem HTML do nome');
    gvToca = f=>tocou.push(f.map(g=>g.id)); $('#gvBox [data-gv=duas]').click(); igual(tocou[0], [a, b], 'a mais antiga primeiro'); gvToca = toca;
    $(`#gvBox [data-id="${b}"] [data-gv=apaga]`).click(); for(let i=0; i<40 && $(`#gvBox [data-id="${b}"]`); i++) await new Promise(r=>setTimeout(r, 25)); ok(!$(`#gvBox [data-id="${b}"]`) && !$('#gvBox [data-gv=duas]'), 'apagou');
    igual([...banco.keys()], [a, c]);
  } finally { gvToca = toca; window.confirm = sim; $('#gvDlg').close(); gvLe = le; gvGuarda = guarda; gvApaga = apagaG; gv.lista = []; repTela('estante'); go('inicio'); }
});
teste('Gravar: só em Livre e Melodias, a fita conta o tempo e sair do palco termina', async () => {
  const pr = MediaRecorder, ent = gvEntrada, g0 = gvGuarda, pf = store.get('gvFonte', null), feitas = []; let parou = 0; try{
    class Falso{ constructor(){ this.state = 'inactive'; this.mimeType = 'audio/webm'; } start(){ this.state = 'recording'; } stop(){ parou++; this.state = 'inactive'; this.ondataavailable({data:new Blob(['abc'])}); this.onstop(); } static isTypeSupported(){ return true; } }
    window.MediaRecorder = Falso; gvEntrada = async f=>({stream:f, solta:()=>{ parou += 10; }}); gvGuarda = async g=>{ feitas.push(g); return 99; };
    for(const v of ['acordes', 'microfone', 'inicio']){ go(v); ok($('#gvAbre').hidden, v + ': sem gravar'); } go('teclado'); ok(!$('#gvAbre').hidden);
    store.set('gvFonte', 'tela'); await gvComeca(); ok(gv.rec && !$('#gvFita').hidden && $('#tcCeu').classList.contains('grava'), 'gravando'); gv.rec.t0 -= 65000; gvPinta(); igual($('#gvTempo').textContent, '1:05');
    go('mapas'); await esperar(); await esperar(); ok(!gv.rec && $('#gvFita').hidden, 'terminou'); igual([parou, feitas.length, feitas[0].mus, feitas[0].fonte], [11, 1, 'livre', 'tela']); ok(!$('#gvDlg').open, 'fora do palco a janela não abre');
    go('teclado'); await gvComeca(); gv.rec.t0 -= (GV_MAX+1)*1000; gvPinta(); await esperar(); ok(!gv.rec, 'para sozinha no limite');
  } finally { window.MediaRecorder = pr; gvEntrada = ent; gvGuarda = g0; store.set('gvFonte', pf); $('#gvDlg').close(); go('inicio'); }
});

/* ---------- Recital (js/recital.js) ---------- */
teste('Recital: três músicas prontas, na ordem escolhida, viram um recital guardado com cartão', async () => {
  const P = state.progress, antes = JSON.stringify([P.melodies, P.days, P.recitais || null, P.insignias]), esc = store.get('recital', []), passa = ()=>{ let n = 0; while(mel.running && n++<300) pendingNotes().forEach(x=>melPress(x.btn, x.midi, x.dir)); }; try{
    P.melodies = {ode:90, 'esc-do':100, elise:79}; store.set('recital', []); go('melodias'); repTela('estante'); ok($('#recComeca').hidden && /Faltam 2/.test($('#recSub').textContent), 'escala e 79% não contam'); igual($$('#recLugares .vazio').length, 2);
    P.melodies = {ode:90, elise:82, minueto:85, estrelinha:80}; recEstante(); ok(!$('#recComeca').hidden); igual(recEscolha(), ['ode', 'minueto', 'elise'], 'os melhores resultados primeiro');
    { const s = $('#recLugares [data-lugar="0"]'); s.value = 'elise'; s.dispatchEvent(new Event('change', {bubbles:true})); } igual(recEscolha(), ['elise', 'minueto', 'ode'], 'trocar de lugar');
    $('#recComeca').click(); igual([mel.cur.id, rec.i], ['elise', 0]); ok(/1 de 3/.test($('#tcSub').textContent), $('#tcSub').textContent);
    for(const id of ['elise', 'minueto', 'ode']){ igual(mel.cur.id, id); fimToca('Tocar a música'); passa(); } ok(!rec.ids && /completo/.test($('#tcFimTxt').textContent), 'fim'); igual(P.recitais[P.recitais.length-1].ids, ['elise', 'minueto', 'ode']); igual(P.recitais[P.recitais.length-1].pct, [100, 100, 100]);
    ok(INSIGNIAS.find(x=>x.id==='recital').feito()); fimToca('cartão'); ok($('#recDlg').open && $('#recImg').src.startsWith('data:image/png'), 'o cartão'); $('#recDlg').close();
    const n = P.recitais.length; recComeca(['elise', 'minueto', 'ode']); loadMelody('cumparsita'); ok(!rec.ids, 'abrir outra música encerra'); recComeca(['elise', 'minueto', 'ode']); go('mapas'); ok(!rec.ids && P.recitais.length===n, 'sair não guarda');
  } finally { $('#recDlg').close(); recSai(); if(mel.running) stopMelody(); tcFimFora(); const [m, d, r, i] = JSON.parse(antes); Object.assign(P, {melodies:m, days:d, insignias:i}); if(r) P.recitais = r; else delete P.recitais; saveProgress(); store.set('recital', esc); loadMelody('cumparsita'); repTela('estante'); go('inicio'); }
});
teste('Músicas novas: compassos inteiros, tudo na mão direita, com fonte escrita', () => {
  for(const [id, comp, notas] of [['noite-feliz', 3, 46], ['minueto', 3, 64], ['greensleeves', 3, 72], ['elise', 1.5, 35], ['prenda-minha', 3, 76]]){
    const texto = melodiaPronta(id), m = repMonta(texto), b = repCompassos(texto), ns = m.notes.filter(n=>!n.rest); ok(ns.every(n=>n.btn && n.hand==='right'), id + ': toda nota tem botão'); igual(ns.length, notas, id);
    for(let i=1; i<b.length-2; i++) igual(b[i+1]-b[i], comp, id + ', compasso ' + i); ok(/domínio público/.test(m.desc) && /ranscrit/.test(m.desc), id + ': fonte'); ok($(`.rep-galeria [data-mel="${id}"]`) && TC_AUTOR[id] && TP_MUSICAS.includes(id), id + ' na estante e nas letras');
  }
});
teste('Teclas: a lista tem as prontas, as da pessoa e deixa de fora acordes grandes', () => comTeclas(async () => {
  const antes = store.get('melodies', []); store.set('melodies', [{id:'u1', text:'título: Minha <b>\nmão: direita\nbpm: 60\nDó4:4 Ré4:4'}, {id:'u2', text:'título: Cheia\nmão: direita\nbpm: 60\nDó4+Mi4+Sol4+Si4:4'}]);
  try{ $('#tpMusicas').click(); ok($('#tpLista').open); igual($$('#tpListaBox [data-tp-mus]').length, BUILTIN_MELODIES.length+2, 'livre, prontas e uma das minhas'); ok($('#tpListaBox p'), 'avisa que a outra ficou em Melodias'); ok($('#tpListaBox [data-tp-mus="u1"] b').textContent==='Minha <b>', 'o nome é texto, não HTML');
    const d = state.dir; bate('Space'); igual(state.dir, d, 'com a lista aberta, Espaço não vira o fole'); $('#tpListaBox [data-tp-mus="u1"]').click(); igual([tp.mus.id, tp.mus.passos.length], ['u1', 2]); $('#tpMusicas').click(); $('#tpListaBox [data-tp-mus=""]').click(); ok(!tp.mus && !$('#tpLista').open, 'tocar livre');
  } finally { if($('#tpLista').open) $('#tpLista').close(); store.set('melodies', antes); }
}));
teste('Teclas: sem teclado ligado ou em tela estreita, o Livre é o de antes', () => {
  go('teclado'); const antes = pc.ligado; ligarPc(false); ok(!document.body.classList.contains('tp-on') && $('#tpMeio').hidden && $('#tpMusicas').hidden && $('#tpCeu').hidden && !$('#tkInstrumento').dataset.tp, 'nada do teclado desenhado'); ok(!$('#tcToca').hidden && $('#tcTela .est'), 'as estrelas estão lá'); ligarPc(antes); go('inicio');
});
teste('Conta: entrar e dentro no desenho das outras telas, com o fole que respira só ali', async () => {
  const u = contaUsuario; contaUsuario = null; renderConta(); go('conta'); await esperar();
  ok($('#v-conta').classList.contains('tela-lista') && !$('#contaFora').hidden && $('#contaDentro').hidden, 'fora'); if($('#contaFole').offsetParent) ok($('#contaFole svg'), 'o bandoneon está lá');
  contaPasso2('ana@gmail.com'); ok($('#contaPasso1').hidden && !$('#contaPasso2').hidden && !$('#contaAbrirMail').hidden); $('#contaVoltar').click(); ok(!$('#contaPasso1').hidden, 'Voltar volta');
  contaUsuario = {id:'x', email:'ana@exemplo.com', user_metadata:{full_name:'Ana Souza'}}; renderConta(); ok($('.conta-ola').textContent.includes('Ana') && !$('#contaDentro').hidden, 'dentro'); igual($('#contaNDias').textContent, String(Object.keys(state.progress.days).length));
  const ts = turmasAluno; turmasAluno = [{id:'t1', nome:'Turma <i>', professor_nome:'P', meuNome:'Ana'}]; renderTurmasAluno(); ok(!$('#contaTurmas').hidden && $('#contaTurmasLista .tl-lin [data-turma-sair]') && !$('#contaTurmasLista i'), 'a turma é uma linha, com o nome como texto'); turmasAluno = ts; renderTurmasAluno();
  contaUsuario = u; renderConta(); go('inicio');
});
teste('Acordes e Mapas levam um ao outro no mesmo acorde; o aviso fica no alto quando há teclado', () => {
  go('mapas'); mpMapa('acordes', 2, 'dom7'); ok(!$('#mpTreinar').hidden); $('#mpTreinar').click(); igual([currentView, $('#chRoot').value, $('#chType').value], ['acordes', '2', 'dom7']);
  avisar('<span>teste</span>', 50); ok($('#toast').classList.contains('alto'), 'não cobre os botões'); $('#chRoot').value = '7'; $('#chMapa').click(); igual([currentView, mp.modo, mp.pc, mp.tipo], ['mapas', 'acordes', 7, 'dom7']); mpMapa('notas'); ok($('#mpTreinar').hidden, 'só no mapa dos acordes');
  go('ajustes'); avisar('<span>teste</span>', 50); ok(!$('#toast').classList.contains('alto')); go('inicio');
});
teste('MIDI: a nota acha o botão na direção atual e a pressão muda o volume', () => {
  go('teclado'); setDir('open'); const b = state.layout.right.find(x=>x.open===69);
  midiNota(69, 1); ok(tkR.held.has(b.id) || state.layout.right.some(x=>x.open===69 && tkR.held.has(x.id)), 'botão do Lá abrindo');
  midiSolta(69); igual(tkR.held.size, 0);
  const p0 = pressaoFole; midiCtl.cc.pressao = 11; midiControle(11, 0.25); igual(Math.round(pressaoFole*100), 25);
  midiCtl.cc.fole = 64; midiControle(64, 1); igual(state.dir, 'close'); midiControle(64, 0); igual(state.dir, 'open');
  setPressao(p0); go('inicio');
});
teste('professor: o link da tarefa abre o exercício com modo, velocidade, mensagem e digitação', () => {
  go('professor'); $('#prEx').value = 'n3-escada'; $('#prModo').value = 'desafio'; $('#prVel').value = '60';
  $('#prNome').value = 'Prof. Teste'; $('#prMsg').value = 'Três vezes'; salvarDedo('n3-escada', 'n3-escada#1', 3); $('#prDedos').checked = true;
  const url = linkTarefa(); ok(url.includes('#tarefa='));
  salvarDedo('n3-escada', 'n3-escada#1', null);
  abrirTarefa(url.split('#tarefa=')[1]);
  igual(currentView, 'academia'); igual(acad.ex.id, 'n3-escada'); igual(acad.modo, 'desafio'); igual($('#acVel').value, '60');
  ok(/Prof\. Teste/.test($('#v-academia .tarefa-aviso').textContent), 'aviso com o nome do professor');
  igual(acad.todos[0].dedo, 3); igual(acad.todos[0].fonte, 'professor');
  store.set('tarefa', null); renderTarefa(); salvarDedo('n3-escada', 'n3-escada#1', null); carregarExercicio('n3-escada'); go('inicio');
});
teste('professor: o relatório ganha o botão de enviar ao professor', async () => {
  go('academia'); carregarExercicio('n2-sequencias'); $('#acModo [data-modo="aprender"]').click(); $('#acAuto').checked = true;
  acadIniciar(); acadCompletar(); await new Promise(r=>setTimeout(r,10));
  ok($('#acEnviarRel'), 'botão no relatório'); $('#acEnviarRel').click();
  ok(/Relatório da Academia/.test($('#partilhaTexto').value) || /Academy report/.test($('#partilhaTexto').value), 'texto do relatório');
  $('#partilha').close(); go('inicio');
});
teste('professor: plano com vários exercícios e prazo vai no link e o aluno faz um de cada vez', async () => {
  go('professor'); prPlano = [];
  $('#prNome').value = 'Prof. Teste'; $('#prMsg').value = ''; $('#prPrazo').value = '2026-12-01';
  $('#prEx').value = 'n2-sequencias'; $('#prEx').onchange(); $('#prModo').value = 'aprender'; $('#prAdd').click();
  $('#prEx').value = 'n3-escada'; $('#prEx').onchange(); $('#prAdd').click();
  igual(prPlano.length, 2); ok(!$('#prPlanoBox').hidden, 'a lista do plano aparece'); ok(/2/.test($('#prGerarTxt').textContent), 'o botão conta os exercícios');
  const d = dadosTarefa(); igual(d.v, 2); igual(d.prazo, '2026-12-01');
  abrirTarefa(linkTarefa().split('#tarefa=')[1]);
  let tf = tarefaGuardada(); igual(tf.itens.length, 2); igual(tf.prazo, '2026-12-01'); igual(acad.ex.id, 'n2-sequencias'); igual(acad.modo, 'aprender');
  igual($$('#v-academia .tarefa-itens li').length, 2, 'o aviso lista os exercícios');
  $('#acAuto').checked = true; acadIniciar(); acadCompletar(); await new Promise(r=>setTimeout(r, 10));
  tf = tarefaGuardada(); ok(tf.itens[0].feito && tf.itens[0].rel && tf.itens[0].rel.n > 0, 'o primeiro fica feito, com o resultado'); igual(tf.i, 1, 'e a tarefa passa para o segundo');
  ok(!tf.itens[1].feito); igual(tf.ex, 'n3-escada');
  // o relatório por link: o professor abre e vê o exercício feito
  store.set('alunoNome', 'Aluna <b>Teste</b>');
  const antes = relatoriosGuardados();
  abrirRelatorio(linkRelatorio(relsDaTarefa(tf), tf).split('#relatorio=')[1]);
  igual(currentView, 'relatorios'); const rel = relatoriosGuardados()[0];
  igual(rel.aluno, 'Aluna <b>Teste</b>'); igual(rel.prof, 'Prof. Teste'); igual(rel.itens[0].ex, 'n2-sequencias');
  ok(!$('#relDetalhe').hidden && $$('#relDetalhe .rel-mapa i').length === rel.itens[0].n, 'o mapa tem uma casa por nota');
  ok(!$('#relDetalhe .rel-cab h3 b') && !$('#relLista .rel-li-txt b b'), 'o nome do aluno entra como texto, não como HTML');
  store.set('relatorios', antes); store.set('alunoNome', ''); store.set('tarefa', null); renderTarefa(); prPlano = []; $('#prPrazo').value = ''; renderPlano(); go('inicio');
});
teste('relatório: o que vem no link é limpo antes de ser guardado', () => {
  const r = limparRel({ex:'<img onerror=1>', n:'abc', ok:99999, nota:500, ri:-3, fo:['x', 0], notas:'11<x y="z">0fp9', rec:'x'.repeat(999), modo:'hack', vel:9999});
  igual(r.n, 1); igual(r.ok, 1); igual(r.nota, 100); igual(r.ri, 0); igual(r.fo, [0, 1]); igual(r.notas, '110fp'); igual(r.rec.length, 300); igual(r.modo, 'praticar'); igual(r.vel, 120);
  let erro = false; try{ lerRelatorio(b64url.para(JSON.stringify({itens:[]}))); }catch(e){ erro = true; } ok(erro, 'relatório sem exercícios é recusado');
  igual(lerRelatorio(b64url.para(JSON.stringify({aluno:'A'.repeat(99), data:'ontem', itens:[{n:4, ok:4, nota:100, notas:'1111'}]}))).aluno.length, 40);
});
teste('turmas: o resumo do aluno leva só os dias e a tarefa da turma, e a tela do professor mostra os alunos', () => {
  const dias = state.progress.days; state.progress.days = {'2026-11-01':{}, [dayKey()]:{}};
  store.set('tarefa', {prof:'P', msg:'', i:0, itens:[{ex:'n3-escada', modo:'praticar', vel:70, feito:true, vz:2, rel:{ex:'n3-escada', nota:80, n:4, ok:3}}], turma:'t1', em:'2026-11-08T12:00:00Z'});
  const r = resumoParaTurma('t1'); igual(Object.keys(r).sort(), ['dias', 'tarefa', 'totalDias', 'v']); igual(r.totalDias, 2); igual(r.tarefa.itens[0].vz, 2);
  igual(resumoParaTurma('outra').tarefa, null, 'a tarefa só vai para a turma que a mandou');
  igual(ultimos7([dayKey()]), [false, false, false, false, false, false, true]);
  const u = contaUsuario, c = carregarTurmasProf; carregarTurmasProf = ()=>{}; contaUsuario = {id:'prof', email:'p@exemplo.com'};
  turmasProf = [{id:'t1', nome:'Terça', professor_nome:'P', codigo:'ABC123', tarefa:{v:1, ex:'n3-escada', modo:'praticar', vel:70}, tarefa_em:'2026-11-08T12:00:00Z'}];
  turmaAlunosProf = [{turma_id:'t1', aluno_id:'a1', nome:'Ana <i>x</i>', atualizado:'2026-11-09T10:00:00Z', resumo:r}, {turma_id:'t1', aluno_id:'a2', nome:'Beto', atualizado:'', resumo:{}}]; turmaAberta = 't1';
  go('turmas'); renderTurmas();
  ok($('#tuFora').hidden && !$('#tuDetalhe').hidden); igual($$('#tuDetalhe .tu-alunos li').length, 2);
  ok($('#tuLink').value.endsWith('#turma=ABC123'), 'link de convite'); ok(!$('#tuDetalhe .tu-aluno i'), 'o nome do aluno entra como texto');
  igual($$('#tuDetalhe .tu-alunos li')[0].querySelectorAll('.tu-dias .on').length, 1); ok($('#tuDetalhe [data-tu-rel="a1"]') && !$('#tuDetalhe [data-tu-rel="a2"]'), 'relatório só de quem fez');
  $('#tuDetalhe [data-tu-rel="a1"]').click(); ok($('#tuRel').open && /80/.test($('#tuRelCorpo .rel-nota').textContent)); $('#tuRel').close();
  contaUsuario = null; renderTurmas(); ok(!$('#tuFora').hidden && $('#tuDentro').hidden, 'sem login: pede a conta');
  contaUsuario = u; turmasProf = []; turmaAlunosProf = []; turmaAberta = null; carregarTurmasProf = c; renderConta();
  state.progress.days = dias; store.set('tarefa', null); renderTarefa(); go('inicio');
});
teste('sugestão: o texto leva o tipo, a mensagem e as informações técnicas', () => {
  abrirSugestao(); $('#sugTexto').value = 'O botão travou'; $$('#sugForm [name="tipo"]').find(r=>r.value==='erro').checked = true;
  const {titulo, corpo} = textoSugestao(); ok(/\[Erro\] O botão travou/.test(titulo) || /O botão travou/.test(titulo), titulo);
  ok(corpo.includes(navigator.userAgent)); $('#sugDialog').close();
});

/* ---------- Teoria musical, Pauta no bandoneon e a Academia reorganizada ---------- */
/* ---------- Teoria musical (16 tópicos, carregados sob demanda) ---------- */
// Responde uma pergunta do teste da teoria: certa (ok=true) ou errada. Nas de teclado, procura os botões que
// a própria pergunta aceita (acorde: três notas diferentes) e clica neles no SVG.
async function responderTeoria(box, P, certa){
  if(P.o){ const k = certa ? P.a : (P.a + 1) % P.o.length; box.querySelector(`.tq-opt[data-o="${k}"]`).click(); return; }
  const L = state.layout[P.mao], gs = box.querySelectorAll('.tq-tec-q .tq-bt'), tenta = {toques:[]};
  const clica = i => gs[i].dispatchEvent(new MouseEvent('click', {bubbles:true}));
  if(!certa){ const i = L.findIndex(b=>{ const r = P.toque(b, b[P.dir], {toques:[]}); return r && !r.certa; }); clica(i); return; }
  const usados = [];
  for(let i=0; i<L.length; i++){ const r = P.toque(L[i], L[i][P.dir], tenta); if(r && r.certa){ usados.push(i); break; } if(r===null) usados.push(i); }
  for(const i of usados){ clica(i); await esperar(); }
}
// Abre o tópico já com o laboratório e o teste montados, e para na cena do teste
function abrirTopicoNoTeste(i){ go('teoria'); if(!palcoTeoria) renderTeoria(true); const P = palcoTeoria; P.abre(i); P.vai(P.cenas.findIndex(s=>s.v==='lab')); P.vai(P.cenas.findIndex(s=>s.v==='teste')); return P; }
teste('teoria: 16 tópicos em 3 módulos, com textos e frases nas três línguas', async () => {
  await carregarTeoria();
  igual(TEORIA.length, 16); igual(TEORIA_MODULOS.map(m=>m.topicos.length), [7, 5, 4]);
  igual(TEORIA.map(x=>x.id), TEORIA_MODULOS.flatMap(m=>m.topicos), 'a ordem vem dos módulos');
  for(const x of TEORIA) for(const l of ['pt','es','en']){
    const T = TEORIA_TEXTOS[x.id]; ok(T['titulo_' + l] && T[l] && T['band_' + l], `texto de ${x.id} (${l})`);
    ok(TF[l][x.id + '.lab'], `subtítulo do laboratório de ${x.id} (${l})`);
  }
  const conta = s=>typeof s==='string' ? (s.match(/\{\}/g) || []).length : Array.isArray(s) ? 'lista' + s.length : '?';
  for(const k of Object.keys(TF.pt)) for(const l of ['es','en']){ ok(k in TF[l], `frase ${k} em ${l}`); igual(conta(TF[l][k]), conta(TF.pt[k]), `os {} de ${k} em ${l}`); }
});
teste('teoria: cada laboratório monta e cada pergunta tem opção certa, comentário das erradas e "Por quê"', async () => {
  await carregarTeoria(); go('teoria'); await esperar();
  const erros = [];
  for(let i=0; i<TEORIA.length; i++){
    abrirTopicoNoTeste(i); const x = TEORIA[i], lab = tqTopicoCtx.lab;
    const cx = $('#teoriaApp .tq-lab .tq-caixa svg.tq-tec');
    ok(cx && cx.querySelectorAll('.tq-bt').length===state.layout[cx.getAttribute('aria-label')===TF[state.lang]['ui.mao.esq'] ? 'left' : 'right'].length, `${x.id}: os botões do teclado ficam na caixa`);
    ok(!$('#teoriaApp .tq-sanfona .tq-bt'), `${x.id}: nenhum botão dentro do desenho da sanfona`);
    ok(x.perguntas.length >= 5, `${x.id}: pelo menos 5 tipos de pergunta`);
    for(const g of x.perguntas) for(let n=0; n<6; n++){
      const P = g(), onde = `${x.id} "${String(P.q).slice(0, 40)}"`;
      ok(P.q && P.cat && P.pq && (P.pq.texto || (P.pq.contas || []).length), `${onde}: enunciado, categoria e porquê`);
      const tudo = JSON.stringify(P, (k, v)=>typeof v==='function' ? undefined : v);
      if(/\{\}|undefined|NaN|\b(ui|cat|ord|ivc|ivu|ivt|ivn|esc|notas|pauta|acid|fig|comp|din|rit|men|arm|gr|ac|se|fu|cad)\.[a-zA-Z0-9]+[a-zA-Z0-9.]*/.test(tudo.replace(/"tipo":"[^"]*"/g, ''))) erros.push(`${onde}: texto mal montado ${tudo.match(/.{0,30}(\{\}|undefined|NaN|\b(ui|cat|ord|ivc|ivu|ivt|ivn|esc|notas|pauta|acid|fig|comp|din|rit|men|arm|gr|ac|se|fu|cad)\.[a-zA-Z0-9]+).{0,30}/)[0]}`);
      if(P.o){ ok(P.a >= 0 && P.a < P.o.length, `${onde}: resposta certa entre as opções`);
        igual(new Set(P.o).size, P.o.length, `${onde}: opções repetidas ${P.o.join(' | ')}`);
        P.o.forEach((_, k)=>{ if(k!==P.a) ok(P.erros && P.erros[k], `${onde}: comentário da opção ${k}`); }); }
      else { ok(P.tipo==='tocar' && P.toque && P.resp, `${onde}: pergunta de teclado`);
        ok(state.layout[P.mao].some(b=>{ const r = P.toque(b, b[P.dir], {toques:[]}); return r!==undefined && (r===null || r.certa); }), `${onde}: existe botão certo`); }
      if(P.pq.lab && lab.mostra && n===0) lab.mostra(P.pq.lab);
    }
    pararRelogiosT();
  }
  igual(erros, []);
  go('inicio');
});
teste('teoria: o teste de 5 perguntas abre o "Por quê" e conclui o tópico com 4 acertos', async () => {
  await carregarTeoria();
  const antes = JSON.stringify(state.progress.teoria);
  for(const id of ['intervalos','acordes','compasso']){
    delete state.progress.teoria[id];
    const P = abrirTopicoNoTeste(TEORIA.findIndex(x=>x.id===id)); await esperar();
    const T = tqTopicoCtx.teste, box = T.box;
    for(let k=0; k<5; k++){
      const Q = T.qz.qs[k]; await responderTeoria(box, Q, k!==2); await esperar();
      const pq = box.querySelector('.tq-pq'); ok(pq, `${id}: caixa Por quê na pergunta ${k+1}`);
      ok(pq.classList.contains(k===2 ? 'errado' : 'certo'), `${id}: certo/errado na pergunta ${k+1}`);
      if(k===2 && Q.o) ok(box.querySelector('.tq-pq-sua'), `${id}: comentário da opção errada`);
      box.querySelector('[data-prox]').click(); await esperar();
    }
    ok(box.classList.contains('tq-resultado'), `${id}: resultado`); ok(box.textContent.includes('4/5'), `${id}: 4 de 5`);
    ok(state.progress.teoria[id], `${id}: tópico concluído`);
    P.lista(); ok($(`#teoriaApp .cn-rol [data-i="${teoriaAtual}"]`).classList.contains('feito'), `${id}: marcado na lista`);
  }
  state.progress.teoria = JSON.parse(antes); saveProgress(); go('inicio');
});
teste('teoria: "Ver no laboratório", trocar o fole e abrir pelo endereço (#teoria-intervalos)', async () => {
  await carregarTeoria();
  abrirTeoria('intervalos'); await esperar();
  igual(TEORIA[palcoTeoria.i].id, 'intervalos'); igual(palcoTeoria.n, 0, 'começa pela primeira ideia'); abrirTopicoNoTeste(palcoTeoria.i);
  const box = tqTopicoCtx.teste.box, P = tqTopicoCtx.teste.qz.qs[0];
  await responderTeoria(box, P, true); await esperar();
  const lab = box.querySelector('[data-pq-lab]'); if(lab){ lab.click(); await new Promise(r=>setTimeout(r, 700)); igual(palcoTeoria.atual().v, 'lab'); $('#teoriaApp .cn-prox').click(); igual(palcoTeoria.atual().v, 'teste', 'volta para a mesma pergunta'); }
  palcoTeoria.vai(palcoTeoria.cenas.findIndex(s=>s.v==='lab'));
  const seg = $('#teoriaApp .tq-lab .tq-seg'), dir = seg.dataset.dir;
  seg.querySelector(`[data-dir="${dir==='open' ? 'close' : 'open'}"]`).click(); await esperar();
  igual(seg.dataset.dir, dir==='open' ? 'close' : 'open', 'o fole trocou');
  ok($$('#teoriaApp .tq-lab .tq-bt.open, #teoriaApp .tq-lab .tq-bt.close').length >= 1, 'botões acesos na nova direção');
  pararRelogiosT(); go('inicio');
});
teste('pauta no bandoneon: a nota da pauta é a do botão pedido e o acerto conta ponto', () => {
  go('desafios'); $('[data-ch="pautabot"]').click(); $('#pHand').value = 'right'; $('#pStart').click();
  const n = $('#pPauta .nota'); ok(n, 'nota desenhada'); ok(pq.target>=55 && pq.target<=84, 'na faixa da clave de sol');
  pautaPress(pq.answer, pq.target, pkR); igual(pq.score, 1);
  pararPauta(); $('[data-ch="find"]').click(); go('inicio');
});
teste('Academia: aula de uma mão mostra só aquela mão; a de duas mostra as duas com o bandoneon no meio', () => {
  go('academia'); carregarExercicio('n3-escada');
  igual($('#acTeclados').dataset.maos, 'right'); ok($('#acMaoE').hidden && !$('#acMaoD').hidden);
  carregarExercicio('n1-esquerda'); igual($('#acCentro').dataset.maos, 'left'); ok(!$('#acMaoE').hidden && $('#acMaoD').hidden);
  carregarExercicio('n5-sincronia'); igual($('#acTeclados').dataset.maos, 'duas'); ok(!$('#acMaoE').hidden && !$('#acMaoD').hidden);
  igual($('#acExTitulo').textContent, acad.ex.titulo);
  acadIniciar(); ok(acad.rodando); $('#acTrocar').click(); ok(!acad.rodando, 'ir para as aulas para o exercício');
  go('inicio');
});
teste('fole: avisa perto do fim, o botão da mensagem troca a direção e o modo sem limite é opcional', () => {
  const antes = {level:bel.level, livre:bel.livre, dir:state.dir};
  go('teclado'); setFoleLivre(false); setDir('open'); bel.level = 0.9; atualizarAvisoFole();
  ok($('#bellows').classList.contains('quase'), 'fole laranja perto do fim');
  ok($('#bellowsWarn [data-troca-fole]'), 'mensagem com o botão Trocar direção');
  bel.level = 1; bel.blocked = true; atualizarAvisoFole();
  ok($('#bellows').classList.contains('fim'), 'no fim fica vermelho');
  $('#bellowsWarn [data-troca-fole]').click(); igual(state.dir, 'close');
  ok(!bel.blocked, 'trocar a direção libera o som');
  const guardado = store.get('foleVira', true);
  $('#foleLivreBtn').click(); ok(bel.livre && store.get('foleVira', false), 'ligou e salvou');
  setDir('open'); bel.level = 0.9; atualizarAvisoFole();
  ok(!$('#bellows').classList.contains('quase'), 'no modo livre não há aviso');
  // ligado: no fim do fole a nota não é cortada; ele vira quando a última nota é solta
  bel.level = 1; const [b1, b2] = state.layout.right; tkR.tocar(b1.id); tkR.tocar(b2.id); igual(state.dir, 'open'); tkR.soltar(b1.id); igual(state.dir, 'open', 'ainda há uma nota soando'); tkR.soltar(b2.id); igual(state.dir, 'close', 'soltou a última: virou');
  setDir('open'); bel.level = .5; tkR.tocar(b1.id); tkR.soltar(b1.id); igual(state.dir, 'open', 'no meio do fole, não vira');
  store.set('foleVira', guardado); setFoleLivre(antes.livre); setDir(antes.dir); bel.level = antes.level; go('inicio');
});
teste('nomes das notas: ligados por padrão em todas as telas e uma caixa desliga em todas', () => {
  const antes = state.showLabels, nomeEm = sel => $$(sel+' .key').some(k=>k.textContent.trim()!=='');
  setMostrarNomes(true); go('desafios'); construirPendentes(); fq.active = false; refreshAll();
  ok(nomeEm('#fkRight'), 'Encontre a nota mostra os nomes antes de começar');
  fq.active = true; refreshAll(); ok(!nomeEm('#fkRight'), 'durante a rodada os nomes somem');
  fq.active = false; refreshAll(); ok(nomeEm('#fkRight'), 'e voltam no fim');
  const caixa = $('#chEar .nomesToggle'); caixa.checked = false; caixa.dispatchEvent(new Event('change'));
  ok(!state.showLabels && store.get('mostrarNomes', true)===false, 'preferência salva');
  ok(!nomeEm('#fkRight'), 'some do teclado');
  ok($$('.nomesToggle').every(c=>!c.checked), 'todas as caixas acompanham');
  go('academia'); carregarExercicio('n1-sem-ajuda'); setMostrarNomes(true);
  ok(!acadMostraNomes(), '"Sem auxílio visual" continua sem nomes');
  setMostrarNomes(antes); go('inicio');
});
teste('teclado em tela cheia: botões maiores, mãos e fole na barra, e tudo volta ao sair', () => {
  go('teclado'); construirPendentes();
  const antes = tkR.size, verPai = $('#tkVer').parentNode;
  $('[data-tk-cheia]').click();
  ok(tkCard.classList.contains('cheia') && !tkBarra.hidden, 'entrou');
  ok(tkBarra.contains($('#tkVer')) && tkBarra.contains($('#dirPill')), 'mãos e fole na barra');
  const cabeNaTela = id => { const r = $(id).getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; };
  ok(cabeNaTela('#kbLeft') && cabeNaTela('#kbRight'), `as duas mãos inteiras na tela (${antes} → ${tkR.size}px)`);
  const duas = tkR.size; $('#tkVer [data-ver="right"]').click();
  ok(tkR.size >= duas && cabeNaTela('#kbRight'), `uma mão só fica maior (${tkR.size}px)`);
  $('#tkVer [data-ver="duas"]').click();
  const d = state.dir; $('#dirPill').click(); ok(state.dir !== d, 'tocar na pílula troca a direção'); setDir(d);
  go('inicio');
  ok(!tkCard.classList.contains('cheia') && $('#tkVer').parentNode === verPai, 'sair da aba sai da tela cheia e devolve tudo');
  ok(tkOpts.size === undefined, 'tamanho automático de novo');
});
teste('dicas de tecla: aparecem só com teclado', () => {
  const tem = document.documentElement.classList.contains('tem-teclado');
  document.documentElement.classList.remove('tem-teclado');
  go('teclado');
  ok(getComputedStyle($('#dirBtn .so-teclado')).display === 'none', 'sem teclado, sem "(Espaço)"');
  igual(comTeclado(), false);
  document.documentElement.classList.toggle('tem-teclado', tem); go('inicio');
});
// Joga sem esperar o relógio: uma rodada pronta para a pessoa responder, e a resposta certa
const ecoVezDe = ()=>{ ecoLimpar(); ecoRodada(); ecoSuaVez(); };
const ecoAcertaTudo = ()=>{ const k = ecoKb(); while(eco.fase==='vez'){ const n = eco.seq[eco.pos]; ecoPress(n.btn, n.midi, k); } ecoLimpar(); };
const ecoErrado = ()=>{ const n = eco.seq[eco.pos]; return state.layout[eco.hand].find(b=>b[n.dir]!==n.midi); };
// guarda e devolve o que os testes do RepeTCHÊ mexem
function ecoGuarda(){ const prog = JSON.stringify(state.progress), cfg = {...ecoCfg}, id = eco.id, mus = store.get('ecoMusica', null);
  return ()=>{ ecoParar(); Object.keys(cfg).forEach(k=>{ ecoCfg[k] = cfg[k]; store.set(ECO_CHAVES[k], cfg[k]); }); eco.id = id; eco.modo = cfg.modo; store.set('ecoMusica', mus); state.progress = JSON.parse(prog); saveProgress(); go('inicio'); }; }
teste('RepeTCHÊ: entra uma nota por rodada, o acerto pontua, no Treino o erro mostra o botão e o fim dá estrelas', () => {
  const volta = ecoGuarda(); delete state.progress.eco.estrelinha; Object.assign(ecoCfg, {passo:1, ajuda:'ver', errar:'treino'});
  go('eco'); eco.id = 'estrelinha'; ecoComecar(); ecoLimpar();
  ok(!$('#ecoCaixa').hidden && $('#ecoSala').hidden && document.body.classList.contains('ec-jogo'), 'a sala dá lugar ao teclado');
  igual(ecoMusica('estrelinha').seq.length, 42); igual(ecoFases('estrelinha').length, 5, 'fases de 8 notas; o resto pequeno entra na última');
  igual(eco.seq.length, 8); igual(eco.fimT, 8); igual(eco.rodadas, 7, 'começa com 2 notas e cresce de 1 em 1');
  igual($$('#ecoVaral .ec-lamp').length, 8, 'uma lâmpada por nota'); ok($('#ecoCuias').hidden, 'no Treino, sem cuias');
  ecoVezDe(); igual(eco.alvo, 2); const k = ecoKb(), n0 = eco.seq[0], n1 = eco.seq[1], lamp = i=>$(`#ecoVaral [data-i="${i}"]`);
  ok(lamp(0).classList.contains('alvo') && !lamp(0).classList.contains('nome'), 'a lâmpada da vez espera, sem dizer o nome');
  ecoPress(n0.btn, n0.midi, k); igual(eco.pos, 1); igual(eco.pontos, 10);
  ok(lamp(0).classList.contains('on') && lamp(0).classList.contains(n0.dir) && lamp(0).classList.contains('nome'), 'acertou: acende na cor do fole, com o nome');
  const errado = ecoErrado(); ecoPress(errado, errado[n1.dir], k);
  igual([eco.pos, eco.erros, eco.combo, eco.fase], [1, 1, 0, 'vez'], 'errou: continua na mesma nota');
  ok(lamp(1).classList.contains('queima') && k.el.querySelectorAll('.key.hint').length===1, 'a lâmpada queima e o botão certo brilha');
  ok($('#ecoBalao').textContent.includes(ecoNome(errado[n1.dir])), 'ele diz a nota que você tocou');
  ecoPress(n1.btn, n1.midi, k); ecoLimpar(); igual(eco.fase, 'entre'); igual(eco.pontos, 20);
  ecoVezDe(); igual(eco.alvo, 3); igual(eco.pos, 0); ecoAcertaTudo(); ok(eco.pontos > 20 + 30, 'rodada perfeita ganha bônus');
  eco.erros = 0; ecoFim(); ok(!$('#ecoFimCard').hidden, 'tela do fim'); igual(state.progress.eco.estrelinha.fases[eco.faseN].estrelas, 3); igual($$('#ecoFimEstrelas svg.on').length, 3);
  ok(state.progress.ecoLuz[dayKey()] && $$('#ecoSemana .ec-lamp').length===7 && $('#ecoSemana .hoje').classList.contains('on'), 'a lâmpada de hoje acende no varal da semana');
  volta();
});
teste('RepeTCHÊ: com três cuias, o erro gasta uma e ele toca de novo; sem cuias, "Quase!" e nada fica salvo', () => {
  const volta = ecoGuarda(); delete state.progress.eco.ode; Object.assign(ecoCfg, {passo:1, ajuda:'ver', errar:'cuias'});
  go('eco'); eco.id = 'ode'; ecoComecar(0); ok(!$('#ecoCuias').hidden, 'as cuias aparecem'); let fim = 0; const g = ()=>fim++; ganchosFim.push(g);
  for(const resta of [2, 1, 0]){
    if(eco.fase!=='vez'){ ecoLimpar(); if(!eco.alvo) ecoRodada(); ecoSuaVez(); }
    const b = ecoErrado(); ecoPress(b, b[eco.seq[0].dir], ecoKb()); igual(eco.cuias, resta); igual(eco.fase, 'entre', 'espera ele tocar de novo'); igual($$('#ecoCuias .foi').length, 3-resta);
  }
  ecoLimpar(); ecoFim(false); ok($('#ecoFimEstrelas').hidden && $('#ecoProxima').hidden && $('#ecoDeNovo').classList.contains('btn-vai'), 'sem estrelas, e o verde é jogar de novo');
  ok(!state.progress.eco.ode, 'nada salvo'); igual(fim, 0, 'a sessão de 5 minutos não conta como feita'); ganchosFim.splice(ganchosFim.indexOf(g), 1);
  // sem escolha guardada, quem começa treina e quem já toca joga com cuias
  const perfil = store.get('perfilAluno', null); ecoCfg.errar = null; state.progress.eco = {};
  store.set('perfilAluno', {exp:'nunca', inst:'nao', obj:'tango'}); igual(ecoErrar(), 'treino'); store.set('perfilAluno', {exp:'bandoneon', inst:'sim', obj:'tango'}); igual(ecoErrar(), 'cuias');
  store.set('perfilAluno', perfil); volta();
});
teste('RepeTCHÊ: "Até clarear" cresce sem fim, vira o fole a cada 8 notas, amanhece e guarda o recorde', () => {
  const volta = ecoGuarda(); delete state.progress.ecoRec; go('eco'); $('#ecoSala [data-aj="modo"][data-v="livre"]').click(); ok($('#ecoVai') && !$('#ecoTrilha'), 'a sala do modo sem fim');
  $('#ecoVai').click(); ecoLimpar(); igual(eco.modo, 'livre'); ok(eco.valendo, 'sempre com três cuias');
  for(let n=1; n<=17; n++){ ecoVezDe(); igual(eco.alvo, n); ecoAcertaTudo(); }
  ok(eco.seq.every((n, i)=>n.dir===(Math.floor(i/8)%2 ? 'close' : 'open') && n.btn[n.dir]===n.midi), 'o fole vira a cada 8, com botões que existem');
  ok(+$('#ecoPalco').style.getPropertyValue('--dia')>0, 'amanhece'); igual(state.progress.ecoRec, 17);
  ecoVezDe(); ecoFim(false); ok(/17/.test($('#ecoFimTit').textContent), '17 notas de memória'); ecoParar(); ok(/17/.test($('#ecoSala').textContent), 'o recorde aparece na sala'); delete state.progress.ecoRec; ecoSala(); ok(!/Recorde/.test($('#ecoSala').textContent), 'quem nunca jogou não vê "Recorde: 0"');
  volta();
});
teste('RepeTCHÊ: fases feitas voltam depois de 1, 3 e 7 dias, no máximo três por vez', () => {
  const volta = ecoGuarda(), hoje = diaN(); state.progress.ecoRev = {}; state.progress.eco = {ode:{fases:{0:{pts:1, estrelas:3}}}};
  igual(ecoDevidas().map(d=>d.id+d.i), ['ode0'], 'fase de antes disso existir volta logo');
  igual(ecoRevAnota('ode', 0, 3), 0); igual(ecoDevidas().length, 0, 'feita hoje: só amanhã'); igual(ecoRevAnota('ode', 0, 3), null, 'jogar de novo hoje não adianta o calendário');
  const R = state.progress.ecoRev;
  for(const [degrau, dias] of [[0, 1], [1, 3], [2, 7]]){ R['ode:0'] = (hoje-dias+1)*10 + degrau; igual(ecoDevidas().length, 0); R['ode:0'] = (hoje-dias)*10 + degrau; igual(ecoDevidas().length, 1, `volta depois de ${dias}`); igual(ecoRevAnota('ode', 0, 3), degrau+1); }
  igual(ecoDevidas().length, 0, 'voltou as três vezes: já é sua'); R['ode:0'] = (hoje-3)*10 + 1; igual(ecoRevAnota('ode', 0, 1), 0, 'muitos erros: volta amanhã');
  state.progress.eco = {estrelinha:{fases:{0:{pts:1,estrelas:3},1:{pts:1,estrelas:3},2:{pts:1,estrelas:3},3:{pts:1,estrelas:3}}}, sumiu:{fases:{0:{pts:1,estrelas:3}}}}; igual(ecoDevidas().length, 3, 'três por vez, sem músicas apagadas');
  go('eco'); igual($$('#ecoVolta button').length, 3); $$('#ecoVolta button')[1].click(); igual([eco.id, eco.sel, eco.fase], ['estrelinha', 1, ''], 'tocar numa leva a fase para o palco');
  volta();
});
teste('RepeTCHÊ em fases: completar uma libera a seguinte, e todas liberam a música inteira', () => {
  const volta = ecoGuarda(); delete state.progress.eco.ode; Object.assign(ecoCfg, {passo:1, errar:'treino', modo:'musica'}); eco.modo = 'musica';
  go('eco'); ecoEscolher('ode'); const n = ecoFases('ode').length; ok(n > 1, 'a música tem mais de uma fase');
  igual(ecoProximaFase('ode'), 0); ok(ecoLiberada('ode', 0) && !ecoLiberada('ode', 1) && !ecoTudoLiberado('ode'), 'só a fase 1 começa liberada');
  ok($$('#ecoTrilha .ec-fase').length === n+1 && $('#ecoTrilha [data-fase="1"]').disabled && $('#ecoTrilha [data-fase="tudo"]').disabled, 'na sala: as fases e a música inteira, trancadas');
  $('#ecoVai').click(); ecoLimpar(); igual(eco.faseN, 0); eco.erros = 0; ecoFim();
  ok(ecoLiberada('ode', 1), 'fase 2 liberada'); ok(/2/.test($('#ecoFimLib').textContent) && !$('#ecoFimLib').hidden, 'a tela do fim avisa');
  igual($$('#v-eco .btn-vai').filter(b=>b.offsetParent).length, 1, 'um verde só');
  igual(ecoSegue(), 'fase'); $('#ecoProxima').click(); ecoLimpar(); igual(eco.faseN, 1, '"Ir para a fase 2" começa a seguinte');
  igual(eco.seq[0].midi, ecoMusica('ode').seq[8].midi, 'a fase 2 começa na 9ª nota');
  for(let i=1; i<n; i++){ ecoComecar(i); ecoLimpar(); eco.erros = 0; ecoFim(); }
  ok(ecoTodasFeitas('ode') && ecoTudoLiberado('ode'), 'todas feitas: música inteira liberada'); igual(ecoProximaFase('ode'), 'tudo');
  igual(ecoSegue(), 'tudo'); ecoComecar('tudo'); ecoLimpar(); const total = ecoMusica('ode').seq.length; igual(eco.seq.length, total);
  let r = 0; while(eco.fase!=='fim' && r<60){ ecoVezDe(); ok(eco.alvo-eco.ini<=11, 'trechos curtos'); ecoAcertaTudo(); r++; if(eco.alvo>=total) break; }
  igual(eco.alvo, total, 'chega ao fim da música'); igual(r, eco.rodadas, 'no número de rodadas previsto');
  eco.erros = 5; ecoFim(); igual(state.progress.eco.ode.estrelas, 1, 'a música inteira tem a sua própria nota');
  volta();
});
teste('Melodias: a bolinha da partitura pousa em cima da nota atual', () => {
  go('melodias'); const ligado = $('#melStaffOn').checked; $('#melStaffOn').checked = true; drawMelStaff();
  const b = $('#staffBola'); ok(b && b.style.display === 'none', 'escondida antes de tocar');
  staffCursor(0); ok(b.style.display !== 'none' && b._pos.x === 58, 'aparece na primeira nota');
  const y0 = +$('#melStaff g[data-g="0"]').dataset.y; igual(b._pos.y, y0 - 22, 'logo acima da nota');
  igual(b.querySelector('text').textContent, noteName(mel.cur.notes[mel.cur.groups[0].idxs[0]].midi), 'com o nome da nota que está tocando');
  staffCursor(1); ok(b._pos.x > 58, 'pula para a seguinte'); staffCursor(-1); ok(b.style.display === 'none', 'some ao parar');
  $('#melStaffOn').checked = ligado; drawMelStaff(); go('inicio');
});
teste('Eco: todas as músicas têm notas com botão e fole', () => {
  for(const x of ECO_MUSICAS){ const {seq} = ecoMusica(x.id); ok(seq.length>=8 && seq.every(n=>n.btn && n.dir), x.id); }
});
teste('RepeTCHÊ: o gaúcho se mexe com o fole, fala e festeja, e responde ao toque', async () => {
  const volta = ecoGuarda(); go('eco'); ok(await carregarGaucho(), 'os quadros chegaram'); igual(Object.keys(gauQuadros.q).length, 107);
  const g = ecoGau, anda = (seg, parado)=>{ for(let i=0; i<seg*50; i++) g.passo(.02, parado); }, v0 = g.visto; g.visto = false; g.jeito('ouve'); anda(1);
  const p0 = g.p; g.sopra('close', .4); anda(.5); ok(g.p<p0, 'fechando, o fole fecha'); const p1 = g.p; g.sopra('open', .4); anda(.5); ok(g.p>p1, 'abrindo, o fole abre');
  for(let i=0; i<30; i++){ g.sopra('open', .3); anda(.3); } ok(g.p<=GAU_ABERTO+5, 'nunca passa do fim do fole');
  g.jeito('triste'); anda(1); ok(g.p>=163 && g.p<=166, 'o "opa"'); ecoMuyBueno(); igual([g.est, $('#ecoBalao').textContent], ['fala', 'Muy bueno!']); anda(.1); ok(g.p<100, 'a boca se mexe');
  g.jeito('festa'); anda(1); ok(g.p>=197 && g.p<=211, 'o sorriso'); g.sauda(); if(!movReduzido()){ anda(1.2); ok(g.p>220, 'tira o chapéu'); }
  g.jeito('festa'); g.passo(.02, true); igual(g.p, 206, 'sem animação, um quadro por jeito');
  clearTimeout(ecoTFala); g.visto = v0; $('#ecoGau').click(); ok($('#ecoBalao').textContent.length>3, 'tocar nele responde'); volta();
});
teste('o gaúcho se move sem trancos: para e arranca aos poucos, e há mapa de movimento para cada par de quadros', async () => {
  ok(await carregarGaucho()); for(let i=0; i<40 && !gauMapa; i++) await new Promise(r=>setTimeout(r, 50));
  ok(gauMapa, 'o mapa chegou'); const ks = Object.keys(gauQuadros.q).map(Number); igual(gauMapa.i.join(), ks.filter(k=>ks.includes(k+1)).join(), 'um mapa por par de quadros vizinhos');
  igual([gauMapa.img.naturalWidth, gauMapa.img.naturalHeight], [gauMapa.w*2*gauMapa.c, gauMapa.h*gauMapa.l]);
  const g = criarGaucho(document.createElement('div').appendChild(document.createElement('canvas'))); if(gauOlha) gauOlha.unobserve(g.cv); g.visto = false;
  let p = g.p, v = 0, pior = 0, min = 999, max = 0, parou = 0, corrida = 0; const anda = (seg, f)=>{ for(let i=0; i<seg*60; i++){ g.passo(1/60, false); const n = (g.p-p)*60; pior = Math.max(pior, Math.abs(n-v)); v = n; p = g.p; corrida = Math.abs(n)<.02 ? corrida+1 : 0; parou = Math.max(parou, corrida); min = Math.min(min, p); max = Math.max(max, p); } };
  anda(20); ok(pior<4, 'parado: a velocidade nunca muda de repente (' + pior.toFixed(1) + ')'); ok(min>=168 && max<=207 && max-min>22, 'abre e fecha o fole inteiro'); ok(parou<20, 'nunca congela');
  g.sopra('open', .4); anda(.4); g.sopra('close', .4); anda(.4); g.jeito('festa'); anda(1); if(!movReduzido()){ g.sauda(); anda(4); igual(g.est, 'parado', 'cumprimentou e voltou'); }
  ok(pior<26, 'trocar de jeito no meio do caminho também não dá tranco (' + pior.toFixed(1) + ')'); gauchos.splice(gauchos.indexOf(g), 1);
});
teste('RepeTCHÊ: as falas dele existem nos três idiomas, esperam a vez e se calam na primeira nota', async () => {
  const volta = ecoGuarda(), lang0 = state.lang, G0 = [gauFalas, gauFalasCarga], chaves = Object.values(ECO_VOZ).concat('opa');
  for(const l of ['es', 'en', 'pt']){ state.lang = l; gauFalasCarga = null; ok(await carregarFalas(), l); ok(chaves.every(c=>gauFalas[c] && gauFalas[c][0]>.25 && gauFalas[c][0]<3.5 && gauFalas[c][1].length>2000), 'todas as falas em '+l); igual(Object.keys(gauFalas).length, new Set(chaves).size, 'nenhuma sobrando'); }
  state.lang = lang0; ac(); Object.assign(ecoCfg, {voz:true, tocar:'tela', passo:1, errar:'treino'}); go('eco'); eco.id = 'ode'; eco.modo = 'musica'; const espera = ()=>new Promise(r=>setTimeout(r, 150));
  ok(ecoFala('Escuta bem…')>400, 'devolve quanto dura'); igual(ecoFala('Lá vai de novo.'), 0, 'frase sem gravação: só o balão');
  ecoComecar(0); ecoLimpar(); ecoRodada(); ecoSuaVez(); ok(gauSoando, 'passa a vez falando'); await espera();
  ecoPress(eco.seq[0].btn, eco.seq[0].midi, ecoKb()); igual(gauSoando, null, 'a primeira nota cala a voz');
  ecoCfg.tocar = 'instrumento'; ecoLimpar(); ecoSuaVez(); igual(gauSoando, null, 'com o microfone ouvindo, não fala na vez da pessoa'); ecoCfg.tocar = 'tela';
  ecoCfg.voz = false; igual(ecoFala('Bah, que lindo!'), 0, 'voz desligada: só o balão'); ok($('#ecoBalao').textContent==='Bah, que lindo!'); ecoCfg.voz = true;
  ecoFala('Bah, que lindo!'); ecoParar(); igual(gauSoando, null, 'sair cala'); [gauFalas, gauFalasCarga] = G0; volta();
});
teste('RepeTCHÊ: escolher uma música leva ela para o palco, e Começar começa', () => {
  const volta = ecoGuarda(); go('eco'); $('#ecoMusicas [data-id="ode"]').click();
  igual([eco.id, eco.fase], ['ode', '']); ok($('#ecoSala h3').textContent===ecoNomeMus('ode') && $('#ecoMusicas [data-id="ode"]').getAttribute('aria-pressed')==='true', 'pronta no palco e marcada na estante');
  $('#ecoVai').click(); ecoLimpar(); igual(eco.fase, 'contagem'); $('#ecoSair').click(); igual(eco.fase, ''); ok(!$('#ecoSala').hidden && !document.body.classList.contains('ec-jogo'), 'o X volta para a sala');
  $('#ecoVai').click(); go('desafios'); ok(!eco.fase && !document.body.classList.contains('ec-on') && !document.body.classList.contains('ec-jogo'), 'sair da aba para o jogo'); volta();
});
teste('RepeTCHÊ: a estante (filtros, música do dia pelo nível, selos, prévia) e os ajustes de "Do seu jeito"', () => {
  const volta = ecoGuarda(), filtro0 = ecoFiltro, dia0 = store.get('ecoDoDia', null), perfil0 = store.get('perfilAluno', null);
  go('eco'); ecoFiltro = 'todas'; ecoAbaixo(); igual($$('#ecoMusicas .ec-carta').length, ECO_MUSICAS.length, 'todas as músicas');
  $('#ecoFiltros [data-filtro="left"]').click(); ok($$('#ecoMusicas .ec-carta').length>0 && $$('#ecoMusicas .ec-carta').every(c=>ecoMusica(c.dataset.carta).mao==='left'), 'filtro: só a mão esquerda');
  $('#ecoFiltros [data-filtro="esc"]').click(); ok($$('#ecoMusicas .ec-carta').every(c=>ECO_MUSICAS.find(x=>x.id===c.dataset.carta).cat==='esc'), 'filtro: escalas e exercícios');
  $('#ecoFiltros [data-filtro="todas"]').click(); igual(ecoTitulo('Mão esquerda: escala de Dó maior'), 'Escala de Dó maior', 'o cartão não repete a mão no título');
  ok(!$('#ecoMusicas').textContent.includes('Mão esquerda:'), 'nenhum título com "Mão esquerda:"');
  // música do dia: do nível do aluno, e não muda no mesmo dia
  store.set('ecoDoDia', null); store.set('perfilAluno', {exp:'nunca', inst:'nao', obj:'tango'});
  const dia = ecoDoDia(); igual(ECO_MUSICAS.find(x=>x.id===dia).dif, ecoNivelAluno(), 'do nível do aluno'); igual(ecoDoDia(), dia, 'a mesma o dia todo');
  store.set('ecoDoDia', null); store.set('perfilAluno', {exp:'bandoneon', inst:'sim', obj:'tango'}); ok(ecoNivelAluno()>=2, 'quem já toca começa no intermediário');
  store.set('ecoDoDia', null); ecoAbaixo(); ok($(`#ecoMusicas [data-carta="${ecoDoDia()}"] .ec-selo.dodia`), 'o cartão da música do dia tem o selo');
  ok(!ecoNova({id:'x', nova:'2020-01-01'}) && ecoNova({id:'x', nova:dayKey()}), '"Nova": só nos primeiros 30 dias');
  // ouvir o começo não começa o jogo, não troca a música e para ao tocar de novo
  const id = eco.id, ouvir = $('#ecoMusicas [data-carta="esc-do"] .ec-ouve'); ouvir.click(); ok(ouvir.closest('.ec-carta').classList.contains('toca') && !eco.fase && eco.id===id, 'prévia sem abrir o jogo');
  ouvir.click(); ok(!ouvir.closest('.ec-carta').classList.contains('toca'), 'tocar de novo para');
  // ajustes: recolhidos, guardados no aparelho; o teste do microfone só aparece no "No meu bandoneon"
  eco.aberto = false; ecoSala(); ok($('#ecoAjustes').hidden); $('#ecoJeito').click(); ok(!$('#ecoAjustes').hidden);
  igual($$('#ecoAjustes .ec-op').length, 6); const poe = (k, v)=>{ $(`#ecoSala [data-aj="${k}"][data-v="${v}"]`).click(); igual($(`#ecoSala [data-aj="${k}"][aria-pressed="true"]`).dataset.v, v); };
  poe('passo', '3'); igual([ecoCfg.passo, store.get('ecoPasso', 0)], [3, 3]); ecoComecar(0); ecoVezDe(); igual(eco.alvo, 3, 'três notas por rodada'); ecoParar();
  poe('tocar', 'instrumento'); ok(!$('#ecoMic').hidden, 'painel do microfone'); poe('tocar', 'tela'); ok($('#ecoMic').hidden);
  poe('errar', 'cuias'); poe('vel', '0.75'); igual(ecoCfg.vel, .75); poe('voz', 'false'); igual(ecoCfg.voz, false); $('#ecoJeito').click();
  ecoFiltro = filtro0; store.set('ecoFiltro', filtro0); store.set('ecoDoDia', dia0); store.set('perfilAluno', perfil0); volta();
});

teste('RepeTCHÊ: as três ajudas são diferentes, e os nomes das notas ficam sempre nos botões', async () => {
  const volta = ecoGuarda(), nomes0 = state.showLabels; Object.assign(ecoCfg, {passo:2, vel:1}); setMostrarNomes(false); go('eco'); eco.id = 'esc-do';
  const estado = async modo=>{
    ecoCfg.ajuda = modo; ecoComecar(0); ecoLimpar(); ecoRodada(); eco.fase = 'ouvir'; await new Promise(r=>setTimeout(r, 480)); // a primeira nota entra em 380 ms
    const n = eco.seq[0], k = $$('#ecoKbR .key')[state.layout.right.findIndex(b=>b.id===n.btn.id)], l = $('#ecoVaral [data-i="0"]');
    const r = {acende:k.classList.contains('down'), nome:l.classList.contains('nome'), luz:l.classList.contains('on'), fole:l.classList.contains(n.dir), longe:$$('#ecoKbR .key.longe').length>0, noBotao:k.textContent};
    ecoSuaVez(); r.vez = $('#ecoDir').textContent; ecoParar(); return r;
  };
  const ver = await estado('ver'), fole = await estado('fole'), ouvido = await estado('ouvido');
  ok(ver.acende && ver.nome && ver.luz && ver.fole && ver.longe, 'Com luzes: o botão, o nome na lâmpada e o fole');
  ok(!fole.acende && !fole.nome && fole.luz && fole.fole, 'Só o fole: a lâmpada na cor do fole, sem botão nem nome');
  ok(!ouvido.acende && !ouvido.nome && ouvido.luz && !ouvido.fole && !ouvido.longe, 'De ouvido: nenhuma pista enquanto toca');
  ok([ver, fole, ouvido].every(r=>r.noBotao), 'nomes nos botões, mesmo desligados em Ajustes'); ok(ouvido.vez===dirLabel(eco.dir) || ouvido.vez.length>3, 'na vez da pessoa, o fole aparece');
  eco.id = 'esq-do'; ecoComecar(0); ecoLimpar(); ok(!$('#ecoKbL').hidden && $('#ecoKbR').hidden, 'música da mão esquerda: o teclado da esquerda');
  setMostrarNomes(nomes0); volta();
});
teste('Academia: a nota da vez fica em destaque, com o fole e a dica; no escuro, sem dica de posição', () => {
  go('academia'); carregarExercicio('n3-legato'); acadIniciar();
  igual($('#acDiz').textContent, noteName(acad.eventos[0].midi)); ok($('#acFeed .ac-cor.open') && $('#acFeed .ac-dica'), 'fole e dica');
  acadParar(); $('#acModo [data-etapa="2"]').click(); acadIniciar();
  igual($('#acDiz').textContent, noteName(acad.eventos[0].midi)); ok($('#acFeed .ac-cor') && !$('#acFeed .ac-dica'), 'no escuro só o fole');
  ok(!document.querySelector('#acKbRight .key.guia'), 'e nenhum botão aceso');
  acadParar(); go('inicio');
});
teste('botão de começar muda de cor enquanto roda (Melodias e Desafios)', () => {
  go('melodias'); loadMelody(BUILTIN_MELODIES[0].id); $('#melStart').click();
  ok($('#melStart').classList.contains('rodando'), 'Melodias: Parar com a cor de rodando');
  $('#melStart').click(); ok(!$('#melStart').classList.contains('rodando'), 'parou: volta ao normal');
  go('desafios'); $('[data-ch="find"]').click(); $('#fStart').click();
  ok($('#fConfig').hidden && !$('#fResumo').hidden && $$('#fResumoChips .fd-chip').length===4, 'Desafio: o menu vira uma barra de resumo com as escolhas');
  fq.round = 10; nextFind(); ok(!$('#fConfig').hidden && $('#fResumo').hidden, 'no fim o menu volta');
  igual($('#fStart').textContent.trim(), 'Começar desafio', 'o botão diz Começar desafio, nunca Recomeçar');
  go('inicio');
});
teste('Menus de Melodias, Acordes e Teclado: botões lado a lado e resumo enquanto toca', async () => {
  // Acordes: a tônica vira 12 botões; tocar num muda o <select> por trás e o acorde mostrado
  go('acordes'); await esperar();
  const notas = $$('#chMenu .menu-seg-notas button'); igual(notas.length, 12, 'doze tônicas');
  notas[7].click(); igual($('#chRoot').value, '7', 'o botão muda o valor'); ok(notas[7].classList.contains('on') && notas[7].getAttribute('aria-checked')==='true');
  ok($('#chTitle').textContent.startsWith(rootName(7)), 'e o acorde na tela acompanha');
  igual($$('#chMenu .menu-seg-tipos button').length, Object.keys(CHORD_TYPES).length, 'um botão por tipo de acorde');
  chDirecao('open'); $('#chVira').click(); igual(ch.dir, 'close', 'a barra do fole vira a direção'); $('#chVira').click();
  // Acordes: o treino troca o menu, e o botão da faixa sai dele
  $('#chTrain').click(); ok($('#chExplore').hidden); $('#tcToca').click(); ok(!ch.training && !$('#chExplore').hidden, '"Sair do treino" volta ao menu');
  // Melodias: o botão verde diz o que vai acontecer; enquanto toca, o menu vira um resumo com "Parar"
  go('melodias'); loadMelody(BUILTIN_MELODIES[0].id);
  $('#melMode').value = 'listen'; $('#melMode').onchange(); igual($('#melStart').textContent, 'Ouvir a melodia');
  ok($('#melMenu [data-v="listen"]').classList.contains('on'), 'o modo aceso acompanha o valor');
  $('#melMenu [data-v="wait"]').click(); igual($('#melMode').value, 'wait'); igual($('#melStart').textContent, 'Começar a tocar');
  $('#melStart').click(); ok(mel.running && $('#melMenu').hidden && !$('#melResumo').hidden && $('#melEscolha').hidden, 'tocando: só o resumo');
  ok($$('#melResumoChips .menu-chip').length >= 2, 'o resumo mostra o modo e a velocidade');
  $('#melParar').click(); ok(!mel.running && !$('#melMenu').hidden && $('#melResumo').hidden && !$('#melEscolha').hidden, '"Parar" devolve o menu');
  go('teclado');
  // os interruptores do Teclado dizem se estão ligados
  const nomes = state.showLabels; $('#labelsBtn').click(); igual($('#labelsBtn').getAttribute('aria-pressed'), String(!nomes)); $('#labelsBtn').click();
  go('inicio');
});
teste('Acordes: as constelações e os teclados mostram as mesmas formas, com as notas certas, nas duas mãos e direções', () => {
  go('acordes'); const pc12 = n=>((n%12)+12)%12, desenhos = new Set(), dir0 = ch.dir;
  try { for(const dir of ['open','close']){ chDirecao(dir); for(let pc=0; pc<12; pc++) for(const tipo of Object.keys(CHORD_TYPES)){
    $('#chRoot').value = pc; $('#chType').value = tipo; showChord(true); const rot = `${chordName(pc, tipo)} ${dir}`, doAcorde = new Set(CHORD_TYPES[tipo].iv.map(i=>(pc+i)%12)), cs = $$('#tcTela .const');
    igual(cs.length, innerWidth<1000 ? ch.vs[ch.hand].length : ch.vs.left.length+ch.vs.right.length, 'uma constelação por forma: ' + rot);
    for(const c of cs){ const v = ch.vs[c.dataset.m][c.dataset.i], bs = [...v.btns].sort((a,b)=>a.x-b.x), nomes = [...c.querySelectorAll('.rot')].slice(0, bs.length).map(x=>x.textContent);
      ok(bs.every(b=>doAcorde.has(pc12(b[dir]))), 'só notas do acorde: ' + rot); igual(nomes, bs.map(b=>nomeNoAcorde(pc, tipo, b[dir])), 'os nomes das estrelas: ' + rot);
      ok([...c.querySelectorAll('.halo')].every(x=>x.classList.contains(dir)), 'na cor do fole: ' + rot); desenhos.add(c.dataset.m + v.btns.map(b=>b.id).sort()); }
    for(const m of ['left','right']){ const v = ch.vs[m][ch.sels[m]], el = m==='left' ? '#ckLeft' : '#ckRight', L = state.layout[m], ks = $$(el+' .key');
      if(!ks.length) continue; igual(ks.map((k,i)=>k.classList.contains('chord') ? L[i].id : 0).filter(Boolean).sort(), v ? v.btns.map(b=>b.id).sort() : [], 'o teclado marca a forma escolhida: ' + rot);
      if(state.showLabels) ok(ks.every((k,i)=>k.textContent===noteName(L[i][dir])), 'e todo botão tem o nome da nota: ' + rot); }
  } } } finally { chDirecao(dir0); }
  ok(desenhos.size > 100, desenhos.size + ' formas diferentes');
  $('#chRoot').value = 9; $('#chType').value = 'menor'; showChord(true); chEscolhe('left', 1); igual(ch.sels.left, 1); ok($$('#tcTela .const[data-m="left"]')[1].classList.contains('on'), 'escolher no céu acende a forma'); go('inicio');
});
teste('Acordes: as notas são grafadas por terças (Mi maior tem Sol♯, não Lá♭)', () => {
  const antes = {lang:state.lang, names:state.names}; state.lang = 'pt'; state.names = 'pt';
  const n = (pc, tipo) => notasDoAcorde(pc, tipo).map(x=>x.nome).join(' ');
  igual(n(4, 'maior'), 'Mi Sol♯ Si'); igual(n(11, 'maior'), 'Si Ré♯ Fá♯'); igual(n(6, 'maior'), 'Fá♯ Lá♯ Dó♯');
  igual(n(1, 'maior'), 'Dó♯ Mi♯ Sol♯'); igual(n(8, 'menor'), 'Lá♭ Dó♭ Mi♭'); igual(n(10, 'dom7'), 'Si♭ Ré Fá Lá♭');
  igual(n(2, 'm6'), 'Ré Fá Lá Si'); igual(n(0, 'dim7'), 'Dó Mi♭ Sol♭ Lá'); // Si𝄫 vira Lá, o nome da tecla
  // em todos os acordes: um nome por nota, cada nome é mesmo daquela nota, cada letra uma vez só (fora o diminuto)
  const LET = ['Dó','Ré','Mi','Fá','Sol','Lá','Si'], NAT = [0,2,4,5,7,9,11];
  for(let pc = 0; pc < 12; pc++) for(const tipo of Object.keys(CHORD_TYPES)){
    const ns = notasDoAcorde(pc, tipo);
    ok(ns.every(x=>{ const l = LET.findIndex(L=>x.nome.startsWith(L)), a = x.nome.endsWith('♯') ? 1 : x.nome.endsWith('♭') ? -1 : 0;
      return l >= 0 && ((NAT[l] + a + 12) % 12)===x.pc; }), 'nome certo para a nota: ' + chordName(pc, tipo));
    if(tipo!=='dim7') igual(new Set(ns.map(x=>x.nome.replace(/[♯♭]/, ''))).size, ns.length, 'uma letra por nota: ' + chordName(pc, tipo));
  }
  // com oitava: Dó♭ é a tecla do Si, uma oitava "acima" no nome
  igual(nomeNoAcorde(8, 'menor', 59, 59), 'Dó♭4'); igual(nomeNoAcorde(4, 'maior', 68, 68), 'Sol♯4');
  // espanhol e nomes em letras
  state.lang = 'es'; igual(n(4, 'maior'), 'Mi Sol♯ Si'); igual(n(10, 'dom7'), 'Si♭ Re Fa La♭');
  state.names = 'en'; igual(n(4, 'maior'), 'E G♯ B'); igual(n(8, 'menor'), 'A♭ C♭ E♭');
  Object.assign(state, antes);
  // na tela, esses nomes
  go('acordes'); $('#chRoot').value = '4'; $('#chType').value = 'maior'; showChord();
  ok($('#chNotes').textContent.includes('Sol♯') && !$('#chNotes').textContent.includes('Lá♭'), 'o explorador escreve Sol♯ em Mi maior');
  go('inicio');
});
teste('Acordes: a sequência leva de volta à tônica, segue o tom escolhido e para no botão', () => {
  go('acordes'); $('#chRoot').value = 9; $('#chRoot').onchange();
  igual(chGraus().map(([pc, ty])=>[pc, ty]), [[9,'menor'],[2,'menor'],[4,'dom7'],[9,'menor']], 'Lá menor: Lám, Rém, Mi7, Lám');
  $('#chRoot').value = 2; $('#chRoot').onchange(); igual(chGraus()[2][0], 9, 'em Ré, a dominante é Lá7'); igual($$('#tcFx [data-sq]').length, 4);
  $('#tcToca').click(); ok(ch.seq && ch.seq.i===0); ok($$('#tcFx [data-sq]')[0].classList.contains('on')); $('#tcToca').click(); ok(!ch.seq, 'parou');
  $$('#tcFx [data-sq]')[2].click(); igual([$('#chRoot').value, $('#chType').value], ['9', 'dom7'], 'tocar num acorde da faixa mostra ele'); $('#tcToca').click(); go('inicio'); ok(!ch.seq, 'sair da aba para a sequência');
});
teste('Tocar no pampa: um palco só, que acompanha a aba, e some na estante, na importação e nas escalas', async () => {
  const visivel = ()=>document.body.classList.contains('tc-on');
  for(const v of ['teclado','melodias','acordes','microfone']){ if(v==='melodias') rep.tela = 'estudo'; go(v); ok(visivel(), v); ok($('#v-'+v).contains($('#tcCeu')) && $('#v-'+v).contains($('#tcFaixa')), 'o céu está em ' + v);
    igual($('#tcModos [aria-current]').dataset.go, v); igual($('#tcFaixa').hidden, v==='microfone'); ok($('#tcTit').textContent.trim(), 'título em ' + v); ok($(`#v-${v} .tc-solo .key`).textContent || !state.showLabels, 'nomes nos botões'); }
  go('melodias'); repTela('estante'); ok(!visivel(), 'na estante, sem palco'); repTela('importar'); ok(!visivel()); $('#scaleOpen').click(); await esperar(); ok(!visivel(), 'nas escalas guiadas também'); $('#scClose').click(); await esperar(); repTela('estudo'); ok(visivel());
  const aj = $('#v-melodias [data-tc-ajustes]'), bt = $('#tcAj'); ok(aj.hidden); bt.click(); ok(!aj.hidden && bt.getAttribute('aria-expanded')==='true' && aj.contains($('#melAjustes')), 'os ajustes desta aba'); igual($$('[data-tc-ajustes]:not([hidden])').length, 1);
  go('teclado'); ok($$('[data-tc-ajustes]').every(a=>a.hidden), 'trocar de aba fecha os ajustes'); go('inicio'); ok(!visivel());
});
teste('Tocar no pampa: cinco velocidades, lembradas por aba', () => {
  const g = store.get('tcVels', null), v0 = $('#melSpeed').value; go('teclado'); igual($$('#tcVels button').map(b=>b.dataset.v), ['0.5','0.75','1','1.5','2']); $('#tcVels [data-v="0.5"]').click(); igual(tcVel(), .5);
  rep.tela = 'estudo'; go('melodias'); $('#tcVels [data-v="2"]').click(); igual($('#melSpeed').value, '200', 'em Melodias é a mesma velocidade do painel'); $('#melSpeed').value = 85; $('#melSpeed').dispatchEvent(new Event('input')); igual($('#tcVelS').value, '0.85', 'e o contrário também');
  go('teclado'); igual($('#tcVels [aria-pressed=true]').dataset.v, '0.5', 'Livre lembra a sua'); tcPoeVel(1); $('#melSpeed').value = v0; $('#melSpeed').dispatchEvent(new Event('input')); $('#melSpeed').dispatchEvent(new Event('change')); if(!g) store.set('tcVels', {}); go('inicio');
});
teste('Livre: o que se toca fica no céu e na faixa, vira música em Melodias e volta com as mesmas notas', () => {
  const antes = store.get('melodies', []); go('teclado'); setDir('open'); $('#tcLimpa').click(); ok($('#tcToca').disabled && $('#tcGuarda').disabled, 'sem notas, nada a ouvir ou guardar');
  const [a, c, d] = [5, 9, 20].map(i=>state.layout.right[i]), e = state.layout.left[8];
  tkR.tocar(a.id); ok($('#tcFx .n.viva'), 'a barra cresce enquanto a nota soa'); tkR.soltar(a.id); ok(!$('#tcFx .n.viva')); igual($$('#tcTela .est').length, 1, 'uma estrela'); igual($('#tcTit').textContent, `${noteName(a.open)}, abrindo`);
  // tempos exatos: uma nota, duas juntas abrindo, e uma da esquerda fechando
  tc.hist = [{t:0, d:.5, m:a.open, dir:'open', b:a, mao:'right'}, {t:.5, d:1, m:c.open, dir:'open', b:c, mao:'right'}, {t:.52, d:1, m:d.open, dir:'open', b:d, mao:'right'}, {t:1.75, d:.3125, m:e.close, dir:'close', b:e, mao:'left'}]; tc.ult = tc.hist[3]; tcLivre();
  $('#tcGuarda').click(); const lista = store.get('melodies', []); igual(lista.length, antes.length+1); const m = parseMelody(lista[lista.length-1].text), tocam = m.notes.filter(n=>!n.rest).sort((x,y)=>x.t-y.t || x.midi-y.midi);
  igual(tocam.map(n=>n.midi), [a.open, ...[c.open, d.open].sort((x,y)=>x-y), e.close], 'as mesmas notas'); igual(tocam.map(n=>n.t), [0, 1, 1, 3.5], 'no tempo certo'); igual(tocam.map(n=>n.hand), ['right','right','right','left']);
  loadMelody(lista[lista.length-1].id); igual(mel.cur.groups.filter(g=>g.dir).map(g=>g.dir), ['open','open','close'], 'com o fole que foi usado');
  store.set('melodies', antes); renderMelList(); loadMelody(BUILTIN_MELODIES[0].id); tc.hist = null; go('inicio');
});
teste('Melodias: texto com notas juntas numa mão (Dó4+Mi4)', () => {
  const m = parseMelody('título: x\nmão: direita\nbpm: 60\nDó4+Mi4:4 Sol4:8 Dó4+Sol4:2'); igual(m.notes.map(n=>[n.t, n.midi, n.beats]), [[0,60,1],[0,64,1],[1,67,.5],[1.5,60,2],[1.5,67,2]]); buildTimeline(m); igual(m.groups.length, 3); igual(m.totalBeats, 3.5);
});
teste('Melodias no palco: ouvir anda pela paisagem, a velocidade muda no meio e o trecho se repete', () => {
  const raf = window.requestAnimationFrame, now = performance.now, sons = []; const soa = tcSoa; let fila = new Map(), agora = 5000, nq = 0; const caf = window.cancelAnimationFrame; const v0 = $('#melSpeed').value;
  window.requestAnimationFrame = f=>{ fila.set(++nq, f); return nq; }; window.cancelAnimationFrame = n=>fila.delete(n); performance.now = ()=>agora; tcSoa = m=>sons.push(m);
  const anda = s=>{ for(let i=0; i<s*20; i++){ agora += 50; const q = [...fila.values()]; fila = new Map(); q.forEach(f=>f(agora)); } };
  try {
    rep.tela = 'estudo'; go('melodias'); loadMelody('ode'); tcPoeVel(1); const bpm = mel.cur.bpm; ok($('#tcToca').classList.contains('vai'), 'parado, "Ouvir" é o verde da tela'); $('#tcToca').click(); ok(!$('#tcToca').classList.contains('vai'));
    anda(4); const p1 = mel.pos; ok(Math.abs(p1 - 3.9*bpm/60) < .3, 'no andamento: ' + p1); const tocadas = playableNotes().filter(n=>n.t<=p1).map(n=>n.midi); igual(sons, tocadas, 'soaram as notas até aqui');
    tcPoeVel(2); anda(2); ok(Math.abs(mel.pos-p1 - 2*2*bpm/60) < .3, 'o dobro da velocidade no meio da música'); ok(mel.running);
    repPoeTrecho(0); const v = repVolta(); for(let i=0; i<30; i++){ anda(1); ok(mel.running && mel.pos>=v[0] && mel.pos<v[1]+.01, 'dentro do trecho: ' + mel.pos); }
    ok($$('#tcFx .sb').length===2, 'o resto da faixa escurece'); $('#tcTrecho').click(); ok(!repVolta() && mel.running); anda(40); ok(!mel.running, 'sem repetição, a música acaba'); ok($('#tcToca').classList.contains('vai'));
    tcMelVai(8); igual(mel.pos, 8, 'tocar na faixa leva até lá'); igual(mel.cur.groups[melGrupoEm(8)].t, 8);
  } finally { window.requestAnimationFrame = raf; window.cancelAnimationFrame = caf; performance.now = now; tcSoa = soa; if(mel.running) stopMelody(); rep.tr = -1; $('#melSpeed').value = v0; $('#melSpeed').dispatchEvent(new Event('input')); loadMelody(BUILTIN_MELODIES[0].id); go('inicio'); }
});
teste('Melodias no palco: "Eu toco" espera cada nota e avisa quando a pessoa chega ao fim', () => {
  rep.tela = 'estudo'; go('melodias'); loadMelody('estrelinha'); const id = mel.cur.id, rec = state.progress.melodies[id]; $('#tcEu').click(); ok(mel.running && $('#melMode').value==='wait');
  let n = 0; while(mel.running && n++<200){ const c = pendingNotes()[0]; if(n===3) melPress(c.btn, c.midi+1, c.dir); melPress(c.btn, c.midi, c.dir); }
  igual($('#tcTit').textContent, t('Você chegou!')); ok(/1 engano/.test($('#tcSub').textContent), $('#tcSub').textContent);
  if(rec===undefined) delete state.progress.melodies[id]; else state.progress.melodies[id] = rec; saveProgress(); loadMelody(BUILTIN_MELODIES[0].id); go('inicio');
});
teste('Afinador: o sol sobe com a nota alta, desce com a baixa e fica no horizonte quando está certa', () => {
  go('microfone'); const y = c=>{ mcUltima = null; mcMostrar(69, c, .1); return +$('#tcTela .sol').style.transform.match(/, ?([\d.]+)px/)[1]; }, certo = y(0), alta = y(30), baixa = y(-30);
  ok(alta<certo && baixa>certo, [alta, certo, baixa].join()); ok(Math.abs(certo - tc.H*.68) < 1); igual($('#tcTit').textContent, t('Baixa')); y(3); igual($('#tcTit').textContent, t('Afinada')); go('inicio');
});
teste('Organização: Teoria com aba, Ouvido com dois modos, Conquistas no Meu estudo, Minhas músicas, atalhos e Afinador', async () => {
  // Teoria tem botão próprio em Aprender e acende ele (não mais o de Lições)
  go('teoria'); ok($('#subnav [data-v="teoria"]').classList.contains('active') && !$('#subnav [data-v="licoes"]').classList.contains('active'), 'Teoria acende a própria aba');
  // Ouvido: os dois modos na mesma aba; o Ache pelo som não está mais em Desafios
  ok(!$('[data-ch="ear"]'), 'o Ache pelo som saiu de Desafios'); igual($('#subnav [data-v="qualnota"]').textContent.trim(), 'Ouvido');
  go('qualnota'); ouvidoModo('som'); ok($('#ouvNome').hidden && !$('#ouvSom').hidden);
  $('#eStart').click(); ouvidoModo('nome'); ok(!eq.active && !$('#ouvNome').hidden, 'trocar de modo encerra a rodada');
  abrirDesafio('ear'); ok(currentView==='qualnota' && !$('#ouvSom').hidden, 'o caminho leva ao Ache pelo som na aba Ouvido'); ouvidoModo('nome');
  // Conquistas: moram no fim do Meu estudo; go('perfil') leva até lá
  go('perfil'); igual(currentView, 'estudo'); ok($('#v-estudo #insignias') && $('#v-estudo #pfMapaEsq'), 'insígnias e mapa no Meu estudo');
  ok(!$('#subnav [data-v="perfil"]'), 'sem aba própria');
  // Minhas músicas: uma melodia criada em Melodias aparece na Academia (nível 7), e uma partitura da Academia em Melodias
  const melAntes = store.get('melodies', []), parAntes = store.get('acadPartituras', []);
  store.set('melodies', [...melAntes, {id:'uteste', text:'título: Teste da lista\nDó4 Ré4 Mi4'}]);
  store.set('acadPartituras', [...parAntes, {id:'p-teste', titulo:'Partitura teste', desc:'3 notas', texto:'título: Partitura teste\nSol4 Lá4 Si4'}]);
  ok(minhasMusicas().some(m=>m.id==='uteste' && m.origem==='melodia') && minhasMusicas().some(m=>m.id==='p-teste'), 'uma lista só');
  ok(ACADEMIA.find(n=>n.nivel===7).exercicios.some(e=>e.id==='uteste'), 'a melodia vira exercício na Academia');
  renderMelList(); ok($('#melSelect option[value="p-teste"]') && $('#melSelect option[value="uteste"]'), 'e a partitura toca em Melodias');
  loadMelody('p-teste'); igual(mel.cur.id, 'p-teste');
  igual(ACADEMIA.find(n=>n.nivel===7).titulo, 'Minhas músicas');
  store.set('melodies', melAntes); store.set('acadPartituras', parAntes); renderMelList(); loadMelody(BUILTIN_MELODIES[0].id);
  // Atalhos: Treinar → Desafios → Acordes começa o treino em Tocar → Acordes; a Academia abre as Escalas guiadas
  go('desafios'); $('[data-ch="acordes"]').click(); ok(!$('#chAcordes').hidden && $$('#chExemploKb .key.chord').length>=3, 'a sala dos acordes mostra um exemplo no teclado');
  $('#chIrTreino').click(); ok(currentView==='acordes' && ch.training, 'o atalho já começa o treino de acordes'); chSair();
  go('academia'); $('#acAbrirEscalas').click(); ok(currentView==='melodias' && $('#scaleCard').style.display==='block', 'a Academia abre as escalas'); $('#scClose').click();
  // Pontes: Encontre a nota ↔ Academia nível 1
  go('desafios'); $('[data-ch="find"]').click(); $('[data-abrir-nivel="1"]').click(); ok(currentView==='academia' && acad.nivel===1);
  $('#acPonte [data-abrir-desafio]').click(); ok(currentView==='desafios' && !$('#chFind').hidden, 'e volta');
  // Afinador e nomes novos
  igual($('#subnav [data-v="microfone"]').textContent.trim(), 'Afinador');
  igual($('#ctlTit').textContent, 'Teclado do computador e MIDI'); ok(/Mapa de acertos/.test($('#fHeat').textContent));
  go('inicio');
});
teste('Menus nos outros desafios, no quiz, no RepeTCHÊ, no Bandoneon real, no Ritmo, nos Ajustes e na Academia', async () => {
  // Ache pelo som (aba Ouvido): menu em botões, barra de resumo com "Parar" e placar de bolinhas
  go('qualnota'); ouvidoModo('som'); igual($('[data-ouv="som"]').textContent.trim(), 'Ache pelo som');
  igual($$('#eMenu .menu-seg button').length, 2 + 3 + 2, 'mão, fole e notas em botões');
  $('#eStart').click(); ok($('#eMenu').hidden && !$('#eResumo').hidden && $$('#eResumoChips .menu-chip').length===3, 'rodando: só o resumo');
  igual($$('#eBolinhas i').length, 10);
  { const k = eq.hand==='left' ? ekL : ekR; earPress(eq.answer, eq.target, k); ok($('#eBolinhas i.certa'), 'acerto de primeira: bolinha cheia'); }
  $('#eParar').click(); ok(!eq.active && !$('#eMenu').hidden && $('#eHud').hidden, '"Parar" devolve o menu'); ouvidoModo('nome'); go('desafios');
  // Pauta no bandoneon: trocar de desafio encerra a rodada
  $('[data-ch="pautabot"]').click(); $('#pStart').click(); ok(pq.active && $('#pMenu').hidden);
  $('[data-ch="staff"]').click(); ok(!pq.active && !$('#pMenu').hidden, 'trocar de desafio para a rodada e devolve o menu');
  // Leitura na pauta: errar pinta a bolinha de vermelho
  $('#sStart').click(); ok($('#sMenu').hidden && !$('#sResumo').hidden);
  { const errada = (sq.d % 7 + 1) % 7; $(`#sAnswers [data-l="${errada}"]`).click(); ok($('#sBolinhas i.errada'), 'erro: bolinha vermelha'); }
  go('inicio'); ok(!sq.active && !$('#sMenu').hidden, 'sair da aba para o desafio');
  // Qual é a nota: "Começar quiz" (nunca "Recomeçar") e, durante o quiz, a barra com "Parar"
  go('qualnota'); igual($('#qnComecarTxt').textContent, 'Começar quiz');
  igual($$('#qnMenu .menu-seg button').length, 3 + 3);
  Object.assign(qn, {ativo:true, rodada:0, acertos:0, semDica:0, hist:[], alvo:null}); qnBotoes();
  ok($('#qnMenu').hidden && !$('#qnResumo').hidden && $$('#qnResumoChips .menu-chip').length===2, 'quiz: o menu vira o resumo');
  $('#qnParar').click(); ok(!qn.ativo && !$('#qnMenu').hidden && $('#qnResumo').hidden, '"Parar" encerra o quiz');
  // RepeTCHÊ, Bandoneon real, Ritmo e Ajustes: escolhas curtas em botões; ligar/desligar em interruptores
  go('microfone'); ok(!$('.mc-menu .menu-seg'), 'o Afinador não tem escolha de fole');
  go('ritmo'); igual($$('.rt-padroes .menu-seg button').length, Object.keys(PATTERNS).length); ok($('.rt-andamento .menu-switch #rClick'));
  { const p = $('.rt-padroes .menu-seg button:last-child'); p.click(); igual($('#rPattern').value, p.dataset.v, 'escolher o padrão pelo botão'); $('.rt-padroes .menu-seg button').click(); }
  go('ajustes'); igual($$('#v-ajustes .menu-seg').length, 5, 'timbre, afinação, nomes, animações e vibração em botões');
  { const antes = $('#vibSel').value; $(`#v-ajustes [data-v="${antes==='1' ? '0' : '1'}"]`).click(); igual($('#vibSel').value, antes==='1' ? '0' : '1');
    $(`#v-ajustes [data-v="${antes}"]`).click(); igual($('#vibSel').value, antes); }
  go('academia'); igual($$('#acMais .menu-switch').length, 4, 'as opções da Academia são interruptores');
  go('inicio');
});
teste('Encontre a nota: toca a nota ao começar, dica em dois passos, placar e para ao sair da aba', async () => {
  const salvo = JSON.stringify(state.progress.btnStats), achado = state.progress.find, pausa = ms => new Promise(r=>setTimeout(r, ms));
  go('desafios'); $('[data-ch="find"]').click(); fEscolher('fHand', 'right'); fEscolher('fDir', 'open');
  let tocou = 0; const pn = playNote; playNote = (...a)=>{ tocou++; return pn(...a); };
  try{
    pararFind(); ok($('#fHud').hidden && $('#fListen').disabled, 'antes de começar, sem placar e sem Ouvir'); ok($('#fPalco').classList.contains('parado'), 'antes de começar, o palco fica guardado');
    $('#fStart').click(); ok(fq.active && !$('#fHud').hidden && !$('#fListen').disabled, 'Começar mostra o placar e libera Ouvir e Dica'); ok(!$('#fPalco').classList.contains('parado'), 'e o palco aparece');
    igual($$('#fBolinhas i').length, 10); ok($('#fTarget').textContent===noteName(fq.target));
    ok($('#fkLeft').closest('.side').classList.contains('fora') && !$('#fkRight').closest('.side').classList.contains('fora'), 'a mão fora de jogo fica marcada (some no celular)');
    await pausa(2600); ok(tocou >= 1, 'a nota da rodada toca sozinha');
    const n = tocou; $('#fAlvo').click(); ok(tocou===n + 1, 'tocar no cartão da nota repete o som');
    // o círculo marca a região, perto do botão certo; a direção do fole aparece no cartão, no teclado e na frase
    ok($('#fkRight .fd-circulo') && Math.hypot(fq.zona.x - fq.answer.x, fq.zona.y - fq.answer.y) < 0.8, 'o círculo aparece perto do botão certo');
    ok($('#chFind .side.em-jogo .fd-lado-dir.' + fq.dir) && $('#fDirPill').classList.contains(fq.dir), 'a direção do fole aparece no cartão e em cima do teclado');
    ok(/(abrindo|fechando) o fole/.test($('#fFeed').textContent), 'a frase da rodada diz a direção do fole');
    // com o círculo na tela, a dica mostra o botão exato
    fDica(); igual($$('#fkRight .key.hint').length, 1, 'a dica mostra o botão'); ok($('#fDica').disabled, 'depois do botão, não há mais dica');
    const certo = fq.answer;
    findPress(certo, certo[fq.dir], fkR); igual(fq.score, 0, 'com dica, não conta ponto'); ok($('#fBolinhas i.certa-dica'), 'a bolinha fica pela metade');
    findPress(certo, certo[fq.dir], fkR); igual(fq.hist.length, 1, 'tocar de novo no botão certo não conta duas vezes');
    await pausa(1300); igual(fq.round, 1); ok(!fq.resolvido && fq.dicas===0 && $$('#chFind .fd-circulo').length <= 1, 'a próxima rodada começa limpa');
    // erro: diz se a nota procurada é mais aguda ou mais grave
    const errado = state.layout.right.find(b=>b.open!==fq.target); findPress(errado, errado.open, fkR);
    ok(/mais (aguda|grave)/.test($('#fFeed').textContent), 'o erro diz se é mais aguda ou mais grave');
    // de primeira e sem dica: conta ponto
    findPress(errado, errado.open, fkR); ok($$('#fkRight .key.hint').length===1, 'depois de dois erros, o botão aparece');
    // "Parar" encerra e devolve o menu
    { const r = fq.round; $('#fParar').click(); ok(!fq.active && !$('#fConfig').hidden && $('#fResumo').hidden, '"Parar" devolve o menu');
      $('#fStart').click(); fq.round = r; }
    // sem o círculo ligado, ele não aparece sozinho: a 1ª dica é o círculo
    $('#fCirculo').checked = false; fq.round = 5; nextFind();
    ok(!fq.zona && !$('#chFind .fd-circulo'), 'sem a opção, nada de círculo'); igual($('#fDicaTxt').textContent, 'Ver uma dica');
    fDica(); ok(fq.zona && $('#chFind .fd-circulo') && fq.dicas===1, 'a 1ª dica mostra o círculo'); igual($('#fDicaTxt').textContent, 'Mostrar o botão');
    $('#fCirculo').checked = true;
    // sair da aba: o desafio para e volta a "Começar"
    go('teclado'); go('desafios'); ok(!$('#chFind .fd-circulo'), 'o círculo sai junto');
    ok(!fq.active && $('#fHud').hidden, 'sair da aba para o desafio'); ok(!$('#chFind .side.fora'), 'e os dois teclados voltam'); igual($('#fStart').textContent.trim(), 'Começar desafio');
    // o fim mostra as notas que precisaram de ajuda
    $('#fStart').click(); fq.hist = [{midi:64, limpo:false}, {midi:67, limpo:true}]; fq.round = 10; nextFind();
    ok(!$('#fTreinarBox').hidden && $$('#fTreinar [data-ouvir]').length===1, 'no fim, as notas com ajuda para ouvir');
  } finally {
    playNote = pn; pararFind(); $('#fCirculo').checked = true; store.set('encontreCirculo', true); state.progress.btnStats = JSON.parse(salvo); state.progress.find = achado; saveProgress(); go('inicio');
  }
});
teste('Qual é a nota: quatro alternativas, dica em três passos, resposta, onda e fim da rodada', async () => {
  const antes = JSON.stringify(state.progress.qualnota || null);
  go('qualnota'); $('#qnNivel').value = '1'; $('#qnMao').value = 'right';
  const novaRodada = () => Object.assign(qn, {ativo:true, rodada:0, acertos:0, semDica:0, hist:[], alvo:null});
  // com o Dó ligado, um pop-up toca o Dó sozinho; a pergunta só vem quando ele fecha
  $('#qnRef').checked = true; novaRodada(); qnPergunta();
  ok($('#qnRefDlg').open && qn.esperaRef, 'o pop-up do Dó central abre antes da pergunta');
  ok($('#qnRefPasso').textContent.includes('1'), 'o pop-up diz qual é a pergunta');
  $('#qnRefSeguir').click(); ok(!$('#qnRefDlg').open && !qn.esperaRef, '"Ouvir a pergunta" fecha o pop-up');
  qnPergunta(); $('#qnRefSem').click();
  ok(!$('#qnRefDlg').open && !$('#qnRef').checked, '"Seguir sem o Dó" desliga o Dó nas próximas perguntas');
  qnPergunta(); ok(!$('#qnRefDlg').open, 'sem o Dó, a pergunta vem direto');
  igual($$('#qnOpcoes .qn-op').length, 4);
  ok(qn.opcoes.includes(qn.alvo.midi), 'a certa está entre as alternativas');
  igual(new Set(qn.opcoes.map(qnClasse)).size, 4, 'quatro nomes diferentes');
  ok(qn.opcoes.every(qnNatural), 'no fácil, só notas naturais');
  ok(qn.opcoes.filter(m=>m!==qn.alvo.midi).every(m=>Math.abs(m - qn.alvo.midi) >= 5), 'no fácil, as erradas ficam longe da certa');
  ok(state.layout.right.some(b=>b.open===qn.alvo.midi || b.close===qn.alvo.midi), 'a nota sai de um botão da mão escolhida');
  // as dicas: zona no mapa, registro, e duas erradas riscadas (nunca a certa)
  ok($('#qnMapaBox').hidden, 'sem dica, o mapa fica escondido');
  qnDica(); ok(!$('#qnMapaBox').hidden && $$('#qnMapa circle.na-zona').length >= 1, 'a 1ª dica acende a zona no mapa'); igual($$('#qnDicas li').length, 1);
  qnDica(); igual($$('#qnDicas li').length, 2);
  qnDica(); igual($$('#qnOpcoes .qn-op.riscada').length, 2, 'a 3ª dica risca duas erradas');
  ok(!$$('#qnOpcoes .qn-op.riscada').some(b=>+b.dataset.m===qn.alvo.midi), 'nunca risca a certa');
  ok($('#qnDicaBtn').disabled, 'depois de três dicas, não há mais');
  qnResponder(qn.riscadas[0]); igual(qn.hist.length, 0, 'alternativa riscada não vale como resposta');
  qnResponder(qn.alvo.midi);
  ok($('#qnOpcoes .qn-op.certa') && qn.acertos===1 && qn.semDica===0, 'acerto com dica conta, mas não entra no recorde');
  igual($$('#qnMapa circle.alvo').length, 1, 'depois de responder, o botão exato acende no mapa');
  ok(!$('#qnProxima').hidden && $('#qnRodada').textContent==='1');
  // um erro: a marcada fica vermelha e a certa aparece
  qnPergunta(); const errada = qn.opcoes.find(m=>m!==qn.alvo.midi); qnResponder(errada);
  ok($('#qnOpcoes .qn-op.errada') && $('#qnOpcoes .qn-op.certa'), 'a errada e a certa aparecem');
  igual(qnProg().notas[qn.alvo.midi].err >= 1, true, 'o erro fica guardado para a nota voltar mais vezes');
  // a onda desenha uma senoide de teste sem quebrar
  const d = new Float32Array(2048).map((_, i)=>Math.sin(i / 12) * .1); qnDesenhar(d, .1); ok($('#qnCanvas').width > 0);
  // o fim da rodada
  qn.rodada = QN_RODADAS; qnPergunta();
  ok(!$('#qnFim').hidden && $('#qnPalco').hidden, 'depois de dez perguntas, a tela do fim');
  ok($$('#qnTreinar [data-ouvir]').length >= 1, 'as notas erradas aparecem para treinar');
  $('#qnMudar').click(); ok($('#qnFim').hidden && !$('#qnPalco').hidden);
  // difícil: alternativas vizinhas, com sustenidos possíveis
  $('#qnNivel').value = '3'; novaRodada(); qnPergunta();
  ok(qn.opcoes.filter(m=>m!==qn.alvo.midi).every(m=>Math.abs(m - qn.alvo.midi) <= 7), 'no difícil, as erradas ficam perto');
  // as duas mãos: a nota pode vir da esquerda
  $('#qnMao').value = 'both'; ok(qnBanco().some(x=>x.mao==='left') && qnBanco().some(x=>x.mao==='right'));
  qnSair(); Object.assign(qn, {ativo:false, alvo:null}); qnRenderOpcoes(); qnRenderDicas(); qnBolinhas();
  $('#qnNivel').value = '1'; $('#qnMao').value = 'right'; $('#qnRef').checked = true; store.set('qualnotaRef', true);
  if(antes==='null') delete state.progress.qualnota; else state.progress.qualnota = JSON.parse(antes);
  saveProgress(); await esperar(); go('inicio');
});
// Põe o app como na primeira visita, no Início, e devolve a função que desfaz
function comoQuemChega(){
  const p0 = store.get('perfilAluno', null), prog = JSON.stringify(state.progress);
  store.set('perfilAluno', null); for(const k in state.progress) state.progress[k] = state.progress[k] && typeof state.progress[k]==='object' ? {} : null;
  go('inicio'); renderTrilha(); entrada.anda(true);
  return ()=>{ store.set('perfilAluno', p0); state.progress = JSON.parse(prog); saveProgress(); go('inicio'); renderTrilha(); };
}
teste('Movimento: anel no toque e mapa de botões', async () => {
  go('teclado'); const k = tecladoVisivel('right'), id = state.layout.right[0].id;
  k.tocar(id); if(!movReduzido()) ok(k.el.querySelector('.anel-toque'), 'o botão tocado solta um anel'); k.soltar(id);
  // Conquistas: o mapa tem um círculo por botão e conta os treinados
  const antes = JSON.stringify(state.progress.btnStats || {});
  state.progress.btnStats[statKey('right', state.layout.right[0].id, 'open')] = {ok:3, err:1};
  go('perfil'); renderPerfil();
  igual($$('#pfMapaEsq circle').length + $$('#pfMapaDir circle').length, state.layout.left.length + state.layout.right.length);
  ok(+$('#pfMapaN').textContent >= 1, 'conta o botão treinado');
  state.progress.btnStats = JSON.parse(antes); renderPerfil();
  // trocar de aba não quebra com o deslize
  go('teclado'); go('inicio');
});
teste('Início: o filme mostra as duas notas do botão, leva os 71 para a tela e ensina com a luz', () => {
  const volta = comoQuemChega(); go('teclado'); go('inicio'); entrada.mede();
  igual(entrada.botoes.length, state.layout.left.length + state.layout.right.length, 'um botão por botão do instrumento');
  const meu = entrada.meu, vivos = () => entrada.botoes.filter(b=>+b.el.style.opacity>0).length, fala = () => $$('#entPalco .ent-fala').findIndex(f=>f.classList.contains('on'));
  ok(meu.open!==meu.close, 'o botão gigante dá duas notas');
  entrada.desenha(.15); igual(fala(), 0); igual(vivos(), 0, 'primeiro, só o instrumento'); ok($('#entRotFole').classList.contains('on'), 'com as partes escritas');
  entrada.desenha(.3); igual(fala(), 1); igual(vivos(), 1); igual(meu.el.textContent, noteName(meu.open)); ok($('#entSentido').textContent.includes(t('abrindo')));
  entrada.desenha(.42); igual(meu.el.textContent, noteName(meu.close), 'fechou o fole: outra nota'); ok($('#entSentido').textContent.includes(t('fechando')));
  entrada.desenha(.66); igual(vivos(), entrada.botoes.length, 'todos na tela'); ok(entrada.botoes.every(b=>/\d$/.test(b.el.textContent)), 'todo botão mostra o nome da nota');
  const luz = () => $$('#entLuzes li').findIndex(l=>l.classList.contains('on'));
  entrada.desenha(.75); igual(luz(), 0, 'com luz'); ok($('.ent-bt.aceso'), 'o botão certo acende'); entrada.desenha(.98); igual(luz(), 2, 'no escuro'); ok($('#entPalco').classList.contains('escuro'));
  igual(entrada.notas.slice(0, 4).map(n=>n.midi).join(), '64,64,65,67', 'Mi, Mi, Fá, Sol'); ok(entrada.notas.every(n=>n.b && n.b[n.dir]===n.midi), 'cada nota no seu botão e no seu fole');
  // tocar: aceso enquanto segura, e nada fica soando ao sair da aba
  entrada.tocar(meu.id, 'right'); ok(meu.el.classList.contains('meu'), 'aceso enquanto toca'); entrada.soltar(meu.id, 'right'); ok(!meu.el.classList.contains('meu'), 'soltou');
  entrada.tocar(meu.id, 'right'); go('teclado'); ok(!meu.el.classList.contains('meu'), 'saiu da aba: soltou');
  volta();
});
teste('Primeira visita: as perguntas só abrem no botão verde, e o topo mostra as partes da página', async () => {
  const volta = comoQuemChega(), ua = {...ultimaAba}, html = document.documentElement, esvazia = ()=>Object.keys(ultimaAba).forEach(k=>{ delete ultimaAba[k]; });
  ok(!$('#boasVindas').open, 'as perguntas não abrem sozinhas'); igual($('#heroCtaTxt').textContent, 'Começar');
  esvazia(); menuDeQuemChega();
  ok(html.classList.contains('novo') && getComputedStyle($('#nav')).display==='none', 'quem chega não vê o menu do app');
  igual($$('#entNav a').filter(a=>!$(a.getAttribute('href'))).length, 0, 'cada parte do topo existe na página');
  $('#heroCta').click(); ok($('#boasVindas').open, 'o verde abre as três perguntas');
  $('#bvPular').click(); await new Promise(r=>setTimeout(r,60)); ok(store.get('perfilAluno').pulou && currentView!=='inicio', 'pulou: vai para a primeira etapa');
  ok(!html.classList.contains('novo'), 'entrou no app: o menu aparece'); go('inicio'); ok(!html.classList.contains('novo') && getComputedStyle($('#nav')).display!=='none', 'e continua ao voltar ao Início');
  if($('#boasVindas').open) $('#boasVindas').close();
  esvazia(); Object.assign(ultimaAba, ua); store.set('ultimaAba', ultimaAba); volta();
});
teste('Funil: cada passo conta uma vez por aparelho, e quem já usava o app fica de fora', () => {
  const f0 = funil, g0 = window.goatcounter, idos = [];
  window.goatcounter = {count:x=>idos.push(x.path)};
  funil = {}; contarFunil('tocou'); contarFunil('tocou'); contarFunil('terminou');
  igual(idos.join(), 'funil/2-tocou,funil/3-terminou');
  funil = {antes:1}; contarFunil('voltou'); igual(idos.length, 2, 'quem já usava não entra na conta');
  funil = f0; store.set('funil', f0); window.goatcounter = g0;
  ok(NAO_SINCRONIZA.has('funil'), 'a marca não sai do aparelho');
});
teste('Os botões da vez: os que a pessoa mais erra e, sem erros, os que ela ainda não tocou', () => {
  const b0 = state.progress.btnStats, R = state.layout.right;
  state.progress.btnStats = {}; let f = acadFracos();
  igual(f.tipo, 'novos'); igual(f.itens.length, 4); ok(f.itens.every(x=>x.mao==='right' && DO_MAIOR.includes(x.midi%12)), 'começa pelas notas naturais da mão direita');
  state.progress.btnStats = {[statKey('right',R[3].id,'open')]:{ok:1,err:3}, [statKey('right',R[7].id,'close')]:{ok:0,err:2}, [statKey('right',R[9].id,'open')]:{ok:9,err:1}};
  f = acadFracos(); igual(f.tipo, 'fracos'); igual(f.itens.map(x=>x.b.id).join(), [R[7].id,R[3].id].join(), 'o pior primeiro; o que já acerta fica de fora');
  const m = acadDosFracos(f); igual(m.notes.length, 4, 'cada botão duas vezes'); igual(m.notes.map(n=>n.dir).join(), 'open,open,close,close', 'uma troca de fole só');
  state.progress.btnStats = b0;
});
teste('Praticar 5 minutos: três partes seguidas, dá para sair e continuar, e o dia fica marcado', async () => {
  const s0 = store.get('sessao', null), prog = JSON.stringify(state.progress), modo0 = acad.modo, ex0 = acad.ex.id; store.set('sessao', null);
  const espera = async f => { for(let i=0;i<60 && !f();i++) await new Promise(r=>setTimeout(r,60)); return f(); };
  const acertarTudo = ()=>{ acad.eventos.forEach(e=>{ acad.res[e.k] = {tentativas:1, ok:true, primeira:{certo:true}}; }); acadFim(); };
  go('inicio'); renderSessao(); igual($$('#sessPartes li').length, 3, 'o cartão mostra as três partes'); $('#sessBtn').click();
  ok(currentView==='academia' && acad.rodando && acad.ex.id===ACAD_SESSAO.id && !$('#sessBarra').hidden, 'parte 1: os botões, já tocando, com a barra');
  ok(acad.uma, 'na sessão, uma passada só');
  acertarTudo(); ok(await espera(()=>$('#sessDlg').open), 'fim da parte 1: a janela chama a parte 2'); igual(sessaoHoje().feitas, 1);
  $('#sessParar').click(); ok(currentView==='inicio' && !sessao.ativa && $('#sessBarra').hidden, 'parou no meio');
  igual($('#sessBtnTxt').textContent, 'Continuar na parte 2'); $('#sessBtn').click();
  ok(acad.rodando && !SESSAO_PULA.includes(acad.ex.id) && acad.ex.id!==ACAD_SESSAO.id, 'parte 2: um exercício do nível');
  acertarTudo(); await espera(()=>$('#sessDlg').open); $('#sessSeguir').click();
  ok(currentView==='eco' && eco.id===sessaoHoje().plano[2].id && !$('#ecoCaixa').hidden, 'parte 3: a música do dia');
  ecoFim(); ok(await espera(()=>$('#sessDlg').open), 'fim da sessão'); ok(sessaoFeita() && state.progress.days[dayKey()].sessao, 'o dia fica marcado');
  $('#sessSeguir').click(); ok(currentView==='inicio' && $('#v-inicio').classList.contains('sess-feita') && !document.body.classList.contains('em-sessao'));
  igual(acad.modo, modo0, 'a Academia volta ao modo que a pessoa usava');
  // trocar de aba no meio larga a sessão
  store.set('sessao', null); sessaoComecar(); go('teclado'); ok(!sessao.ativa && $('#sessBarra').hidden, 'saiu para outra aba: a barra some');
  ecoParar(); store.set('sessao', s0); state.progress = JSON.parse(prog); saveProgress(); carregarExercicio(ex0); renderSessao(); go('inicio');
});
teste('Início de quem volta: a semana em lâmpadas, a parada, as portas e um botão verde só', async () => {
  const d0 = state.progress.days, d1 = new Date(); d1.setDate(d1.getDate()-1);
  state.progress.days = {[dayKey()]:{fole:true}, [dayKey(d1)]:{fole:true}, '2026-01-01':{a:1}, '2026-01-02':{a:1}, '2026-01-03':{a:1}}; go('teclado'); go('inicio'); renderProgress();
  ok($('#v-inicio').classList.contains('volta') && !$('.ent').offsetParent && $('.pp-hoje').offsetParent, 'praticou: some a apresentação');
  igual($$('#iniSemana i').length, 7); ok($('#iniSemana i:last-child').classList.contains('on') && $$('#iniSemana i.on').length===2, 'uma lâmpada acesa por dia praticado');
  igual(recordeDias(), 3, 'a maior sequência de dias seguidos'); ok(/3/.test($('#iniRecorde').textContent), 'o recorde aparece quando há um a alcançar');
  igual($$('.pp-portas a').length, 5, 'cinco portas'); igual($('.pp-portas .pp-p5').dataset.go, 'mapas', 'uma é a dos mapas'); ok($$('.pp-portas a').every(a=>a.getAttribute('href').length>1), 'todas são links de verdade');
  ok(/\d/.test($('#iniCamTit').textContent) || /acesas/.test($('#iniCamTit').textContent), 'diz em que parada a pessoa está');
  iniNome = 'Ana'; iniSaudar(); ok($('#iniOla').textContent.includes('Ana'), 'chama pelo primeiro nome de quem entrou'); iniNome = ''; iniSaudar(); ok(!$('#iniOla').textContent.includes('Ana'));
  // o navegador dos testes desenha a tela uma vez só, e o IntersectionObserver não avisa: a conta que ele chama é conferida direto
  const topo = $('#topoCta'), rolagem = document.documentElement.style.scrollBehavior; topo.style.transition = 'none'; document.documentElement.style.scrollBehavior = 'auto';
  const verTopo = ()=>{ iniCtaAVista(); return getComputedStyle(topo).visibility; };
  $('#sessBtn').scrollIntoView({block:'center'}); igual(verTopo(), 'hidden', 'o botão do topo some enquanto o da tela está à vista');
  $('.pp-portas').scrollIntoView(); ok($('#sessBtn').getBoundingClientRect().bottom<0, 'rolou além do botão da tela'); igual(verTopo(), 'visible', 'e volta quando o da tela sai de vista');
  scrollTo(0, 0); topo.style.transition = ''; document.documentElement.style.scrollBehavior = rolagem;
  state.progress.days = d0; renderProgress(); go('inicio');
});
teste('Início: quem chega vê a apresentação; quem volta, o caminho com uma lâmpada por parada', () => {
  const volta = comoQuemChega(), sec = $('#v-inicio'); ok(!sec.classList.contains('volta') && $('.ent-abre').offsetParent && !$('.pp-hoje').offsetParent && !$('.pp-portas').offsetParent && !$('.pp-caminho').offsetParent, 'só a apresentação');
  ok($('#entGau').contains($('#iniGau')) || $('#entGauFim').contains($('#iniGau')), 'o gaúcho está nela');
  state.progress.days = {[dayKey()]:{fole:true}}; renderProgress(); ok(sec.classList.contains('volta') && !$('.ent').offsetParent, 'praticou: some a apresentação');
  const es = etapasDoAluno(), n = es.filter(e=>e.feito()).length, ls = $$('#iniParadas .pp-lamp'); igual(ls.length, es.length, 'uma lâmpada por parada'); igual($$('#iniParadas .acesa').length, n, 'acesas: as feitas');
  igual($$('#iniParadas h3').length, 4, 'quatro partes'); iniAtualiza(); ok(!$('.ent').contains($('#iniGau')), 'o gaúcho veio junto');
  ls[es.length-1].click(); ok($('#iniParadaTit').textContent.startsWith(es.length + '.') && ls[es.length-1].getAttribute('aria-pressed')==='true', 'tocar numa lâmpada mostra a parada');
  igual($('#iniParadaBt').hidden, !es[es.length-1].feito(), 'parada futura não tem botão'); volta();
});
teste('Início: a abertura diz o que é, deixa ouvir e leva cada um ao seu lugar', async () => {
  const volta = comoQuemChega(), txt = $('.ent-abre').textContent;
  ok(/bandoneon/.test($('.ent h1').textContent), 'o título diz o instrumento'); igual($$('#v-inicio h1').length, 1, 'um título só');
  ok(/site gratuito/.test(txt) && /tango/.test(txt) && /Sem cadastro/.test(txt), 'explica o que é, sem custo e sem cadastro');
  const c = iniCump();
  igual(c.reduce((s, n)=>s + n.beats, 0), 8, 'o trecho tem oito tempos'); igual(c.filter(n=>!n.rest).slice(0, 4).map(n=>n.midi).join(), '62,72,69,66', 'La Cumparsita, do repertório');
  ok(c.every(n=>n.rest || n.dir), 'o gaúcho sabe para que lado vai o fole');
  $('#entOuvir').click(); ok(entrada.tocando && $('#entOuvir').textContent!=='Ouvir o bandoneon', 'tocando');
  $('#entOuvir').click(); ok(!entrada.tocando && $('#entTrecho').hidden, 'parou'); igual($('#entOuvir').textContent, 'Ouvir o bandoneon');
  igual($$('.ent-ops a').map(a=>a.dataset.go).join(), 'melodias,professor');
  $('#iniNunca').click(); ok($('#boasVindas').open && bvPasso===1 && $('#bvForm [name="exp"]:checked').value==='nunca', 'Nunca toquei já responde a primeira pergunta'); $('#boasVindas').close();
  volta();
});
teste('Início: as gravações das telas trocam na escolha, uma por vez, no idioma da página', () => {
  const volta = comoQuemChega(), abas = $$('#entAbas .ent-aba'); entrada.mostra(0); const eco = abas.findIndex(b=>b.dataset.tela==='eco'); abas[eco].click();
  igual(entrada.qual, eco); igual($$('#entFone video').length, abas.length); igual($$('#entFone video.on').length, 1); ok($('#entFone video.on').src.endsWith('imagens/telas/pt/eco.mp4'), 'a do RepeTCHÊ');
  igual(abas.map(b=>b.getAttribute('aria-pressed')).join(), abas.map((b, i)=>i===eco).join()); ok($('#entFone video.on').getAttribute('aria-label').includes('RepeTCHÊ'), 'quem não vê sabe qual é');
  volta();
});
teste('Partida: os scripts do app só entram depois da página e do CSS, na ordem do index.html', () => {
  const quer = $$('script[type="text/depois"]').map(s=>s.src);
  const veio = $$('script[src]:not([type])').map(s=>s.src).filter(s=>quer.includes(s));
  ok(quer.length > 40 && quer[0].endsWith('js/base.js'), 'todos esperam');
  igual(veio.join(), quer.join(), 'na mesma ordem');
  ok($('script[data-app]'), 'a página marca o app para js/moldura.js');
});
teste('aviso do professor: recolhido mostra só a linha curta, e "Ler o aviso" abre', () => {
  const a = $('#v-inicio .aviso-curto'), antes = a.classList.contains('recolhido');
  a.classList.add('recolhido');
  ok(getComputedStyle(a.querySelector('.aviso-linha')).display !== 'none' && getComputedStyle(a.querySelector('p:not(.aviso-linha)')).display === 'none', 'linha curta');
  a.querySelector('.aviso-ler').click(); ok(!a.classList.contains('recolhido'), 'abriu o texto inteiro');
  a.classList.toggle('recolhido', antes);
});
teste('Academia em tela cheia: botões maiores, sai ao trocar de aba', () => {
  go('academia'); carregarExercicio('n3-legato'); construirPendentes();
  $('#acCheiaBtn').click();
  ok($('#v-academia').classList.contains('ac-cheia') && !$('#acCheiaSair').hidden, 'entrou');
  ok(acOpts.size >= 24, `tamanho calculado (${acOpts.size}px)`);
  go('inicio');
  ok(!$('#v-academia').classList.contains('ac-cheia') && acOpts.size === undefined, 'saiu e voltou ao tamanho automático');
});
teste('RepeTCHÊ: suas músicas, música do dia e nota ouvida pelo microfone', () => {
  const volta = ecoGuarda(), salvas = store.get('melodies', []); Object.assign(ecoCfg, {passo:2, errar:'cuias'});
  store.set('melodies', salvas.concat([{id:'u-teste-eco', text:'título: Minha <b>do teste</b>\nmão: direita\nbpm: 80\nDó4 Ré4 Mi4 Fá4 | Sol4 Lá4 Si4 Dó5'}]));
  go('eco'); ok($('#ecoSuas [data-id="u-teste-eco"]') && !$('#ecoSuas b b'), 'a melodia do aluno aparece em Minhas músicas, com o título como texto');
  ok(ECO_MUSICAS.some(x=>x.id===ecoDoDia()) && ecoDoDia()===ecoDoDia(), 'música do dia é uma das prontas e não muda no mesmo dia');
  // microfone: na sua vez, a nota certa (ou a oitava de cima) conta como acerto; a errada não gasta cuia
  eco.id = 'u-teste-eco'; ecoComecar(); ecoVezDe();
  ecoMicNota(eco.seq[0].midi + 12); igual(eco.pos, 1, 'oitava de cima vale');
  ecoMicNota(eco.seq[1].midi + 1); igual([eco.erros, eco.cuias, eco.fase], [1, 3, 'vez'], 'nota errada conta erro, sem gastar cuia'); ecoParar();
  // fazer a música do dia marca o dia
  eco.id = ecoDoDia(); ecoComecar(); ecoLimpar(); delete state.progress.ecoDias[dayKey()]; ecoFim();
  ok(state.progress.ecoDias[dayKey()] && ecoSequenciaDias() >= 1 && !$('#ecoDiaFeita').hidden, 'dia marcado e aviso no fim');
  store.set('melodies', salvas); volta();
});
teste('Caminho: quem nunca abriu a Teoria (progresso sem "teoria") não quebra as etapas', () => {
  const antes = state.progress.teoria; delete state.progress.teoria;
  try{ ETAPAS.forEach(e=>{ try{ e.feito(); }catch(err){ ok(false, 'etapa ' + e.id + ': ' + err.message); } }); }
  finally{ state.progress.teoria = antes; }
});
teste('Conta: juntar dois aparelhos não perde nada, e o que é do aparelho não viaja', () => {
  const a = {lessons:{0:true}, find:6, days:{'2026-11-01':{fole:true}}, btnStats:{x:{ok:3, err:1}}, insignias:{'primeiro-dia':'2026-11-01'}};
  const b = {lessons:{1:true}, find:9, days:{'2026-11-02':{licao:true}}, btnStats:{x:{ok:1, err:4}}, insignias:{'primeiro-dia':'2026-10-30', bisonoro:'2026-11-02'}};
  const j = juntarProgresso(a, b);
  ok(j.lessons[0] && j.lessons[1], 'lições dos dois aparelhos');
  igual(j.find, 9, 'fica o maior recorde');
  ok(j.days['2026-11-01'] && j.days['2026-11-02'], 'dias de prática somados');
  igual(JSON.stringify(j.btnStats.x), JSON.stringify({ok:3, err:4}), 'contagens ficam com o maior');
  igual(j.insignias['primeiro-dia'], '2026-11-01', 'data da insígnia: a deste aparelho');
  ok(j.insignias.bisonoro, 'insígnia ganha no outro aparelho entra');
  const tudo = juntarTudo({progress:a, melodies:[{id:'m1', text:'a'}], volume:0.5, pcLigado:true},
                          {progress:b, melodies:[{id:'m1', text:'velha'}, {id:'m2', text:'b'}], volume:0.9, names:'en', midiCC:{x:1}});
  igual(tudo.melodies.map(m=>m.id).join(','), 'm1,m2', 'melodia criada no outro aparelho entra, sem repetir');
  igual(tudo.melodies[0].text, 'a', 'a mesma melodia: fica a deste aparelho');
  igual(tudo.volume, 0.5, 'ajuste simples: vale o deste aparelho');
  igual(tudo.names, 'en', 'ajuste que só existe na nuvem entra');
  ok(!('pcLigado' in tudo) && !('midiCC' in tudo), 'teclado do computador e MIDI não viajam');
});
teste('Conta: Entrar no topo, aceite dos 18 anos, passo do e-mail e a conta conectada', () => {
  go('inicio'); ok(!$('#contaEntrar').hidden && $('#contaAv').hidden, 'sem login: o topo mostra Entrar');
  $('#contaEntrar').click(); igual(currentView, 'conta', 'Entrar abre a aba Conta');
  ok(!$('#contaFora').hidden && $('#contaDentro').hidden && !$('#contaPasso1').hidden && $('#contaPasso2').hidden, 'sem login: o cartão de entrar');
  $('#contaAceite').checked = false; $('#contaEmail').value = 'aluno@exemplo.com';
  $('#contaEmailForm').dispatchEvent(new Event('submit', {cancelable:true}));
  ok($('#contaAceiteLinha').classList.contains('falta') && $('#contaMsg').textContent.length > 0, 'sem aceitar: pede a caixa dos 18 anos');
  contaPasso2('aluno@gmail.com');
  ok($('#contaPasso1').hidden && !$('#contaPasso2').hidden, 'link enviado: passo 2');
  igual($('#contaEnviadoPara').textContent, 'aluno@gmail.com'); ok(!$('#contaAbrirMail').hidden && /mail\.google/.test($('#contaAbrirMail').href), 'Gmail: botão para abrir o Gmail');
  ok($('#contaReenviar').disabled, 'reenviar só depois de um minuto');
  contaPasso2('aluno@exemplo.com'); ok($('#contaAbrirMail').hidden, 'provedor desconhecido: sem o botão de abrir');
  $('#contaOutro').click(); ok(!$('#contaPasso1').hidden && $('#contaPasso2').hidden, 'Usar outro e-mail volta ao passo 1');
  contaUsuario = {id:'teste', email:'aluno@exemplo.com', app_metadata:{provider:'google'}}; renderConta();
  ok($('#contaFora').hidden && !$('#contaDentro').hidden, 'com login: a conta conectada');
  igual($('#contaQuem').textContent, 'aluno@exemplo.com', 'mostra o e-mail');
  igual($('#contaAv .conta-letra').textContent, 'A', 'o círculo do topo mostra a inicial');
  ok($('#contaEntrar').hidden && !$('#contaAv').hidden, 'com login: o topo mostra o círculo');
  $('#contaAv').click(); ok(!$('#contaMenu').hidden, 'o círculo abre o menu'); $('#contaMenu [data-ir="ajustes"]').click();
  igual(currentView, 'ajustes'); ok($('#contaMenu').hidden, 'escolher fecha o menu');
  igual($('#contaNDias').textContent, String(Object.keys(state.progress.days||{}).length), 'dias de prática');
  igual($('.conta-ola').textContent, 'Olá!', 'sem nome: Olá!');
  contaUsuario = {id:'teste', email:'aluno@exemplo.com', user_metadata:{full_name:'Lucca Costa'}}; renderConta();
  igual($('.conta-ola').textContent, 'Olá, Lucca!', 'com o nome do Google: só o primeiro nome'); igual($('#contaAv .conta-letra').textContent, 'L');
  contarUso('teste'); // sem o GoatCounter carregado, não faz nada e não quebra
  contaUsuario = null; renderConta(); go('inicio');
});
teste('RepeTCHÊ: "Me mostra o botão" pisca o próximo, custa 50 pontos, não gasta cuia e não quebra a sequência', () => {
  const volta = ecoGuarda(); Object.assign(ecoCfg, {passo:4, ajuda:'ver', errar:'cuias'}); go('eco'); eco.id = 'estrelinha';
  ecoComecar(0); ecoLimpar(); ecoRodada(); ecoLimpar(); ok($('#ecoPedirAjuda').disabled, 'fora da vez, sem ajuda');
  ecoSuaVez(); ok(!$('#ecoPedirAjuda').disabled, 'na vez, o botão vale');
  const k = ecoKb(), [n0, n1, n2] = eco.seq; ecoPress(n0.btn, n0.midi, k); ecoPress(n1.btn, n1.midi, k); igual(eco.pontos, 20); igual(eco.combo, 2);
  $('#ecoPedirAjuda').click(); igual(eco.pontos, 0, 'custa até 50, sem ficar negativo'); igual(k.el.querySelectorAll('.key.ajuda').length, 1, 'um botão pisca'); ok($('#ecoPedirAjuda').disabled, 'uma ajuda por nota');
  eco.pontos = 200; ecoPedirAjuda(); igual(eco.pontos, 200, 'pedir de novo na mesma nota não cobra');
  ecoPress(n2.btn, n2.midi, k); igual([eco.combo, eco.erros, eco.cuias], [3, 0, 3], 'a sequência continua, sem erro e sem gastar cuia');
  ok(!k.el.querySelector('.key.ajuda'), 'tocou: para de piscar'); ok(!$('#ecoPedirAjuda').disabled, 'próxima nota: pode pedir de novo');
  $('#ecoPedirAjuda').click(); igual(eco.pontos, 210 - 50); const n3 = eco.seq[3]; ecoPress(n3.btn, n3.midi, k); ecoLimpar();
  igual(eco.fase, 'entre'); igual(eco.pontos, 160 + 10, 'rodada com ajuda não ganha o bônus de perfeita'); ok($('#ecoPedirAjuda').disabled, 'entre rodadas, sem ajuda'); volta();
});
// uma passada inteira pela frase, tudo certo
function acadPassada(){ let n = acad.frases[acad.fr].ate - acad.frases[acad.fr].de; while(n--) { const g = acad.g; while(acad.rodando && acad.g===g && acad.pend.size) acadTocarCerto(); } }
teste('Academia: a luz desce a cada acerto, volta no botão que errou e a aula acaba no escuro', () => {
  go('academia'); const p0 = JSON.stringify(state.progress.academia['n3-escada'] || null); delete state.progress.academia['n3-escada'];
  carregarExercicio('n3-escada'); $('#acAuto').checked = true; igual(acad.frases.length, 1); igual(acad.etapa, 0);
  acadIniciar(); ok(acad.luz.every(l=>l===2)); acadPassada();
  ok(acad.luz.every(l=>l===1), 'uma passada certa: meia-luz'); igual(acad.etapa, 1); igual($('#acCentro').dataset.etapa, '1');
  // erra a segunda nota: só a luz dela volta
  acadTocarCerto(); const e = acad.eventos[1], o = state.layout.right.find(b=>b[e.fole]!==e.midi); acadToque(o, o[e.fole], e.fole, akR); igual(acad.luz[1], 2);
  while(acad.g>0) acadTocarCerto();
  igual(acad.luz[1], 2); ok(acad.luz.every((l, i)=>i===1 || l===0), 'as outras apagaram'); igual(acad.etapa, 0, 'a etapa mostra a maior luz que falta');
  igual($('#acDiz').textContent, t('Quase')); acadPassada(); acadPassada();
  ok(acad.rodando); acadPassada(); ok(!acad.rodando && acad.estado==='fim', 'tudo no escuro');
  igual($('#acDiz').textContent, t('Tudo no escuro')); ok(acadConcluido('n3-escada'), 'conta como concluída'); igual(progEx('n3-escada').melhor.praticar, 100);
  igual($('#acProx').textContent, t('Agora no tempo')); ok($('#acProx').classList.contains('btn-vai') && !$('#acStart').classList.contains('btn-vai'), 'um verde só');
  ok($('#acNiveis [data-ex="n3-escada"]').classList.contains('sei'), 'a lista marca a aula');
  $('#acProx').click(); igual(acad.modo, 'desafio'); igual(acad.etapa, 3); igual(acad.estado, 'pronto');
  state.progress.academia['n3-escada'] = JSON.parse(p0); if(!state.progress.academia['n3-escada']) delete state.progress.academia['n3-escada'];
  saveProgress(); acadParar(); go('inicio');
});
teste('Academia: frases curtas, cortadas no fim do compasso, e a música longa volta para onde parou', () => {
  go('academia');
  for(const ex of todosExercicios().filter(e=>!e.pendente && !e.memorizar)){ carregarExercicio(ex.id); const n = acad.grupos.length, f = acad.frases;
    igual(f[0].de, 0); igual(f[f.length-1].ate, n); ok(f.every((x, i)=>x.ate>x.de && x.ate-x.de<=16 && (!i || x.de===f[i-1].ate)), ex.id + ': as frases cobrem a aula sem buraco');
    if(ex.texto && acad.barras) ok(f.slice(1).every(x=>acad.barras.some(b=>Math.abs(b-acad.grupos[x.de].inicio)<1e-6) || Math.abs(acad.grupos[x.de].inicio%1)<1e-6), ex.id + ': corta em compasso ou tempo'); }
  const id = 'n6-ode', p0 = JSON.stringify(state.progress.academia[id] || null); delete state.progress.academia[id];
  carregarExercicio(id); $('#acAuto').checked = true; ok(acad.frases.length>1); acadIniciar(); for(let i=0;i<3;i++) acadPassada();
  igual(acad.fr, 1, 'sabe a primeira: vai para a segunda'); acadParar(); carregarExercicio('n1-direita'); carregarExercicio(id); igual(acad.fr, 1, 'voltou na frase em que parou');
  $('.ac-fr[data-fr="-1"]').click(); igual(acad.fr, 0);
  state.progress.academia[id] = JSON.parse(p0); if(!state.progress.academia[id]) delete state.progress.academia[id]; saveProgress(); carregarExercicio('n1-direita'); go('inicio');
});
teste('Academia: o bandoneon desenhado abre e fecha com as notas e vira o fole quando tocado', () => {
  const d = document.createElement('div'); document.body.append(d); const b = criarBandoneon(d);
  const larg = ()=>{ const [x, y] = [...d.querySelectorAll('.aa-c')].map(c=>+c.getAttribute('transform').match(/translate\(([-\d.]+)/)[1]); return x-y; };
  b.abrir(0, 0); const fechado = larg(); b.abrir(1, 0); ok(larg() > fechado*1.4, 'aberto é mais largo'); igual(b.abertura(), 1); b.abrir(5, 0); igual(b.abertura(), 1, 'não passa do limite'); d.remove();
  go('academia'); carregarExercicio('n4-alternar');
  ok(acad.foles.every((f, i)=>(acad.grupos[i].fole==='open') === (f.depois>f.antes) && f.depois>=.05 && f.depois<=.95), 'abrindo ele cresce, fechando ele encolhe');
  igual($('#acFoleDir').textContent, dirLabel('open')); $('#acAuto').checked = true; $('#acFoleBtn').click();
  igual(acad.dir, 'close', 'tocar no bandoneon vira o fole'); ok(!acadFoleAuto(), 'e o fole passa a ser da pessoa'); igual($('#acCentro').dataset.fole, 'close');
  ok(!document.querySelector('#acKbRight .key.guia'), 'com o fole ao contrário a luz espera'); $('#acFoleBtn').click(); ok(document.querySelector('#acKbRight .key.guia'));
  go('inicio');
});
teste('Academia: todas as aulas à vista, uma etapa por vez e a volta ao exercício', () => {
  go('academia'); const exAntes = acad.ex.id;
  igual($$('#acAulas .ac-niv').length, 7); igual($$('#acNiveis [data-ex]').length, ACADEMIA.filter(n=>n.nivel<7).flatMap(acadFuncionais).length, 'todas as aulas prontas, nenhuma "Em breve"');
  ok($('#acNivel7').contains($('#acImportar')) && $('#acNivel7').contains($('#acAbrirEscalas')), 'importar e escalas na última linha');
  $('#acNiveis [data-ex="n2-sequencias"]').click(); igual(acad.ex.id, 'n2-sequencias'); ok($('#acNiveis [data-ex="n2-sequencias"]').getAttribute('aria-current')==='true');
  ok($('#acCentro').contains($('#acStart')) && $('#acCentro').contains($('#acModo')) && $('#acCentro').contains($('#acVel')), 'os controles moram na sala');
  igual($$('#acModo [data-etapa]:not([hidden])').length, 4); carregarExercicio('n1-direita'); ok($('#acModo [data-etapa="3"]').hidden, 'sorteio de botões não tem tempo');
  carregarExercicio('n2-memorizar'); igual($$('#acModo [data-etapa]:not([hidden])').length, 2, 'de memória: no escuro ou no tempo'); carregarExercicio('n1-sem-ajuda'); ok($('#acModo').hidden);
  // ouvir e começar: o app toca a frase primeiro; Pular entrega a vez
  carregarExercicio('n2-sequencias'); $('#acStart').click(); ok(acad.demo && !acad.rodando); ok(!$('#acOuvirBtn').hidden); $('#acOuvirBtn').click(); ok(acad.rodando && acad.g===0);
  $('#acStart').click(); ok(!acad.rodando); igual($('#acDiz').textContent, t('Siga a luz'));
  carregarExercicio(exAntes); go('inicio');
});
teste('Plurais: singular e plural de verdade, sem "(s)"', () => {
  igual(plural(1, 'um', 'vários'), 'um'); igual(plural(0, 'um', 'vários'), 'vários'); igual(plural(-1, 'um', 'vários'), 'um');
  go('melodias'); ok(!/\(s\)/.test($('#melStat').textContent) && /notas · /.test($('#melStat').textContent), 'resumo da melodia sem "(s)"');
  const l0 = state.lang; state.lang = 'en';
  igual(t(plural(1, '{} tempo', '{} tempos'), 1), '1 beat'); igual(t(plural(3, '{}% ({} tentativa)', '{}% ({} tentativas)'), 90, 3), '90% (3 attempts)');
  igual(traduzTexto('12 notas · 1 troca de fole sugerida'), '12 notes · 1 suggested bellows change');
  state.lang = l0; go('inicio');
});
teste('Aviso de erros: conta só o lugar e o tipo, sem a mensagem, sem repetir e no máximo 3', () => {
  const antes = window.goatcounter, vistos = [...errosVistos], mandados = []; errosVistos.clear();
  window.goatcounter = {count: x=>mandados.push(x)};
  try {
    const e = new TypeError('segredo da pessoa'), aqui = document.baseURI.replace(/[^/]*$/, '');
    const url = (location.protocol==='file:' ? location.origin : aqui) + '/js/fole.js?v=1';
    anotarErro(e, url, 12); anotarErro(e, url, 12);
    igual(mandados.length, 1, 'o mesmo erro conta uma vez'); igual(mandados[0].path, 'erro/fole.js:12');
    ok(!JSON.stringify(mandados).includes('segredo'), 'a mensagem não vai junto');
    anotarErro(e, 'https://outro.site/js/x.js', 3); igual(mandados.length, 1, 'script de fora não conta');
    anotarErro('texto solto'); igual(mandados.length, 1, 'sem lugar no código não conta');
    anotarErro(e, url, 13); anotarErro(e, url, 14); anotarErro(e, url, 15); igual(mandados.length, 3, 'no máximo 3 por visita');
  } finally { window.goatcounter = antes; errosVistos.clear(); vistos.forEach(v=>errosVistos.add(v)); }
});
teste('Telas de lista: sem painel dentro de painel, controles à mão, conquistas ganhas primeiro', async () => {
  for(const v of ['ajustes', 'estudo', 'professor', 'relatorios', 'turmas']){
    go(v); await esperar(); const s = $('#v-' + v);
    ok(s.classList.contains('tela-lista') && !s.querySelector('.card:not(.tarefa-aviso)'), `${v}: sem painéis`);
    igual(s.querySelectorAll('.tl-tit').length, 1, `${v}: um título`);
    ok(document.documentElement.scrollWidth <= innerWidth, `${v}: nada passa da largura`);
  }
  // cada controle dos Ajustes tem nome para o leitor de tela
  go('ajustes'); igual($$('#v-ajustes .tl-indice button').map(b=>b.textContent), $$('#v-ajustes .tl-grupo h3').map(h=>h.textContent), 'o índice tem os mesmos grupos'); ok($$('#v-ajustes .menu-seg').every(g=>g.getAttribute('aria-label')), 'grupos com nome');
  const tom = $('#tuneSel').value; $('#v-ajustes [data-v="442"]').click(); igual($('#tuneSel').value, '442'); igual(state.tuning, 442); $(`#v-ajustes [data-v="${tom}"]`).click(); igual(state.tuning, +tom);
  // as ganhas na frente, com data e Compartilhar
  const guarda = {...state.progress.insignias}; state.progress.insignias.doly = '2026-12-01'; renderPerfil();
  const cls = $$('#insignias .insignia').map(x=>x.classList.contains('ganha')), n = cls.filter(Boolean).length;
  igual(cls.length, INSIGNIAS.length); ok(cls.slice(0, n).every(Boolean), 'as ganhas vêm primeiro');
  ok($$('#insignias .ganha').every(x=>x.querySelector('.insignia-data') && x.querySelector('[data-partilhar]')));
  state.progress.insignias = guarda; renderPerfil();
  // Relatórios e Turmas: a lista fica do lado do título
  ok($('#v-relatorios .tl-lado #relLista') && $('#v-turmas .tl-lado #tuLista')); go('inicio');
});
teste('Salas de Treinar: uma mão por vez, o teclado cresce quando fica sozinho e o Começar é o único verde', async () => {
  const verdes = v=>$$(`#v-${v} .btn-grande`).filter(b=>b.offsetParent!==null).length;
  const muda = v=>{ fEscolher('fHand', v); $(`#chFind [name="fHand"][value="${v}"]`).dispatchEvent(new Event('change', {bubbles:true})); };
  go('desafios'); $('[data-ch="find"]').click(); const antes = fOpcao('fHand');
  muda('both'); await esperar(); ok($('#fkLeft').offsetParent && $('#fkRight').offsetParent, 'As duas: os dois teclados'); const lado = $('#fkRight').offsetWidth;
  muda('right'); await esperar(); ok(!$('#fkLeft').offsetParent && $('#fkRight').offsetParent, 'Direita: só a direita');
  if(innerWidth >= 1000) ok($('#fkRight').offsetWidth >= lado, `sozinha, a mão não encolhe (${lado} e ${$('#fkRight').offsetWidth})`);
  ok($$('#fkRight .key').every(k=>k.textContent.trim()), 'os nomes das notas estão em todos os botões');
  muda(antes);
  for(const c of ['find', 'staff', 'pautabot', 'acordes']){ $(`[data-ch="${c}"]`).click(); igual(verdes('desafios'), 1, `Desafios, ${c}: um verde só`); }
  $('[data-ch="find"]').click(); go('qualnota');
  for(const m of ['som', 'nome']){ ouvidoModo(m); igual(verdes('qualnota'), 1, `Ouvido, ${m}: um verde só`); }
  go('ritmo'); igual(verdes('ritmo'), 1); igual($$('#rSteps .step').length, 8);
  $('#rPattern').value = 'marcato4'; renderSteps();
  const h = c=>$('#rSteps ' + c).offsetHeight;
  ok(h('.hit2') > h('.hit1') && h('.hit1') > h('.step:not(.hit1):not(.hit2)'), 'a prega mais alta é a mais forte');
  igual($('#rNome').textContent, PATTERNS.marcato4.name); go('inicio');
});
teste('Celular: os botões de Nível do Ouvido cabem no cartão, sem cortar o "Difícil"', () => {
  go('qualnota'); const seg = $('#qnNivel').parentElement.querySelector('.menu-seg'), g = seg.parentElement, antes = g.style.width;
  g.style.width = '260px';
  try { ok(seg.getBoundingClientRect().width <= 261, 'largura ' + seg.getBoundingClientRect().width); ok(seg.lastElementChild.getBoundingClientRect().right <= g.getBoundingClientRect().right + 1, 'o último botão fica dentro'); }
  finally { g.style.width = antes; go('inicio'); }
});
teste('Celular: o teclado usa a largura toda, os círculos crescem e não encostam uns nos outros', () => {
  for(const larg of [320, 360, 390, 430]) for(const mao of ['left','right']){
    const bs = state.layout[mao], util = larg - 24 - 2*BORDA_KB, m = caberCirculo(bs, util, 1.6);
    ok(menorVizinho(bs, m.sx, m.sy) >= m.dia + 1, `${mao} ${larg}: os círculos não se sobrepõem`);
    ok(Math.max(...bs.map(b=>b.x))*m.sx + m.dia <= util + 1, `${mao} ${larg}: cabe na largura`);
    if(larg>=390) ok(m.dia >= 36, `${mao} ${larg}: círculo de ${m.dia}px (eram 30)`);
  }
});
teste('Toque no vão entre dois botões vale o mais perto (com o dedo; o mouse continua exigindo acertar)', () => {
  go('teclado'); construirPendentes();
  const el = $('#kbRight'), a = state.layout.right[0], c = tkR.centro(a), m = tkR.medidas(), r = el.getBoundingClientRect();
  const toque = (tipo, pt)=>el.dispatchEvent(new PointerEvent(tipo, {bubbles:true, pointerId:77, pointerType:pt, clientX:r.left + el.clientLeft + c.x, clientY:r.top + el.clientTop + c.y - m.dia*.6}));
  toque('pointerdown', 'mouse'); igual(tkR.held.size, 0, 'mouse no vão não toca');
  toque('pointerdown', 'touch'); ok(tkR.held.has(a.id), 'dedo no vão toca o vizinho mais perto');
  toque('pointerup', 'touch'); igual(tkR.held.size, 0, 'levantou o dedo: solta');
  go('inicio');
});
teste('Celular: a linha das opções diz o que está escolhido, acompanha a escolha e abre o menu', async () => {
  go('desafios'); $('[data-ch="find"]').click();
  const menu = $('#fConfig'), linha = menu.querySelector('.menu-linha'), antes = fOpcao('fHand'), txt = ()=>linha.querySelector('.menu-linha-txt').textContent;
  const r = document.querySelector('#chFind input[name="fHand"][value="left"]'); r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true}));
  ok(txt().startsWith('Esquerda · '), txt());
  linha.click(); igual(linha.getAttribute('aria-expanded'), 'true'); ok(menu.classList.contains('aberto'));
  linha.click(); igual(linha.getAttribute('aria-expanded'), 'false');
  fEscolher('fHand', antes); r.dispatchEvent(new Event('change', {bubbles:true}));
  go('melodias'); const modo = $('#melMode'), m0 = modo.value; modo.value = 'wait'; await esperar();
  ok(/Espera/.test($('#melMenu .menu-linha-txt').textContent), $('#melMenu .menu-linha-txt').textContent);
  modo.value = m0; await esperar(); go('inicio');
});
teste('Cores: verde só no botão de começar; "Trocar direção" não parece escolhido', () => {
  ok(!$('#prGerar').matches('.btn-grande,.btn-vai'), 'Gerar o link não é verde'); ok($('#dirBtn').classList.contains('sec'));
  go('estudo'); const b = $('#trilha .etapa.atual button'); ok(b && b.classList.contains('btn-vai'), 'Começar do Meu estudo é verde');
  const f = $('#trilha .etapa.futura:not([hidden])'); if(f) igual(getComputedStyle(f).opacity, '1', 'etapa bloqueada sem transparência');
  go('inicio');
});

/* ---------- Índice de estudos (js/indice.js) ---------- */
teste('Índice: todo estudo leva a algo que existe, e as lições e os tópicos de teoria estão nele', async () => {
  await carregarTeoria();
  const de = tipo=>Object.values(indItens).filter(x=>x.tipo===tipo).map(x=>x.alvo);
  igual(de('licao').map(Number).sort((a, b)=>a - b), LESSONS.map((_, i)=>i+1).filter(n=>n!==7), 'as lições, menos a 7 (rotina, que é o Meu estudo)');
  igual(de('teoria').sort(), TEORIA.map(x=>x.id).sort(), 'os tópicos de teoria');
  for(const id of de('acad')){ carregarExercicio(id); igual(acad.ex && acad.ex.id, id, 'exercício ' + id); }
  for(const id of de('mel')) ok(!!melodiaPronta(id), 'melodia ' + id);
  for(const id of de('aba')) ok(!!$('#v-' + id), 'aba ' + id);
  for(const m of IND_MUSICAS){ ok(m.paradas.every(p=>indItens[p]), m.id + ': paradas'); igual(m.paradas[m.paradas.length-1], 'mel-' + m.id, 'o caminho termina na música'); }
  go('inicio');
});
teste('Índice: os teclados mostram sempre o nome das notas, e os nomes acompanham o fole', () => {
  go('indice');
  try { for(const id of ['esquerda', 'escalas', 'acordes', 'repertorio']){
    const i = INDICE.findIndex(a=>a.id===id), mao = id==='esquerda' ? 'left' : 'right'; indAbrir(i); construirPendentes();
    const p = ind.pregas[i].prova, txt = ()=>[...p.querySelectorAll('.key')].map(k=>k.textContent.trim()).sort(), quer = d=>state.layout[mao].map(b=>noteName(b[d])).sort();
    p.trocarFole('open'); igual(txt(), quer('open'), id + ' abrindo'); indTrocarFole(); igual(txt(), quer('close'), id + ' fechando'); p.trocarFole('open'); }
    indAbrir(0); ok($('#indPregas .ind-grande b').textContent.length>=2, 'o botão da primeira prega também tem nome');
  } finally { go('inicio'); }
});
teste('Índice: uma prega aberta por vez, só a prova dela à vista e um verde só', () => {
  go('indice'); indAbrir(5); indAbrir(6);
  igual(ind.pregas.filter(p=>!p.prova.hidden).length, 1); igual($$('#indPregas .aberta').length, 1);
  igual($$('#indPregas .ind-b[aria-expanded="true"]').length, 1); ok(ind.pregas[6].vai.classList.contains('btn-vai')); igual($$('#v-indice .btn-grande').length, 0);
  go('inicio');
});
teste('Índice: a luz e o botão de ir seguem o progresso; o caminho numera as paradas', () => {
  const antes = JSON.stringify(state.progress.lessons), rota = ind.rota; go('indice');
  try { state.progress.lessons = {}; ind.rota = null; indAbrir(0); const c0 = indConta(INDICE[0]).n;
    igual(indProximo(0).id, 'licao-1'); ok(ind.pregas[0].vai.textContent.includes('O que é o bandoneon'));
    state.progress.lessons = {0:true, 1:true, 2:true}; renderIndice(); igual(indConta(INDICE[0]).n, c0 + 3); ok(Number(ind.pregas[0].luz.style.getPropertyValue('--p')) > 0);
    indEscolher(IND_MUSICAS[2]); igual($$('#indPregas .ind-paradas .ind-num').length, IND_MUSICAS[2].paradas.length, 'todas as paradas nas pregas');
    igual(indProximo(0).id, IND_MUSICAS[2].paradas.find(p=>!indFeito(indItens[p]))); igual(ind.aberta, indProximo(0).a, 'abre na próxima parada'); ok(!$('#indTira').hidden);
    indEscolher(null); igual($$('#indPregas .ind-paradas .ind-num').length, 0); ok($('#indTira').hidden);
  } finally { state.progress.lessons = JSON.parse(antes); ind.rota = rota; go('inicio'); }
});
teste('Índice: a busca ignora acentos, abre a prega do primeiro resultado e avisa quando não acha', () => {
  go('indice'); indAbrir(0); const q = $('#indBusca'), busca = s=>{ q.value = s; q.dispatchEvent(new Event('input')); };
  busca('sincopa'); igual(INDICE[ind.aberta].id, 'ritmo'); ok($$('#indPregas .ind-prega.fora').length>=5, 'as outras apagam');
  busca('cumpars'); igual(INDICE[ind.aberta].id, 'repertorio'); igual($('#indPregas .aberta mark').textContent.toLowerCase(), 'cumpars');
  busca('zzzz'); ok($('#indFaixa').textContent.includes('Nada com esse nome')); ok(!indProximo(0));
  $('#indLimpa').click(); igual(ind.busca, ''); igual($$('#indPregas .ind-prega.fora').length, 0); go('inicio');
});
teste('Índice: abrir um estudo leva ao lugar certo', () => {
  indAbrirEstudo('licao-4'); igual(currentView, 'licoes'); igual(curLesson, 3); indAbrirEstudo('teoria-intervalos'); igual(currentView, 'teoria');
  indAbrirEstudo('acad-n3-escada'); igual(currentView, 'academia'); indAbrirEstudo('ouvido-som'); igual(currentView, 'qualnota');
  indAbrirEstudo('mel-ode'); igual(currentView, 'melodias'); indAbrirEstudo('desafio-staff'); igual(currentView, 'desafios');
  indAbrirEstudo('nao-existe'); igual(currentView, 'desafios', 'um endereço velho não quebra nada'); go('inicio');
});
