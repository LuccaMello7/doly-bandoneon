/* ================== Acordes ================== */
const CHORD_TYPES = {
  maior:{name:'Maior',              suf:'',     iv:[0,4,7],    deg:['1','3','5']},
  menor:{name:'Menor',              suf:'m',    iv:[0,3,7],    deg:['1','♭3','5']},
  dom7: {name:'Sétima (dominante)', suf:'7',    iv:[0,4,7,10], deg:['1','3','5','♭7']},
  m7:   {name:'Menor com sétima',   suf:'m7',   iv:[0,3,7,10], deg:['1','♭3','5','♭7']},
  m6:   {name:'Menor com sexta',    suf:'m6',   iv:[0,3,7,9],  deg:['1','♭3','5','6']},
  dim7: {name:'Diminuto',           suf:'°7',   iv:[0,3,6,9],  deg:['1','♭3','♭5','𝄫7']},
};
const ROOT_PT = ['Dó','Dó♯','Ré','Mi♭','Mi','Fá','Fá♯','Sol','Lá♭','Lá','Si♭','Si'];
const ROOT_EN = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const ROOT_ES = ['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'];
const rootName = pc => (state.names==='en' ? ROOT_EN : state.lang==='es' ? ROOT_ES : ROOT_PT)[pc];
const chordName = (pc, type) => rootName(pc) + CHORD_TYPES[type].suf;
// Nomes das notas do acorde pela regra das terças: Mi maior = Mi · Sol♯ · Si (nunca Lá♭), Si♭7 = Si♭ · Ré · Fá · Lá♭.
// A letra de cada nota vem do grau (a 3ª fica duas letras acima da fundamental) e o acidente, da distância até a
// letra natural. Acidente duplo (o 𝄫7 do diminuto) fica com o nome da tecla, mais fácil de ler.
// As páginas acordes/ usam a mesma regra (ferramentas/gerar_referencia.py confere que os nomes batem).
const LETRA_DO_PC = [0,0,1,2,2,3,3,4,5,5,6,6]; // a letra de cada tônica, como em ROOT_*: Dó♯ é um Dó, Mi♭ é um Mi
const NAT_PC = [0,2,4,5,7,9,11];
function notasDoAcorde(pc, type){
  const T = CHORD_TYPES[type], nomes = state.names==='en' ? ROOT_EN : state.lang==='es' ? ROOT_ES : ROOT_PT;
  return T.iv.map((iv, i)=>{
    const alvo = (pc + iv) % 12, letra = (LETRA_DO_PC[pc] + parseInt(T.deg[i].replace(/\D/g, ''), 10) - 1) % 7;
    const acid = (alvo - NAT_PC[letra] + 18) % 12 - 6;
    if(Math.abs(acid) > 1) return {pc:alvo, acid:0, nome:nomes[alvo]};
    return {pc:alvo, acid, nome:nomes[NAT_PC[letra]] + (acid > 0 ? '♯' : acid < 0 ? '♭' : '')};
  });
}
// O nome de uma nota (classe de altura) dentro do acorde; com midi, também a oitava (Dó♭4 é a tecla do Si3)
function nomeNoAcorde(pc, type, alvo, midi){
  const n = notasDoAcorde(pc, type).find(x=>x.pc===((alvo % 12) + 12) % 12);
  if(!n) return midi==null ? rootName(((alvo % 12) + 12) % 12) : noteName(midi);
  return midi==null ? n.nome : n.nome + (Math.floor((midi - n.acid) / 12) - 1);
}
const MAX_SPREAD = 3.3; // distância máxima entre botões (em "botões") para caber na mão

