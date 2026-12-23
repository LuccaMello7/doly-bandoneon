/* ================== Componente teclado ================== */
// Desenha o teclado de uma mão a partir de state.layout e trata os toques. Cada aba cria os seus
// com kb(elemento, 'left'|'right', opções):
//   getDir()      direção do fole deste teclado (padrão: state.dir)
//   showLabels()  mostra ou esconde os nomes das notas
//   onPress(b, midi, dir, api)  chamado ao apertar um botão
//   perRow        1 se o teclado fica sozinho na linha (afeta o tamanho automático)
//   size, diaFator tamanho fixo da casa de cada botão e quanto dela o círculo ocupa (padrão 0,8)
//   esticar       no celular, quanto as fileiras se afastam (padrão 1,6 com uma mão na tela e 1,3 com as duas)
//   alturaMax     no celular, altura que o teclado pode ocupar (tela cheia): as fileiras se afastam até enchê-la
//   largura()     largura disponível em px, quando o teclado fica numa área menor que a página
//   caixa()       largura exata em px de uma área pequena: usa os maiores círculos que cabem nela, como no celular (Índice)
//   editable, canSound, sound   edição do mapa e controle do som
//   rotulo(b)     um nome próprio para o botão (texto; undefined = o normal)
//   rotuloHtml(b) o mesmo, em HTML (ex.: as duas notas do botão, uma em cima da outra, no Afinador)
// Devolve uma api para marcar botões (dica, acerto, erro, acorde, cor do mapa de erros).
let kbSeq=0;
// Tamanho do botão conforme a largura da tela. perRow = quantos teclados lado a lado (1 ou 2)
function autoKeySize(maxX, perRow, largura){
  // largura da área de conteúdo (no computador o menu lateral ocupa parte da tela)
  const main = document.querySelector('main'), area = main && main.clientWidth ? main.clientWidth : document.documentElement.clientWidth;
  const W = largura || Math.min(1150, area) - 48;
  const per = perRow===1 ? 1 : (W>=860 ? 2 : 1);
  return Math.max(30, Math.min(48, Math.floor((W/per - (per===2?130:16)) / (maxX+1))));
}
// Celular em pé: o que limita o dedo é a largura, então o teclado usa a tela de ponta a ponta e as fileiras se afastam
// (sobra altura) para caberem círculos maiores. A ordem e a inclinação das fileiras continuam as do instrumento.
const TECLADO_CELULAR = 600, BORDA_KB = 6;
function areaTeclado(){ const m = document.querySelector('main'); return (m && m.clientWidth) || document.documentElement.clientWidth; }
// o maior círculo que não encosta no vizinho, com as colunas a sx e as fileiras a sy de distância
function menorVizinho(bs, sx, sy){
  let m = 1e9;
  for(let i=1;i<bs.length;i++) for(let j=0;j<i;j++) m = Math.min(m, Math.hypot((bs[i].x-bs[j].x)*sx, (bs[i].y-bs[j].y)*sy));
  return m;
}
function caberCirculo(bs, util, estica){
  const maxX = Math.max(...bs.map(b=>b.x)); let a = 22, b = 96;
  const cabe = d => { const s = (util-d)/maxX; return menorVizinho(bs, s, s*estica) >= d + 1.5; };
  for(let i=0;i<7;i++){ const d = (a+b)/2; if(cabe(d)) a = d; else b = d; }
  const dia = Math.floor(a), sx = (util-dia)/maxX;
  return {sx, sy:sx*estica, dia};
}
// Medidas de um teclado: distância entre colunas (sx) e fileiras (sy), círculo (dia), margem interna e a caixa
function medidaTeclado(hand, opts){
  const bs = state.layout[hand], maxX = Math.max(...bs.map(b=>b.x)), maxY = Math.max(...bs.map(b=>b.y)), area = areaTeclado();
  if(opts.caixa || (!opts.size && area < TECLADO_CELULAR)){
    const larg = opts.caixa ? opts.caixa() : area - 24, util = larg - 2*BORDA_KB; let m = caberCirculo(bs, util, opts.esticar || (opts.perRow===1 ? 1.6 : 1.3));
    const alto = ()=>maxY*m.sy + m.dia + 2*BORDA_KB; let l = larg;
    if(opts.alturaMax){
      for(const e of [2.1, 1.9, 1.75, 1.6, 1.45, 1.35, 1.3, 1.15, 1]){ if(opts.esticar && e>opts.esticar) continue; m = caberCirculo(bs, util, e); if(alto() <= opts.alturaMax) break; }
      while(opts.caixa && alto() > opts.alturaMax && l > 220){ l = Math.floor(l*.96); m = caberCirculo(bs, l - 2*BORDA_KB, opts.esticar || 1); } // tela baixa: encolhe inteiro
    }
    return Object.assign(m, {margem:BORDA_KB, larg:l, alt:Math.round(maxY*m.sy + m.dia + 2*BORDA_KB), fonte:Math.max(10, Math.round(m.dia*.3))});
  }
  const size = opts.size || autoKeySize(maxX, opts.perRow, opts.largura && opts.largura());
  return {sx:size, sy:size, dia:Math.round(size*(opts.diaFator||0.8)), margem:8, larg:(maxX+1)*size+10, alt:(maxY+1)*size+10, fonte:Math.max(8, Math.round(size*0.21))};
}
// O palco de Tocar (js/tocar.js, css/tocar.css): no computador, um teclado de cada lado, do tamanho da coluna; abaixo de
// 1000px, um embaixo do outro ou um só, na largura da tela. cheia() = o modo "só o instrumento", que tem medidas próprias.
const palcoLargo = ()=>innerWidth >= 1000, palcoBaixo = ()=>innerHeight <= 760;
function palcoAltura(){ // o que sobra para o teclado, tirando o céu e a faixa
  const h = Math.max(560, innerHeight - (document.fullscreenElement ? 0 : 64));
  return palcoLargo() ? h - Math.max(66, Math.min(104, h*.1)) - Math.max(170, h*.3) - 26 : undefined;
}
function opcoesPalco(o, cheia=()=>false, alturaCheia=()=>undefined){
  const g = f=>({configurable:true, enumerable:true, get:f});
  return Object.defineProperties(o, {
    caixa: g(()=>cheia() ? undefined : ()=>palcoLargo() ? Math.floor(areaTeclado()*((o.parte && o.parte()) || (palcoBaixo() ? .315 : .355))) : Math.min(640, areaTeclado() - 20)),
    esticar: g(()=>cheia() ? undefined : palcoLargo() ? (o.parte && o.parte() ? 1.75 : 1.35) : 1.3),
    alturaMax: g(()=>cheia() ? alturaCheia() : palcoAltura()),
  });
}
// As salas de Treinar (css/salas.css): no computador, o teclado ocupa a largura e a altura que sobram na primeira tela; no
// celular vale a conta de sempre. maos(): quantas mãos aparecem; lado: o que fica à esquerda do teclado (a pauta, a onda);
// fora: a altura do que não é teclado
function opcoesSala(o, maos=()=>1, lado=0, fora=424){
  const g = f=>({configurable:true, enumerable:true, get:f}), cel = ()=>areaTeclado() < TECLADO_CELULAR;
  return Object.defineProperties(o, {
    caixa: g(()=>cel() ? undefined : ()=>{ const a = Math.min(1150, areaTeclado() - 64) - (areaTeclado() >= 1000 ? lado : 0); return Math.floor(maos()===2 ? Math.min(560, (a - 24)/2) : Math.min(880, a)); }),
    esticar: g(()=>cel() ? 1.6 : 1.15),
    alturaMax: g(()=>cel() ? undefined : Math.max(250, innerHeight - fora)),
  });
}
// a escolha da mão muda quem aparece e o tamanho de quem fica
function salaRefaz(...ks){ ks.forEach(k=>{ if(!k.pendente && k.el.offsetParent!==null && k.mudouMedida()) k.build(); }); construirPendentes(); }
const chaveMedida = m => [m.sx, m.sy, m.dia].map(v=>v.toFixed(1)).join('/');
// Toque no vão entre os botões: vale o botão mais perto (só com o dedo; o mouse acerta o círculo).
// itens: [{el, press, release}]; perto = distância máxima do centro, em círculos
function tocarMaisPerto(area, itens, perto=.95){
  const dedos = new Map();
  area.addEventListener('pointerdown', e=>{
    if(e.pointerType==='mouse' || e.target!==area) return;
    let melhor = null, dist = 1e9;
    for(const it of itens()){ const r = it.el.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width/2, e.clientY - r.top - r.height/2) / r.width; if(d < dist){ dist = d; melhor = it; } }
    if(!melhor || dist > perto) return;
    melhor.press(e); dedos.set(e.pointerId, melhor);
  });
  for(const ev of ['pointerup','pointercancel']) area.addEventListener(ev, e=>{ const it = dedos.get(e.pointerId); if(it){ dedos.delete(e.pointerId); it.release(); } });
}
function createKeyboard(el, hand, opts={}){
  const uid='k'+(kbSeq++);
  let med=null;
  const held=new Set(), nodes={};
  el.addEventListener('contextmenu', e=>e.preventDefault());
  tocarMaisPerto(el, ()=>Object.values(nodes).map(n=>({el:n.d, press:n.press, release:n.release})));
  function build(){
    api.pendente=false; pendentes.delete(api);
    el.innerHTML=''; el.className='kbd';
    med=medidaTeclado(hand, opts); const dia=med.dia; api.size=med.sx; api.medida=chaveMedida(med);
    el.style.width=med.larg+'px'; el.style.height=med.alt+'px'; el.style.fontSize=med.fonte+'px';
    for(const b of state.layout[hand]){
      const d=document.createElement('button'); d.className='key';
      Object.assign(d.style,{left:(med.margem+b.x*med.sx)+'px', top:(med.margem+b.y*med.sy)+'px', width:dia+'px', height:dia+'px'});
      d.type='button';
      const getDir=()=>opts.getDir?opts.getDir():state.dir;
      // vel = força do toque (controlador MIDI); o toque na tela e o teclado do computador valem 1
      const press=(e, vel=1)=>{ if(e) e.preventDefault(); if(held.has(b.id)) return;
        if(typeof interceptarToque==='function' && interceptarToque(b, hand, api)) return; // mapa do teclado / MIDI aprendendo
        if(state.editing && opts.editable){ editButton(b); return; }
        contarFunil('tocou');
        const dir=getDir(), midi=b[dir]; held.add(b.id); d.classList.add('down');
        anelToque(d); if(e && e.pointerType==='touch') vibrar('toque'); // o toque responde: anel na cor do fole e vibração curta
        if(opts.sound!==false && (!opts.canSound || opts.canSound())) startVoice(uid+b.id, midi, hand, vel);
        opts.onPress && opts.onPress(b, midi, dir, api);
      };
      const release=()=>{ if(!held.has(b.id)) return; held.delete(b.id); d.classList.remove('down'); stopVoice(uid+b.id); opts.onRelease&&opts.onRelease(b); };
      // Eventos de ponteiro servem para mouse e toque (vários dedos = acorde). Sair do botão solta a nota.
      d.addEventListener('pointerdown',press);
      ['pointerup','pointerleave','pointercancel'].forEach(t=>d.addEventListener(t,release));
      el.appendChild(d); nodes[b.id]={d,b,press,release};
    }
    refresh();
    if(typeof marcarTeclas==='function') marcarTeclas(api); // letra da tecla do computador em cada botão
  }
  function refresh(){
    const dir=opts.getDir?opts.getDir():state.dir, show=opts.showLabels?opts.showLabels():state.showLabels;
    el.dataset.fole = dir; // o botão apertado acende na cor do fole (azul abrindo, laranja fechando)
    for(const {d,b} of Object.values(nodes)){
      const m=b[dir], r=opts.rotulo ? opts.rotulo(b) : undefined, h=opts.rotuloHtml ? opts.rotuloHtml(b) : undefined; // undefined = o normal
      if(h!==undefined) d.innerHTML = h; else d.textContent = r!==undefined ? r : show ? noteName(m) : '';
      d.setAttribute('aria-label', show ? `${noteName(b.open)} abrindo, ${noteName(b.close)} fechando` : 'Botão do bandoneon');
      d.classList.toggle('sharp', [1,3,6,8,10].includes(m%12));
      d.classList.toggle('edit', state.editing && !!opts.editable);
    }
  }
  const api={
    hand, el, build, refresh, held, size:48, medida:'',
    mudouMedida:()=>chaveMedida(medidaTeclado(hand, opts))!==api.medida, // a tela mudou de tamanho: precisa refazer
    centro:p=>({x:med.margem+p.x*med.sx+med.dia/2, y:med.margem+p.y*med.sy+med.dia/2}), // um ponto do mapa, em px do teclado
    medidas:()=>med,
    direcao:()=>opts.getDir?opts.getDir():state.dir,
    // tocar e soltar um botão sem o mouse (teclado do computador e controlador MIDI)
    // (a mão que o celular não mostra ainda não foi desenhada: desenha agora, e de novo quando aparecer)
    tocar(id, vel=1){ if(api.pendente && !nodes[id]){ build(); api.pendente=true; pendentes.add(api); } const n=nodes[id]; if(n) n.press(null, vel); },
    soltar(id){ const n=nodes[id]; if(n) n.release(); },
    tecla(id, rotulo){ const n=nodes[id]; if(!n) return; if(rotulo) n.d.dataset.tecla=rotulo; else delete n.d.dataset.tecla; },
    // ao inverter o fole as notas seguradas mudam de altura, como no instrumento
    retune(){ const dir=opts.getDir?opts.getDir():state.dir;
      for(const id of held){ const b=nodes[id].b; if(voices[uid+id]) startVoice(uid+id,b[dir],hand); } },
    silence(){ for(const id of held) stopVoice(uid+id,true); },
    mark(id,cls,ms=600){ const n=nodes[id]; if(!n) return;
      if((cls==='ok' || cls==='bad') && typeof vibrar==='function') vibrar(cls==='ok'?'ok':'erro');
      n.d.classList.remove(cls); void n.d.offsetWidth; n.d.classList.add(cls); // remove e põe de novo: reinicia a animação
      if(ms) setTimeout(()=>n.d.classList.remove(cls),ms); },
    apaga(usados){ Object.keys(nodes).forEach(id=>nodes[id].d.classList.toggle('apagada', !!usados && !usados.has(id))); }, // escurece os botões que a música não usa (null = nenhum)
    unmark(id,cls){ const n=nodes[id]; if(n) n.d.classList.remove(cls); },
    tint(id,color){ const n=nodes[id]; if(!n) return; n.d.style.background=color; n.d.style.color=color?'#fff':''; },
    clearMarks(){ Object.values(nodes).forEach(({d})=>d.classList.remove('ok','bad','hint','depois','chord','raiz','guia','zona','ajuda','mc-abre','mc-fecha','mc-ambas')); },
    // número do dedo recomendado sobre o botão (null tira)
    dedo(id,n){ const x=nodes[id]; if(!x) return; if(n==null) delete x.d.dataset.dedo; else x.d.dataset.dedo=n; },
    clearDedos(){ Object.values(nodes).forEach(({d})=>{ delete d.dataset.dedo; }); },
    setDim(v){ Object.values(nodes).forEach(({d})=>d.classList.toggle('dim',v)); },
  };
  // teclado numa aba escondida: só é desenhado quando aparecer (a tela inicial abre bem mais rápido)
  if(escondido(el) && !opts.size){ api.pendente=true; pendentes.add(api); if(vigiaTeclados) vigiaTeclados.observe(el); }
  else build();
  return api;
}
const pendentes=new Set();
// Escondido sem perguntar ao navegador (offsetParent obrigaria a calcular o layout da página inteira
// antes da hora): numa aba que não está aberta, ou dentro de algo com hidden ou display:none
const escondido = el => { const sec = el.closest('main>section'); return (sec && !sec.classList.contains('active')) || !!el.closest('[hidden],[style*="display:none"],[style*="display: none"]'); };
// desenha os teclados que ficaram visíveis (chamada ao trocar de aba e ao mostrar um painel)
function construirPendentes(){ for(const k of [...pendentes]) if(k.el.offsetParent!==null) k.build(); }
const vigiaTeclados = 'IntersectionObserver' in window ? new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)) construirPendentes(); }) : null;
// Ao girar o celular ou redimensionar a janela, refaz os teclados cujo tamanho mudou
let resizeTimer=null;
window.addEventListener('resize', ()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{
    let changed=false;
    for(const k of allKeyboards){
      if(k.pendente) continue;
      if(k.held.size===0 && k.mudouMedida()){ k.build(); changed=true; }
    }
    if(changed && typeof onKeyboardsResized==='function') onKeyboardsResized();
  }, 150);
});
const allKeyboards=[];
function kb(el,hand,opts){ const k=createKeyboard(el,hand,opts); allKeyboards.push(k); return k; }
function refreshAll(){ allKeyboards.forEach(k=>k.refresh()); }
// Nomes das notas nos botões: uma preferência só para o app todo, ligada por padrão. Toda caixa
// .nomesToggle (Desafios, Melodias, Acordes, Academia, Ajustes…) e o botão do Teclado mudam a mesma coisa.
function setMostrarNomes(v){
  state.showLabels = !!v; store.set('mostrarNomes', state.showLabels);
  $$('.nomesToggle').forEach(c=>c.checked = state.showLabels);
  const b = $('#labelsBtn'); if(b){ b.classList.toggle('on', state.showLabels); b.setAttribute('aria-pressed', state.showLabels); }
  refreshAll();
}
$$('.nomesToggle').forEach(c=>{ c.checked = state.showLabels; c.addEventListener('change', ()=>setMostrarNomes(c.checked)); });
if($('#labelsBtn')){ $('#labelsBtn').classList.toggle('on', state.showLabels); $('#labelsBtn').setAttribute('aria-pressed', state.showLabels); }
function rebuildAll(){ allKeyboards.forEach(k=>k.build()); onLayoutChange(); }
