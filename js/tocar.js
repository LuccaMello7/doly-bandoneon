/* ================== Tocar no pampa ================== */
// O palco das quatro abas de Tocar: um céu que muda com o fole (azul abrindo, laranja fechando), uma faixa com as notas
// (barra comprida é nota comprida) e, embaixo, os teclados com o meio de cada aba. O céu (#tcCeu) e a faixa (#tcFaixa)
// são um só: tcAtualiza() os leva para o [data-tc-cabe] da aba aberta. Os motores continuam nos seus arquivos (fole.js,
// melodias.js, repertorio.js, acordes.js, microfone.js) e avisam aqui o que aconteceu:
//   Livre     tcNota, tcSolta, tcVirou       cada nota tocada vira uma estrela e fica gravada (com o teclado do computador, js/teclas.js)
//   Melodias  tcMel, tcMelAnda, tcMelPasso   a música é uma coxilha: o alto é agudo, o largo é longo
//   Acordes   tcAc                           cada forma é uma constelação; no treino, as estrelas começam apagadas
//   Afinador  tcAfina                        o sol fica acima do horizonte quando a nota está alta, abaixo quando está baixa
// Tudo o que é escrito aqui já sai no idioma da pessoa (t()); por isso os lugares têm translate="no".
const tc = {aba:null, W:1000, H:300, hist:[], zero:0, vivas:new Map(), ult:null, toca:null, raf:0, sons:new Set(), seq:0, mel:null, lidas:[], larg:0};
const TC_MODO = {teclado:'livre', melodias:'melodias', acordes:'acordes', microfone:'afinador'};
const tcIc = n=>`<svg aria-hidden="true"><use href="#i-${n}"/></svg>`, tcF = v=>v.toFixed(1), tcLimita = (v, a, b)=>Math.max(a, Math.min(b, v));
const tcNome = m=>noteNames()[((m%12)+12)%12], tcNum = v=>state.lang==='en' ? String(v) : String(v).replace('.', ',');
const tcMaoDe = b=>b.id.startsWith('left') ? 'left' : 'right', tcEstreito = ()=>tc.W<700;
const tcDirecao = ()=>currentView==='melodias' ? mel.dir : currentView==='acordes' ? ch.dir : currentView==='microfone' ? 'open' : state.dir;

