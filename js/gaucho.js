/* ================== O gaúcho do RepeTCHÊ ================== */
// O personagem: 107 quadros recortados do vídeo original dele, dirigidos aqui. Os quadros vêm num script só, baixado quando
// ele aparece (carregarGaucho), em dois tamanhos: imagens/repetche/gaucho-g.js (computador) e gaucho-p.js (celular).
// Enquanto não chegam, fica a foto parada (gaucho.webp, no fundo do botão, em css/eco.css).
// Uma linha do tempo só: 163 a 167 é o "opa"; de 168 a 206 o fole abre (de trás para a frente, fecha); 197 a 211 é o
// sorriso; 219 a 239 ele cumprimenta com o chapéu. A fala (56 a 85) vem de outro trecho e entra por fusão.
// O balanço de cada jeito: de, até, segundos de uma ponta à outra, quanto a ponta varia, e a mola (segundos, quadros por segundo no máximo)
const GAU_JEITO = {parado:[170,205,4.2,5,.22,60], triste:[163,166,1,0,.13,95], festa:[197,211,.8,2,.16,64]}, GAU_FECHADO = 168, GAU_ABERTO = 206;
const GAU_FIXO = {fala:72, triste:165, festa:206}; // sem animação: um quadro por jeito
let gauQuadros = null, gauCarga = null, gauMapa = null, gauVoz = null; // gauVoz: o "Muy bueno!", que vem com os quadros
const gauchos = [];
function carregarGaucho(){
  if(!gauCarga) gauCarga = new Promise(res=>{
    const s = document.createElement('script'); s.async = true; s.src = RAIZ + `imagens/repetche/gaucho-${innerWidth>=1000 ? 'g' : 'p'}.js`;
    s.onload = ()=>{ const G = window.GAUCHO; if(!G) return res(false);
      gauQuadros = {w:G.w, h:G.h, q:{}}; G.i.forEach((k, j)=>{ gauQuadros.q[k] = G.q[j]; }); // cada um só é aberto perto da hora (gauEstante)
      gauVoz = G.voz; window.GAUCHO = null; gauchos.forEach(g=>g.prepara()); res(true); };
    s.onerror = ()=>{ gauCarga = null; res(false); }; // sem internet: fica a foto, e tenta de novo na próxima vez
    document.head.appendChild(s);
    const m = document.createElement('script'); m.async = true; m.src = RAIZ + 'imagens/repetche/gaucho-mapa.js'; // 77 KB; sem ele, os quadros inteiros
    m.onload = ()=>{ const M = window.GAUCHO_MAPA; if(!M) return; const i = new Image(); i.onload = ()=>{ gauMapa = {...M, m:null, img:i}; }; i.src = 'data:image/webp;base64,' + M.m; window.GAUCHO_MAPA = null; };
    document.head.appendChild(m);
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
// p é o ponto na linha do tempo, com casas decimais, e v a velocidade (quadros por segundo): segue() leva p até o alvo como uma
// mola que não balança, então ele sempre arranca e para aos poucos, mesmo quando o alvo muda no meio do caminho.
function criarGaucho(cv){
  let p = 184, v = 0, ult = -1, est = 'parado', alvo = 184, dura = .2, fus = 1, de = null, base = 184, tempo = 0, espera = 0, tela = null, vai1 = null;
  const limita = (x, a, b)=>Math.max(a, Math.min(b, x)), eFala = x=>x<100;
  const vai = q=>{ if(eFala(q)!==eFala(p)){ de = p; fus = 0; v = 0; } p = q; };
  // T: segundos até quase chegar; max: quadros por segundo
  function segue(x, T, max, dt){
    const w = 2/T, k = w*dt, e = 1/(1 + k + .48*k*k + .235*k*k*k), d = limita(p-x, -max*T, max*T), m = (v + w*d)*dt, n = p - d + (d + m)*e;
    v = (v - w*m)*e; p = limita(n, 163, 239);
  }
  // um balanço de a até b, em seg segundos; na outra ponta escolhe outro, um pouco diferente, para não parecer uma máquina
  function balanca(a, b, seg, folga, T, max, dt){
    if(!vai1){ const sobe = p<(a+b)/2, f = Math.random()*folga, fim = sobe ? b-f : a+f, ini = limita(p, a, b); vai1 = {a:ini, b:fim, t:0, d:Math.max(.35*seg, seg*Math.abs(fim-ini)/(b-a)*(.9 + Math.random()*.25))}; }
    vai1.t += dt; const k = Math.min(1, vai1.t/vai1.d); segue(vai1.a + (vai1.b-vai1.a)*(1-Math.cos(Math.PI*k))/2, T, max, dt); if(k===1) vai1 = null;
  }
  const g = {cv, visto:false, get est(){ return est; }, get p(){ return p; }, get quadros(){ return tela ? tela.modo : ''; },
    prepara(){ if(!gauQuadros) return; if(!tela){ cv.width = gauQuadros.w; cv.height = gauQuadros.h; tela = gauTelaGL(cv) || gauTela2D(cv); } ult = -1; gauchoRoda(); },
    descansa(){ if(tela) tela.guarda(p); },
    jeito(e){
      if(e===est) return; est = e; vai1 = null;
      if(e==='fala'){ vai(56); return; }
      if(eFala(p)) vai(190); // 190 é o quadro do corpo mais parecido com os da fala
      if(e==='ouve'){ base = limita(p, GAU_FECHADO+3, GAU_ABERTO-3); tempo = 0; }
    },
    sauda(){ if(movReduzido()) return; if(eFala(p)) vai(190); est = 'sauda'; espera = .9; },
    // cada nota anda um terço do ar que falta para aquele lado: o fole nunca bate no fim, por mais longa que seja a frase
    sopra(dir, seg){
      if(eFala(p)) vai(190); est = 'toca'; vai1 = null;
      const fim = dir==='close' ? GAU_FECHADO : GAU_ABERTO; alvo = p + (fim-p)*.34;
      if(Math.abs(fim-p)<3) alvo = limita(p + (dir==='close' ? -1.5 : 1.5), GAU_FECHADO-3, GAU_ABERTO+5);
      dura = Math.max(.1, seg*.45);
    },
    passo(dt, parado){
      if(ult<0 && tela && g.visto && !tela.pronta(p)) return; // ele só começa a se mexer com o primeiro quadro aberto, no ponto da foto
      tempo += dt;
      if(parado){ p = GAU_FIXO[est] || 184; v = 0; }
      else if(est==='toca'){ segue(alvo, dura, 70, dt); p = Math.min(p, GAU_ABERTO+5); }
      else if(est==='ouve') segue(base + 2.4*Math.sin(tempo*1.7), .3, 60, dt);
      else if(est==='fala') p = Math.min(85, p + 24*dt);
      else if(est==='sauda'){ // vai buscar o chapéu, segura um instante e volta
        if(espera>0){ segue(239, .2, p<214 ? 52 : 30, dt); if(p>238.4) espera -= dt; }
        else { segue(208, .3, 38, dt); if(p<216) g.jeito('parado'); } }
      else balanca(...GAU_JEITO[est], dt);
      if(fus<1) fus = parado ? 1 : Math.min(1, fus + dt/.18);
      if(!tela || (Math.abs(p-ult)<.004 && fus>=1 && de===null)) return;
      if(!tela.pinta(p, fus<1 ? de : null, fus*fus*(3-2*fus), v)) return; // o quadro ainda está sendo aberto: fica o de antes
      ult = p; if(fus>=1) de = null;
      cv.parentNode.classList.add('vivo'); // a foto parada sai
    }};
  gauchos.push(g); if(gauOlha) gauOlha.observe(cv); else g.visto = true;
  if(gauQuadros) g.prepara();
  return g;
}
/* ---------- As duas telas dele ----------
   gauTelaGL: desenha qualquer ponto entre dois quadros. O mapa de movimento (gaucho-mapa.js) diz para onde cada pedaço dele vai de
   um quadro ao seguinte; o ponto do meio é cada quadro empurrado pela sua parte do caminho, e os dois somados. Sem o mapa ou sem
   WebGL, vale o quadro mais próximo (gauTela2D). pinta(p, de, f, v): de e f são a fusão com outro ponto; v diz o que abrir antes. */
const gauTem = k => gauQuadros.q[k]!==undefined;
async function gauAbre(k){ // o quadro já aberto, fora do desenho da tela
  const s = atob(gauQuadros.q[k]), a = new Uint8Array(s.length); for(let i=0; i<s.length; i++) a[i] = s.charCodeAt(i);
  const b = new Blob([a], {type:'image/webp'});
  try{ return await createImageBitmap(b, {premultiplyAlpha:'premultiply'}); }catch(e){}
  const i = new Image(), u = URL.createObjectURL(b); i.src = u; try{ await i.decode(); return i; }catch(e){ return null; }finally{ URL.revokeObjectURL(u); }
}
// Guarda poucos quadros abertos por vez (cada um ocupa 2 MB): os de perto, os do caminho e a entrada da fala
function gauEstante(max, poe, tira){
  const tem = new Map(), abrindo = new Set(), ruins = new Set(); let vez = 0;
  const e = {pega(k){ const x = tem.get(k); if(x) x.vez = ++vez; return x && x.o; },
    pede(k){ if(!gauTem(k) || tem.has(k) || ruins.has(k) || abrindo.has(k) || abrindo.size>3) return; abrindo.add(k);
      gauAbre(k).then(i=>{ abrindo.delete(k); if(i) tem.set(k, {o:poe(i), vez:++vez}); else ruins.add(k); if(i && i.close) i.close(); e.enxuga(max); }); },
    enxuga(n){ if(tem.size<=n) return; [...tem].sort((a, b)=>a[1].vez-b[1].vez).slice(0, tem.size-n).forEach(([k, x])=>{ tira(x.o); tem.delete(k); }); },
    preve(p, v){ const k = Math.floor(p), l = v<0 ? -1 : 1; for(const d of [0, 1, l, 2*l, 3*l, 4*l, -l, 5*l, 6*l, -2*l]){ e.pega(k+d); e.pede(k+d); } for(const x of p<100 ? [190,191] : [56,57,58]){ e.pega(x); e.pede(x); } },
    pronta(p){ e.preve(p, 1); return tem.has(Math.floor(p)) && tem.has(Math.floor(p)+1); }};
  return e;
}
const GAU_VERT = 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}';
const GAU_FRAG = `precision highp float;varying vec2 u;uniform sampler2D A,B,M;uniform vec2 o,G,S;uniform float t,f,e;
float le(vec2 q){return (texture2D(M,q/S).r*255.-128.)/127.;}
void main(){vec2 g=clamp(u*G,vec2(.5),G-.5),d=vec2(le(o+g),le(o+vec2(G.x,0.)+g));d=d*abs(d)*e/vec2(680.,780.);
gl_FragColor=f*((1.-t)*texture2D(A,u-t*d)+t*texture2D(B,u+(1.-t)*d));}`;
function gauTelaGL(cv){
  let gl = null; try{ gl = cv.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false, depth:false, stencil:false, failIfMajorPerformanceCaveat:true}); }catch(e){}
  if(!gl) return null;
  let L = null, M = null, est = null;
  const textura = i=>{ const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    for(const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); return x; };
  function monta(){
    const P = gl.createProgram(); for(const [tipo, s] of [[gl.VERTEX_SHADER, GAU_VERT], [gl.FRAGMENT_SHADER, GAU_FRAG]]){ const x = gl.createShader(tipo); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); }
    gl.linkProgram(P); if(!gl.getProgramParameter(P, gl.LINK_STATUS)) return false;
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,0,0,1,1,1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    L = {}; for(const n of ['A','B','M','o','G','S','t','f','e']) L[n] = gl.getUniformLocation(P, n);
    gl.uniform1i(L.A, 0); gl.uniform1i(L.B, 1); gl.uniform1i(L.M, 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0); gl.viewport(0, 0, cv.width, cv.height);
    M = null; est = gauEstante(26, textura, x=>gl.deleteTexture(x)); return true;
  }
  if(!monta()) return {modo:'foto', guarda(){}, pronta(){ return true; }, pinta(){ return false; }};
  cv.addEventListener('webglcontextlost', e=>{ e.preventDefault(); L = null; }); cv.addEventListener('webglcontextrestored', monta);
  const mapa = ()=>{ const m = gauMapa; if(M || !m || !m.img) return M; M = textura(m.img); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, M); gl.uniform2f(L.G, m.w, m.h); gl.uniform2f(L.S, m.w*2*m.c, m.h*m.l); gl.uniform1f(L.e, m.e); return M; };
  function um(q, f){
    let k = Math.floor(q), t = q-k; const j = mapa() ? gauMapa.i.indexOf(k) : -1; if(j<0){ k = Math.round(q); t = 0; }
    const a = est.pega(k), b = t ? est.pega(k+1) : a; if(!a || !b) return null;
    return ()=>{ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
      if(j>=0) gl.uniform2f(L.o, j%gauMapa.c*2*gauMapa.w, Math.floor(j/gauMapa.c)*gauMapa.h); gl.uniform1f(L.t, t); gl.uniform1f(L.f, f); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  }
  return {modo:'fluido', guarda(){ if(L) est.enxuga(6); }, pronta:p=>!!L && est.pronta(p),
    pinta(p, de, f, v){
      if(!L) return false; est.preve(p, v); const x = um(p, de===null ? 1 : f), y = de===null ? null : um(de, 1-f); if(!x) return false;
      gl.clear(gl.COLOR_BUFFER_BIT); if(y) y(); x(); return true;
    }};
}
function gauTela2D(cv){
  const c = cv.getContext('2d'), est = gauEstante(26, i=>{ const n = document.createElement('canvas'); n.width = cv.width; n.height = cv.height; n.getContext('2d').drawImage(i, 0, 0); return n; }, ()=>{});
  return {modo:'quadros', guarda(){ est.enxuga(6); }, pronta:est.pronta,
    pinta(p, de, f, v){
      est.preve(p, v); const a = est.pega(Math.round(p)), b = de===null ? null : est.pega(Math.round(de)); if(!a) return false;
      c.clearRect(0, 0, cv.width, cv.height); if(b){ c.globalAlpha = 1-f; c.drawImage(b, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f; }
      c.drawImage(a, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; return true;
    }};
}
const gauOlha = 'IntersectionObserver' in window ? new IntersectionObserver(es=>{ es.forEach(e=>{ const g = gauchos.find(x=>x.cv===e.target); if(g){ g.visto = e.isIntersecting; if(!g.visto) g.descansa(); } }); gauchoRoda(); }) : null;
let gauRaf = 0, gauAntes = 0;
function gauchoRoda(){ if(!gauRaf && gauQuadros && gauchos.some(g=>g.visto)){ gauAntes = performance.now(); gauRaf = requestAnimationFrame(gauPasso); } }
function gauPasso(t){
  const dt = Math.min(.05, Math.max(0, (t-gauAntes)/1000)), vivos = gauchos.filter(g=>g.visto), parado = document.documentElement.classList.contains('sem-mov'); gauAntes = t;
  vivos.forEach(g=>g.passo(dt, parado)); gauRaf = vivos.length ? requestAnimationFrame(gauPasso) : 0;
}
