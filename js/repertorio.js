/* ================== Melodias: a estante, o importador e o estudo ================== */
// A aba Melodias tem três telas, uma de cada vez (repTela):
//   estante   músicas prontas, as da pessoa, a chacarera e as que ainda têm dono (só o que estudar antes)
//   importar  a única porta de entrada de partituras do app (a Academia também usa esta)
//   estudo    o tocador (js/melodias.js) com "Deixar mais fácil": mão, tom e trecho
// O painel não muda a música guardada: repMonta refaz a partir do texto, com as escolhas de agora (rep.maos, rep.tom,
// rep.tr) e a velocidade, e o fole e os botões são escolhidos de novo para o que ficou.
const rep = {tela:'estante', origem:'estante', paraAcademia:false, maos:'both', tom:false, tr:-1, cache:null, score:null,
             tempos:[], parar:null, agulha:null, folha:null, capa:null, pronta:false};

// Páginas impressas: altura da imagem (largura 1200) e, por linha, [topo, base, barras de compasso], em pontos da imagem
const REP_PAPEL = {suipacha:{alto:1267, nome:'Partitura impressa de Suipacha, 1921', linhas:[
  [255, 498, [210,457,675,921,1171]], [525, 750, [22,338,615,902,1173]], [768, 1008, [22,340,620,905,1173]], [1036, 1264, [8,345,625,914,1171]]]}};
const REP_BARRAS = 4; // compassos em cada trecho

/* ---------- As telas ---------- */
function repTela(v){
  const mudou = rep.tela!==v;
  repParar();
  if(v!=='estudo'){ if(mel.running) stopMelody(); $('#scaleCard').style.display = 'none'; $('#melEditor').style.display = 'none'; }
  rep.tela = v;
  $('#repEstante').hidden = v!=='estante'; $('#repImportar').hidden = v!=='importar'; $('#repEstudo').hidden = v!=='estudo';
  if(currentView!=='melodias') return;
  if(v==='estante') repEstante();
  if(v==='estudo') construirPendentes(); // teclados só têm largura quando a tela está à vista
  if(mudou) window.scrollTo(0, 0);
}
// Entrar em Melodias volta à tela em que a pessoa estava; tocar em Melodias de novo volta à estante
ganchosAba.push((nova, anterior)=>{
  if(nova==='melodias') repTela(anterior==='melodias' ? 'estante' : rep.tela);
  else if(anterior==='melodias'){ repParar(); rep.paraAcademia = false; }
});
$('#v-melodias').addEventListener('click', e=>{
  const b = e.target.closest('[data-rep],[data-mel],[data-estudo]'); if(!b) return;
  if(b.dataset.rep){ rep.paraAcademia = false; if(b.dataset.rep==='importar') repMsg(); repTela(b.dataset.rep); }
  else if(b.dataset.mel) loadMelody(b.dataset.mel);
  else indAbrirEstudo(b.dataset.estudo);
});

/* ---------- Tocar na estante (um som por vez; o botão vira "Parar") ---------- */
function repParar(){ rep.tempos.forEach(clearTimeout); rep.tempos = []; const f = rep.parar; rep.parar = null; if(f) f(); }
const repEm = (ms, f)=>rep.tempos.push(setTimeout(f, ms));
function repTocar(b, rotulo, tocar, fim){
  if(rep.parar && b.classList.contains('rodando')){ repParar(); return; }
  repParar(); ac(); botaoRodando(b, true); b.textContent = 'Parar';
  const minha = rep.parar = ()=>{ botaoRodando(b, false); b.textContent = rotulo; fim(); };
  // espera um pouco o som gravado chegar; se demorar, começa com o sintetizado
  Promise.race([carregarSons(), new Promise(r=>setTimeout(r, 1500))]).then(()=>{ if(rep.parar===minha) tocar(AC.currentTime + 0.1); });
}
const repSoa = (midi, dur, mao, quando)=>playNote(midi, dur, mao, Math.max(AC.currentTime, quando));