// Procura combinações de botões (uma por nota do acorde) na direção pedida
function chordVoicings(hand, dir, pc, type){
  const T = CHORD_TYPES[type], pcs = T.iv.map(i=>(pc+i)%12), L = state.layout[hand];
  const byPc = pcs.map(p=>L.filter(b=>((b[dir]%12)+12)%12===p));
  const sets = pcs.length===4 ? [[0,1,2,3],[0,1,3]] : [[0,1,2]]; // 7ª sem a 5ª também vale
  const out = [], seen = new Set();
  for(const req of sets){
    const lists = req.map(k=>byPc[k]);
    if(lists.some(l=>!l.length)) continue;
    const walk = (k, acc)=>{
      if(k===lists.length){
        let spread = 0;
        for(let i=0;i<acc.length;i++) for(let j=i+1;j<acc.length;j++) spread = Math.max(spread, Math.hypot(acc[i].x-acc[j].x, acc[i].y-acc[j].y));
        if(spread > MAX_SPREAD) return;
        const ms = acc.map(b=>b[dir]), low = Math.min(...ms), span = Math.max(...ms)-low;
        if(span > 24) return;
        const key = acc.map(b=>b.id).sort().join();
        if(seen.has(key)) return; seen.add(key);
        // pontuação (menor = melhor): distância entre botões + extensão em oitavas
        // + penalidade se o baixo não for a tônica ou se faltar a 5ª
        const rootBass = ((low%12)+12)%12===pc, omit5 = req.length<pcs.length;
        out.push({btns:[...acc], degrees:req.map(r=>T.deg[r]), rootBass, omit5,
                  score: spread + span/12*0.8 + (rootBass?0:1.5) + (omit5?1:0)});
        return;
      }
      for(const b of lists[k]) if(!acc.includes(b)) walk(k+1, [...acc, b]);
    };
    walk(0, []);
  }
  return out.sort((a,b)=>a.score-b.score).slice(0,4);
}

// As duas mãos aparecem juntas no palco (js/tocar.js): vs = as formas de cada uma, sels = a escolhida em cada uma.
// hand, voicings e sel são os da mão da vez (a que "Ouvir" toca e, no celular, a que está na tela).
const ch = {dir:'open', hand:'left', vs:{left:[],right:[]}, sels:{left:0,right:0}, seq:null, seqPc:9,
            training:false, lista:[], round:0, score:0, achou:new Map(), erros:0, total:0, ajuda:false, trava:false,
            get voicings(){ return this.vs[this.hand]; }, get sel(){ return this.sels[this.hand]; }, set sel(i){ this.sels[this.hand] = i; }};
const chOpts = hand => opcoesPalco({getDir:()=>ch.dir, onPress:b=>chordPress(b, hand)});
const ckL = kb($('#ckLeft'),'left',chOpts('left')), ckR = kb($('#ckRight'),'right',chOpts('right'));
const chKb = mao => (mao || ch.hand)==='left' ? ckL : ckR;

