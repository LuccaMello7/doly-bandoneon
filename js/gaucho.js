/* ================== O gaúcho do RepeTCHÊ ================== */
// O personagem: 107 quadros recortados do vídeo original dele, dirigidos aqui. Os quadros vêm num script só, baixado quando
// ele aparece (carregarGaucho), em dois tamanhos: imagens/repetche/gaucho-g.js (computador) e gaucho-p.js (celular).
// Enquanto não chegam, fica a foto parada (gaucho.webp, no fundo do botão, em css/eco.css).
// Uma linha do tempo só: 163 a 167 é o "opa"; de 168 a 206 o fole abre (de trás para a frente, fecha); 197 a 211 é o
// sorriso; 219 a 239 ele cumprimenta com o chapéu. A fala (56 a 85) vem de outro trecho e entra por fusão.
const GAU_JEITO = {parado:[170,205,8], triste:[163,166,4], festa:[197,211,24], fala:[56,85,24]}, GAU_FECHADO = 168, GAU_ABERTO = 206;
const GAU_FIXO = {fala:72, triste:165, festa:206}; // sem animação: um quadro por jeito
let gauQuadros = null, gauCarga = null, gauVoz = null;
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
// "Muy bueno!", com a voz dele, no volume do app
async function gauchoVoz(){
  if(!gauVoz || !AC) return;
  if(typeof gauVoz==='string'){ const b = atob(gauVoz), u = Uint8Array.from(b, x=>x.charCodeAt(0)); try{ gauVoz = await AC.decodeAudioData(u.buffer); }catch(e){ gauVoz = null; return; } }
  const s = AC.createBufferSource(); s.buffer = gauVoz; s.connect(master); s.start();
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
