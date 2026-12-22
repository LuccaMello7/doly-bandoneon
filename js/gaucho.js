/* ================== O gaúcho do RepeTCHÊ ================== */
// O personagem: 107 quadros recortados do vídeo original dele, dirigidos aqui. Os quadros vêm num script só, baixado quando
// ele aparece (carregarGaucho), em dois tamanhos: imagens/repetche/gaucho-g.js (computador) e gaucho-p.js (celular).
// Enquanto não chegam, fica a foto parada (gaucho.webp, no fundo do botão, em css/eco.css).
// Uma linha do tempo só: 163 a 167 é o "opa"; de 168 a 206 o fole abre (de trás para a frente, fecha); 197 a 211 é o
// sorriso; 219 a 239 ele cumprimenta com o chapéu. A fala (56 a 85) vem de outro trecho e entra por fusão.
const GAU_JEITO = {parado:[170,205,8], triste:[163,166,4], festa:[197,211,24], fala:[56,85,24]}, GAU_FECHADO = 168, GAU_ABERTO = 206;
const GAU_FIXO = {fala:72, triste:165, festa:206}; // sem animação: um quadro por jeito
let gauQuadros = null, gauCarga = null, gauVoz = null; // gauVoz: o "Muy bueno!", que vem com os quadros
const gauchos = [];
function carregarGaucho(){
  if(!gauCarga) gauCarga = new Promise(res=>{
    const s = document.createElement('script'); s.async = true; s.src = RAIZ + `imagens/repetche/gaucho-${innerWidth>=1000 ? 'g' : 'p'}.js`;
    s.onload = ()=>{ const G = window.GAUCHO; if(!G) return res(false);
      gauQuadros = {w:G.w, h:G.h, q:{}}; G.i.forEach((k, j)=>{ const i = new Image(); i.src = 'data:image/webp;base64,' + G.q[j]; gauQuadros.q[k] = i; });
      gauVoz = G.voz; window.GAUCHO = null; gauchos.forEach(g=>g.prepara()); res(true); };
    s.onerror = ()=>{ gauCarga = null; res(false); }; // sem internet: fica a foto, e tenta de novo na próxima vez
    document.head.appendChild(s);
  });
  return gauCarga;
}
// As outras falas dele, uma lista por idioma (imagens/repetche/voz-pt.js, voz-es.js e voz-en.js): {chave: [segundos, som]}.
// Baixadas ao abrir o RepeTCHÊ com a voz ligada. A chave de cada frase está em ECO_VOZ (js/eco.js).
let gauFalas = null, gauFalasCarga = null, gauSoando = null;
function carregarFalas(){
  if(!gauFalasCarga) gauFalasCarga = new Promise(res=>{
    const s = document.createElement('script'); s.async = true; s.src = RAIZ + `imagens/repetche/voz-${state.lang}.js`;
    s.onload = ()=>{ gauFalas = window.GAUCHO_VOZ || null; window.GAUCHO_VOZ = null; res(!!gauFalas); };
    s.onerror = ()=>{ gauFalasCarga = null; res(false); }; // sem internet: ele fala só no balão
    document.head.appendChild(s);
  });
  return gauFalasCarga;
}
const gauSom = async s => { try{ return await AC.decodeAudioData(Uint8Array.from(atob(s), x=>x.charCodeAt(0)).buffer); }catch(e){ return null; } };
// Diz uma fala no volume do app e devolve quantos segundos ela dura (0 = não vai falar). Sem chave: "Muy bueno!".
// Uma fala por vez: a nova cala a anterior, e gauchoCala() a apaga em 60 ms, para nunca cobrir uma nota.
function gauchoVoz(chave){
  const f = chave ? gauFalas && gauFalas[chave] : gauVoz && [1.2, gauVoz]; gauchoCala(); if(!f || !AC) return 0;
  const eu = gauSoando = {g:AC.createGain(), s:null};
  (async()=>{
    if(typeof f[1]==='string'){ f[1] = await gauSom(f[1]); if(!chave) gauVoz = f[1]; }
    if(!f[1] || gauSoando!==eu) return; // calaram antes de ficar pronto
    eu.s = AC.createBufferSource(); eu.s.buffer = f[1]; eu.s.connect(eu.g); eu.g.connect(master); eu.s.onended = ()=>{ if(gauSoando===eu) gauSoando = null; }; eu.s.start();
  })();
  return f[0];
}
function gauchoCala(){
  const x = gauSoando; gauSoando = null; if(!x || !x.s) return;
  x.g.gain.setTargetAtTime(0, AC.currentTime, .02); x.s.stop(AC.currentTime + .1);
}
// Um gaúcho num <canvas>. jeito(e): parado, ouve, triste, festa ou fala; sopra(direção, segundos): move o fole numa nota;
// sauda(): tira o chapéu. Ele só é desenhado enquanto está à vista.
function criarGaucho(cv){
  const c = cv.getContext('2d'); let p = 184, s = 1, ult = -1, est = 'parado', alvo = 184, vel = 0, fus = 1, de = null, passos = [], base = 184, tempo = 0;
  const limita = (v, a, b)=>Math.max(a, Math.min(b, v)), eFala = x=>x<100;
  const vai = q=>{ if(eFala(q)!==eFala(p)){ de = Math.round(p); fus = 0; } p = q; };
  const g = {cv, visto:false, get est(){ return est; }, get p(){ return p; },
    prepara(){ if(!gauQuadros) return; cv.width = gauQuadros.w; cv.height = gauQuadros.h; ult = -1; gauchoRoda(); },
    jeito(e){
      if(e===est) return; est = e; passos = [];
      if(e==='fala'){ vai(56); return; }
      if(eFala(p)) vai(p>78 ? 216 : 200);
      if(e==='ouve') base = limita(p, GAU_FECHADO+3, GAU_ABERTO-3);
      if(e==='parado') s = p<187 ? 1 : -1;
    },
    sauda(){ if(movReduzido()) return; if(eFala(p)) vai(206); est = 'sauda'; passos = [[215,70],[239,30],[239,0,.9],[212,34]]; },
    // cada nota anda um terço do ar que falta para aquele lado: o fole nunca bate no fim, por mais longa que seja a frase
    sopra(dir, seg){
      if(eFala(p)) vai(dir==='close' ? 202 : 190); est = 'toca';
      const fim = dir==='close' ? GAU_FECHADO : GAU_ABERTO; alvo = p + (fim-p)*.34;
      if(Math.abs(fim-p)<3) alvo = limita(p + (dir==='close' ? -1.5 : 1.5), GAU_FECHADO-3, GAU_ABERTO+5);
      vel = Math.max(7, Math.abs(alvo-p)/Math.max(.18, seg));
    },
    passo(dt, parado){
      tempo += dt; const rumo = (x, v)=>{ const d = x-p, m = v*dt; p = Math.abs(d)<=m ? x : p + Math.sign(d)*m; return p===x; };
      if(parado) p = GAU_FIXO[est] || 184;
      else if(est==='toca') rumo(alvo, vel);
      else if(est==='ouve') rumo(base + 2.4*Math.sin(tempo*1.7), 14);
      else if(est==='sauda'){ const a = passos[0]; if(!a) g.jeito('parado'); else if(a[2]){ a[2] -= dt; if(a[2]<=0) passos.shift(); } else if(rumo(a[0], a[1])) passos.shift(); }
      else { const [a, b, v] = GAU_JEITO[est];
        if(p<a-.5) rumo(a, 64); else if(p>b+.5) rumo(b, 64);
        else { p += s*v*dt; if(p>=b){ p = b; s = -1; } if(p<=a){ p = a; s = 1; } if(est==='fala') s = 1; } }
      if(fus<1) fus = parado ? 1 : Math.min(1, fus + dt/.1);
      const Q = gauQuadros.q, q = Math.round(p); if(q===ult && fus>=1 && de===null) return;
      if(!Q[q] || !Q[q].complete || !Q[q].naturalWidth) return;
      ult = q; c.clearRect(0, 0, cv.width, cv.height);
      if(fus<1 && Q[de]){ c.globalAlpha = 1-fus; c.drawImage(Q[de], 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = fus; c.drawImage(Q[q], 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      else { de = null; c.drawImage(Q[q], 0, 0); }
      cv.parentNode.classList.add('vivo'); // a foto parada sai
    }};
  gauchos.push(g); if(gauOlha) gauOlha.observe(cv); else g.visto = true;
  if(gauQuadros) g.prepara();
  return g;
}
const gauOlha = 'IntersectionObserver' in window ? new IntersectionObserver(es=>{ es.forEach(e=>{ const g = gauchos.find(x=>x.cv===e.target); if(g) g.visto = e.isIntersecting; }); gauchoRoda(); }) : null;
let gauRaf = 0, gauAntes = 0;
function gauchoRoda(){ if(!gauRaf && gauQuadros && gauchos.some(g=>g.visto)){ gauAntes = performance.now(); gauRaf = requestAnimationFrame(gauPasso); } }
function gauPasso(t){
  const dt = Math.min(.05, Math.max(0, (t-gauAntes)/1000)), vivos = gauchos.filter(g=>g.visto), parado = document.documentElement.classList.contains('sem-mov'); gauAntes = t;
  vivos.forEach(g=>g.passo(dt, parado)); gauRaf = vivos.length ? requestAnimationFrame(gauPasso) : 0;
}