function fillChordSelects(){
  const r=$('#chRoot').value||'9', t=$('#chType').value||'menor';
  $('#chRoot').innerHTML = Array.from({length:12},(_,pc)=>`<option value="${pc}">${rootName(pc)}</option>`).join('');
  $('#chType').innerHTML = Object.entries(CHORD_TYPES).map(([k,T])=>`<option value="${k}">${T.name}${T.suf?` (${T.suf})`:''}</option>`).join('');
  $('#chRoot').value=r; $('#chType').value=t;
}
function chMao(mao){ // a mão da vez
  if(mao && $('#chHand').value!==mao) $('#chHand').value = mao;
  ch.hand = $('#chHand').value; $('#chSolo').dataset.ver = ch.hand;
}
function chDirecao(d){
  ch.dir = d; const p = $('#chVira'); p.className = 'dirpill '+d; p.textContent = dirLabel(d);
  ckL.clearMarks(); ckR.clearMarks(); ckL.refresh(); ckR.refresh(); ckL.retune(); ckR.retune();
  if(ch.training) tcVirou(); else showChord();
}
function showChord(novo){
  if(ch.training) return;
  const pc=+$('#chRoot').value, type=$('#chType').value, T=CHORD_TYPES[type], nomes=notasDoAcorde(pc, type);
  chMao(); ckL.refresh(); ckR.refresh();
  $('#chTitle').textContent = `${chordName(pc,type)} · ${dirLabel(ch.dir).toLowerCase()}`;
  $('#chNotes').textContent = 'Notas: ' + T.iv.map((iv,i)=>`${nomes[i].nome} (${T.deg[i]})`).join(' · ');
  for(const m of ['left','right']){ ch.vs[m] = chordVoicings(m, ch.dir, pc, type); if(novo || ch.sels[m]>=ch.vs[m].length) ch.sels[m] = 0; }
  $('#chVoicings').innerHTML = ['left','right'].map(m=>`<div><h4>${m==='left'?'Mão esquerda':'Mão direita'}</h4>${ch.vs[m].length
    ? ch.vs[m].map((v,i)=>`<button class="btn sec voicing" data-m="${m}" data-i="${i}">Opção ${i+1}: ${v.btns.map(b=>nomeNoAcorde(pc, type, b[ch.dir], b[ch.dir])).join(' · ')}${v.rootBass?'':' <small>(inversão)</small>'}${v.omit5?' <small>(sem a 5ª)</small>':''}</button>`).join('')
    : `<p class="muted">Não encontrei uma forma confortável deste acorde ${dirLabel(ch.dir).toLowerCase()} na mão ${m==='left'?'esquerda':'direita'}. Tente a outra direção do fole.</p>`}</div>`).join('');
  markVoicing();
}
function markVoicing(){
  const pc = +$('#chRoot').value; ckL.clearMarks(); ckR.clearMarks();
  for(const m of ['left','right']){ const v = ch.vs[m][ch.sels[m]]; if(v) v.btns.forEach(b=>{ chKb(m).mark(b.id, 'chord', 0); if(b[ch.dir]%12===pc) chKb(m).mark(b.id, 'raiz', 0); }); }
  $$('#chVoicings .voicing').forEach(b=>b.classList.toggle('on', +b.dataset.i===ch.sels[b.dataset.m]));
  tcAc();
}
// Uma forma, de uma mão: escolher na constelação ou na lista também toca
function chEscolhe(mao, i){ chMao(mao); ch.sels[mao] = i; markVoicing(); playChord(false); }
function chPoe(pc, type){ $('#chRoot').value = pc; $('#chType').value = type; showChord(true); playChord(false); }
function playChord(arp){
  const m = ch.voicings.length ? ch.hand : ch.hand==='left' ? 'right' : 'left', v = ch.vs[m][ch.sels[m]]; if(!v) return; ac();
  [...v.btns].sort((a,b)=>a[ch.dir]-b[ch.dir]).forEach((b,i)=>{ const atraso = arp ? i*0.22 : 0;
    playNote(b[ch.dir], arp?0.5:1.4, m, AC.currentTime+atraso, 0.12); setTimeout(()=>chKb(m).mark(b.id, 'down', arp ? 420 : 900), atraso*1000); });
}
$('#chVoicings').addEventListener('click', e=>{ const b=e.target.closest('.voicing'); if(b) chEscolhe(b.dataset.m, +b.dataset.i); });
$('#chRoot').onchange = ()=>{ chSeqPara(); ch.seqPc = +$('#chRoot').value; showChord(true); };
$('#chType').onchange = ()=>{ chSeqPara(); showChord(true); };
$('#chHand').onchange = ()=>{ if(ch.training) chMao(); else showChord(); };
$('#chVira').onclick = ()=>chDirecao(ch.dir==='open'?'close':'open');
$('#chPlay').onclick=()=>playChord(false);
$('#chArp').onclick=()=>playChord(true);
// Mapas mostra o acorde nas duas direções e a volta do tom; aqui se toca e se treina
$('#chMapa').onclick = ()=>{ const pc = +$('#chRoot').value, tipo = $('#chType').value; go('mapas'); mpMapa('acordes', pc, tipo); };
function chDoMapa(pc, tipo){ if(ch.training) $('#chTrain').click(); chSeqPara(); $('#chRoot').value = pc; $('#chType').value = tipo; ch.seqPc = pc; go('acordes'); showChord(true); }

// ---------- Sequência: i, iv, V7, i, o caminho mais comum em tom menor ----------
const chGraus = ()=>[[ch.seqPc,'menor','repouso'], [(ch.seqPc+5)%12,'menor','afasta'], [(ch.seqPc+7)%12,'dom7','pede a volta'], [ch.seqPc,'menor','repouso']];
function chSeqPara(){ if(!ch.seq) return; clearTimeout(ch.seq.timer); ch.seq = null; tcAc(); }
function chSequencia(){
  if(ch.seq){ chSeqPara(); return; }
  ch.seq = {i:-1};
  const passo = ()=>{ if(!ch.seq) return; if(++ch.seq.i>3){ ch.seq = null; tcAc(); return; }
    const [pc, tipo] = chGraus()[ch.seq.i]; ch.seq.timer = setTimeout(passo, 1500/tcVel()); chPoe(pc, tipo); };
  passo();
}

