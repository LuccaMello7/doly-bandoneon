/* ================== Início de quem chega: o bandoneon sai da caixa e entra na sua tela ================== */
// Uma página só, contada pela rolagem: a abertura, o filme (o instrumento abre, um botão mostra as duas notas, os 71 voam para a
// tela e a luz ensina), as gravações das telas de verdade, o nome e as três entradas. A paisagem e o gaúcho são os de js/inicio.js.
// Quem já praticou não vê nada disto. Visual em css/entrada.css; regras em DESIGN.md, "Início". O que é usado de fora:
//   entrada.anda()      põe tudo no lugar da rolagem (chamada por iniAgenda, a cada quadro em que a página andou)
//   entrada.teclado(m)  os botões do filme, para o teclado do computador (js/controles.js), quando estão prontos na tela
const entrada = (() => {
  const mix = iniMix, ent = (v, a=0, b=1) => iniEntre((v-a)/(b-a)), suave = k => k*k*(3-2*k), solto = k => 1 - Math.pow(1-k, 4);
  const cel = () => innerWidth<900, COR = {open:'var(--open)', close:'var(--close)'}, mundo = $('#iniMundo').style;
  const ativa = () => currentView==='inicio' && !iniVolta();
  const poe = (el, txt) => { if(el.textContent!==txt) el.textContent = txt; };

  /* ---------- A abertura: as notas saem do fole como botões de madrepérola ---------- */
  const solta = $('#entSolta'); let lado = 0;
  function soltaNota(midi, dir){
    const w = solta.clientWidth, h = solta.clientHeight; if(movReduzido() || !w || !solta.animate) return;
    const b = document.createElement('b'), s = lado++%2 ? 1 : -1, ax = s*w*(.2 + Math.random()*.1), ay = -h*(.42 + Math.random()*.18);
    b.textContent = noteName(midi); b.style.cssText = `--cor:${COR[dir]};left:${w*(.5 + s*.16)}px;top:${h*.66}px`; solta.append(b);
    b.animate([{transform:'translate(0,0) scale(.2)', opacity:0}, {transform:`translate(${ax*.55}px,${ay*.2}px) scale(1)`, opacity:1, offset:.22},
      {transform:`translate(${ax*1.12}px,${ay*.62}px) scale(1)`, opacity:1, offset:.68}, {transform:`translate(${ax}px,${ay}px) scale(.86)`, opacity:0}],
      {duration:2700, easing:'cubic-bezier(.3,.6,.4,1)'}).onfinish = () => b.remove();
  }
  const abre = $('#entAbre'), naAbertura = () => ativa() && !document.hidden && abre.getBoundingClientRect().bottom>innerHeight*.3;
  // sem som, ele toca devagar enquanto a abertura está à vista
  let mudoN = 0;
  setInterval(()=>{
    if(tocando || movReduzido() || !naAbertura() || !$('#iniGau').classList.contains('vivo')) return;
    const N = iniCump().filter(n=>!n.rest), n = N[mudoN++%N.length], dir = mudoN%8<5 ? 'open' : 'close'; iniG.sopra(dir, 1); soltaNota(n.midi, dir);
  }, 1150);
  let tocando = 0;
  function paraOuvir(){ tocando = 0; $('#entOuvir').textContent = 'Ouvir o bandoneon'; $('#entGratis').hidden = false; $('#entTrecho').hidden = true; }
  $('#entOuvir').onclick = async ()=>{
    if(tocando){ paraOuvir(); iniCalmo(200); return; }
    const eu = tocando = Date.now(), bt = $('#entOuvir'); bt.textContent = SF ? 'Parar' : 'Afinando…'; ac(); gauchoCala(); await carregarSons();
    if(eu!==tocando) return; bt.textContent = 'Parar'; $('#entGratis').hidden = true; $('#entTrecho').hidden = false; contarUso('ouviu-inicio');
    for(const n of iniCump()){ const seg = n.beats*60/66; if(!n.rest){ playNote(n.midi, seg*.92, 'right'); iniG.sopra(n.dir, seg); soltaNota(n.midi, n.dir); } await iniEspera(seg*1000); if(eu!==tocando) return; }
    paraOuvir(); iniG.jeito('festa'); iniCalmo(1500);
  };
  let tBalao = 0; const calaBalao = () => { clearTimeout(tBalao); tBalao = setTimeout(()=>{ if(ativa()) iniDiz(''); }, 3200); };

  /* ---------- O filme ---------- */
  const fita = $('#entFita'), palco = $('#entPalco'), instr = $('#entInstr'), tela = $('#entTela'), cai = $('#entCai'), sentido = $('#entSentido');
  const falas = $$('#entPalco .ent-fala'), luzes = $$('#entLuzes li'), rots = $$('#entPalco .ent-rot'), fole = criarBandoneon(instr);
  let bts = [], meu = null, notas = [], barras = [], total = 0, g = {}, mapa = null;
  // os botões e as notas da Ode, do mapa da pessoa (Livre → Mapa de botões)
  function monta(){
    if(mapa===state.layout.right && bts.length) return;
    mapa = state.layout.right; $('#entBotoes').innerHTML = '';
    const gigante = mapa.find(x=>x.open===60 && x.close!==60) || mapa.find(x=>x.open!==x.close) || mapa[0];
    bts = ['right','left'].flatMap(mao=>state.layout[mao].map(b=>{
      const el = document.createElement('button'), base = b===gigante ? 220 : 52; el.type = 'button'; el.tabIndex = -1; el.className = 'ent-bt' + (b===gigante ? ' gigante' : ''); el.setAttribute('translate', 'no');
      el.style.cssText = `width:${base}px;height:${base}px;font-size:${base*.3}px`; $('#entBotoes').append(el); return {id:b.id, mao, x:b.x, y:b.y, open:b.open, close:b.close, el, base}; }));
    meu = bts.find(b=>b.id===gigante.id && b.mao==='right');
    // saem em fila, uma fita de cada caixa
    for(const mao of ['right','left']){ const L = bts.filter(b=>b.mao===mao).sort((a, b)=>b.y-a.y || a.x-b.x); L.forEach((b, i)=>{ b.atraso = i/L.length; }); }
    total = 0; notas = iniOde().slice(0, 12).map(n=>{ const r = {midi:n.midi, dir:n.dir, beats:n.beats, t:total, b:bts.find(b=>b.id===n.id && b.mao==='right')}; total += n.beats; return r; });
    dirNomes = ''; aceso = '';
    escreve();
  }
  function escreve(){
    cai.innerHTML = notas.map(n=>`<i style="--cor:${COR[n.dir]}">${noteName(n.midi).replace(/\d/, '')}</i>`).join(''); barras = [...cai.children]; dirNomes = '';
  }
  // onde fica cada coisa, para o tamanho desta tela
  function mede(){
    const W = palco.clientWidth, H = palco.clientHeight, c = cel(); if(!W || !ativa()) return;
    monta(); let q;
    if(c){ const y = Math.max(72 + H*.25, 72 + falas[3].offsetHeight + 18); q = {x:14, y, w:W-28, h:H-y-22}; }
    else { const x = W*.385, w = W - x - Math.max(28, W*.04), h = Math.min(H*.74, w*.64); q = {x, w, h, y:(H-h)/2 + 24}; }
    Object.assign(tela.style, {left:q.x+'px', top:q.y+'px', width:q.w+'px', height:q.h+'px'});
    const L = state.layout, mx = m => Math.max(...L[m].map(b=>b.x)), my = m => Math.max(...L[m].map(b=>b.y)), kbs = {}, topo = c ? 36 : 56, esp = c ? 1.06 : 1.08; let faixa, mini = null;
    if(c){ // uma mão embaixo da outra
      const alt = (q.h-topo)*.2, cada = (q.h-topo-alt-20)/2;
      ['right','left'].forEach((m, i)=>{ const s = Math.min((q.w-20)/(mx(m)+.9), cada/((my(m)+.9)*esp)), d = s*.93; kbs[m] = {s, d, x:q.x + (q.w-(mx(m)*s+d))/2, y:q.y + topo + alt + i*(cada+4) + (cada-(my(m)*s*esp+d))/2}; });
      faixa = {x:0, y:topo, w:q.w, h:alt+8};
    }else{ // lado a lado, com o instrumento pequeno em cima da mão esquerda e as notas caindo na direita
      const kw = (q.w-66)/2, s = Math.min(kw/(mx('right')+.92), (q.h*.56)/((my('right')+.92)*esp)), d = s*.93;
      ['left','right'].forEach((m, i)=>{ kbs[m] = {s, d, x:q.x + 22 + i*(kw+22) + (kw-(mx(m)*s+d))/2, y:q.y + q.h - 24 - (my(m)*s*esp+d)}; });
      faixa = {x:q.w/2, y:topo, w:q.w/2, h:q.h - 24 - (my('right')*s*esp+d) - topo - 10};
      const w = Math.min(q.w*.38, faixa.h*1.55); mini = {w, x:q.x + q.w*.25 - w/2, y:q.y + topo - 4};
    }
    for(const b of bts){ const k = kbs[b.mao]; b.dx = k.x + b.x*k.s; b.dy = k.y + b.y*k.s*esp; b.d = k.d; }
    Object.assign(cai.style, {left:faixa.x+'px', top:faixa.y+'px', width:faixa.w+'px', height:faixa.h+'px'});
    const passo = faixa.h/3.1; notas.forEach((n, i)=>{ const l = Math.max(n.b.d*.8, 24); barras[i].style.width = l+'px'; barras[i].style.height = n.beats*passo - 5 + 'px'; n.x = n.b.dx + n.b.d/2 - l/2 - q.x - faixa.x; });
    // o instrumento, grande
    const a = c ? {x:0, y:H*.3, w:W, h:H*.6} : {x:W*.36, y:72, w:W*.62, h:H-72}, w = Math.min(a.w*(c ? .98 : .9), (a.h*(c ? .8 : .72))*516/306);
    const gr = {w, x:a.x + (a.w-w)/2, y:a.y + (a.h - w*306/516)/2 + (c ? 0 : 10)}; instr.style.width = w+'px';
    g = {W, H, c, q, faixa, mini, passo, gr, gd: c ? W*.36 : Math.min(H*.3, W*.17)};
    const lug = (el, x, y) => { el.style.transform = `translate(${x - el.offsetWidth/2}px,${y}px)`; }, [rf, rd, re] = rots, base = gr.y + w*306/516*.84 + (c ? 32 : 50);
    lug(rf, gr.x + w/2, gr.y - (c ? 86 : 104) + w*.02);
    lug(rd, Math.max(rd.offsetWidth/2 + 16, gr.x + w*.11), base); lug(re, Math.min(W - re.offsetWidth/2 - 16, gr.x + w*.89), base);
    anda(true);
  }
  let dirNomes = '', ode = -1, falaAtual = -1, aceso = '';
  function nomes(dir){ if(dir===dirNomes) return; dirNomes = dir; bts.forEach(b=>{ b.el.textContent = noteName(b[dir]); }); }
  // os atos: 0 o instrumento | 1 duas notas | 2 os botões voam | 3 a luz ensina. p: 0 a 1, do começo ao fim da fita
  const ATO = [0, .2, .45, .66, 1];
  function desenha(p){
    const a = ent(p, ATO[0], ATO[1]), b = ent(p, ATO[1], ATO[2]), c = ent(p, ATO[2], ATO[3]), d = ent(p, ATO[3], ATO[4]), musica = d>0 || ode>=0;
    const ato = p<ATO[1] ? 0 : p<ATO[2]+.012 ? 1 : p<ATO[3]+.012 ? 2 : 3;
    if(ato!==falaAtual){ falaAtual = ato; falas.forEach((f, i)=>{ f.classList.toggle('on', i===ato); f.classList.toggle('foi', i<ato); }); }
    rots.forEach(r=>r.classList.toggle('on', a>.42 && b<.04));
    // quanto o fole abre, e para que lado vai
    let ab, dir = 'open', agora = -1, idx = -1;
    if(musica){
      agora = ode>=0 ? ode : d*1.06*total - 1.2; idx = notas.findIndex(n=>agora>=n.t && agora<n.t+n.beats);
      dir = notas[Math.max(0, idx<0 ? (agora<0 ? 0 : notas.length-1) : idx)].dir; const k = Math.max(0, agora); ab = k<9 ? .25 + k*.075 : .93 - (k-9)*.19;
    }else if(b<=0) ab = mix(.04, .7, suave(ent(a, .05, .9)));
    else if(c<=0){ dir = b<.52 ? 'open' : 'close'; ab = b<.52 ? mix(.7, 1, suave(ent(b, 0, .45))) : mix(1, .12, suave(ent(b, .56, .95))); }
    else { ab = mix(.12, .25, c); dir = c<.1 ? 'close' : 'open'; }
    fole.abrir(ab, 0); instr.style.setProperty('--cor', COR[dir]); nomes(dir);
    // o instrumento: grande e, depois, pequeno dentro da tela
    const k = suave(ent(c, .38, 1)), q = g.gr; let ix = q.x, iy = q.y, ie = 1, io = mix(1, .55, ent(b, .06, .3)*(1 - ent(c, 0, .3)));
    if(a<1 && b<=0){ ie = mix(.8, 1, solto(ent(a, 0, .6))); ix += q.w*(1-ie)/2; iy += q.w*.59*(1-ie)/2; }
    if(k>0){
      if(g.mini){ ie = mix(1, g.mini.w/q.w, k); ix = mix(ix, g.mini.x, k); iy = mix(iy, g.mini.y, k); }
      else { ie = mix(1, .5, k); ix = mix(ix, g.W/2 - q.w*.25, k); iy = mix(iy, g.q.y, k); io *= 1 - ent(k, .1, .6); }
    }
    instr.style.transform = `translate(${ix.toFixed(1)}px,${iy.toFixed(1)}px) scale(${ie.toFixed(4)})`; instr.style.opacity = io.toFixed(3);
    const tk = suave(ent(c, .12, .6)); tela.style.opacity = tk; tela.style.transform = `translateY(${(1-tk)*60}px) scale(${mix(.94, 1, tk)})`;
    // os botões
    const cx = q.x + q.w/2, cy = q.y + q.w*.32, meioY = g.c ? q.y + q.w*.34 : g.H*.53;
    for(const m of bts){
      let x, y, s, o;
      if(m===meu){ // o botão gigante do segundo ato vira um dos 71
        const v = suave(ent(c, 0, .62)), gs = g.gd*mix(.1, 1, solto(ent(b, .04, .24)));
        x = mix(cx - gs/2, m.dx, v); y = mix(meioY - gs/2, m.dy, v) - Math.sin(v*Math.PI)*g.H*.08; s = mix(gs, m.d, v); o = ent(b, .04, .1); m.el.style.setProperty('--cor', c>.55 ? 'transparent' : COR[dir]);
      }else{ // uma fita passa por cima do instrumento, a outra por baixo
        const v = ent(c, .04 + m.atraso*.5, .46 + m.atraso*.5), w = suave(v), l = m.mao==='right' ? -1 : 1; o = ent(v, 0, .14);
        if(o){
          const sx = cx + l*q.w*.4, sy = cy + (m.y-2.5)*q.w*.035, px = mix(sx, m.dx, .45), py = g.H*(l<0 ? (g.c ? .3 : .02) : (g.c ? 1.02 : 1.12));
          s = mix(m.d*.3, m.d, solto(v)); x = (1-w)*(1-w)*sx + 2*w*(1-w)*px + w*w*m.dx; y = (1-w)*(1-w)*sy + 2*w*(1-w)*py + w*w*m.dy;
        }
      }
      m.el.style.opacity = o; if(o) m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(s/m.base).toFixed(4)})`;
    }
    // para que lado o fole vai, embaixo do botão gigante
    poe(sentido, dir==='open' ? `← ${t('abrindo')} →` : `→ ${t('fechando')} ←`); sentido.style.color = COR[dir];
    sentido.classList.toggle('on', b>.16 && c<=0); sentido.style.transform = `translate(${cx - sentido.offsetWidth/2}px,${meioY + g.gd/2 + 18}px)`;
    // as notas caem, e o botão certo acende cada vez menos
    const fase = agora<4 ? 0 : agora<8 ? 1 : 2; palco.classList.toggle('toca', c>=1); palco.classList.toggle('escuro', d>0 && fase===2); palco.style.setProperty('--luz', [1, .45, 0][fase]);
    luzes.forEach((l, i)=>l.classList.toggle('on', i===fase));
    notas.forEach((n, i)=>{ barras[i].style.transform = `translate(${n.x}px,${g.faixa.h - (n.t + n.beats - agora)*g.passo}px)`; barras[i].style.opacity = musica ? mix(1, .12, ent(agora, 6, 9)) : 0; });
    const chave = idx + '|' + musica;
    if(chave!==aceso){ aceso = chave; bts.forEach(m=>m.el.classList.remove('aceso')); if(idx>=0){ const el = notas[idx].b.el; el.style.setProperty('--cor', COR[notas[idx].dir]); el.classList.add('aceso'); } }
    poe($('#entFole'), musica ? t(dir==='open' ? 'Abrindo' : 'Fechando') : ''); $('#entFole').style.color = COR[dir];
  }

  // os botões tocam: com o mouse, enquanto seguram; com o dedo, no toque (rolar a página por cima deles não faz som)
  const seguros = new Map();
  function tocar(id, mao){
    const b = bts.find(x=>x.id===id && x.mao===mao); if(!b || seguros.has(b)) return; contarFunil('tocou'); gauchoCala(); paraOde();
    const chave = `ent-${mao}-${id}`; seguros.set(b, chave); b.el.classList.add('meu'); ac(); startVoice(chave, b[dirNomes || 'open'], mao);
  }
  function soltar(id, mao){ const b = bts.find(x=>x.id===id && x.mao===mao), chave = seguros.get(b); if(!chave) return; seguros.delete(b); b.el.classList.remove('meu'); stopVoice(chave); }
  const soltaTudo = () => [...seguros.keys()].forEach(b=>soltar(b.id, b.mao));
  const doAlvo = e => bts.find(b=>b.el===e.target);
  $('#entBotoes').addEventListener('pointerdown', e=>{ const b = doAlvo(e); if(!b || e.pointerType!=='mouse') return; b.el.setPointerCapture(e.pointerId); tocar(b.id, b.mao); });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) $('#entBotoes').addEventListener(ev, e=>{ const b = doAlvo(e); if(b && e.pointerType==='mouse') soltar(b.id, b.mao); });
  $('#entBotoes').addEventListener('click', e=>{ const b = doAlvo(e); if(!b || e.pointerType==='mouse' || seguros.has(b)) return; tocar(b.id, b.mao); setTimeout(()=>soltar(b.id, b.mao), 480); });
  window.addEventListener('blur', soltaTudo);
  const teclas = {}; for(const mao of ['right','left']) teclas[mao] = {hand:mao, tocar:id=>tocar(id, mao), soltar:id=>soltar(id, mao)};
  const teclado = mao => ativa() && palco.classList.contains('toca') && fita.getBoundingClientRect().bottom>innerHeight*.5 ? teclas[mao] : null;

  function paraOde(){ if(ode<0) return; ode = -1; $('#entOde').textContent = 'Ouvir a Ode à Alegria'; if(g.q) desenha(pos); }
  $('#entOde').onclick = async ()=>{
    const bt = $('#entOde'); if(ode>=0){ paraOde(); return; }
    ode = 0; bt.textContent = 'Afinando…'; ac(); gauchoCala(); await carregarSons(); if(ode<0) return;
    bt.textContent = 'Parar'; const t0 = performance.now(), y0 = scrollY; let ult = -1;
    const passo = () => {
      if(ode<0) return; if(!ativa() || Math.abs(scrollY-y0)>innerHeight*.5){ paraOde(); return; }
      ode = (performance.now()-t0)/560; const i = notas.findIndex(n=>ode>=n.t && ode<n.t+n.beats);
      if(i>=0 && i!==ult){ ult = i; playNote(notas[i].midi, notas[i].beats*.52, 'right'); }
      desenha(pos); if(ode>=total) paraOde(); else requestAnimationFrame(passo);
    };
    passo();
  };

  /* ---------- "Bandoneon" fecha como um fole, e "Doly" ocupa o lugar ---------- */
  const cenaNome = $('#entNome'), palavra = $('#entPalavra'), [ban, doneon, doly] = palavra.children, foto = $('#entFoto'), foto2 = $('#entFotoPalco'), texto = $('#entDoly');
  function nome(q){
    const k = suave(ent(q, .08, .36)), wb = ban.offsetWidth, wd = doneon.offsetWidth, W = innerWidth, H = innerHeight, c = cel();
    doneon.style.transform = `scaleX(${1-k})`; doneon.style.opacity = 1 - ent(k, .75, 1);
    const e = solto(ent(q, .2, .42)); doly.style.transform = `translateX(${wb + wd*(1-k) + (1-e)*W*.5}px)`; doly.style.opacity = ent(e, .02, .3);
    const larg = mix(wb+wd, wb+doly.offsetWidth, k), m = suave(ent(q, .46, .62)), px = mix((W-larg)/2, c ? 20 : Math.max(20, W*.04), m), py = mix(H*.5 - palavra.offsetHeight/2, c ? 84 : H*.13, m);
    palavra.style.transform = `translate(${px - W/2}px,${py - H/2}px) scale(${mix(1, c ? .42 : .36, m)})`;
    const f = solto(ent(q, .46, .72)); foto.style.opacity = ent(f, 0, .3); foto.style.transform = `translateY(${(1-f)*H*.5}px)`; foto.firstElementChild.style.transform = `scale(${mix(1.25, 1.02, ent(q, .46, 1))})`;
    const u = solto(ent(q, .56, .78)); texto.style.opacity = u; texto.style.transform = `translateY(${(1-u)*50}px)`; texto.style.visibility = u ? '' : 'hidden'; // escondido, o link não recebe o foco
    const v = solto(ent(q, .64, .88)); foto2.style.opacity = ent(v, 0, .4); foto2.style.transform = `translateX(${(1-v)*-30}vw)`;
  }

  /* ---------- A hora do dia, o cabeçalho e o lugar do gaúcho seguem a rolagem ---------- */
  const links = $$('#entNav a'), alvos = links.map(l=>$(l.getAttribute('href'))), fio = $('#entFio'), comeca = $('#entComecar'); let ativo = -2, pos = 0, quer = 0, rq = 0;
  const progresso = el => { const r = el.getBoundingClientRect(); return ent(-r.top/(r.height - innerHeight)); };
  function anda(ja){
    if(!ativa()) return; if(!g.q){ if(palco.clientWidth) mede(); return; }
    quer = progresso(fita);
    if(movReduzido()) pos = quer<ATO[1] ? .17 : quer<ATO[2] ? (quer<.33 ? .3 : .44) : quer<ATO[3] ? .655 : quer; // sem animação: um quadro parado por ato
    else pos = ja===true || Math.abs(quer-pos)<.0004 ? quer : pos + (quer-pos)*.16; // alcança a rolagem sem trancos
    const H = innerHeight, rf = fita.getBoundingClientRect(), rn = cenaNome.getBoundingClientRect(), rc = comeca.getBoundingClientRect();
    if(rf.top<H && rf.bottom>0 && ode<0) desenha(pos);
    if(rn.top<H && rn.bottom>0) nome(movReduzido() ? 1 : progresso(cenaNome));
    // o céu: tarde na abertura, noite nas gravações, e amanhece na escolha
    const h = rf.top>0 ? mix(.1, .3, 1 - rf.top/H) : rc.top<H ? mix(.93, 1, ent(1 - rc.top/H, 0, .8)) : rf.bottom>H ? mix(.3, .8, suave(ent(pos, .1, .62))) : rn.top<H ? mix(.8, .93, ent(1 - rn.top/H)) : .8;
    iniCeu(iniEntre(h)); mundo.setProperty('--serra', ent(scrollY/H*.9)*(1 - ent(1 - rc.top/H)));
    mundo.setProperty('--so', (h>.7 && h<.95 ? 0 : h<=.7 ? .92*(1 - ent(h, .24, .34)) : .92*ent(h, .95, 1)).toFixed(2));
    mundo.setProperty('--sx', cel() ? '50vw' : rc.top<H ? '22vw' : '73vw'); mundo.setProperty('--sy', (h<.8 ? (cel() ? (H<720 ? 72 : 62) : 40) + h*20 : mix(80, cel() ? 24 : 36, ent(h, .94, 1))) + 'vh');
    document.body.classList.toggle('ini-rolou', scrollY>40);
    const i = alvos.reduce((u, el, n)=>el.getBoundingClientRect().top<H*.45 ? n : u, -1);
    if(i!==ativo){ ativo = i; links.forEach((l, n)=>n===i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); fio.style.transform = i<0 ? 'scaleX(0)' : `translateX(${links[i].offsetLeft}px) scaleX(${links[i].offsetWidth/100})`; }
    const gau = $('#iniGau'), fim = rc.top<H*.9, casa = fim ? $('#entGauFim') : $('#entGau'); gau.hidden = false;
    if(gau.parentNode!==casa){ casa.prepend(gau); iniDiz(fim ? 'Te aprochega!' : ''); if(fim){ iniG.sauda(); calaBalao(); } else iniG.jeito('parado'); }
    if(pos!==quer && !movReduzido()){ cancelAnimationFrame(rq); rq = requestAnimationFrame(()=>anda()); }
  }
  // as partes da página, sem mexer no endereço: ali o # é das abas do app (js/init.js)
  document.addEventListener('click', e=>{
    const a = e.target.closest && e.target.closest('a[href^="#ent"]'); if(!a) return; e.preventDefault();
    const el = $(a.getAttribute('href')); if(el) el.scrollIntoView({behavior: movReduzido() ? 'auto' : 'smooth'});
  });

  /* ---------- O que tem dentro: gravações das telas de verdade ----------
     imagens/telas/<idioma>/<nome>.mp4, feitas por ferramentas/gravar_telas.js. Sem animação, ou com a rede lenta, fica a capa e a pessoa escolhe rodar */
  const fone = $('#entFone'), abas = $$('#entAbas .ent-aba'), pasta = `${RAIZ}imagens/telas/${PAGINA_IDIOMA}/`; let qual = -1, pausado = movReduzido() || iniLeve, naVista = false, vids = [];
  function montaVideos(){
    if(vids.length) return;
    fone.innerHTML = abas.map(b=>`<video muted playsinline preload="none" poster="${pasta}${b.dataset.tela}.webp" src="${pasta}${b.dataset.tela}.mp4"></video>`).join(''); vids = [...fone.children];
    vids.forEach((v, i)=>{ v.muted = true; v.onended = ()=>mostra((i+1)%vids.length); v.ontimeupdate = ()=>{ if(i===qual) abas[i].style.setProperty('--k', v.currentTime/(v.duration || 1)); }; });
  }
  function mostra(i){
    montaVideos(); if(i===qual) return; const antes = vids[qual], v = vids[i]; qual = i;
    vids.forEach(x=>x.classList.remove('sai', 'pronto', 'on')); if(antes){ antes.classList.add('sai'); antes.pause(); }
    try{ v.currentTime = 0; }catch(e){} v.classList.add('on'); setTimeout(()=>{ if(qual===i) v.classList.add('pronto'); if(antes) antes.classList.remove('sai'); }, 750);
    v.setAttribute('aria-label', t('Gravação da tela: {}', abas[i].querySelector('b').textContent));
    abas.forEach((b, n)=>{ b.setAttribute('aria-pressed', n===i); b.style.setProperty('--k', 0); }); roda();
  }
  function roda(){
    const v = vids[qual]; if(!v) return; if(naVista && !pausado && ativa()){ const p = v.play(); if(p) p.catch(()=>{}); } else v.pause();
    $('#entPausa').textContent = pausado ? 'Rodar as gravações' : 'Pausar as gravações';
  }
  abas.forEach((b, i)=>{ b.setAttribute('aria-pressed', 'false'); b.onclick = ()=>{ pausado = movReduzido() && pausado; mostra(i); roda(); }; });
  $('#entPausa').onclick = ()=>{ pausado = !pausado; roda(); };
  if('IntersectionObserver' in window) new IntersectionObserver(es=>{ naVista = es[es.length-1].isIntersecting; if(naVista && qual<0) mostra(0); roda(); }, {threshold:.25}).observe(fone);

  if('ResizeObserver' in window) new ResizeObserver(mede).observe(palco);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(mede);
  ganchosAba.push((nova, antes)=>{
    if(nova==='inicio'){ if(ativa()){ monta(); escreve(); iniDiz(''); mede(); roda(); } }
    else if(antes==='inicio'){ soltaTudo(); paraOde(); paraOuvir(); gauchoCala(); roda(); }
  });
  if(ativa()){ iniDiz(''); mede(); }
  return {anda, mede, mostra, teclado, calaBalao, desenha, tocar, soltar, paraOde, get botoes(){ return bts; }, get notas(){ return notas; }, get meu(){ return meu; }, get tocando(){ return tocando; }, get qual(){ return qual; }};
})();