/* ---------- O palco na aba aberta ---------- */
// null quando não há palco: outra aba, a estante, a importação, o editor ou as escalas guiadas
function tcAtiva(){
  if(!TC_MODO[currentView]) return null;
  if(currentView==='melodias' && (rep.tela!=='estudo' || tcOcupado())) return null;
  return currentView;
}
const tcOcupado = ()=>['#scaleCard','#melEditor'].some(s=>$(s).style.display!=='none');
function tcAtualiza(){
  const v = tcAtiva(); document.body.classList.toggle('tc-on', !!v); $('#tcEstudo').hidden = tcOcupado();
  if(!v){ tc.aba = null; tpAtualiza(); gvPinta(); return; }
  if(tc.aba!==v){
    tc.aba = v; tcFimFora(); tcAjustes(false); $(`#v-${v} [data-tc-cabe]`).append($('#tcCeu'), $('#tcFaixa'));
    $$('#tcModos [data-go]').forEach(b=>{ const on = b.dataset.go===v; if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#tcFaixa').hidden = v==='microfone'; $('#tcPag').hidden = true; $('#tcFx').innerHTML = ''; $('#tcFx').classList.toggle('vai', v==='melodias');
  }
  tpAtualiza(); tcMostraVel(); tcMede(); tcPinta(); gvPinta();
}
ganchosAba.push((nova, antes)=>{ if(antes==='teclado' && nova!=='teclado') tcParaRep(); tcAtualiza(); });
{ const olha = new MutationObserver(tcAtualiza); ['#scaleCard','#melEditor'].forEach(s=>olha.observe($(s), {attributes:true, attributeFilter:['style']})); }
function tcMede(){ const c = $('#tcCeu'); if(c.clientWidth){ tc.W = c.clientWidth; tc.H = c.clientHeight; } }
function tcPinta(){
  if(!tc.aba) return;
  $('#tcTela').setAttribute('viewBox', `0 0 ${tc.W} ${tc.H}`); $('#tcCeu').dataset.fole = tcDirecao();
  $('#tcTela').innerHTML = `<g>${tcFundo()}</g><g></g>`;
  ({teclado:tcLivre, melodias:tcMel, acordes:tcAc, microfone:tcAfinador})[tc.aba]();
}
if('ResizeObserver' in window) new ResizeObserver(()=>{ const {W, H} = tc; tcMede(); if(tc.aba && (W!==tc.W || H!==tc.H)) tcPinta(); }).observe($('#tcCeu'));
const tcDesenha = s=>{ const g = $('#tcTela').lastElementChild; if(g) g.innerHTML = s; };
function tcQuem(a, b){ $('#tcTit').textContent = a; $('#tcSub').textContent = b || ''; }
const tcEl = sel=>$(`#v-${tc.aba} ${sel}`);
// Ajustes: cada aba tem os seus
function tcAjustes(abre){ $$('[data-tc-ajustes]').forEach(a=>{ a.hidden = !(abre && tc.aba && a.closest('section').id==='v-'+tc.aba); }); $('#tcAj').setAttribute('aria-expanded', !!abre); }
$('#tcAj').onclick = ()=>tcAjustes($('#tcAj').getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown', e=>{ if($('#tcAj').getAttribute('aria-expanded')==='true' && !e.target.closest('[data-tc-ajustes],#tcAj,dialog')) tcAjustes(false); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#tcAj').getAttribute('aria-expanded')==='true'){ tcAjustes(false); $('#tcAj').focus(); } });
$('#tcCheia').hidden = !document.documentElement.requestFullscreen;
$('#tcCheia').onclick = ()=>{ const p = document.fullscreenElement ? document.exitFullscreen() : $('#tcCeu').closest('.tc').requestFullscreen(); if(p && p.catch) p.catch(()=>{}); };
$('#tcPag').onclick = ()=>{ if(mel.running) stopMelody(); $('#tcPagina').showModal(); };
$('#tcPaginaX').onclick = ()=>$('#tcPagina').close();

/* ---------- O fim de uma música: o que aconteceu e os próximos passos (Livre com teclas e Melodias) ---------- */
function tcFimMostra(tit, sub, acoes){ // acoes = [[rótulo, função], …]; a primeira é a recomendada
  $('#tcFimTxt').innerHTML = `<b>${tit}</b>${sub}`; const cx = $('#tcFimAcoes'); cx.innerHTML = '';
  acoes.slice(0, 3).forEach(([r, f], i)=>{ const b = document.createElement('button'); b.type = 'button'; b.className = i ? 'btn sec' : 'btn'; b.textContent = r; b.onclick = ()=>{ tcFimFora(); f(); }; cx.append(b); });
  $('#tcFim').hidden = false;
}
function tcFimFora(){ $('#tcFim').hidden = true; }
// O pedaço de "tam" lugares seguidos com mais erros, [de, até). erros = {lugar: quantos}. null = não há erro, ou a música já é curta
function tcPior(erros, n, tam=8){
  const ks = Object.keys(erros).map(Number); if(!ks.length || n<=tam+2) return null; let melhor = null;
  for(let de=0; de<=n-tam; de++){
    const dentro = ks.filter(k=>k>=de && k<de+tam); if(!dentro.length) continue;
    const soma = dentro.reduce((s,k)=>s+erros[k], 0), fora = Math.abs(dentro.reduce((s,k)=>s+k, 0)/dentro.length - (de+(tam-1)/2)); // no empate, os erros no meio
    if(!melhor || soma>melhor.soma || (soma===melhor.soma && fora<melhor.fora)) melhor = {de, soma, fora};
  }
  return [melhor.de, melhor.de+tam];
}

/* ---------- Velocidade: cada aba lembra a sua ---------- */
const TC_VELS = [.5, .75, 1, 1.5, 2], tcVels = Object.assign({teclado:1, acordes:1}, store.get('tcVels', {}));
const tcVel = ()=>currentView==='melodias' ? melSpeed() : tcVels[currentView] || 1;
function tcPoeVel(v){
  if(currentView==='melodias'){ const s = $('#melSpeed'); s.value = Math.round(v*100); s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); }
  else { tcVels[currentView] = v; store.set('tcVels', tcVels); }
  tcMostraVel(); if(tp.tempo) tpTempoComeca(); // a contagem recomeça na velocidade nova
}
function tcMostraVel(){
  const a = tcVel(), todas = TC_VELS.includes(a) ? TC_VELS : [...TC_VELS, a].sort((x,y)=>x-y), nome = v=>tcNum(v)+'×'; // o painel de Melodias tem outras velocidades
  $('#tcVels').innerHTML = TC_VELS.map(v=>`<button type="button" data-v="${v}" aria-pressed="${v===a}">${nome(v)}</button>`).join('');
  $('#tcVelS').innerHTML = todas.map(v=>`<option value="${v}">${nome(v)}</option>`).join(''); $('#tcVelS').value = a;
}
$('#tcVels').onclick = e=>{ const b = e.target.closest('button'); if(!b) return; tcPoeVel(+b.dataset.v); $(`#tcVels [data-v="${b.dataset.v}"]`).focus({preventScroll:true}); };
$('#tcVelS').onchange = e=>tcPoeVel(+e.target.value);
$('#melSpeed').addEventListener('input', ()=>{ if(currentView==='melodias') tcMostraVel(); });

/* ---------- Som com começo e fim que dá para cortar no meio ---------- */
function tcSoa(midi, seg, mao){ const k = 'tc'+(++tc.seq); startVoice(k, midi, mao); tc.sons.add(k); setTimeout(()=>{ if(tc.sons.delete(k)) stopVoice(k); }, Math.max(80, seg*1000)); }
function tcCala(){ tc.sons.forEach(k=>stopVoice(k)); tc.sons.clear(); }

/* ---------- Desenhos comuns ---------- */
const tcOnda = (y, a, p, f)=>{ const {W, H} = tc; let s = `M-6 ${H+4}V${tcF(y)}`; for(let x=0; x<=W+20; x+=20) s += `L${x} ${tcF(y - a*Math.sin(x/p+f) - a*.5*Math.sin(x/p*2.3+f))}`; return s + `L${W+20} ${H+4}Z`; };
const tcEstrelas = ()=>{ let s = ''; for(let i=0; i<70; i++) s += `<circle class="pt" cx="${tcF((i*137.5)%1000/1000*tc.W)}" cy="${tcF((i*73.7)%1000/1000*tc.H*.6)}" r="${.7+(i%3)*.45}"/>`; return s; };
function tcFundo(){
  const {H, W} = tc;
  if(tc.aba==='microfone') return tcEstrelas() + `<path class="longe mar" d="M0 ${H+4}V${H*.68}H${W}V${H+4}Z"/><path class="horizonte" d="M0 ${tcF(H*.68)}H${W}"/>`;
  return tcEstrelas() + `<path class="longe" d="${tcOnda(H*.8, H*.05, 190, 1)}"/><path class="perto" d="${tcOnda(H*.89, H*.035, 130, 3)}"/>` + (tc.aba==='melodias' ? '' : `<path class="chao" d="${tcOnda(H*.965, H*.012, 160, 2)}"/>`);
}
const tcTopo = ()=>innerWidth<1000 ? .54 : tc.H<300 ? .42 : .34; // onde acaba o lugar do título, em partes do céu
function tcCadentes(){
  if(movReduzido() || !tc.aba) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'cadentes');
  g.innerHTML = [.9,.7,.5,.98,.35,.62].map((x,i)=>`<path class="cadente" style="animation-delay:${i*.18}s" d="M${tcF(x*tc.W)} ${tcF(tc.H*(.12+(i%3)*.1))}l34 -20"/>`).join('');
  const alvo = $('#tcTela'); alvo.insertBefore(g, alvo.lastElementChild); setTimeout(()=>g.remove(), 3200);
}
// Pauta curta. ns = [{midi, spell?}]; seq = uma depois da outra (a primeira é a de agora); senão, juntas
function tcPauta(ns, seq){
  if(!ns.length) return '';
  const fa = ns.reduce((s,n)=>s+n.midi, 0)/ns.length < 57, base = fa ? 18 : 30, W = seq ? 250 : 200, ys = []; let s = '', antes = null;
  const linha = (x, d)=>`<path class="pl" d="M${x-13} ${84-(d-base)*6}h26"/>`;
  for(let i=0; i<5; i++) s += `<path class="pl" d="M4 ${84-i*12}H${W-4}"/>`;
  s += fa ? `<text class="pc" x="8" y="74" font-size="46">𝄢</text>` : `<text class="pc" x="6" y="93" font-size="64">𝄞</text>`;
  const ps = ns.map(staffPos); if(!seq) ps.sort((a,b)=>a.d-b.d);
  ps.forEach(({d, acc}, i)=>{
    const y = 84-(d-base)*6, x = seq ? 80 + i*(W-104)/Math.max(1, ps.length-1) : W*.62 + (antes!=null && d-antes<=1 ? 14 : 0); antes = d; ys.push(y);
    for(let k=base-2; k>=d; k-=2) s += linha(x, k); for(let k=base+10; k<=d; k+=2) s += linha(x, k);
    if(acc) s += `<text class="su" x="${x-24-(seq ? 0 : (i%2)*10)}" y="${y+7}" font-size="20">${acc>0 ? '♯' : '♭'}</text>`;
    s += `<ellipse class="cab${seq ? i ? ' resto' : ' agora' : ''}" cx="${x}" cy="${y}" rx="8" ry="5.8" transform="rotate(-20 ${x} ${y})"/>`;
  });
  const a = Math.min(20, ...ys)-12, b = Math.max(119, ...ys.map(y=>y+14));
  return `<svg viewBox="0 ${a} ${W} ${b-a}" data-fole="${tcDirecao()}" aria-hidden="true">${s}</svg>`;
}
// O meio: o nome grande, uma linha e a pauta
function tcLe(nome, txt, pauta, muitas){
  const g = tcEl('.tc-grande'); g.classList.toggle('muitas', !!muitas); g.innerHTML = nome; tcEl('[data-tc-leitura] p').textContent = txt; tcEl('.tc-pauta').innerHTML = pauta;
}
const tcComOitava = m=>`${tcNome(m)}<sub>${Math.floor(m/12)-1}</sub>`;
// A faixa: ns = [{t, d, m, dir, viva}], de ini a fim. Fundo na cor do fole; o nome aparece quando cabe
function tcFaixaPinta(ns, ini, fim, o={}){
  const L = tc.larg = $('#tcFx').clientWidth || 600, tot = fim-ini, X = v=>((v-ini)/tot*100).toFixed(3), ms = ns.map(n=>n.m), lo = Math.min(...ms), hi = Math.max(...ms); let s = '';
  // notas juntas e vizinhas: a barra com nome cobriria a outra, então todas ficam finas
  const passo = $('#tcFx').clientHeight*.6/Math.max(1, hi-lo); if(ns.some((a,i)=>ns.slice(i+1, i+6).some(b=>b.t<a.t+a.d-.03 && b.m!==a.m && Math.abs(b.m-a.m)*passo<20))) o = {...o, mini:true};
  for(let i=0; i<ns.length;){
    let j = i; while(j+1<ns.length && ns[j+1].dir===ns[i].dir) j++;
    const a = i ? ns[i].t : ini, b = j+1<ns.length ? ns[j+1].t : o.vivo ? Math.max(...ns.slice(i).map(n=>n.t+n.d)) : fim;
    s += `<i class="z ${ns[i].dir}" style="left:${X(a)}%;width:${((b-a)/tot*100).toFixed(3)}%"></i>`; i = j+1;
  }
  if(o.seg) for(let v=Math.ceil(ini+.01); v<fim; v++) s += `<i class="s" style="left:${X(v)}%"></i>`;
  for(const b of o.barras || []) s += `<i class="s" style="left:${X(b)}%"></i>`;
  for(const n of ns){
    if(n.t+n.d<ini || n.t>fim) continue;
    const larg = n.d/tot*L, y = hi===lo ? 50 : (o.mini ? 86 : 80) - (n.m-lo)/(hi-lo)*(o.mini ? 72 : 60), nome = tcNome(n.m);
    s += `<span class="n${o.mini ? ' mini' : ''}${n.viva ? ' viva' : ''}${n.err ? ' err' : ''}" style="left:${X(n.t)}%;top:${y.toFixed(1)}%;width:${Math.max(3, larg-2).toFixed(1)}px">${!o.mini && larg>nome.length*8+8 ? nome : ''}</span>`;
  }
  if(o.volta) s += `<i class="sb" style="left:0;width:${X(o.volta[0])}%"></i><i class="sb" style="left:${X(o.volta[1])}%;right:0"></i>`;
  $('#tcFx').innerHTML = s + (o.ag!=null ? `<i class="ag" style="left:${X(o.ag)}%"></i>` : '');
}
function tcBotao(ic, txt, cls=''){ const b = $('#tcToca'); b.className = 'btn tc-toca '+cls; b.innerHTML = tcIc(ic)+txt; b.setAttribute('aria-label', txt); b.disabled = false; return b; }
$('#tcToca').onclick = ()=>{
  if(tpMus()) tpOuve();
  else if(tc.aba==='teclado') tcRepete();
  else if(tc.aba==='acordes'){ if(ch.training) chSair(); else chSequencia(); }
  else if(tc.aba==='melodias') tcMelToca('listen');
};
// O fole virou (setDir, setMelDir, chDirecao)
function tcVirou(){
  $('#tcCeu').dataset.fole = $('#tkInstrumento').dataset.foleDe = tcDirecao(); if(!tc.aba) return;
  if(tc.aba==='teclado' && tc.vivas.size){ const bs = [...tc.vivas.values()].map(h=>h.b); bs.forEach(tcSolta); bs.forEach(b=>tcNota(b, b[state.dir], state.dir)); } // a nota segurada muda
  if(tc.aba==='teclado') tpVirou();
  if(tc.aba==='acordes' && ch.training) tcAc();
}

/* ---------- Livre: o que se toca fica no céu e na faixa ---------- */
// tc.hist = [{t, d, m, dir, b, mao, viva}], em segundos; pausas longas são encurtadas
const tcDur = h=>h.viva ? (performance.now()-h.viva)/1000 : h.d, tcFim = ()=>Math.max(.1, ...tc.hist.map(h=>h.t+tcDur(h)));
const tcCasasDe = m=>['left','right'].flatMap(mao=>['open','close'].flatMap(d=>state.layout[mao].filter(b=>b[d]===m).map(b=>({b, mao, d}))));
function tcExemplo(){ // antes da primeira nota, o começo de La Cumparsita mostra o que o céu faz
  const m = repMonta(melodiaPronta('cumparsita'), {max:14}); tc.ult = null;
  tc.hist = m.groups.filter(g=>g.dir && g.t<8-EPS).flatMap(g=>g.idxs.map(i=>m.notes[i]).filter(n=>n.btn).map(n=>({t:g.t*.8, d:n.beats*.76, m:n.midi, dir:g.dir, b:n.btn, mao:n.hand, ex:true})));
}
tc.hist = null;
function tcNota(b, m, dir){
  if(tpMus()){ tpToque(b, m); return; }
  tcParaRep(); const agora = performance.now()/1000; if(!tc.hist || !tc.hist.length || tc.hist[0].ex){ tc.hist = []; tc.zero = agora; }
  const hs = tc.hist; let v = agora-tc.zero;
  if(hs.length && !tc.vivas.size){ const buraco = v-tcFim(); if(buraco>1.2){ tc.zero += buraco-.6; v -= buraco-.6; } }
  if(hs.length>=400) hs.splice(0, 80);
  const h = {t:v, d:0, m, dir, b, mao:tcMaoDe(b), viva:performance.now()}; hs.push(h); tc.vivas.set(b.id, h); tc.ult = h;
  if(tc.aba!=='teclado') return; tcLivre(); tcCresce();
}
function tcSolta(b){ if(tpMus()){ tpSoltou(); return; } const h = tc.vivas.get(b.id); if(!h) return; h.d = Math.max(.12, tcDur(h)); h.viva = 0; tc.vivas.delete(b.id); if(tc.aba==='teclado') tcLivre(); }
function tcCresce(){ // enquanto a nota soa, a barra cresce
  if(tc.raf) return;
  const f = ()=>{ if(!tc.vivas.size || tc.aba!=='teclado'){ tc.raf = 0; return; } tcLivreFaixa(); if(tc.ult && tc.ult.viva && !tpNaTela()) tcEl('[data-tc-leitura] p').textContent = t('segurando {} s', tcNum(tcDur(tc.ult).toFixed(1))); tc.raf = requestAnimationFrame(f); };
  tc.raf = requestAnimationFrame(f);
}
function tcLivreFaixa(){
  const hs = tc.hist; if(!hs.length){ $('#tcFx').innerHTML = `<div class="vaz">${t('Toque um botão: a barra cresce enquanto você segura.')}</div>`; return; }
  const fim = tcFim(), pag = tcEstreito() ? 7 : 14, R = tc.toca; let a = 0, b = Math.max(4, fim+.2);
  if(fim>pag){ if(R){ a = Math.floor(R.pos/pag)*pag; b = a+pag; } else { b = fim+.4; a = b-pag; } } // ouvindo, a faixa vira a página
  tcFaixaPinta(hs.map(h=>({t:h.t, d:tcDur(h), m:h.m, dir:h.dir, viva:h.viva})), a, b, {seg:true, vivo:true, mini:tcEstreito(), ag:R ? R.pos : null});
}
function tcLivre(){
  if(tpNaTela()){ tpPinta(); return; }
  if(!tc.hist) tcExemplo();
  const {W, H, ult:u} = tc, ex = tc.hist.length && tc.hist[0].ex, m = u ? u.m : 69, juntas = [...tc.vivas.values()].map(h=>h.m).sort((a,b)=>a-b);
  tcQuem(u ? `${noteName(m)}, ${dirLabel(u.dir).toLowerCase()}` : t('Toque e o céu desenha'), ex ? t('Exemplo: o começo de La Cumparsita') : '');
  // o céu: as últimas notas, da esquerda para a direita, ligadas como uma constelação
  const n = Math.max(5, Math.floor((W-40)/(tcEstreito() ? 46 : 62))), hs = tc.hist.slice(-n);
  if(!hs.length) tcDesenha(''); else {
    const lo = Math.min(...hs.map(h=>h.m), 55)-1, hi = Math.max(...hs.map(h=>h.m), 79)+1, topo = tcTopo(), passo = Math.min(120, (W-80)/(Math.max(2, hs.length)-1));
    const P = hs.map((h,i)=>[W-40-(hs.length-1-i)*passo, H*(.86-(h.m-lo)/(hi-lo)*(.86-topo))]);
    tcDesenha(`<path class="liga" d="M${P.map(p=>tcF(p[0])+' '+tcF(p[1])).join('L')}"/>` + hs.map((h,i)=>{
      const r = h===u ? 1.7 : 1, [x, y] = P[i], sobe = (!i || P[i-1][1]>y) && y-32*r>H*(topo+.04);
      return `<circle class="halo ${h.dir}" cx="${tcF(x)}" cy="${tcF(y)}" r="${tcF((8+Math.min(14, h.d*9))*r)}"/><circle class="est" cx="${tcF(x)}" cy="${tcF(y)}" r="${4.5*r}"/><text class="rot p" x="${tcF(x)}" y="${tcF(sobe ? y-18*r : y+30)}">${tcNome(h.m)}</text>`; }).join(''));
  }
  // o meio: a nota, quanto durou e onde mais ela mora
  const cs = tcCasasDe(m), ns = juntas.length>1 ? juntas : [m], mora = t(plural(cs.length, 'mora em {} botão', 'mora em {} botões'), cs.length);
  tcLe(juntas.length>1 ? juntas.slice(0, 4).map(tcNome).join(' ') : tcComOitava(m), u && u.viva ? t('segurando {} s', tcNum(tcDur(u).toFixed(1))) : (u ? t('durou {} s', tcNum(u.d.toFixed(1)))+', ' : '')+mora, tcPauta(ns.map(midi=>({midi}))), juntas.length>1);
  const outras = tc.casas = cs.filter(c=>!(u && c.b.id===u.b.id && c.d===u.dir)), rot = c=>t(c.mao==='left' ? (c.d==='open' ? 'Esquerda abrindo' : 'Esquerda fechando') : c.d==='open' ? 'Direita abrindo' : 'Direita fechando');
  $('#tcCasas').innerHTML = outras.length ? outras.map((c,i)=>`<button type="button" class="${c.d}" data-c="${i}">${rot(c)}</button>`).join('') : `<span>${t('Esta nota só existe neste botão.')}</span>`;
  $('#tcGuarda').disabled = ex || !tc.hist.length; $('#tcLimpa').disabled = !tc.hist.length;
  tcBotao(tc.toca ? 'x' : 'play', t(tc.toca ? 'Parar' : 'Ouvir de novo'), tc.toca ? 'rodando' : '').disabled = !tc.hist.length;
  tcLivreFaixa();
}
function tcVer(mao){ const v = $('#tkInstrumento').dataset.ver; if(!palcoLargo() && v!=='duas' && v!==mao) $(`#tkVer [data-ver="${mao}"]`).click(); } // no celular, a mão que toca aparece
$('#tcCasas').onclick = e=>{ const b = e.target.closest('[data-c]'); if(!b) return; const c = tc.casas[b.dataset.c];
  setDir(c.d); tcVer(c.mao); tkL.clearMarks(); tkR.clearMarks(); (c.mao==='left' ? tkL : tkR).mark(c.b.id, 'guia', 2600); ac(); tcSoa(c.b[c.d], .7, c.mao); };
// Ouvir de novo: muda o tempo, e a altura das notas fica igual
function tcParaRep(){ const R = tc.toca; if(!R) return; tc.toca = null; cancelAnimationFrame(R.raf); tcCala(); tkL.clearMarks(); tkR.clearMarks(); if(tc.aba==='teclado') tcLivre(); }
function tcRepete(){
  if(tc.toca){ tcParaRep(); return; }
  if(!tc.hist || !tc.hist.length) return;
  const R = tc.toca = {pos:0, raf:0}, hs = [...tc.hist].sort((a,b)=>a.t-b.t), fim = tcFim(); let i = 0, antes = performance.now()+60; ac(); tcLivre();
  const f = ()=>{
    if(tc.toca!==R) return; const agora = performance.now(), v = tcVel(), dt = Math.max(0, Math.min(.25, (agora-antes)/1000)); if(agora>antes) antes = agora; R.pos += dt*v;
    while(hs[i] && hs[i].t<=R.pos){ const h = hs[i++]; if(h.dir!==state.dir) setDir(h.dir); tcVer(h.mao); tcSoa(h.m, h.d/v, h.mao); (h.mao==='left' ? tkL : tkR).mark(h.b.id, 'down', h.d*900/v); R.h = h; tpPisca(h.b.id, h.d*900/v); if(!h.ex) tc.ult = h; if(tpNaTela()) tpPinta(); }
    bel.level = tcLimita(bel.level + (state.dir==='open' ? .06 : -.06)*dt, 0, 1); tcLivreFaixa();
    if(R.pos>=fim+.15){ tcParaRep(); return; } R.raf = requestAnimationFrame(f);
  };
  R.raf = requestAnimationFrame(f);
}
$('#tcLimpa').onclick = ()=>{ tcParaRep(); tc.hist = []; tc.ult = null; tcLivre(); };
// Guardar: a gravação vira uma música em texto (js/melodias.js), com a direção do fole de cada nota. Cada mão é uma linha;
// notas que começam juntas viram um acorde, e o tempo é arredondado para 1/16 de segundo (fusa a 120 batidas)
function tcTexto(titulo){
  const G = .0625, FIG = [[32,'1'],[16,'2'],[8,'4'],[4,'8'],[2,'16'],[1,'32']], linhas = [];
  const escreve = (nota, n)=>{ const r = []; for(const [v, f] of FIG) while(n>=v){ r.push(nota+':'+f); n -= v; } return r; };
  for(const mao of ['right','left']){
    const gs = []; let onde = 0, s = [];
    for(const h of tc.hist.filter(x=>x.mao===mao).sort((a,b)=>a.t-b.t)){
      const q = Math.round(h.t/G), d = Math.max(1, Math.round(h.d/G)), g = gs[gs.length-1];
      if(g && q-g.q<=1 && g.dir===h.dir && !g.ms.includes(h.m) && h.t-g.t0<.08){ g.ms.push(h.m); g.d = Math.max(g.d, d); } else gs.push({q:g ? Math.max(q, g.q+1) : q, d, ms:[h.m], dir:h.dir, t0:h.t});
    }
    gs.forEach((g,i)=>{ const d = gs[i+1] ? Math.min(g.d, gs[i+1].q-g.q) : g.d; if(g.q>onde) s.push(...escreve('p', g.q-onde));
      const notas = escreve(g.ms.map(noteToken).join('+'), d).map(x=>x+(g.dir==='open' ? '/a' : '/f')); s.push(...notas.map((x,k)=>k<notas.length-1 ? x+'~' : x)); onde = g.q+d; });
    if(s.length) linhas.push((mao==='right' ? 'direita: ' : 'esquerda: ')+s.join(' '));
  }
  return `título: ${titulo}\nmão: ${linhas[0].startsWith('direita') ? 'direita' : 'esquerda'}\nbpm: 120\n${linhas.join('\n')}`;
}
$('#tcGuarda').onclick = ()=>{
  if(!tc.hist.length || tc.hist[0].ex) return; tcParaRep(); [...tc.vivas.values()].forEach(h=>tcSolta(h.b));
  const base = t('Minha gravação {}', ''), lista = customMelodies(), n = 1 + Math.max(0, ...lista.map(m=>{ const x = parseMelody(m.text).title; return x.startsWith(base) ? +x.slice(base.length) || 0 : 0; })), nome = base+n;
  lista.push({id:'u'+Date.now(), text:tcTexto(nome)}); store.set('melodies', lista); renderMelList(); tcQuem(nome, t('Guardada. Ela já é uma paisagem em Melodias.')); tcCadentes();
};
// Puxar o céu para fora abre o fole, empurrar para dentro fecha
{ const c = $('#tcCeu'); let x0 = null, xa = 0, ab0 = 0, lado = 1;
  c.addEventListener('pointerdown', e=>{ if(tc.aba!=='teclado' || e.target.closest('button,select')) return; const r = c.getBoundingClientRect(); x0 = e.clientX; xa = 0; ab0 = bel.level; lado = e.clientX<r.left+r.width/2 ? -1 : 1; try{ c.setPointerCapture(e.pointerId); }catch(x){} });
  c.addEventListener('pointermove', e=>{ if(x0==null) return; const dx = (e.clientX-x0)*lado; if(Math.abs(dx-xa)<=3) return; const d = dx>xa ? 'open' : 'close'; xa = dx; if(d!==state.dir) setDir(d); bel.level = tcLimita(ab0+dx/(innerWidth*.25), 0, 1); atualizarAvisoFole(); });
  ['pointerup','pointercancel'].forEach(ev=>c.addEventListener(ev, ()=>{ x0 = null; })); }

/* ---------- Melodias: a música é uma coxilha ---------- */
// O relevo segue a mão direita (ou a única mão). ppb = pontos por tempo; em(x) = altura do chão no ponto x
function tcRelevo(m, alt, ppb, y0, y1){
  const de = g=>g.idxs.map(i=>m.notes[i]).filter(n=>n.btn && (m.hand!=='both' || n.hand==='right')).sort((a,b)=>b.midi-a.midi)[0];
  let cs = m.groups.filter(g=>g.dir).map(g=>({t:g.t, n:de(g)})).filter(c=>c.n); if(!cs.length) cs = [{t:0, n:{midi:60, beats:1}}];
  const ms = cs.map(c=>c.n.midi), lo = Math.min(...ms), hi = Math.max(...ms), tot = m.totalBeats || 1;
  const pl = cs.map((c,i)=>{ const fim = i+1<cs.length ? cs[i+1].t : tot, w = (fim-c.t)*ppb, q = Math.min(20, w*.32); return {t:c.t, a:c.t*ppb+(i ? q : 0), b:fim*ppb-q, y:alt*(y0-(c.n.midi-lo)/Math.max(1, hi-lo)*(y0-y1)), n:c.n}; });
  let k = 0;
  const em = x=>{ if(k && pl[k].a>x) k = 0; while(k<pl.length-1 && pl[k+1].a<=x) k++; const p = pl[k], n = pl[k+1]; if(!n || x<=p.b) return p.y; const u = tcLimita((x-p.b)/(n.a-p.b), 0, 1); return p.y+(n.y-p.y)*u*u*(3-2*u); };
  return {em, pl, fim:tot*ppb, ppb};
}
function tcVista(m){ // a miniatura da estante
  const r = tcRelevo(m, 190, 300/(m.totalBeats||1), .93, .5); let d = 'M0 190'; for(let x=0; x<=300; x+=2) d += `L${x} ${tcF(r.em(x))}`;
  return `<svg viewBox="0 0 300 190" preserveAspectRatio="none"><path d="${d}V190Z"/></svg>`;
}
const tcMelX = ()=>tc.W*(tcEstreito() ? .24 : .3); // onde fica a luz
function tcMelCeu(){ // só o pedaço à vista (e um pouco dos lados): uma música longa não pesa
  const m = mel.cur, {W, H} = tc, ppb = W/(tcEstreito() ? 3.1 : 9), r = tcRelevo(m, H, ppb, .88, tcEstreito() ? .67 : tcTopo()+.06), de = mel.pos*ppb-W*1.2, ate = mel.pos*ppb+W*2, x0 = Math.max(0, de), x1 = Math.min(r.fim, ate), volta = repVolta();
  tc.mel = {r, de:de/ppb, ate:ate/ppb, m}; let d = `M${tcF(de)} ${H+4}V${tcF(r.em(x0))}H${tcF(x0)}`, s = '';
  for(let x=x0; x<=x1; x+=4) d += `L${tcF(x)} ${tcF(r.em(x))}`; d += `H${tcF(ate)}V${H+4}Z`;
  const gs = m.groups.filter(g=>g.dir);
  for(let i=0; i<gs.length;){
    let j = i; while(j+1<gs.length && gs[j+1].dir===gs[i].dir) j++;
    const a = gs[i].t*ppb, b = j+1<gs.length ? gs[j+1].t*ppb : r.fim, dir = gs[i].dir, troca = i; i = j+1; if(b<x0 || a>x1) continue;
    let c = ''; for(let x=Math.max(a, x0); x<=Math.min(b, x1); x+=4) c += `${c ? 'L' : 'M'}${tcF(x)} ${tcF(r.em(x))}`; s += `<path class="crista ${dir}" d="${c}"/>`;
    if(troca && a>=x0){ const y = r.em(a), yt = tcEstreito() ? y-2 : Math.max(H*.34, y-70); s += `<path class="poste" d="M${tcF(a)} ${tcF(y)}V${tcF(yt)}"/><text class="rot p" x="${tcF(a)}" y="${tcF(yt-8)}">${t(dir==='open' ? 'abre' : 'fecha')}</text>`; }
  }
  s += r.pl.filter(p=>p.b>=x0 && p.a<=x1).map(p=>{ const x = p.a+8, y = p.y-3, g = m.groups[p.n.g]; return `<g${volta && (p.t<volta[0]-EPS || p.t>=volta[1]-EPS) ? ' class="fora"' : ''}><circle class="halo ${g ? g.dir : 'open'}" cx="${tcF(x)}" cy="${tcF(y)}" r="9"/><circle class="est" cx="${tcF(x)}" cy="${tcF(y)}" r="4"/><text class="rot${tcEstreito() ? ' p' : ''}" x="${tcF(Math.max(x, (p.a+p.b)/2))}" y="${tcF(p.y+24)}">${p.n.spell ? spellName(p.n) : tcNome(p.n.midi)}</text></g>`; }).join('');
  tcDesenha(`<g class="anda"><path class="chao" d="${d}"/>${s}</g><g class="luz"><circle r="30" opacity=".18"/><circle r="17" opacity=".35"/><circle r="9"/></g>`);
}
function tcMelAnda(){ // a cada quadro: a paisagem passa e a agulha da faixa acompanha
  if(tc.aba!=='melodias' || !mel.cur) return;
  const M = tc.mel, vis = tc.W/(tcEstreito() ? 3.1 : 9), tela = tc.W/vis;
  if(!M || M.m!==mel.cur || (mel.pos-tela*.4<M.de && M.de>0) || (mel.pos+tela*.8>M.ate && M.ate<mel.cur.totalBeats)) tcMelCeu();
  const r = tc.mel.r, x = mel.pos*r.ppb+8, anda = $('#tcTela .anda'), luz = $('#tcTela .luz'), ag = $('#tcFx .ag');
  if(anda) anda.style.transform = `translateX(${tcF(tcMelX()-x)}px)`; if(luz) luz.setAttribute('transform', `translate(${tcF(tcMelX())} ${tcF(r.em(x)-14)})`);
  if(ag) ag.style.left = mel.pos/(mel.cur.totalBeats||1)*100+'%';
}
// Quem fez cada música pronta: o texto do cartão dela na estante
const TC_AUTOR = {}; $$('.rep-galeria .rep-mus').forEach(b=>{ TC_AUTOR[b.dataset.mel] = b.querySelector('small').textContent; });
function tcMel(){ // redesenha tudo: música nova, trecho, tom, idioma
  if(tc.aba!=='melodias' || !mel.cur) return;
  const m = mel.cur, volta = repVolta(), c = rep.cache, n = c ? c.barras.length-1 : 0, de = rep.tr*REP_BARRAS+1;
  tcQuem(m.guide ? m.title.replace(/^[^:]+: /, '') : t(m.title), rec.ids ? recTxt() : volta ? t('Repetindo os compassos {} a {}', de, Math.min(n, de+REP_BARRAS-1)) : m.semis ? t(repTomTxt()) : TC_AUTOR[m.id] ? t(TC_AUTOR[m.id]) : '');
  $('#tcPag').hidden = m.id!=='suipacha';
  const ns = m.groups.filter(g=>g.dir).flatMap(g=>g.idxs.map(i=>m.notes[i]).filter(x=>x.btn).map(x=>({t:g.t, d:x.beats, m:x.midi, dir:g.dir})));
  if(ns.length) tcFaixaPinta(ns, 0, m.totalBeats, {mini:ns.length>24 || innerWidth<1000, barras:m.guide || n>80 ? [] : c.barras.slice(1, -1), ag:mel.pos, volta}); else $('#tcFx').innerHTML = '';
  tcMelCeu(); tcMelAnda(); tcMelLe(melGrupoEm(mel.pos)); tcMelBotoes();
}
function tcMelBotoes(){
  if(tc.aba!=='melodias' || !mel.cur) return;
  const modo = mel.running && $('#melMode').value, ouve = modo==='listen', eu = modo==='wait', guia = !!mel.cur.guide, c = rep.cache;
  $('#tcCeu').classList.toggle('passo', !ouve && modo!=='timed');
  tcBotao(ouve ? 'x' : 'play', t(ouve ? 'Parar' : 'Ouvir'), ouve ? 'rodando' : mel.running ? '' : 'vai');
  $('#tcEu').innerHTML = eu ? tcIc('x')+t('Parar') : tcIc('keys')+t('Eu toco'); $('#tcEu').classList.toggle('rodando', eu);
  $('#tcTrecho').disabled = guia || c.barras.length-1<=REP_BARRAS; $('#tcTrecho').setAttribute('aria-pressed', !guia && rep.tr>=0);
  $('#tcTom').disabled = guia || !c.conf || !c.conf.semis; $('#tcTom').setAttribute('aria-pressed', !guia && rep.tom);
}
// No meio, a nota de agora e as quatro seguintes na pauta
function tcMelLe(k){
  const m = mel.cur, g = m.groups[k]; if(!g || !g.dir) return;
  const prim = x=>x.idxs.map(i=>m.notes[i]).filter(n=>n.btn)[0], seg = []; for(let i=k; i<m.groups.length && seg.length<5; i++) if(m.groups[i].dir && prim(m.groups[i])) seg.push(prim(m.groups[i]));
  if(!seg.length) return; const n = seg[0]; tcLe(n.spell ? spellName(n) : tcComOitava(n.midi), dirLabel(g.dir).toLowerCase(), tcPauta(seg, true));
}
function tcMelPasso(k){ if(tc.aba!=='melodias' || k<0) return; tcMelLe(k); if(!mel.running || $('#melMode').value!=='listen') tcMelAnda(); }
function tcMelToca(modo){ // "Ouvir" e "Eu toco" continuam de onde a música está
  const era = mel.running && $('#melMode').value===modo; if(mel.running) stopMelody();
  tcFimFora(); if(era) melFeed(''); else melComecar(modo);
  if(era){ const k = melGrupoEm(mel.pos); if(k>=0) hintGroup(k); }
}
function tcMelVai(v){ // tocar na faixa
  const gs = mel.cur.groups, modo = mel.running && $('#melMode').value; if(modo==='timed') return;
  let k = -1; gs.forEach((g,i)=>{ if(g.dir && (k<0 || g.t<=v+EPS)) k = i; }); if(k<0) return; mel.pos = gs[k].t;
  if(modo==='listen'){ mel.feito = k-1; tcCala(); }
  else if(modo==='wait'){ mel.parcial = true; mel.g = k-1; advanceWait(); }
  else { mel.pending = new Set(); setMelDir(gs[k].dir); markCur(gs[k].idxs[0]); hintGroup(k); }
  tcMelAnda();
}
$('#tcFx').addEventListener('click', e=>{
  if(tc.aba!=='melodias') return; const r = $('#tcFx').getBoundingClientRect(), v = tcLimita((e.clientX-r.left)/r.width, 0, .999)*mel.cur.totalBeats, volta = repVolta();
  if(volta && (v<volta[0] || v>=volta[1])) repPoeTrecho(Math.floor(repCompassoDe(v)/REP_BARRAS)); else tcMelVai(v); });
$('#tcEu').onclick = ()=>tcMelToca('wait');
$('#tcTrecho').onclick = ()=>repPoeTrecho(rep.tr>=0 ? -1 : Math.floor(repCompassoDe(mel.pos)/REP_BARRAS));
$('#tcTom').onclick = ()=>{ rep.tom = !rep.tom; repRefaz(); };
function tcChegou(erros){ if(tc.aba!=='melodias' || rec.ids) return; const n = mel.cur.groups.filter(g=>g.dir).length;
  tcQuem(t('Você chegou!'), t('{} passos', n)+', '+(erros ? t(plural(erros, '{} engano', '{} enganos'), erros) : t('nenhum engano'))); tcCadentes(); }
// Fim da música em Melodias. Os erros ficaram em mel.ruins {momento: quantos}: o trecho com mais erros vira treino
function tcMelFim(score, modo){
  if(tc.aba!=='melodias' || recFim(score)) return; const c = rep.cache, n = c ? c.barras.length-1 : 0, conta = {}, acoes = [];
  if(!mel.cur.guide && rep.tr<0 && n>REP_BARRAS) for(const g in mel.ruins){ const k = Math.floor(repCompassoDe(mel.cur.groups[g].t)/REP_BARRAS); conta[k] = (conta[k] || 0)+mel.ruins[g]; }
  const pior = Object.keys(conta).map(Number).sort((a,b)=>conta[b]-conta[a] || a-b)[0];
  if(pior!=null) acoes.push([t('Treinar os compassos {} a {}', pior*REP_BARRAS+1, Math.min(n, (pior+1)*REP_BARRAS)), ()=>{ repPoeTrecho(pior); rep.pior = true; melComecar('wait'); }]);
  if(modo==='wait') acoes.push([t('Agora no tempo'), ()=>melComecar('timed')]);
  acoes.push([t('De novo'), ()=>melComecar(modo)]);
  tcFimMostra(t('Você chegou ao fim'), t(modo==='timed' ? '{}% das notas no tempo.' : '{}% de precisão.', score), acoes);
}
function tcMelLimpo(){ // o trecho difícil saiu sem erros: ele volta para a música
  stopMelody(); tcFimMostra(t('Trecho sem erros!'), t('Agora ele volta para dentro da música.'), [[t('Tocar a música inteira'), ()=>{ repPoeTrecho(-1); mel.pos = 0; melComecar('wait'); }], [t('De novo'), ()=>{ rep.pior = true; melComecar('wait'); }]]);
}

/* ---------- Acordes: cada forma é uma constelação ---------- */
function tcAc(){
  if(tc.aba!=='acordes') return;
  if(ch.training){ tcAcTreino(); return; }
  const {W, H} = tc, cel = innerWidth<1000, pc = +$('#chRoot').value, type = $('#chType').value, pequeno = cel;
  tcQuem(chordName(pc, type), cel ? '' : notasDoAcorde(pc, type).map(n=>n.nome).join(' ')+', '+dirLabel(ch.dir).toLowerCase());
  const vs = (cel ? [ch.hand] : ['left','right']).flatMap(m=>ch.vs[m].map((v,i)=>[m, v, i])), topo = H*(cel ? .46 : H<300 ? .33 : .28), alt = H*.93-topo, cw = (W-(cel ? 12 : 48))/Math.max(1, vs.length);
  tcDesenha(vs.length ? vs.map(([mao, v, i], k)=>{
    const bs = [...v.btns].sort((a,b)=>a.x-b.x), x = bs.map(b=>b.x), y = bs.map(b=>b.y*1.35), cx = (Math.min(...x)+Math.max(...x))/2, cy = (Math.min(...y)+Math.max(...y))/2, lx = Math.max(...x)-Math.min(...x), ly = Math.max(...y)-Math.min(...y);
    const e = Math.min((cw-(pequeno ? 50 : 84))/Math.max(1, lx), (alt-(pequeno ? 80 : 98))/Math.max(1, ly), 84), ox = (cel ? 6 : 24)+cw*(k+.5), oy = topo+(alt-26)/2+4, P = bs.map(b=>[ox+(b.x-cx)*e, oy+(b.y*1.35-cy)*e, b]);
    const nome = t(mao==='left' ? 'Esquerda' : 'Direita')+' '+(i+1);
    return `<g class="const${i===ch.sels[mao] ? ' on' : ''}" data-m="${mao}" data-i="${i}" tabindex="0" role="button" aria-pressed="${i===ch.sels[mao]}" aria-label="${nome}: ${bs.map(b=>nomeNoAcorde(pc, type, b[ch.dir])).join(' ')}"><rect class="caixa" x="${tcF(ox-cw/2+4)}" y="${tcF(topo)}" width="${tcF(cw-8)}" height="${tcF(alt)}" rx="20"/><path class="liga" d="M${P.map(p=>tcF(p[0])+' '+tcF(p[1])).join('L')}${P.length>2 ? 'Z' : ''}"/>`
      + P.map(([a, b, q])=>{ const dd = Math.hypot(a-ox, b-oy), [dx, dy] = ly<.9 || dd<6 ? [0, -1] : [(a-ox)/dd, (b-oy)/dd], k2 = pequeno ? 17 : 27, raiz = q[ch.dir]%12===pc; // a tônica é a estrela maior
        return `<circle class="halo ${ch.dir}" cx="${tcF(a)}" cy="${tcF(b)}" r="${(raiz ? 19 : 14)*(pequeno ? .7 : 1)}"/><circle class="est" cx="${tcF(a)}" cy="${tcF(b)}" r="${(raiz ? 9 : 6)*(pequeno ? .75 : 1)}"/><text class="rot${pequeno ? ' p' : ''}" x="${tcF(a+dx*k2)}" y="${tcF(b+dy*k2+6)}">${nomeNoAcorde(pc, type, q[ch.dir])}</text>`; }).join('')
      + `<text class="rot p" x="${tcF(ox)}" y="${tcF(topo+alt-10)}">${W<700 ? i+1 : nome}</text></g>`; }).join('')
    : `<text class="rot" x="${W/2}" y="${tcF(H*.6)}">${t('Nenhuma posição confortável assim. Vire o fole.')}</text>`);
  const m = ch.voicings.length ? ch.hand : ch.hand==='left' ? 'right' : 'left', v = ch.vs[m][ch.sels[m]];
  const grafia = midi=>{ const nm = nomeNoAcorde(pc, type, midi), acc = /♯/.test(nm) ? 1 : /♭/.test(nm) ? -1 : 0, letter = NAT_PC.indexOf(((midi-acc)%12+12)%12); return letter<0 ? {midi} : {midi, spell:{letter, acc}}; };
  tcLe(chordName(pc, type), maoNome(m), v ? tcPauta(v.btns.map(b=>grafia(b[ch.dir]))) : '');
  const gs = chGraus(), s = ch.seq;
  $('#tcFx').innerHTML = `<div class="seq">${gs.map(([p, ty, g], i)=>`<button type="button" data-sq="${i}" class="${(s ? s.i===i : p===pc && ty===type && i<3) ? 'on' : ''}">${chordName(p, ty)}<small>${t(g)}</small></button>`).join('')}</div>`;
  tcBotao(s ? 'x' : 'play', t(s ? 'Parar' : 'Ouvir a sequência'), s ? 'rodando' : '');
}
$('#tcTela').addEventListener('click', e=>{ const g = e.target.closest('.const'); if(g) chEscolhe(g.dataset.m, +g.dataset.i); });
$('#tcTela').addEventListener('keydown', e=>{ const g = e.target.closest('.const'); if(!g || (e.key!=='Enter' && e.key!==' ')) return; e.preventDefault(); e.stopPropagation(); const {m, i} = g.dataset; chEscolhe(m, +i); const n = $(`#tcTela .const[data-m="${m}"][data-i="${i}"]`); if(n) n.focus(); });
$('#tcFx').addEventListener('click', e=>{ const b = e.target.closest('[data-sq]'); if(!b || ch.training) return; const [p, ty] = chGraus()[b.dataset.sq]; if(ch.seq) chSeqPara(); chPoe(p, ty); });
function tcAcTreino(){
  const {W, H} = tc, [pc, type] = ch.lista[ch.round], ns = notasDoAcorde(pc, type), P = ns.map((n,i)=>[W/2+(i-(ns.length-1)/2)*Math.min(170, W/ns.length*.8), H*(i%2 ? .56 : .72)]);
  tcQuem(t('Monte {}', chordName(pc, type)), t('Ache as notas em qualquer mão'));
  tcDesenha(`<path class="liga" d="M${P.map(q=>tcF(q[0])+' '+tcF(q[1])).join('L')}"/>` + ns.map((n,i)=>{ const a = ch.achou.has(n.pc), [x, y] = P[i].map(tcF);
    return `${a ? `<circle class="halo ${ch.dir}" cx="${x}" cy="${y}" r="28"/>` : ''}<circle class="${a ? 'achou' : 'falta'}" cx="${x}" cy="${y}" r="${a ? 13 : 15}"/><text class="rot" x="${x}" y="${tcF(P[i][1]+42)}">${a ? n.nome : '?'}</text>`; }).join(''));
  tcLe(chordName(pc, type), t('{} de {}', ch.achou.size, ns.length), '');
  $('#tcFx').innerHTML = `<div class="seq">${ch.lista.map(([p, ty], i)=>`<button type="button" disabled class="${i===ch.round ? 'on' : ''}">${i<=ch.round ? chordName(p, ty) : '?'}<small>${t(i<ch.round ? 'pronto' : i===ch.round ? 'agora' : 'depois')}</small></button>`).join('')}</div>`;
  tcBotao('x', t('Sair do treino'), 'rodando');
}

/* ---------- Afinador: o horizonte é a nota certa ---------- */
function tcAfina(m, cents){
  const u = tc.lidas[tc.lidas.length-1]; if(u && u.m===m) u.c = cents; else { tc.lidas.push({m, c:cents}); if(tc.lidas.length>12) tc.lidas.shift(); }
  if(tc.aba==='microfone') tcAfinador();
}
function tcAfinador(){
  const {W, H} = tc, cel = tcEstreito(), u = tc.lidas[tc.lidas.length-1], hz = H*.68, r = Math.min(H*.13, W*.09), y = c=>hz-tcLimita(c, -40, 40)*H*.3/40, certo = c=>Math.abs(c)<=10;
  const lado = (y0, txt)=>`<text class="rot p fim" x="${W-24}" y="${tcF(y0)}">${t(txt)}</text>`;
  if(!u) tcQuem(t('Toque uma nota'), t('O sol mostra se ela está alta ou baixa'));
  else tcQuem(t(certo(u.c) ? 'Afinada' : Math.abs(u.c)<=20 ? (u.c>0 ? 'Um pouco alta' : 'Um pouco baixa') : u.c>0 ? 'Alta' : 'Baixa'), '');
  const antes = tc.lidas.slice(cel ? -4 : -9, -1), px = i=>W/2-(antes.length-i)*(W/2-(cel ? 20 : 60))/(antes.length+.4)-(cel ? 22 : 40);
  if(!$('#tcTela .sol')) tcDesenha(`<g class="lidas"></g><g class="sol"><circle r="${tcF(r*1.5)}" class="aura"/><circle r="${tcF(r)}" class="disco"/><text y="1" font-size="${tcF(r*.72)}"></text></g>${lado(hz-10, 'nota certa')}${cel ? '' : lado(hz-H*.2, 'alta')+lado(hz+H*.2, 'baixa')}`);
  $('#tcTela .lidas').innerHTML = antes.map((l,i)=>`<g opacity="${tcF(.4+.55*i/antes.length)}"><circle class="${certo(l.c) ? 'certa' : ''}" cx="${tcF(px(i))}" cy="${tcF(y(l.c))}" r="${tcF(r*.26)}"/><text class="rot p" x="${tcF(px(i))}" y="${tcF(l.c>=0 ? y(l.c)-r*.26-9 : y(l.c)+r*.26+20)}">${noteName(l.m)}</text></g>`).join('');
  const sol = $('#tcTela .sol'); sol.style.transform = `translate(${tcF(W/2)}px,${tcF(y(u ? u.c : 0))}px)`; sol.classList.toggle('certa', !!u && certo(u.c)); sol.querySelector('text').textContent = u ? noteName(u.m) : '';
  tcEl('.tc-pauta').innerHTML = tcPauta([{midi:u ? u.m : 69}]);
}