/* ---------- A fita do fole: azul abrindo, laranja fechando, as notas por cima ---------- */
// porTela = quantos tempos cabem na largura (0 = a música inteira). Devolve a função que move a agulha (null = some)
function repFita(el, m, porTela){
  const tot = m.totalBeats || 1, ns = m.notes.filter(n=>n.btn), gs = m.groups.filter(g=>g.dir); let s = '';
  const lo = Math.min(...ns.map(n=>n.midi)), hi = Math.max(...ns.map(n=>n.midi)), y = v=>84 - (v-lo)/Math.max(1, hi-lo)*70;
  for(let i=0; i<gs.length;){
    let j = i; while(j+1<gs.length && gs[j+1].dir===gs[i].dir) j++;
    const a = gs[i].t, larg = (j+1<gs.length ? gs[j+1].t : tot) - a;
    s += `<g class="${gs[i].dir}"><rect x="${a}" y="0" width="${larg}" height="100" opacity=".2"/><rect x="${a}" y="93" width="${larg}" height="7"/></g>`; i = j+1;
  }
  for(const n of ns) s += `<rect class="${n.hand}" x="${n.t+.03}" y="${y(n.midi)}" width="${Math.max(.08, n.beats-.08)}" height="6"/>`;
  el.innerHTML = `<span class="rep-rolo"><span style="width:${porTela ? Math.max(100, tot/porTela*100) : 100}%"><svg viewBox="0 0 ${tot} 100" preserveAspectRatio="none" aria-hidden="true">${s}</svg><i class="rep-agulha"></i></span></span>`;
  const ag = el.querySelector('.rep-agulha'), rolo = el.firstChild;
  return t0=>{ ag.classList.toggle('on', t0!=null); if(t0==null) return; ag.style.left = t0/tot*100 + '%';
    const x = t0/tot*rolo.scrollWidth; if(x<rolo.scrollLeft || x>rolo.scrollLeft + rolo.clientWidth*.85) rolo.scrollLeft = x - rolo.clientWidth*.15; };
}
/* ---------- A página impressa, com o compasso da vez marcado ---------- */
// alto = quanto da página fica à vista, em pontos da imagem. Devolve a função que marca o compasso c (null = nenhum)
function repPapel(el, id, alto, inicio){
  const P = REP_PAPEL[id]; el.innerHTML = `<div class="rep-papel" role="img" aria-label="${P.nome}" style="aspect-ratio:1200/${alto}"><div class="rep-folha ${id}"><i></i></div></div>`;
  const f = el.querySelector('.rep-folha'), k = f.firstChild, vai = y=>{ f.style.transform = `translateY(${-Math.max(0, Math.min(P.alto-alto, y))/P.alto*100}%)`; };
  vai(inicio);
  return c=>{ const L = c==null ? null : P.linhas[Math.floor(c/4)]; k.classList.toggle('on', !!L); if(!L) return;
    const [a, b, x] = L, i = c%4, py = v=>v/P.alto*100 + '%';
    k.style.left = x[i]/12 + '%'; k.style.width = (x[i+1]-x[i])/12 + '%'; k.style.top = py(a); k.style.height = py(b-a); vai(a - (alto<400 ? 6 : c<4 ? a : 260)); };
}