// ---------- Treino: cinco acordes, e cada nota certa acende uma estrela ----------
// Vale em qualquer mão e em qualquer direção do fole. Sem engano, 2 pontos; com engano, 1; com ajuda, 0 (nota de 0 a 10).
const CH_TREINO = 5;
$('#chTrain').onclick = ()=>{
  ac(); chSeqPara(); const types=$$('#chTrainTypes input:checked').map(i=>i.value); if(!types.length) types.push('maior','menor');
  const lista = []; while(lista.length<CH_TREINO){ const x = [rand(12), pick(types)]; if(!lista.some(y=>y[0]===x[0] && y[1]===x[1])) lista.push(x); }
  Object.assign(ch, {training:true, lista, round:0, score:0, total:0}); $('#chExplore').hidden = true; $('#chTrainBox').hidden = false; chRodada();
};
function chRodada(){ ckL.clearMarks(); ckR.clearMarks(); ch.achou.clear(); Object.assign(ch, {erros:0, ajuda:false, trava:false}); $('#chFeed').textContent = ''; tcAc(); }
function chSair(){ if(!ch.training) return; ch.training = false; $('#chExplore').hidden = false; $('#chTrainBox').hidden = true; $('#chFeed').className = 'feedback'; $('#chFeed').textContent = ''; showChord(); }
function chordPress(b, mao){
  if(!ch.training || ch.trava) return;
  const [pc, type] = ch.lista[ch.round], ns = notasDoAcorde(pc, type), n = ns.find(x=>x.pc===b[ch.dir]%12), f = $('#chFeed');
  if(!n){ ch.erros++; ch.total++; chKb(mao).mark(b.id, 'bad', 500); f.className = 'feedback bad'; f.textContent = `${noteName(b[ch.dir])} não é deste acorde.`; return; }
  chKb(mao).mark(b.id, 'chord', 0); ch.achou.set(n.pc, b[ch.dir]); f.className = 'feedback'; f.textContent = '';
  if(ch.achou.size<ns.length){ tcAc(); return; }
  ch.trava = true; ch.score += ch.ajuda ? 0 : ch.erros ? 1 : 2; tcAc(); tcCadentes();
  const ms = [...ch.achou.values()], lista = ch.lista;
  setTimeout(()=>{ if(ch.training && ch.lista===lista) ms.forEach(m=>playNote(m, 1.1, undefined, undefined, 0.1)); }, 350);
  setTimeout(()=>{ if(ch.training && ch.lista===lista) chProxima(); }, 1700);
}
function chProxima(){
  if(++ch.round<CH_TREINO){ chRodada(); return; }
  const pontos = ch.score, erros = ch.total;
  if(state.progress.chords==null || pontos>state.progress.chords){ state.progress.chords = pontos; saveProgress(); }
  logPractice('acordes'); chSair(); if(pontos>=8) comemorar();
  tcQuem(t('Cinco acordes!'), t('Pontos: {} de 10', pontos) + '. ' + (erros ? t(plural(erros, '{} engano', '{} enganos'), erros) : t('Nenhum engano')));
}
$('#chDica').onclick = ()=>{
  if(!ch.training || ch.trava) return; const [pc, type] = ch.lista[ch.round];
  const m = [ch.hand, ch.hand==='left'?'right':'left'].find(m=>chordVoicings(m, ch.dir, pc, type).length), f = $('#chFeed');
  if(!m){ f.className = 'feedback'; f.textContent = 'Nesta direção não há uma forma confortável. Vire o fole.'; return; }
  ch.ajuda = true; chMao(m); chordVoicings(m, ch.dir, pc, type)[0].btns.forEach(b=>chKb(m).mark(b.id, 'hint', 2200));
};
ganchosAba.push((v, antes)=>{ if(antes==='acordes' && v!=='acordes'){ chSeqPara(); chSair(); } if(v==='acordes') showChord(); });
fillChordSelects(); $('#chVira').textContent = dirLabel('open'); // showChord() vem do init.js, quando o palco já existe
// Tônica, tipo e mão viram botões lado a lado (js/menus.js)
segmentar($('#chRoot'), {classe:'menu-seg-notas'}); segmentar($('#chType'), {rotulo:rotuloSimbolo, classe:'menu-seg-tipos'}); segmentar($('#chHand'));