/* ---------- Montar a música com as escolhas do painel ---------- */
function repMonta(texto, o={}){
  const m = parseMelody(texto); m.vel = o.vel || 1;
  if(m.hand==='both' && o.maos && o.maos!=='both'){ m.notes = m.notes.filter(n=>n.hand===o.maos); m.hand = o.maos; }
  if(o.max) m.notes = m.notes.sort((a,b)=>a.t-b.t).slice(0, o.max);
  if(o.ini!=null){ m.notes = m.notes.filter(n=>n.t>=o.ini-EPS && n.t<o.fim-EPS); m.notes.forEach(n=>{ n.beats = Math.min(n.beats, o.fim-n.t); n.t -= o.ini; }); }
  if(o.semis) m.notes.forEach(n=>{ if(!n.rest) n.midi += o.semis; });
  buildTimeline(m); fingerMelody(m); return m;
}
// Onde começa cada compasso, em tempos (pelas barras "|" da primeira mão escrita; sem barras, de 4 em 4 tempos)
function repCompassos(texto){
  let mao = '', primeira = null, linha = '';
  for(let l of texto.split('\n')){
    const h = l.match(/^\s*([^:\s]+)\s*:\s*(.*)$/), k = h ? h[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
    if(/^(titulo|title|mao|mano|hand|bpm|descri\w+)$/.test(k)) continue;
    if(/^(direita|derecha|right|esquerda|izquierda|left)$/.test(k)){ mao = /^[dr]/.test(k) ? 'right' : 'left'; l = h[2]; }
    if(!l.trim()) continue;
    if(primeira==null) primeira = mao;
    if(mao===primeira) linha += ' ' + l;
  }
  const v = [0]; let ac = 0;
  for(const c of linha.split('|')){ if(!c.trim()) continue; ac += parseMelody(c).notes.reduce((s,n)=>s+n.beats, 0); v.push(ac); }
  if(v.length===2 && ac>4){ v.length = 1; for(let x=4; x<ac+4-EPS; x+=4) v.push(Math.min(x, ac)); }
  return v;
}
// O que a mão faz: notas, botões diferentes, trocas de fole e o passo médio de um botão ao seguinte
function repMede(m){
  const ns = m.notes.filter(n=>!n.rest), ok = ns.filter(n=>n.btn), ant = {}; let trocas = 0, dir = null, passo = 0;
  for(const g of m.groups){ if(!g.dir) continue; if(dir && g.dir!==dir) trocas++; dir = g.dir; }
  for(const n of ok){ const p = ant[n.hand]; if(p) passo += Math.hypot(n.btn.x-p.x, n.btn.y-p.y); ant[n.hand] = n.btn; }
  return {notas:ns.length, fora:ns.length-ok.length, trocas, botoes:new Set(ok.map(n=>n.btn.id)).size, passo:ok.length ? passo/ok.length : 0};
}
// O tom (até 6 semitons para cada lado) em que a mão anda menos, sem perder notas nem pedir mais botões
function repConfortavel(texto, maos){
  const mede = semis=>repMede(repMonta(texto, {maos, semis, max:160})), custo = x=>x.fora*50 + x.passo + x.botoes*.03, o = mede(0);
  let b = {s:0, x:o, c:custo(o)};
  for(const s of [-1,1,-2,2,-3,3,-4,4,-5,5,-6,6]){
    const x = mede(s), c = custo(x) + Math.max(0, x.trocas-o.trocas)*.3;
    if(x.fora<=o.fora && x.botoes<=o.botoes && c<b.c-.05) b = {s, x, c};
  }
  return {semis:b.s, menos:Math.round((1 - b.x.passo/(o.passo||1))*100)};
}
// Chamada por loadMelody (música nova: tudo no original) e por repRefaz (as escolhas do painel)
function repPreparar(src, nova){
  if(nova){ Object.assign(rep, {maos:'both', tom:false, tr:-1}); if(rep.score && rep.score.id!==src.id) rep.score = null; }
  const chave = src.text + '|' + rep.maos;
  if(!rep.cache || rep.cache.chave!==chave) rep.cache = {chave, barras:repCompassos(src.text), conf:null, tudo:null};
  const c = rep.cache, n = c.barras.length-1; let ini = null, fim = null;
  if(rep.tr>=0 && rep.tr*REP_BARRAS<n){ ini = c.barras[rep.tr*REP_BARRAS]; fim = c.barras[Math.min(n, (rep.tr+1)*REP_BARRAS)]; } else rep.tr = -1;
  if(rep.tom && !c.conf) c.conf = repConfortavel(src.text, rep.maos);
  const m = repMonta(src.text, {maos:rep.maos, vel:melSpeed(), semis:rep.tom ? c.conf.semis : 0, ini, fim});
  return Object.assign(m, {id:src.id, builtin:!!src.builtin, text:src.text, ini:ini || 0, semis:rep.tom ? c.conf.semis : 0});
}
function repRefaz(){ if(!mel.cur || mel.cur.guide) return; stopMelody(); mel.g = -1; mel.cur = repPreparar(mel.cur); renderMelPlayer(); }
// Um trecho, ou uma mão só de uma música pronta a duas mãos, é treino: não vira recorde da música
const repParcial = ()=>!mel.cur.guide && (rep.tr>=0 || (rep.maos!=='both' && mel.cur.builtin));

/* ---------- O palco do estudo ---------- */
function repMesa(){ // com duas mãos o teclado precisa da largura toda: o painel desce
  const m = mel.cur; $('#melFacil').hidden = !!m.guide;
  $('#repMesa').classList.toggle('larga', !!m.guide || m.hand==='both');
}
const repLargura = ()=>innerWidth>=1200 && !$('#repMesa').classList.contains('larga') ? $('#melPlayer').clientWidth - 112 : 0; // o teclado ao lado do painel
const repTemPapel = ()=>!!REP_PAPEL[mel.cur.id] && !mel.cur.semis; // em outro tom a página não corresponde ao som: entra a pauta
function repPapelEstudo(){
  const box = $('#melPapel'), mostra = repTemPapel() && $('#melStaffOn').checked; box.hidden = !mostra; rep.folha = null;
  if(mostra){ const c = repCompassoDe(0); rep.folha = repPapel(box, mel.cur.id, 252, REP_PAPEL[mel.cur.id].linhas[Math.floor(c/4)][0] - 6); }
  return repTemPapel();
}
function repCompassoDe(t0){ const b = rep.cache.barras, x = t0 + (mel.cur.ini||0) + EPS; let i = 0; while(i+2<b.length && b[i+1]<=x) i++; return i; }
function repFitaEstudo(){ const m = mel.cur, tem = m.notes.some(n=>n.btn); $('#melFita').hidden = !tem; rep.agulha = tem ? repFita($('#melFita'), m, innerWidth<860 ? 16 : 32) : null; }
function repCursor(g){ // chamada por markCur (js/melodias.js) a cada momento da música
  const gr = mel.cur.groups[g]; if(rep.agulha) rep.agulha(gr ? gr.t : null); if(rep.folha) rep.folha(gr ? repCompassoDe(gr.t) : null);
}

/* ---------- Deixar mais fácil ---------- */
const repMarca = (sel, v)=>$$(sel + ' button').forEach(b=>{ const on = b.dataset.v===String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
function repPainel(){
  const m = mel.cur; if(m.guide) return;
  const c = rep.cache, n = c.barras.length-1, b = repMede(m);
  if(!c.tudo){ const x = repMonta(m.text); c.tudo = {...repMede(x), duas:x.hand==='both'}; }
  const a = c.tudo;
  if(!c.conf) c.conf = repConfortavel(m.text, rep.maos);
  // a parte só se troca enquanto a partitura importada está na memória
  const ops = rep.score ? rep.score.ops : []; $('#mfParteBox').hidden = ops.length<2;
  if(ops.length>1){ $('#mfParte').innerHTML = ops.map((o,i)=>`<option value="${i}">${escHtml(o.nome)}</option>`).join(''); $('#mfParte').value = rep.score.op; }
  $('#mfMaosBox').hidden = !a.duas; repMarca('#mfMaos', rep.maos);
  const s = c.conf.semis, x = Math.abs(s); $('#mfTom').children[1].disabled = !s; repMarca('#mfTom', rep.tom ? 1 : 0);
  const onde = s<0 ? plural(x, '1 semitom abaixo', `${x} semitons abaixo`) : plural(x, '1 semitom acima', `${x} semitons acima`);
  $('#mfTomTxt').textContent = !s ? 'O tom original já é o mais confortável para a mão.' : c.conf.menos>0 ? `${onde}: a mão anda ${c.conf.menos}% menos.` : `${onde}: menos botões para decorar.`;
  $('#mfTrechoBox').hidden = n<=REP_BARRAS;
  $('#mfTrecho').innerHTML = [`<button type="button" data-v="-1">Inteira</button>`, ...Array.from({length:Math.ceil(n/REP_BARRAS)}, (_,k)=>{ const de = k*REP_BARRAS+1, ate = Math.min(n, de+REP_BARRAS-1);
    return `<button type="button" data-v="${k}">${de===ate ? de : `${de}–${ate}`}</button>`; })].join('');
  repMarca('#mfTrecho', rep.tr);
  const linha = (r, de, para)=>`<div><dt>${r}</dt><dd>${de===para ? para : `<span>${de} →</span> ${para}`}</dd></div>`;
  $('#mfConta').innerHTML = linha('Notas', a.notas, b.notas) + linha('Botões diferentes', a.botoes, b.botoes) + linha('Trocas de fole', a.trocas, b.trocas) + linha('Batidas por minuto', m.bpm, Math.round(m.bpm*m.vel));
  const noTempo = m.vel<1 && b.trocas>repMede(repPreparaNoTempo()).trocas;
  $('#mfObs').textContent = noTempo ? 'Mais devagar, o ar acaba antes: por isso há mais trocas de fole.' : ''; $('#mfObs').hidden = !noTempo;
}
function repPreparaNoTempo(){ const b = rep.cache.barras, n = b.length-1, m = mel.cur; return repMonta(m.text, {maos:rep.maos, semis:m.semis, ini:rep.tr<0 ? null : m.ini, fim:rep.tr<0 ? null : b[Math.min(n, (rep.tr+1)*REP_BARRAS)]}); }
const repEscolha = (sel, f)=>$(sel).addEventListener('click', e=>{ const b = e.target.closest('button'); if(!b || b.disabled) return; f(b.dataset.v); repRefaz(); const novo = $(`${sel} [data-v="${b.dataset.v}"]`); if(novo) novo.focus({preventScroll:true}); });
repEscolha('#mfMaos', v=>{ rep.maos = v; });
repEscolha('#mfTom', v=>{ rep.tom = v==='1'; });
repEscolha('#mfTrecho', v=>{ rep.tr = +v; });
$('#melSpeed').addEventListener('change', ()=>{ if(!mel.running) repRefaz(); });

/* ---------- Importar: a única porta ---------- */
const REP_AJUDA = 'MusicXML (.mxl, .musicxml, .xml) ou MIDI (.mid)';
function repMsg(erro, dica){ const p = $('#repMsg'); p.className = erro ? 'erro' : ''; p.innerHTML = erro ? `<span>${escHtml(erro)}</span>${dica ? ` <span>${dica}</span>` : ''}` : REP_AJUDA; }
function repAbrirImportar(paraAcademia){ repMsg(); go('melodias'); repTela('importar'); rep.paraAcademia = !!paraAcademia; }
// As maneiras de ouvir a partitura: uma linha por parte; piano (duas pautas) e duas faixas de MIDI viram duas mãos
function repOpcoes(score){
  const ops = [];
  score.parts.forEach((p, part)=>{
    if(!p.notes.length) return;
    const tem = k=>p.notes.some(n=>n.staff===k), grave = p.notes.reduce((s,n)=>s+n.midi, 0)/p.notes.length < 55;
    const linha = {part, nome:p.name, staff:p.staves>1 ? 'all' : '1', pick:grave ? 'low' : 'high', hand:grave ? 'left' : 'right'};
    if(p.juntas) ops.push({part, nome:p.name, staff:'hands', padrao:p.midi});
    else if(p.staves>1 && tem(1) && tem(p.staves)){
      if(p.midi) ops.push(linha, {part, nome:t('{}: duas mãos', p.name), staff:'hands'}); // MIDI não tem pautas: a divisão no Dó central é só uma sugestão
      else ops.push({part, nome:p.name, staff:'hands'});
    } else ops.push(linha);
  });
  return ops;
}
const repTexto = (score, o)=>melodyFromScore(score, {part:o.part, staff:o.staff, pick:o.pick, hand:o.hand, fitOctave:true}).text;
async function repRecebe(arq, idFixo){
  const paraAcademia = rep.paraAcademia;
  if(rep.tela!=='importar'){ repTela('importar'); rep.paraAcademia = paraAcademia; }
  repMsg(); $('#repMsg').textContent = 'Lendo a partitura…';
  if(/\.(pdf|jpe?g|png|heic|webp|mp3|m4a|wav|ogg)$/i.test(arq.name)){ repMsg('PDF, foto e áudio ainda não abrem aqui.', 'Traga a música em MusicXML ou MIDI.'); return null; }
  try{
    const score = await lerPartitura(arq); score.title = score.title.replace(/\s+/g, ' ').trim();
    if(!score.title || score.title===t('Partitura importada') || score.title==='Partitura importada') score.title = arq.name.replace(/\.\w+$/, '');
    if(score.parts.some(p=>p.midi) || !score.parts.some(p=>p.staves>1)) juntarDuasPartes(score);
    const ops = repOpcoes(score), op = Math.max(0, ops.findIndex(o=>o.padrao)), g = guardarPartitura(score.title, repTexto(score, ops[op]), arq.name, idFixo);
    rep.score = {id:g.id, score, ops, op, arquivo:arq.name}; repMsg();
    if(paraAcademia){ repNaAcademia(g); return g.id; }
    loadMelody(g.id);
    if(mel.cur.hand==='both'){ rep.maos = 'right'; repRefaz(); } // começa pela melodia; "Duas mãos" fica no painel
    return g.id;
  }catch(e){ repMsg(e && e.message || 'Não consegui ler esse arquivo.', 'Tente exportar de novo como MusicXML.'); return null; }
}
// Veio do botão da Academia: volta para lá com o exercício pronto e a transcrição aberta
function repNaAcademia(g){
  rep.paraAcademia = false; go('academia'); carregarExercicio(g.id);
  acMsg(t('{} notas transcritas para os botões.', g.notas) + (g.fora ? ' ' + t('{} notas ficaram fora da extensão do bandoneon e serão puladas.', g.fora) : '') + ' ' + t('Veja a transcrição ou comece no modo Aprender.'), g.fora ? '' : 'ok');
  abrirTranscricao(true);
}
$('#mfParte').onchange = e=>{
  const s = rep.score; if(!s) return; s.op = +e.target.value;
  const lista = minhasPartituras(), p = lista.find(x=>x.id===s.id); if(!p) return;
  p.texto = repTexto(s.score, s.ops[s.op]); p.desc = t('{} notas · {}', estatisticasTexto(p.texto).notas, s.arquivo); store.set('acadPartituras', lista); loadMelody(s.id);
};
$('#repEscolher').onclick = ()=>$('#repArq').click();
$('#repArq').onchange = e=>{ const f = e.target.files[0]; e.target.value = ''; if(f) repRecebe(f); };
// Arrastar vale na aba inteira
{ let dentro = 0; const vale = e=>currentView==='melodias' && e.dataTransfer && [...e.dataTransfer.types].includes('Files'), acende = sim=>$('#repSolta').classList.toggle('sobre', sim);
  addEventListener('dragenter', e=>{ if(!vale(e)) return; dentro++; if(rep.tela!=='importar'){ repMsg(); repTela('importar'); } acende(true); });
  addEventListener('dragleave', ()=>{ dentro = Math.max(0, dentro-1); if(!dentro) acende(false); });
  addEventListener('dragover', e=>{ if(vale(e)) e.preventDefault(); });
  addEventListener('drop', e=>{ dentro = 0; acende(false); if(!vale(e)) return; e.preventDefault(); const f = e.dataTransfer.files[0]; if(f) repRecebe(f); }); }
// O exemplo é um MusicXML de verdade (a Ode à Alegria em Ré), lido pelo mesmo caminho do arquivo da pessoa
function repXml(texto, semis, titulo){
  const m = parseMelody(texto), P = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], tot = Math.max(...m.notes.map(n=>n.t+n.beats)); let c = '';
  const nota = (n, st)=>{ const v = n.midi+semis, x = P[v%12]; return `<note><pitch><step>${x[0]}</step>${x[1] ? '<alter>1</alter>' : ''}<octave>${Math.floor(v/12)-1}</octave></pitch><duration>${n.beats*4}</duration><voice>${st}</voice><staff>${st}</staff></note>`; };
  for(let b=0; b<tot; b+=4){ const de = h=>m.notes.filter(n=>!n.rest && n.hand===h && n.t>=b && n.t<b+4);
    c += `<measure number="${b/4+1}">${b ? '' : `<attributes><divisions>4</divisions><staves>2</staves></attributes><sound tempo="${m.bpm}"/>`}${de('right').map(n=>nota(n,1)).join('')}<backup><duration>16</duration></backup>${de('left').map(n=>nota(n,2)).join('')}</measure>`; }
  return `<?xml version="1.0"?><score-partwise version="3.1"><work><work-title>${titulo}</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${c}</part></score-partwise>`;
}
$('#repExemplo').onclick = ()=>repRecebe(new File([repXml(melodiaPronta('ode-duas'), 2, t('Ode à Alegria'))], 'ode-em-re.musicxml'), 'p-exemplo');

/* ---------- A estante ---------- */
function repEstante(){
  const suas = minhasMusicas(); $('#repSuas').hidden = !suas.length;
  $('#repSuasLista').innerHTML = suas.map(m=>`<button type="button" data-mel="${escHtml(m.id)}"><b>${escHtml(m.titulo)}</b><small>${escHtml(m.desc)}</small></button>`).join('');
  $$('.rep-pe').forEach(b=>{ b.textContent = noteName(+b.dataset.n); });
  if(rep.pronta) return; rep.pronta = true; // o que só muda com o mapa dos botões (onLayoutChange)
  if(!rep.capa) rep.capa = repPapel($('#repCapa'), 'suipacha', 765, 0);
  $$('.rep-mus').forEach(b=>{ const m = repMonta(melodiaPronta(b.dataset.mel)), x = repMede(m); repFita(b.querySelector('.rep-fita'), m, 0);
    b.querySelector('.rep-n').textContent = plural(x.trocas, `${x.notas} notas, 1 troca de fole`, `${x.notas} notas, ${x.trocas} trocas de fole`); });
}
$('#repOuvir').onclick = e=>repTocar(e.target, 'Ouvir', t0=>{
  const m = repMonta(melodiaPronta('suipacha')), q = 60/m.bpm, b = repCompassos(melodiaPronta('suipacha'));
  m.groups.forEach(g=>{ if(g.dir) repEm(g.t*q*1000 + 60, ()=>{ rep.capa(b.findIndex((x,i)=>g.t>=x-EPS && g.t<(b[i+1]??1e9)-EPS)); g.idxs.map(i=>m.notes[i]).filter(n=>n.btn).forEach(n=>repSoa(n.midi, n.beats*q*.9, n.hand, t0 + g.t*q)); }); });
  repEm(m.totalBeats*q*1000 + 300, repParar);
}, ()=>rep.capa(null));

/* ---------- Chacarera: seis colcheias, a melodia apoia em 1 e 4 (6/8) e a base em 3 e 5 (3/4) ---------- */
const REP_CHAC = {1:{nota:69, mao:'right', tempos:[1,4]}, 2:{nota:45, mao:'left', tempos:[3,5]}}, REP_COLCHEIA = .25, REP_CHAC_VOLTAS = 16;
let repChacQual = 3; // 1 = melodia, 2 = base, 3 = as duas
{ const lin = k=>$(`.rep-lin[data-parte="${k}"]`), cel = {1:[...lin(1).querySelectorAll('i')], 2:[...lin(2).querySelectorAll('i')]}, limpa = ()=>[...cel[1], ...cel[2]].forEach(c=>c.classList.remove('ja'));
  $('#repChacQual').onclick = e=>{ const b = e.target.closest('button'); if(!b) return; repChacQual = +b.dataset.v; repMarca('#repChacQual', repChacQual); for(const k of [1,2]) lin(k).classList.toggle('off', !(repChacQual & k)); };
  $('#repChacToca').onclick = e=>repTocar(e.target, 'Tocar', t0=>{
    for(let i=0; i<6*REP_CHAC_VOLTAS; i++) repEm(i*REP_COLCHEIA*1000 + 60, ()=>{ limpa(); for(const k of [1,2]){ if(!(repChacQual & k)) continue; const x = REP_CHAC[k]; cel[k][i%6].classList.add('ja'); if(x.tempos.includes(i%6+1)) repSoa(x.nota, .17, x.mao, t0 + i*REP_COLCHEIA); } });
    repEm(6*REP_CHAC_VOLTAS*REP_COLCHEIA*1000 + 100, repParar);
  }, limpa);
  $$('.rep-pe').forEach(b=>{ const bate = ()=>{ playNote(+b.dataset.n, .17); b.classList.add('ja'); setTimeout(()=>b.classList.remove('ja'), 140); };
    b.onpointerdown = bate; b.onkeydown = e=>{ if((e.key==='Enter' || e.key===' ') && !e.repeat){ e.preventDefault(); bate(); } }; }); }
