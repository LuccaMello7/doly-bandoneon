/* ================== Cenas: o palco das Lições e da Teoria ================== */
// Uma ideia por tela: um título enorme, uma ou duas frases e uma coisa grande para mexer. O palco (criarPalco) cuida do
// texto, do caminho em pregas, da lista de aulas e do modo de leitura; as peças (CN_PECAS) são o que se mexe: o bandoneon
// de puxar, o mapa, os botões, a pauta, as faixas de resposta, a batida, a onda do som… O roteiro fica em
// js/licoes-cenas.js e js/teoria-cenas.js. Tudo aqui é baixado quando a aba abre (baixarArquivos, em js/teoria.js).
//
// Uma cena é {v:'peça', o:{opções da peça}, t:[pt, es, en]}. O texto é 'Título|Frase|O que fazer', e nele [60] vira um
// botão "Dó4" que toca, [n60] só "Dó", [b70] "Si♭"; [acorde:57,60,64] toca as três, [#57m:57,60,64] se escreve "Lám" e
// [57,60,64:57,60,64], "Lá-Dó-Mi". {q:0, t:[explicação]} é a
// pergunta 0 da lição; com toca:[7], responde-se tocando (7 = Sol). exige:1 marca o que precisa ser feito para a aula contar
// como feita. Revisão, microfone, glossário, voz e os trechos de música ficam em js/cenas-mais.js.
const CN_LINGUA = {pt:0, es:1, en:2};
const cnTexto = a => typeof a==='function' ? a() : Array.isArray(a) ? a[CN_LINGUA[state.lang]] ?? a[0] : a ?? '';
const cnLim = (v, a, b) => Math.max(a, Math.min(b, v));
const cnEl = (tag, cls, html) => { const e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; if(tag==='button') e.type = 'button'; return e; };
const cnTocar = ico => `<svg class="cn-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ico}"/></svg>`;
const CN_ICO = {lista:'M4 7h16M4 12h16M4 17h10', volta:'M15 5l-7 7 7 7', ler:'M4 5.5c3-1 6-.6 8 1 2-1.6 5-2 8-1V19c-3-1-6-.6-8 1-2-1.6-5-2-8-1zM12 6.5V20', ouvir:'M8 5v14l11-7z', voz:'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11', mic:'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21', menos:'M15 6l-6 6 6 6', mais:'M9 6l6 6-6 6', x:'M6 6l12 12M18 6L6 18'};
// 'C4', 'F#4', 'Bb4' ou o número MIDI → a nota com a grafia certa (js/notacao.js)
function cnNota(x){
  if(typeof x === 'number') return grafaSust(x);
  const [, l, a, o] = x.match(/^([A-G])([#b]?)(\d)$/), letra = 'CDEFGAB'.indexOf(l);
  return grafa((+o + 1)*12 + T_NAT[letra] + (a==='#' ? 1 : a==='b' ? -1 : 0), letra);
}
const cnNome = m => /^b/.test(m) ? nomeG(grafaBem(+m.slice(1)), false) : /^n/.test(m) ? nomeG(grafaSust(+m.slice(1)), false) : noteName(+m);
const cnRico = s => String(s).replace(/\[([^\]:]+)(?::([\d,]+))?\]/g, (_, r, ms) =>
  `<button type="button" class="cn-toca" data-ms="${ms || r.replace(/\D/g, '')}">${!ms ? cnNome(r) : r.startsWith('#') ? cnNome('n' + r.slice(1, 3)) + r.slice(3) : /^\d/.test(r) ? r.split(',').map(m=>cnNome('n' + m)).join('-') : r}</button>`);
// notas juntas: quando = segundos a partir de agora
function cnSom(ms, quando=0, dur=.75, pico){ cnCala(quando + dur); const c = ac(), pk = pico || (ms.length > 2 ? .09 : ms.length > 1 ? .12 : .16); ms.forEach(m=>playNote(m, dur, null, c.currentTime + .03 + quando, pk)); }
// uma nota com o volume andando de "de" até "ate" (0 a 1): crescendo, acento, arrastre
function cnRampa(m, quando, dur, de, ate){
  cnCala(quando + dur);
  const c = ac(), t0 = c.currentTime + .03 + quando, v = makeReed(m, m < 57 ? 'left' : 'right', .24*de, t0), g = v.out.gain;
  g.setValueAtTime(.24*de, t0 + Math.min(.05, dur*.3)); g.linearRampToValueAtTime(.24*ate, t0 + dur); g.setTargetAtTime(0, t0 + dur, .04);
  v.oscs.forEach(o=>o.stop(t0 + dur + .5));
}

/* ---------- o palco ---------- */
// cfg: {tipo, tit(), grupos() → [{t, itens:[i]}], total, titulo(i), rotulo(i), cenas(i), completo(i), feito(i), concluir(i),
//       pratica(i) → [[nome, função]], aoAbrir(i), id(i) → chave da revisão, revisao(i, fim) → uma cena de pergunta,
//       ponte(i) e antes(i) → [nome, função] ou null (o mesmo assunto na outra aba)}
const cnPalcos = [];
function criarPalco(raiz, cfg){
  raiz.className = 'cn'; raiz.setAttribute('translate', 'no');
  raiz.innerHTML = `<div class="cn-barra"><button type="button" class="cn-bt cn-lista"></button><span class="cn-esp"></span><button type="button" class="cn-bt cn-voz" aria-pressed="false" hidden></button><button type="button" class="cn-bt cn-aa"></button><button type="button" class="cn-bt cn-abre-ler"></button></div>
    <div class="cn-cena"><div class="cn-pecas"></div><div class="cn-texto" aria-live="polite"></div></div>
    <div class="cn-pe"><div class="cn-pregas"></div><button type="button" class="cn-bt cn-volta"></button><button type="button" class="cn-bt cn-prox"></button></div>
    <div class="cn-ler" hidden></div><div class="cn-rol" hidden></div>`;
  const q = s=>raiz.querySelector(s), cena = q('.cn-cena'), caixa = q('.cn-pecas'), texto = q('.cn-texto');
  const P = {raiz, cfg, i:0, n:0, cenas:[], ok:new Set(), pecas:{}, modo:'', peca:null, rev:null}; let relogios = [], luzT = 0, desvio = null, altTexto = 0;
  const rel = {depois(ms, f){ relogios.push(setTimeout(f, ms)); }, limpa(){ relogios.forEach(clearTimeout); relogios = []; }};
  const atual = () => P.cenas[P.n] || {};
  const cel = () => cena.clientWidth < 860;
  const ctx = P.ctx = {raiz, rel, cel, cena:atual, P,
    // a tela inteira acende com a cor do fole: azul abrindo, laranja fechando, lilás no acerto
    luz(d, ms=1200){ raiz.dataset.luz = d; clearTimeout(luzT); if(ms) luzT = setTimeout(()=>{ raiz.dataset.luz = ''; }, ms); },
    diz(html, ok){ const p = texto.querySelector('.cn-pq'); if(!p) return; p.className = 'cn-pq' + (ok===false ? ' nao' : '') + (html ? ' on' : ''); p.innerHTML = html || ''; if(texto.offsetHeight!==altTexto && (cel() || cena.dataset.forma==='cima')) encaixa(); altTexto = texto.offsetHeight; },
    feito(){ if(atual().exige && !P.ok.has(P.n)){ P.ok.add(P.n); if(!P.rev && P.cenas.every((s, k)=>!s.exige || P.ok.has(k))) cfg.concluir(P.i); } botoes(); },
    // um botão debaixo do texto ("Ouvir") ou uma fila de escolhas
    acao(rot, f, ico='ouvir'){ const b = cnEl('button', 'cn-bt cn-acao', (ico ? cnTocar(CN_ICO[ico]) : '') + `<span>${rot}</span>`); b.onclick = f; texto.querySelector('.cn-acoes').append(b); return b; },
    escolhas(rots, k, f){ const d = cnEl('div', 'cn-escolhas'); rots.forEach((r, i)=>{ const b = cnEl('button', 'cn-chip', r); b.onclick = ()=>{ marca(i); f(i); }; d.append(b); });
      const marca = i=>[...d.children].forEach((b, j)=>{ b.classList.toggle('on', i===j); b.setAttribute('aria-pressed', String(i===j)); }); marca(k); texto.querySelector('.cn-acoes').append(d); return marca; },
    // o espaço que sobra para a peça, em px. forma 'lado': ao lado do texto; 'cima': embaixo dele; 'sangra': até a borda
    area(forma){
      const W = cena.clientWidth, H = cena.clientHeight, r = texto.getBoundingClientRect(), c = cena.getBoundingClientRect(), fundo = r.bottom - c.top + cena.scrollTop, ao = forma || cena.dataset.forma;
      const min = (atual().min || CN_MIN[atual().v] || 0)*(cel() ? 1 : .7), medida = (x, y, w, h)=>{ const hh = Math.max(h, min); caixa.style.height = y + hh > H + 1 ? y + hh + 8 + 'px' : ''; return {x, y, w, h:hh}; };
      if(cel()){ const s = ao==='sangra' ? 0 : 12, y = fundo + 12; return medida(s, y, W - 2*s, H - y - (s ? 8 : 0)); }
      if(ao==='cima'){ const y = fundo + 20, m = Math.max(24, W*.045); return medida(m, y, W - 2*m, H - y - 20); }
      if(ao==='sangra') return medida(W*.4, 0, W*.6, H);
      return medida(W*.4, H*.04, W*.57, H*.92);
    }};
  function encaixa(){ // a peça da vez ocupa o espaço que o texto deixou
    if(P.modo!=='cena' || !P.peca || !cena.clientWidth) return; const {el, api} = P.peca, a = ctx.area();
    if(api.caixa) Object.assign(el.style, {left:a.x + 'px', top:a.y + 'px', width:a.w + 'px', height:a.h + 'px'});
    if(api.ajusta) api.ajusta(a);
    rola();
  }
  // há mais embaixo: o fim da cena esmaece até a pessoa rolar
  function rola(){ cena.classList.toggle('mais', cena.scrollHeight - cena.clientHeight - cena.scrollTop > 6); }
  cena.addEventListener('scroll', rola, {passive:true});
  function altura(){ // do fim das abas até o fim da janela
    if(!raiz.offsetParent) return; let topo = 0; // pelo layout, e não pelo que está na tela: a aba entra deslizando
    for(let e = raiz; e; e = e.offsetParent) topo += e.offsetTop;
    raiz.style.setProperty('--cn-topo', topo + 'px');
  }
  const vigia = new ResizeObserver(()=>{ raiz.classList.add('ja'); altura(); encaixa(); requestAnimationFrame(()=>requestAnimationFrame(()=>raiz.classList.remove('ja'))); });
  vigia.observe(cena); window.addEventListener('resize', altura);

  function botoes(){
    const s = atual(), nx = q('.cn-prox'), falta = s.exige && !P.ok.has(P.n) && (P.rev || !cfg.feito(P.i)), ultRev = P.rev && P.n===P.cenas.length - 1;
    nx.hidden = !!s.fim && !desvio; nx.textContent = desvio ? t('Voltar à pergunta') : falta ? t('Pular') : ultRev ? t(P.rev.aula ? 'Ir para a aula' : 'Voltar às aulas') : t('Continuar');
    q('.cn-volta').disabled = P.n===0;
  }
  function pregas(){
    const L = q('.cn-pregas'); L.innerHTML = '';
    P.cenas.forEach((s, i)=>{ const b = cnEl('button', i < P.n ? 'foi' : i===P.n ? 'aqui' : ''), h = tituloCena(s);
      b.setAttribute('aria-label', t('Cena {} de {}', i+1, P.cenas.length) + ': ' + h); b.title = h; if(i===P.n) b.setAttribute('aria-current', 'step'); b.onclick = ()=>P.vai(i); L.append(b); });
  }
  const tituloCena = s => s.fim ? t('Fim da aula') : s.h ? s.h() : cnRico(cnTexto(s.t).split('|')[0]).replace(/<[^>]+>/g, '');
  // a luz do fundo anda com a aula (e muda de lugar com a forma da cena); as pregas abrem um pouco a cada cena
  function fundo(s){ const k = P.cenas.length > 1 ? P.n/(P.cenas.length - 1) : 0, f = cena.dataset.forma, x = cel() ? 12 + 76*k : f==='lado' ? 60 + 14*Math.sin(P.n*2.1) : f==='sangra' ? 78 : f==='todo' ? 88 : 18 + 64*k, y = cel() ? 66 : f==='lado' ? 50 + 12*Math.cos(P.n*1.7) : f==='sangra' ? 50 : f==='todo' ? 30 : 74;
    const st = raiz.style; st.setProperty('--lx', x.toFixed(1) + '%'); st.setProperty('--ly', y.toFixed(1) + '%'); st.setProperty('--prega', (s.fim && !P.rev ? 96 : 16 + 56*k).toFixed(1) + 'px'); }
  function mostra(){
    rel.limpa(); cnVozPara(); cnVerbeteFecha(raiz); cnMicSolta(); const s = atual(); ctx.luz('', 0);
    let [h, p, dica] = cnTexto(s.t).split('|'); if(s.h){ p = s.p ? s.p() : ''; dica = s.d ? s.d() : ''; h = s.h(); } if(s.o && s.o.passos) dica = ' ';
    const faltam = s.fim && !cfg.feito(P.i) ? P.cenas.map((x, k)=>x.exige && !P.ok.has(k) ? k : -1).filter(k=>k >= 0) : [];
    if(faltam.length){ h = t('Quase lá.'); p = cfg.falta ? cfg.falta() : t(faltam.length===1 ? 'Falta uma resposta para esta aula contar como feita.' : 'Faltam {} respostas para esta aula contar como feita.', faltam.length); }
    cena.dataset.forma = s.f || (CN_FORMA[s.v] || (()=>'lado'))(s.o || {}); cena.dataset.peca = s.v; cena.dataset.perg = s.h ? '1' : ''; cena.scrollTop = 0; fundo(s);
    texto.innerHTML = `<h3 class="cn-h${h.length > 38 && !s.fim ? ' longo' : ''}">${h.split(' ').map((w, i)=>`<span style="--i:${i}">${cnRico(w)}</span>`).join(' ')}</h3>${p ? `<p class="cn-p">${cnRico(p)}</p>` : ''}
      <div class="cn-fala${s.fim ? ' vazia' : ''}">${dica ? `<p class="cn-dica">${cnRico(dica)}</p>` : ''}<p class="cn-pq"></p></div><div class="cn-acoes"></div>`;
    const cp = texto.querySelector('.cn-p'); if(cp && !s.fim && s.v!=='lab' && s.v!=='teste') cnGlossario(cp, 1, h);
    if(P.rev && P.n===0 && P.rev.aula){ const b = cnEl('button', 'cn-bt', t('Ir direto para a aula')); b.onclick = P.rev.depois; texto.querySelector('.cn-acoes').append(b); }
    const ant = !P.rev && P.n===0 && cfg.antes && cfg.antes(P.i); if(ant){ const b = cnEl('button', 'cn-bt', ant[0]); b.onclick = ant[1]; texto.querySelector('.cn-acoes').append(b); }
    if(s.fim){
      const A = texto.querySelector('.cn-acoes'), ult = P.i===cfg.total-1;
      if(faltam.length){ const b = cnEl('button', 'cn-bt', t(cfg.falta ? 'Voltar ao teste' : 'Voltar às perguntas')); b.onclick = ()=>P.vai(faltam[0]); A.append(b); }
      else { const b = cnEl('button', 'btn-vai', `<span>${ult ? t('Ver todas as aulas') : `${t('Próxima')}: ${cfg.titulo(P.i+1)}`}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg>`); b.onclick = ()=>ult ? P.lista() : revAntes(P, P.i+1); A.append(b); }
      [...cfg.pratica(P.i), (cfg.ponte || (()=>null))(P.i)].filter(Boolean).forEach(([nome, f])=>{ const b = cnEl('button', 'cn-bt', nome); b.onclick = f; A.append(b); });
    }
    let pc = P.pecas[s.v];
    if(!pc){ const el = cnEl('div', 'cn-peca cn-' + s.v); caixa.append(el); pc = P.pecas[s.v] = {el, api:CN_PECAS[s.v](el, ctx)}; }
    if(P.peca && P.peca!==pc && P.peca.api.sai) P.peca.api.sai();
    P.peca = pc; for(const k in P.pecas) P.pecas[k].el.classList.toggle('on', P.pecas[k]===pc);
    pc.api.mostra(s.o || {}, s); if(!cnMic.f) cnMicDesliga(); altTexto = texto.offsetHeight; encaixa(); pregas(); botoes();
    const rot = P.rev ? t('Aquecimento: {} de {}', P.n+1, P.cenas.length) : cfg.rotulo(P.i); raiz.dataset.rev = P.rev ? '1' : '';
    q('.cn-lista').innerHTML = cnTocar(CN_ICO.lista) + `<span>${rot}</span>`; q('.cn-lista').setAttribute('aria-label', `${t('Todas as aulas')}. ${rot}`);
    q('.cn-voz').innerHTML = cnTocar(CN_ICO.voz) + `<span>${t('Ouvir o texto')}</span>`; q('.cn-voz').title = t('Ouvir o texto'); q('.cn-voz').setAttribute('aria-label', t('Ouvir o texto')); cnVozBotoes();
    q('.cn-aa').innerHTML = '<b>A</b><b>A</b>'; q('.cn-aa').setAttribute('aria-label', t('Tamanho da letra')); q('.cn-aa').title = t('Tamanho da letra');
    q('.cn-abre-ler').innerHTML = cnTocar(CN_ICO.ler) + `<span>${t('Texto completo')}</span>`; q('.cn-abre-ler').title = t('Texto completo');
    q('.cn-volta').innerHTML = cnTocar(CN_ICO.volta); q('.cn-volta').setAttribute('aria-label', t('Voltar'));
    if(!P.rev) store.set('cenas', {...store.get('cenas', {}), [cfg.tipo]:{i:P.i, n:P.n}});
  }
  function modo(m){ if(m!=='cena'){ cnVozPara(); cnMicDesliga(); } cnVerbeteFecha(raiz); P.modo = m; raiz.dataset.modo = m; document.body.dataset.cena = m; q('.cn-ler').hidden = m!=='ler'; q('.cn-rol').hidden = m!=='rol'; if(m!=='cena') rel.limpa(); altura(); }
  Object.assign(P, {
    abre(i, n=0){ if(P.peca && P.peca.api.sai) P.peca.api.sai(); P.rev = null; raiz.style.setProperty('--ida', 1); P.i = cnLim(i, 0, cfg.total-1); P.ok = new Set(); desvio = null; altTexto = 0; cfg.aoAbrir && cfg.aoAbrir(P.i, P);
      P.cenas = cfg.cenas(P.i); P.n = cnLim(n, 0, P.cenas.length-1); modo('cena'); mostra(); window.scrollTo(0, 0); },
    // o aquecimento: perguntas de aulas já feitas; depois() abre a aula nova ou volta à lista
    revisa(itens, depois, aula){ const cenas = itens.map(x=>x.cena()).filter(Boolean); if(!cenas.length){ depois(); return; }
      if(P.peca && P.peca.api.sai) P.peca.api.sai(); P.rev = {itens, depois, aula}; P.ok = new Set(); desvio = null; altTexto = 0; P.cenas = cenas; P.n = 0; modo('cena'); mostra(); window.scrollTo(0, 0); },
    vai(n){ if(desvio != null){ n = desvio; desvio = null; } if(P.rev && n >= P.cenas.length){ P.rev.depois(); return; } n = cnLim(n, 0, P.cenas.length-1); if(n===P.n && P.modo==='cena') return; raiz.style.setProperty('--ida', n < P.n ? -1 : 1); P.n = n; modo('cena'); mostra(); },
    // vai a outra cena e volta depois ("Ver no laboratório")
    desvia(n){ const de = P.n; desvio = null; P.vai(n); desvio = de; botoes(); },
    // mudou o idioma ou o nome das notas
    redesenha(){ if(!raiz.offsetParent){ P.velho = true; return; } if(P.modo==='rol'){ P.lista(); return; } const ler = P.modo==='ler'; P.cenas = P.rev ? P.rev.itens.map(x=>x.cena()).filter(Boolean) : cfg.cenas(P.i); P.modo = 'cena'; mostra(); modo(ler ? 'ler' : 'cena'); if(ler) P.ler(); },
    lista(){ if(P.rev){ P.rev = null; P.cenas = []; } modo('rol'); cnLista(P, q('.cn-rol')); window.scrollTo(0, 0); },
    ler(){ modo('ler'); cnLer(P, q('.cn-ler')); window.scrollTo(0, 0); },
    fecha(){ if(!P.cenas.length) P.abre(P.i); else { modo('cena'); encaixa(); } },
    sai(){ rel.limpa(); cnVozPara(); cnMicDesliga(); if(P.peca && P.peca.api.sai) P.peca.api.sai(); },
    titulo:s=>tituloCena(s),
    volta(){ document.body.dataset.cena = P.modo; if(P.velho){ P.velho = false; P.redesenha(); return; } if(P.modo==='cena' && P.cenas.length && P.peca && P.peca.api.volta) P.peca.api.volta(); altura(); encaixa(); }, // a aba abriu de novo
    encaixa, altura, botoes, atual});
  q('.cn-prox').onclick = ()=>P.vai(P.n+1); q('.cn-volta').onclick = ()=>P.vai(P.n-1);
  q('.cn-lista').onclick = ()=>P.lista(); q('.cn-abre-ler').onclick = ()=>P.ler();
  q('.cn-voz').onclick = e=>cnVozLe([...texto.querySelectorAll('.cn-h,.cn-p,.cn-pq.on,.cn-dica')].filter(x=>getComputedStyle(x).visibility!=='hidden' && x.textContent.trim()), e.currentTarget);
  q('.cn-aa').onclick = ()=>{ cnLetra((cnLeitura.letra % 3) + 1); encaixa(); };
  raiz.addEventListener('click', e=>{ const g = e.target.closest('.cn-termo'); if(g) cnVerbete(raiz, g); else if(!e.target.closest('.cn-verbete')) cnVerbeteFecha(raiz); });
  raiz.addEventListener('click', e=>{ const b = e.target.closest('.cn-toca'); if(!b) return; const ms = b.dataset.ms.split(',').map(Number);
    cnSom(ms, 0, ms.length > 1 ? 1.2 : .8); b.classList.add('on'); setTimeout(()=>b.classList.remove('on'), 700);
    if(P.modo==='cena'){ ctx.luz('open', 900); if(P.peca && P.peca.api.toca) P.peca.api.toca(ms); } });
  document.addEventListener('keydown', e=>{
    if(!raiz.offsetParent || e.ctrlKey || e.metaKey || e.altKey || ['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName) || document.querySelector('dialog[open]') || e.target.closest('#subnav')) return;
    if(e.key==='Escape' && raiz.querySelector('.cn-verbete')){ cnVerbeteFecha(raiz); return; }
    if(e.key==='Escape' && P.modo!=='cena' && P.cenas.length){ P.fecha(); return; }
    if(P.modo!=='cena') return;
    if(e.key==='ArrowRight' && !q('.cn-prox').hidden){ e.preventDefault(); P.vai(P.n+1); } else if(e.key==='ArrowLeft'){ e.preventDefault(); P.vai(P.n-1); }
    else if(e.code==='Space' && !e.target.closest('button,a,[tabindex]') && P.peca && P.peca.api.viraFole){ e.preventDefault(); if(!e.repeat) P.peca.api.viraFole(); }
  });
  cnLetra(cnLeitura.letra); cnPalcos.push(P); return P;
}

/* ---------- o tamanho da letra e o papel claro (guardados, valem nas duas abas) ---------- */
const cnLeitura = Object.assign({letra:1, noite:false}, store.get('leitura', {}));
function cnLetra(n){ cnLeitura.letra = n; store.set('leitura', cnLeitura); document.documentElement.dataset.letra = n; $$('.cn-tam').forEach(b=>b.setAttribute('aria-pressed', String(+b.dataset.l===n))); }

/* ---------- todas as aulas: o bandoneon abre um pouco a cada aula feita ---------- */
function cnLista(P, el){
  const c = P.cfg, devidas = revDevidas(c), feitas = Array.from({length:c.total}, (_, i)=>c.feito(i)).filter(Boolean).length, salvo = (store.get('cenas', {})[c.tipo]) || {};
  let i0 = salvo.i ?? 0; if(c.feito(i0)){ const k = Array.from({length:c.total}, (_, i)=>i).find(i=>!c.feito(i)); i0 = k ?? 0; }
  el.innerHTML = `<div class="cn-rol-lado"><h3 class="cn-h">${c.tit()}</h3><p class="cn-p">${feitas ? t('{} de {} feitas.', feitas, c.total) + ' ' : ''}${t('O bandoneon abre um pouco a cada aula que você termina.')}</p>
    <button type="button" class="btn-vai cn-segue"><span>${t(salvo.i==null ? 'Começar' : 'Continuar')}: ${c.titulo(i0)}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>${devidas.length ? `<button type="button" class="cn-bt cn-revisa">${devidas.length===1 ? t('Revisar uma pergunta') : t('Revisar {} perguntas', devidas.length)}</button>` : ''}
    ${feitas ? `<p class="cn-rol-nota"><i class="cn-lamp" style="--v:.35" aria-hidden="true"></i>${t('A luz de cada aula enfraquece com os dias. Revisar acende de novo.')}</p>` : ''}<div class="cn-rol-band" aria-hidden="true"></div></div>
    <div class="cn-rol-itens">${c.grupos().map(g=>`${g.t ? `<h4>${g.t}</h4>` : ''}<ol>${g.itens.map(i=>`<li><button type="button" data-i="${i}" class="${c.feito(i) ? 'feito' : ''}${i===i0 ? ' atual' : ''}"${i===i0 ? ' aria-current="true"' : ''}><i>${i+1}</i><span>${c.titulo(i)}</span>${c.feito(i) ? `<em>${t(devidas.includes(i) ? 'rever hoje' : 'feita')}</em><i class="cn-lamp" style="--v:${revLuz(c.id(i)).toFixed(2)}" aria-hidden="true"></i>` : ''}</button></li>`).join('')}</ol>`).join('')}</div>`;
  el.querySelector('.cn-segue').onclick = ()=>revAntes(P, i0, salvo.i===i0 && !c.feito(i0) ? salvo.n : 0);
  const rv = el.querySelector('.cn-revisa'); if(rv) rv.onclick = ()=>P.revisa(revItens(P, devidas), ()=>P.lista());
  el.querySelectorAll('[data-i]').forEach(b=>{ b.onclick = ()=>P.abre(+b.dataset.i); });
  const band = criarBandoneon(el.querySelector('.cn-rol-band')); band.abrir(.04, 0); setTimeout(()=>band.abrir(.04 + .94*feitas/c.total, 1400), 250);
}

/* ---------- o texto completo, em papel claro, com as notas que tocam ---------- */
// Uma sequência de notas escrita no texto ("Dó, Mi, Sol", "Fá♯ e Sol♭") vira botões; cada nota soa acima da anterior.
// Nota sozinha só vira botão com a oitava junto (Dó4): em inglês "A" é artigo e em espanhol "Si" também é "se".
function cnNotasDoTexto(raiz){
  const NOM = {pt:['Dó','Ré','Mi','Fá','Sol','Lá','Si'], es:['Do','Re','Mi','Fa','Sol','La','Si'], en:['C','D','E','F','G','A','B']}[state.lang], n = `(?:${NOM.join('|')})[♯♭]?`;
  const fim = '(?![A-Za-zÀ-ÿ0-9♯♭])', re = new RegExp(`(?<![A-Za-zÀ-ÿ])(?:${n}(?:(?:, | ?[-–·] ?| e | y | and |, and )${n})+${fim}|${n}\\d(?![\\d:]))`, 'g'), um = new RegExp(`${n}\\d?`, 'g');
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), nos = []; for(let x=w.nextNode(); x; x=w.nextNode()) if(!x.parentNode.closest('a,code,button')) nos.push(x);
  nos.forEach(no=>{
    re.lastIndex = 0; if(!re.test(no.nodeValue)) return; const f = cnEl('span'), grave = /f[áa]\s*,?|bass/i.test((no.parentNode.previousSibling || {}).textContent || '') && /linhas|líneas|lines|bass|clave de f/i.test((no.parentNode.previousSibling || {}).textContent || '');
    f.innerHTML = no.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(re, tr=>{ let ant = grave ? 40 : 59;
      return tr.replace(um, x=>{ const l = NOM.findIndex(k=>x.startsWith(k) && !/^[A-Za-zÀ-ÿ]/.test(x.slice(k.length))), a = /♯/.test(x) ? 1 : /♭/.test(x) ? -1 : 0, o = x.match(/\d$/);
        let m = (o ? (+o[0]+1)*12 : 0) + T_NAT[l] + a; if(!o) while(m < ant) m += 12; ant = m; return `<button type="button" class="cn-toca" data-ms="${m}">${x}</button>`; }); });
    no.replaceWith(...f.childNodes);
  });
}
function cnLer(P, el){
  const c = P.cfg, i = P.i; el.dataset.noite = cnLeitura.noite ? '1' : '';
  el.innerHTML = `<div class="cn-ler-barra"><button type="button" class="cn-bt cn-ler-sai">${cnTocar(CN_ICO.volta)}<span>${t('Voltar à aula')}</span></button><span class="cn-esp"></span>
      ${[1,2,3].map(n=>`<button type="button" class="cn-tam" data-l="${n}" aria-label="${t(n===1 ? 'Letra normal' : n===2 ? 'Letra maior' : 'Letra bem maior')}" aria-pressed="${cnLeitura.letra===n}">A</button>`).join('')}
      <button type="button" class="cn-noite" aria-pressed="${cnLeitura.noite}">${t('Noite')}</button>
      <button type="button" class="cn-voz" aria-pressed="false" hidden>${cnTocar(CN_ICO.voz)}<span>${t('Ouvir o texto')}</span></button></div>
    <div class="cn-ler-corpo"><header><p>${c.rotulo(i)}</p><h3>${c.titulo(i)}</h3><p class="cn-ler-dica">${t('As notas sublinhadas tocam.')}</p></header><article>${c.completo(i)}</article></div>
    <nav class="cn-ler-nav">${i ? `<button type="button" data-p="-1"><small>${t('Anterior')}</small>${c.titulo(i-1)}</button>` : '<span></span>'}${i < c.total-1 ? `<button type="button" data-p="1"><small>${t('Próxima')}</small>${c.titulo(i+1)}</button>` : ''}</nav>`;
  const art = el.querySelector('article'); cnNotasDoTexto(art); cnGlossario(art, 8, c.titulo(i)); cnVozBotoes(); el.querySelector('.cn-ler-dica').hidden = !art.querySelector('.cn-toca');
  el.querySelector('.cn-ler-sai').onclick = ()=>P.fecha(); el.querySelector('.cn-voz').onclick = e=>cnVozLe([...art.querySelectorAll('p,li,h4')].filter(x=>x.textContent.trim()), e.currentTarget);
  el.querySelectorAll('.cn-tam').forEach(b=>{ b.onclick = ()=>cnLetra(+b.dataset.l); });
  el.querySelector('.cn-noite').onclick = e=>{ cnLeitura.noite = !cnLeitura.noite; store.set('leitura', cnLeitura); el.dataset.noite = cnLeitura.noite ? '1' : ''; e.currentTarget.setAttribute('aria-pressed', String(cnLeitura.noite)); };
  el.querySelectorAll('[data-p]').forEach(b=>{ b.onclick = ()=>{ P.abre(i + +b.dataset.p); P.ler(); }; });
}

/* ================== As peças ================== */
// cada uma é (el, ctx) → {mostra(opções, cena), ajusta?(área), caixa?, toca?(notas), sai?(), viraFole?()}.
// caixa:true = o palco posiciona o elemento na área livre; sem ela, a peça enche o palco e usa a área nas contas.
// altura mínima de cada peça no celular (com letra grande, a cena rola)
const CN_MIN = {fole:200, teclas:250, pauta:200, mapa:300, faixas:240, palavras:260, barras:150, batida:170, onda:150, forca:170, nomes:180};
const CN_PECAS = {}, CN_FORMA = {barras:()=>'cima', batida:()=>'cima', onda:()=>'cima', forca:()=>'cima', faixas:()=>'sangra', palavras:()=>'sangra',
  teclas:o=>['escada','fila','piano'].includes(o.arr) || o.mao==='duas' ? 'cima' : 'lado'};
const cnChaveFole = (dir, f) => { const d = cnEl('div', 'cn-seg cn-seg-fole'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', t('Fole'));
  for(const k of ['open','close']){ const b = cnEl('button', k, dirLabel(k)); b.onclick = ()=>{ if(d.dataset.dir!==k) f(k); }; d.append(b); }
  d.marca = v=>{ d.dataset.dir = v; [...d.children].forEach(b=>b.setAttribute('aria-pressed', String(b.classList.contains(v)))); }; d.marca(dir); return d; };

// O bandoneon que se puxa: arrastar abre e fecha; um toque (ou Enter) faz o movimento sozinho.
// o: {ab: abertura inicial, demo:[[abertura, ms, nota ou null], …], rot: nome do botão da demonstração, partes:[{t, d, k}]}
CN_PECAS.fole = (el, ctx)=>{
  el.innerHTML = '<button type="button" class="cn-puxa"><span class="cn-band"></span></button><div class="cn-visor" aria-live="polite"></div><div class="cn-partes"></div>';
  const bt = el.firstElementChild, visor = el.children[1], partes = el.children[2], band = criarBandoneon(bt.firstElementChild);
  let g = null, dir = '', soou = 0, preso = 0;
  const par = () => state.layout.right.find(b=>b.open===69) || state.layout.right[0];
  const ve = (d, m)=>{ el.style.setProperty('--cor', `var(--${d})`); visor.className = 'cn-visor ' + d; visor.innerHTML = m==null ? `<span>${t('Só ar, sem som')}</span>` : `<b>${noteName(m)}</b><span>${dirLabel(d)}</span>`; ctx.luz(m==null ? '' : d, 1400); };
  const toca = d=>{ const b = par(), n = performance.now(); if(d!==dir || n - soou > 850){ dir = d; soou = n; cnSom([b[d]], 0, .95); ve(d, b[d]); } };
  const sozinho = ()=>{ const abre = band.abertura() < .5; dir = ''; toca(abre ? 'open' : 'close'); band.abrir(abre ? .98 : .06, 1500); };
  bt.onpointerdown = e=>{ const r = bt.getBoundingClientRect(); g = {x:e.clientX, ult:e.clientX, ab:band.abertura(), lado:e.clientX < r.left + r.width/2 ? -1 : 1, w:r.width*.3, andou:false}; try{ bt.setPointerCapture(e.pointerId); }catch(_){} };
  bt.onpointermove = e=>{ if(!g) return; const dx = (e.clientX - g.x)*g.lado, passo = (e.clientX - g.ult)*g.lado; if(Math.abs(dx) > 6) g.andou = true; if(!g.andou || Math.abs(passo) < 2) return;
    ctx.rel.limpa(); const v = cnLim(g.ab + dx/g.w, .02, 1), antes = band.abertura(); g.ult = e.clientX; if(Math.abs(v - antes) < .002) return; band.abrir(v, 0); toca(v > antes ? 'open' : 'close'); };
  bt.onpointerup = bt.onpointercancel = ()=>{ preso = g && g.andou; g = null; };
  bt.onclick = ()=>{ if(preso){ preso = 0; return; } ctx.rel.limpa(); sozinho(); };
  return {
    sozinho,
    toca(ms){ ve('open', ms[0]); band.abrir(cnLim(band.abertura() + .2, 0, 1), 700); },
    ajusta(a){ Object.assign(el.style, {left:a.x + 'px', top:a.y + 'px', width:a.w + 'px', height:a.h + 'px'}); },
    mostra(o, s){
      bt.setAttribute('aria-label', t('Abrir e fechar o fole')); el.style.setProperty('--cor', 'var(--open)'); visor.className = 'cn-visor'; visor.innerHTML = ''; dir = ''; delete el.dataset.parte;
      partes.innerHTML = ''; el.classList.toggle('com-partes', !!o.partes); ctx.rel.depois(60, ()=>band.abrir(s.fim ? 1 : o.ab ?? .3, s.fim ? 1800 : 900));
      (o.partes || []).forEach(p=>{ const b = cnEl('button', 'cn-chip', cnTexto(p.t)); b.onclick = ()=>{ [...partes.children].forEach(x=>{ x.classList.toggle('on', x===b); x.setAttribute('aria-pressed', String(x===b)); }); el.dataset.parte = p.k; ctx.rel.limpa(); visor.className = 'cn-visor';
        ctx.diz(cnRico(cnTexto(p.d))); if(p.som) cnSom(p.som, 0, 1.2); if(p.k==='valvula' || p.k==='fole') band.abrir(band.abertura() < .5 ? .95 : .15, 1600); }; partes.append(b); });
      if(o.demo) ctx.acao(t('Ouvir'), ()=>{ ctx.rel.limpa(); let em = 0; ctx.diz(''); band.abrir(o.demo[0][0], 0);
        o.demo.slice(1).forEach(([v, ms, m, msg], k)=>{ const antes = o.demo[k][0], d = v > antes ? 'open' : 'close'; ctx.rel.depois(em, ()=>{
          if(v===antes) visor.className = 'cn-visor'; else { band.abrir(v, ms); ve(d, m); } if(m) cnSom([m], 0, ms/1000*.95); if(msg) ctx.diz(cnRico(cnTexto(msg))); }); em += ms; }); });
    }};
};

// O mapa da viagem (Krefeld → Rio da Prata) e a pergunta respondida nele. o: {de, ate (0 a 1)} ou, com a pergunta, os países
const CN_LUGAR = {krefeld:[6.57,51.33], prata:[-57.4,-34.8]}, CN_PAISES = [[-65,-32,1],[10.4,51.2,1],[12.6,42.6,0],[-56,-32.8,0]]; // na ordem das opções da pergunta
CN_PECAS.mapa = (el, ctx)=>{
  let W = 0, H = 0, k = 0, raf = 0, quiz = false; const px = (lo, la)=>[lo*.86, -la];
  const pontos = CN_TERRA.map(([la, xs])=>xs.map(x=>{ const p = px(x, la); return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}h0`; }).join('')).join('');
  el.innerHTML = `<svg aria-hidden="true"><g><path class="cm-terra" d="${pontos}"/></g><path class="cm-rota"/><path class="cm-feito"/><circle class="cm-aura" r="26"/><circle class="cm-luz" r="8"/></svg>
    <div class="cm-lugar"></div><div class="cm-lugar"></div>${CN_PAISES.map(p=>`<button type="button" class="cm-pais${p[2] ? ' esq' : ''}" hidden></button>`).join('')}`;
  const svg = el.firstElementChild, gr = svg.querySelector('g'), rota = svg.querySelector('.cm-rota'), feito = svg.querySelector('.cm-feito'), luzes = svg.querySelectorAll('circle'), lug = el.querySelectorAll('.cm-lugar'), pais = el.querySelectorAll('.cm-pais');
  const poe = v=>{ k = v; if(!W) return; const L = rota.getTotalLength(), p = rota.getPointAtLength(L*k); feito.style.strokeDasharray = `${L*k} ${L}`; luzes.forEach(c=>{ c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); });
    lug[0].classList.toggle('on', !quiz && k < .5); lug[1].classList.toggle('on', !quiz && k > .9); };
  return {
    ajusta(){
      W = el.clientWidth; H = el.clientHeight; if(!W || !H) return; const a = ctx.area(), f = ctx.cel() ? {l:.4, r:.76} : {l:.44, r:.82}, s = Math.min((f.r - f.l)*W/66, a.h/96), cx = (f.l + f.r)/2*W, cy = a.y + a.h/2, o = px(-24, 9);
      const tela = (lo, la)=>{ const p = px(lo, la); return [cx + (p[0] - o[0])*s, cy + (p[1] - o[1])*s]; };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); gr.setAttribute('transform', `translate(${cx - o[0]*s} ${cy - o[1]*s}) scale(${s})`);
      const A = tela(...CN_LUGAR.krefeld), B = tela(...CN_LUGAR.prata), cam = `M${A}C${tela(-24, 40)} ${tela(-26, -14)} ${B}`; rota.setAttribute('d', cam); feito.setAttribute('d', cam);
      [A, B].forEach((p, i)=>{ lug[i].style.left = p[0] + 'px'; lug[i].style.top = p[1] + 'px'; }); CN_PAISES.forEach((p, i)=>{ const q = tela(p[0], p[1]); pais[i].style.left = q[0] + 'px'; pais[i].style.top = q[1] + 'px'; }); poe(k); },
    mostra(o){
      cancelAnimationFrame(raf); quiz = !!o.ops; el.classList.toggle('quiz', quiz); (o.lugares || []).forEach((l, i)=>{ const [b, s] = cnTexto(l).split('|'); lug[i].innerHTML = `<b>${b}</b><span>${s}</span>`; });
      pais.forEach((b, i)=>{ b.hidden = !quiz; b.className = 'cm-pais' + (CN_PAISES[i][2] ? ' esq' : ''); if(!quiz) return; b.innerHTML = `<i></i>${o.ops[i]}`; b.onclick = ()=>{ const ok = i===o.a; b.classList.add(ok ? 'certo' : 'nao'); if(!ok) setTimeout(()=>b.classList.remove('nao'), 1600); o.responde(ok, i); }; });
      if(quiz) return; if(!o.ate || movReduzido()){ poe(o.ate || 0); return; }
      const t0 = performance.now(), f = n=>{ const x = cnLim((n - t0)/2600, 0, 1); poe((x < .5 ? 2*x*x : 1 - (-2*x + 2)**2/2)*o.ate); if(x < 1) raf = requestAnimationFrame(f); }; poe(0); raf = requestAnimationFrame(f);
    }, sai(){ cancelAnimationFrame(raf); }};
};

// Palavras enormes que respiram (nomes para ouvir). o: {l:[…]}
CN_PECAS.nomes = el => ({caixa:true, mostra(o){ el.innerHTML = `<ul style="--n:${o.l.length}">${o.l.map((x, i)=>`<li style="--i:${i}">${cnTexto(x)}</li>`).join('')}</ul>`; }});

// A resposta em faixas que enchem a tela. o: {ops, a, ordem:[posições das opções], som:[o que cada opção toca], responde(ok, i)}
CN_PECAS.faixas = el => ({caixa:true, mostra(o){ el.innerHTML = ''; el.style.setProperty('--n', o.ops.length); el.classList.toggle('longas', o.ops.some(x=>x.length > 18));
  (o.ordem || o.ops.map((_, i)=>i)).forEach((i, j)=>{ const x = o.ops[i], b = cnEl('button', '', `<span>${x}</span>`); b.dataset.k = i; b.style.setProperty('--i', j); b.onclick = ()=>{ const ok = i===o.a; b.className = ok ? 'certo' : 'nao'; o.responde(ok, i); }; el.append(b); }); }});

// Uma lista de palavras grandes: tocar numa explica (e toca). o: {l:[{t, d, s:[[notas], …], curto}]}
CN_PECAS.palavras = (el, ctx) => ({caixa:true, mostra(o){ el.innerHTML = ''; el.style.setProperty('--n', o.l.length); el.classList.toggle('longas', o.l.some(x=>cnTexto(x.t).length > 18));
  o.l.forEach(x=>{ const b = cnEl('button', '', `<span>${cnTexto(x.t)}</span>`); b.setAttribute('aria-pressed', 'false'); b.onclick = ()=>{ [...el.children].forEach(y=>{ y.classList.toggle('on', y===b); y.setAttribute('aria-pressed', String(y===b)); });
    ctx.rel.limpa(); ctx.diz(cnRico(cnTexto(x.d))); vibrar('toque'); const p = x.curto ? .45 : 1; (x.s || []).forEach((ms, i)=>{ ctx.rel.depois(i*p*1000, ()=>{ cnSom(ms, 0, x.curto ? .14 : p*.9); ctx.luz('open', p*900); }); }); }; el.append(b); }); }});

// Partes que somam um todo. o: {f:[[{v: tamanho, r: rótulo, d: explicação, s:[notas], c:'on'|'vazio'}, …], …fileiras]}
CN_PECAS.barras = (el, ctx) => ({caixa:true, mostra(o){ el.innerHTML = ''; el.dataset.n = o.f.length;
  o.f.forEach((fila, j)=>{ const d = cnEl('div', 'cb-fila'); d.style.setProperty('--j', j); fila.forEach((p, i)=>{ const b = cnEl('button', p.c || '', `<span>${cnTexto(p.r)}</span>${p.u ? `<small>${cnTexto(p.u)}</small>` : ''}`); b.style.flexGrow = p.v; b.style.setProperty('--i', i);
    b.onclick = ()=>{ el.querySelectorAll('button').forEach(y=>y.classList.toggle('sel', y===b)); if(p.d) ctx.diz(cnRico(cnTexto(p.d))); vibrar('toque'); if(p.s){ cnSom(p.s, 0, p.dur || .8); ctx.luz('open', 800); } }; d.append(b); }); el.append(d); }); }});

// Um compasso em colunas: altura é força. o: {p: padrão de PATTERNS, l:[…8 {f:0-2, r, ms}] ou tempos:n (2, 3 ou 4), bpm, esc:[{t, …}]}
CN_PECAS.batida = (el, ctx)=>{
  let cols = [], bpm = 66;
  const bate = (c, quando=0)=>{ if(c.ms) (c.arr ? c.ms.forEach(m=>cnRampa(m, quando - .42, .45, .04, .8)) : cnSom(c.ms, quando, c.curta === false ? .4 : .12, c.f===2 ? .2 : .1)); else if(c.f) clickSound(ac().currentTime + .03 + quando, c.f===2); };
  const acende = i=>[...el.children].forEach((x, j)=>x.classList.toggle('agora', i===j));
  function toca(){ ctx.rel.limpa(); ac(); const passo = 60/bpm/(cols.length > 4 ? 2 : 1), voltas = cols.length > 4 ? 2 : 2, ini = cols[0].arr ? .5 : .05;
    for(let v=0; v<voltas; v++) cols.forEach((c, i)=>{ const em = ini + (v*cols.length + i)*passo; bate(c, em); ctx.rel.depois(em*1000 + 30, ()=>{ acende(i); if(c.f===2) ctx.luz('open', passo*700); }); });
    ctx.rel.depois((ini + voltas*cols.length*passo)*1000, ()=>acende(-1)); }
  function poe(o){
    bpm = o.bpm || 66; const P = o.p && PATTERNS[o.p];
    cols = o.tempos ? Array.from({length:o.tempos}, (_, i)=>({f:i ? 1 : 2, r:i+1})) : o.l ? o.l.map(x=>({...x, r:cnTexto(x.r)})) : ['1','e','2','e','3','e','4','e'].map((r, i)=>({r:state.lang==='es' && r==='e' ? 'y' : state.lang==='en' && r==='e' ? '&' : r, f:P.hits[i] || 0, ms:P.hits[i] ? [45,52,57] : null, arr:P.arrastre && i===0}));
    el.innerHTML = ''; cols.forEach((c, i)=>{ const b = cnEl('button', 'f' + c.f + (c.arr ? ' arr' : ''), `<i></i><span>${c.r}</span>`); b.onclick = ()=>{ if(!c.f) return; bate(c, c.arr ? .45 : 0); acende(i); ctx.rel.depois(260, ()=>acende(-1)); }; el.append(b); }); }
  return {caixa:true, mostra(o){ poe(o.esc ? {...o, ...o.esc[0]} : o); if(o.esc) ctx.escolhas(o.esc.map(x=>cnTexto(x.t)), 0, i=>{ poe({...o, ...o.esc[i]}); if(o.esc[i].d) ctx.diz(cnRico(cnTexto(o.esc[i].d))); toca(); }); ctx.acao(t('Ouvir'), toca); }};
};

// O desenho do som: cada nota é uma forma, a altura é o volume. o: {n:[{m, em, d, de, ate}], esc:[{t, d, n}]} (tempos em segundos)
CN_PECAS.onda = (el, ctx)=>{
  el.innerHTML = '<svg preserveAspectRatio="none" aria-hidden="true"></svg><i class="co-agulha"></i>'; const svg = el.firstElementChild, ag = el.lastElementChild; let N = [], tot = 1;
  const desenha = ()=>{ svg.setAttribute('viewBox', '0 0 1000 400'); svg.innerHTML = '<line x1="0" x2="1000" y1="200" y2="200" vector-effect="non-scaling-stroke"/>' + N.map(n=>{ const x = n.em/tot*1000, w = n.d/tot*1000, a = 12 + n.de*180, b = 12 + n.ate*180, r = Math.min(w*.18, 14);
    return `<path d="M${x} 200C${x} ${200-a} ${x+r*.4} ${200-a} ${x+r} ${200-a}L${x+w-r} ${200-b}C${x+w} ${200-b} ${x+w} ${200-b*.6} ${x+w} 200C${x+w} ${200+b*.6} ${x+w} ${200+b} ${x+w-r} ${200+b}L${x+r} ${200+a}C${x+r*.4} ${200+a} ${x} ${200+a} ${x} 200Z"/>`; }).join(''); };
  const toca = ()=>{ ctx.rel.limpa(); ac(); const ps = svg.querySelectorAll('path'); N.forEach((n, i)=>{ cnRampa(n.m, .05 + n.em, n.d, n.de, n.ate); ctx.rel.depois(n.em*1000 + 80, ()=>{ ps[i].classList.add('on'); ctx.luz('open', n.d*900); }); ctx.rel.depois((n.em + n.d)*1000 + 80, ()=>ps[i].classList.remove('on')); });
    ps.forEach(p=>p.classList.remove('on')); if(!movReduzido() && ag.animate) ag.animate([{left:'0%', opacity:1}, {left:'100%', opacity:1}], {duration:tot*1000, delay:80}); };
  const poe = n=>{ N = n; tot = Math.max(...n.map(x=>x.em + x.d)) + .05; desenha(); };
  el.onclick = toca;
  return {caixa:true, mostra(o){ poe(o.esc ? o.esc[0].n : o.n); if(o.esc) ctx.escolhas(o.esc.map(x=>cnTexto(x.t)), 0, i=>{ poe(o.esc[i].n); if(o.esc[i].d) ctx.diz(cnRico(cnTexto(o.esc[i].d))); toca(); }); ctx.acao(t('Ouvir'), toca); }};
};

// A força do fole, de pp a ff. o: {l:[{r, d}]}
CN_PECAS.forca = (el, ctx) => ({caixa:true, mostra(o){ el.innerHTML = ''; o.l.forEach((x, i)=>{ const v = (i + 1)/o.l.length, b = cnEl('button', '', `<i style="--v:${v}"></i><span>${cnTexto(x.r)}</span>`); b.onclick = ()=>{ [...el.children].forEach(y=>y.classList.toggle('on', y===b)); cnSom([57, 69], 0, 1.1, .03 + .17*v*v); ctx.luz('open', 1100); ctx.diz(cnRico(cnTexto(x.d))); vibrar('toque'); }; el.append(b); }); }});

// A pauta gigante; tocar numa nota toca o som. o: {clave:'sol'|'fa'|'dupla', n:['C4', …] ou [[…], […]] com duas, rot, arm, comp, esc:[{t, d, …}], fig(W)}
CN_PECAS.pauta = (el, ctx)=>{
  let o = {}, a = null;
  const uma = (clave, notas, w, h)=>{ // o desenho tem 168 de altura; a largura acompanha a tela
    const k = h/168, W = Math.max(210, w/k), arm = o.arm ? {acid:Math.sign(o.arm), n:Math.abs(o.arm)} : null, x0 = 104 + (arm ? arm.n*11 + 8 : 0) + (o.comp ? 28 : 0), g = notas.map(cnNota), soma = o.junto;
    const xs = soma ? g.map(()=>(x0 + W)/2) : xsT(g.length, x0 + 6, W, 110); if(o.fig) return pautaT({clave, W, compasso:o.comp, extra:o.fig(W, x0)});
    return pautaT({clave, W, armadura:arm, compasso:o.comp, notas:g.map((n, i)=>({d:n.d, acid:o.arm && !(o.mostra || []).includes(i) ? 0 : n.acid, bequadro:(o.beq || []).includes(i), x:xs[i], cls:'ms-' + n.m})), rotulos:o.rot===false || soma ? null : g.map(n=>nomeG(n))}); };
  const pinta = ()=>{ if(!a) return; const dupla = o.clave==='dupla', cs = dupla ? ['sol','fa'] : [o.clave || 'sol'], ns = dupla ? o.n : [o.n || []], arm = o.arm ? Math.abs(o.arm)*11 + 8 : 0,
      pede = 104 + arm + (o.comp ? 28 : 0) + Math.max(3, ...ns.map(x=>o.junto ? 1 : (x || []).length))*38, h = Math.min(a.h/cs.length, a.w*168/pede); // cada nome precisa de 38 de largura
    Object.assign(el.style, {left:a.x + 'px', top:a.y + (a.h - h*cs.length)/2 + 'px', width:a.w + 'px', height:h*cs.length + 'px'}); el.innerHTML = cs.map((c, i)=>uma(c, ns[i] || [], a.w, h)).join('');
    el.querySelectorAll('.nota').forEach(n=>{ const m = +(n.getAttribute('class').match(/ms-(\d+)/) || [])[1]; if(!m) return; n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); n.setAttribute('aria-label', noteName(m)); const f = ()=>{ api.toca(o.junto ? cs.flatMap((_, i)=>(ns[i] || []).map(x=>cnNota(x).m)) : [m]); cnSom(o.junto ? ns.flat().map(x=>cnNota(x).m) : [m], 0, 1); ctx.luz('open', 1000); const d = (o.diz || {})[m]; if(d) ctx.diz(cnRico(cnTexto(d))); };
      n.onclick = f; n.onkeydown = e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); f(); } }; }); };
  const seq = ()=>{ ctx.rel.limpa(); const ns = (o.clave==='dupla' ? o.n.flat() : o.n).map(x=>cnNota(x).m); if(o.junto){ api.toca(ns); cnSom(ns, 0, 1.4); return; } ns.forEach((m, i)=>ctx.rel.depois(i*430, ()=>{ api.toca([m]); cnSom([m], 0, .42); ctx.luz('open', 420); })); };
  const api = {
    toca(ms){ el.querySelectorAll('.nota').forEach(n=>n.classList.toggle('soa', ms.some(m=>n.classList.contains('ms-' + m)))); ctx.rel.depois(900, ()=>el.querySelectorAll('.nota.soa').forEach(n=>n.classList.remove('soa'))); },
    ajusta(x){ a = x; pinta(); },
    mostra(x){ o = x.esc ? {...x, ...x.esc[0]} : x; if(x.esc) ctx.escolhas(x.esc.map(y=>cnTexto(y.t)), 0, i=>{ o = {...x, ...x.esc[i]}; pinta(); if(x.esc[i].d) ctx.diz(cnRico(cnTexto(x.esc[i].d))); if(o.n) seq(); }); if(o.n && !x.mudo) ctx.acao(t('Ouvir'), seq); }};
  return api;
};

/* Os botões do bandoneon. No arranjo 'mapa' ficam no lugar de verdade (o mapa da pessoa); em 'escada', 'fila', 'piano' e 'torre'
   só as notas pedidas aparecem, voam para o lugar e continuam sendo os mesmos botões.
   o: {arr, mao:'right'|'left'|'duas', dir, n:['C4', …], luz:1 (acende n no mapa), fole:1, maos:1, passos (tarefa), conta:n,
       elos:'T S'|'semi', sub:[…], todas:[de, ate], esc:[{t, d, n, sub}], ouvir:'seq'|'acorde', aoTocar(m, ok, api),
       resp:{toca:[alturas, 0 = Dó], responde(ok, altura)} (a resposta é tocar)} */
CN_PECAS.teclas = (el, ctx)=>{
  let o = {}, dir = 'open', mao = 'right', modo = 'mapa', notas = [], K = {}, mapaDe = '', area = null, elos = [], segs = [], tar = null, conta = null, resp = null, registros = [];
  const placas = {left:cnEl('div', 'ct-placa'), right:cnEl('div', 'ct-placa')}; el.append(placas.left, placas.right);
  const nomeK = k => k.rot || noteName(k.m ?? k.b[dir]), midiK = k => k.m ?? k.b[dir];
  function cria(chave, b, h, m){ const e = cnEl('button', 'ct'), k = K[chave] = {e, b, h, m, rot:null}; const vai = ()=>toca(k); e.onpointerdown = ev=>{ if(ev.button) return; k.ja = 1; vai(); }; e.onclick = ()=>{ if(!k.ja) vai(); k.ja = 0; }; el.append(e); return k; }
  function monta(){ const id = JSON.stringify(state.layout); if(id===mapaDe) return; mapaDe = id; for(const c in K) K[c].e.remove(); K = {}; for(const h of ['left','right']) state.layout[h].forEach(b=>cria(h + b.id, b, h)); }
  const maos = () => mao==='duas' ? ['left','right'] : [mao];
  function acende(k, d=dir, ms=520){ k.e.classList.remove('open', 'close'); k.e.classList.add('soa', d); clearTimeout(k.t); k.t = setTimeout(()=>k.e.classList.remove('soa', 'open', 'close'), ms); }
  function marca(k, cls, ms){ k.e.classList.add(cls); if(ms) setTimeout(()=>k.e.classList.remove(cls), ms); }
  function toca(k){
    const m = midiK(k); if(m==null) return; cnSom([m], 0, .75); acende(k); ctx.luz(dir, 900); vibrar('toque');
    if(tar) passoTarefa(k, m); else if(resp) passoResp(k, m); else if(conta){ conta[dir]++; diConta(m); } else if(o.aoTocar) o.aoTocar(m, k, apiCerto(k));
    else if(modo==='mapa' && k.b){ const d2 = dir==='open' ? 'close' : 'open'; if(o.par) ctx.diz(t(dir==='open' ? '{} abrindo, {} fechando.' : '{} fechando, {} abrindo.', noteName(m), noteName(k.b[d2]))); }
  }
  // tarefa da lição (TAREFAS_LICAO): um passo de cada vez, na mão e no fole pedidos
  function mostraPasso(){ const p = tar.p[tar.i]; mao = p.mao; dir = p.dir; tar.erros = 0; atualiza(); const d = el.closest('.cn').querySelector('.cn-dica'); if(d) d.textContent = t(textoPasso(p)); }
  function passoTarefa(k, m){
    const p = tar.p[tar.i]; if(!p) return;
    if(p.midi==null || m===p.midi){ marca(k, 'certo', 1300); tar.i++; ctx.luz('certo', 1200);
      if(tar.i >= tar.p.length){ ctx.diz(cnRico(cnTexto(tar.fim) || t('Tarefa feita!'))); if(tar.id!=null && !state.progress.tarefas[tar.id]){ state.progress.tarefas[tar.id] = true; saveProgress(); } ctx.feito(); }
      else { ctx.diz(''); ctx.rel.depois(650, mostraPasso); } }
    else { marca(k, 'nao', 700); ctx.diz(t('Esse é {}. Tente de novo.', noteName(m)), false); if(++tar.erros >= 2){ const alvo = Object.values(K).find(x=>x.b && x.h===p.mao && x.b[p.dir]===p.midi); if(alvo) marca(alvo, 'guia', 2600); } }
  }
  // a pergunta que se responde tocando: cada nota certa fica acesa até faltarem zero
  function passoResp(k, m, mic){ const pc = m%12; if(resp.fim) return;
    if(resp.toca.includes(pc)){ marca(k, 'certo'); resp.tem.add(pc); resp.fim = resp.tem.size===resp.toca.length; if(resp.fim) resp.responde(true); else { ctx.luz('certo', 900); ctx.diz(t('Achou {} de {}.', resp.tem.size, resp.toca.length)); } }
    else if(mic) ctx.diz(t('Ouvi {}.', noteName(m))); else { marca(k, 'nao', 700); resp.responde(false, pc); } }
  // o microfone ouviu m: vale como o botão dessa nota na mão e no fole da tela (o som não diz o lado do fole)
  function ouviu(m){ const alvo = tar && tar.p[tar.i], L = Object.values(K).filter(k=>k.b && maos().includes(k.h)), q = alvo && alvo.midi!=null && micMatches(m, alvo.midi) ? alvo.midi : m, k = L.find(x=>x.b[dir]===q) || (alvo && alvo.midi==null ? null : L.find(x=>micMatches(m, x.b[dir])));
    if(!k){ ctx.diz(t('Ouvi {}.', noteName(m))); return; } acende(k, dir, 700); if(resp) passoResp(k, k.b[dir], true); else if(tar){ if(alvo && (alvo.midi==null || q===alvo.midi)) passoTarefa(k, q); else ctx.diz(t('Ouvi {}.', noteName(m))); } else if(o.aoTocar) o.aoTocar(k.b[dir], k, apiCerto(k)); }
  const apiCerto = k => ({diz:(x, ok)=>ctx.diz(cnRico(cnTexto(x)), ok), marca:(c, ms)=>marca(k, c, ms), certo:()=>{ marca(k, 'certo', 1600); ctx.luz('certo', 1800); ctx.feito(); }});
  function diConta(m){ const n = o.conta, ok = conta.open >= n && conta.close >= n; ctx.diz(`<b>${noteName(m)}</b> · ` + t('Abrindo: {}/{} · Fechando: {}/{}', Math.min(n, conta.open), n, Math.min(n, conta.close), n)); if(ok) ctx.feito(); }
  // qual botão mostra cada nota pedida: o da mão direita abrindo ou, sem ele, qualquer um que dê a nota; se não houver, um avulso
  function acha(g){ const tenta = [['right', 'open'], ['left', 'open']]; for(const [h, d] of tenta){ const b = state.layout[h].find(x=>x[d]===g.m && !Object.values(K).some(k=>k.uso && k.b===x)); if(b){ return K[h + b.id]; } } return K['x' + g.m] || cria('x' + g.m, null, 'right', g.m); }
  function pos(){ // onde e de que tamanho cada botão fica
    if(!area || !area.w) return; const R = {}, A = {...area}; const largSeg = segs.reduce((v, e)=>v + e.offsetWidth, 0) + (segs.length - 1)*12, pilha = segs.length > 1 && largSeg > area.w; if(segs.length) A.h -= pilha ? 116 : 64;
    for(const h of ['left','right']) placas[h].classList.remove('on');
    if(modo==='mapa'){
      const hs = maos(), dois = hs.length===2, lado = dois && A.w > A.h*1.25; if(dois) A.h -= lado ? 28 : 0; // o nome da mão embaixo de cada caixa
      hs.forEach((h, j)=>{ const r = hs.length===1 ? A : lado ? {x:A.x + j*(A.w/2 + 6), y:A.y, w:A.w/2 - 6, h:A.h} : {x:A.x, y:A.y + j*(A.h/2 + 4), w:A.w, h:A.h/2 - 4};
        const L = state.layout[h], x0 = Math.min(...L.map(b=>b.x)), y0 = Math.min(...L.map(b=>b.y)), mx = Math.max(...L.map(b=>b.x)) - x0 + .84, my = Math.max(...L.map(b=>b.y)) - y0 + .84, folga = .5, esc = Math.min(r.w/(mx + folga), r.h/(my + folga)), ox = r.x + (r.w - mx*esc)/2, oy = r.y + (r.h - my*esc)/2;
        placas[h].classList.add('on'); placas[h].dataset.nome = lado ? t(h==='left' ? 'Mão esquerda' : 'Mão direita') : ''; placas[h].style.cssText = `left:${ox - esc*.25}px;top:${oy - esc*.25}px;width:${(mx + .48)*esc}px;height:${(my + .48)*esc}px;border-radius:${esc*.5}px`;
        L.forEach(b=>{ R[h + b.id] = [ox + (b.x - x0)*esc, oy + (b.y - y0)*esc, esc*.82]; }); });
    } else {
      const n = notas.length, X = A.x, Y = A.y, w = A.w, q = A.h - (modo==='escada' && o.sub ? 32 : 0), chave = k=>Object.keys(K).find(c=>K[c]===k);
      if(modo==='torre'){ const S = Math.min(q/n*.96, w*.34, 190), gap = Math.min((q - S*n)/Math.max(1, n-1), S*.35), alt = S*n + gap*(n-1), x = X + w/2 - S/2 - S*.3; notas.forEach((v, i)=>{ R[chave(v.k)] = [x, Y + (q + alt)/2 - S - i*(S + gap), S]; }); }
      else if(modo==='piano'){ const P7 = [0,.5,1,1.5,2,3,3.5,4,4.5,5,5.5,6], p = m=>P7[m%12] + 7*Math.floor(m/12), a = p(notas[0].g.m), z = p(notas[n-1].g.m), S = Math.min(w/((z - a) + 1)*.94, q*.44, 150), passo = z > a ? (w - S)/(z - a) : 0, pp = Math.min(passo, S*1.25), larg = pp*(z - a) + S;
        notas.forEach(v=>{ const x = X + (w - larg)/2 + (p(v.g.m) - a)*pp, sus = p(v.g.m)%1 > 0; R[chave(v.k)] = [x, Y + q/2 + (sus ? -S*1.02 : S*.02), S]; v.k.e.classList.toggle('sus', sus); }); }
      else { const S = Math.min(w/(n + .7), q*(modo==='escada' ? .34 : .8), 150), p = n > 1 ? Math.min((w - S)/(n-1), S*2) : 0, x0 = X + (w - S - p*(n-1))/2; notas.forEach((v, i)=>{ R[chave(v.k)] = [x0 + i*p, modo==='escada' ? Y + (q - S)*(1 - i/(n-1)) : Y + (q - S)/2, S]; }); }
    }
    for(const c in K){ const k = K[c], r = R[c]; k.e.classList.toggle('fora', !r); k.e.tabIndex = r ? 0 : -1; if(r) k.r = r; const [x, y, s] = r || k.r || [A.x + A.w/2, A.y + A.h/2, 20]; k.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${((r ? s : s*.5)/100).toFixed(4)})`; }
    poeElos(); let sx = area.x + (area.w - largSeg)/2;
    segs.forEach((e, i)=>{ e.style.left = (pilha ? area.x + (area.w - e.offsetWidth)/2 : sx) + 'px'; e.style.top = area.y + area.h - (pilha ? (segs.length - i)*56 : 52) + 'px'; sx += e.offsetWidth + 12; });
  }
  function poeElos(){
    elos.forEach(e=>e.remove()); elos = []; if(modo==='mapa') return; const poe = (txt, x, y, cls='')=>{ const e = cnEl('span', 'ct-elo ' + cls, txt); e.style.left = x + 'px'; e.style.top = y + 'px'; el.append(e); elos.push(e); };
    const semi = n => n + ' ' + t(n===1 ? 'semitom' : 'semitons');
    if(o.elos) notas.slice(1).forEach((v, i)=>{ const a = notas[i].k.r, b = v.k.r, d = v.g.m - notas[i].g.m; if(modo==='torre') poe(semi(d), a[0] + a[2] + 16, (a[1] + b[1] + b[2])/2, 'lado'); else poe(o.elos==='T' ? (state.lang==='en' ? {1:'H', 2:'W', 3:'W+H'} : {1:'S', 2:'T', 3:'T+S'})[d] : d, (a[0] + a[2] + b[0])/2 + (modo==='escada' ? a[2]*.32 : 0), modo==='escada' ? (a[1] + b[1])/2 + a[2]*.98 : a[1] - 14, d===1 ? 'semi' : ''); });
    if(o.sub) notas.forEach((v, i)=>{ const r = v.k.r; if(o.sub[i]) poe(cnTexto(o.sub[i]), modo==='torre' ? r[0] + r[2] + 16 : r[0] + r[2]/2, modo==='torre' ? r[1] + r[2]/2 : r[1] + r[2] + 16, modo==='torre' ? 'lado forte' : 'forte'); });
  }
  function poeNotas(lista){ for(const c in K) Object.assign(K[c], {uso:0, rot:null}); notas = (lista || []).map(x=>{ const g = cnNota(x), k = acha(g); k.uso = 1; k.rot = nomeG(g); return {g, k}; }); }
  // no mapa, um botão para cada nota, cada um perto do anterior
  function guia(){ for(const c in K) K[c].e.classList.remove('guia', 'apagado'); if(modo!=='mapa' || !o.n || !o.luz) return []; const out = []; maos().forEach(h=>{ let P0 = null; o.n.map(x=>cnNota(x)).forEach(g=>{ const l = Object.values(K).filter(k=>k.b && k.h===h && k.b[dir]===g.m && !out.includes(k)).sort((a, b)=>P0 ? Math.hypot(a.b.x - P0.x, a.b.y - P0.y) - Math.hypot(b.b.x - P0.x, b.b.y - P0.y) : 0); if(l[0]){ P0 = l[0].b; out.push(l[0]); l[0].rot = nomeG(g); } }); }); out.forEach(k=>k.e.classList.add('guia')); return out; }
  function nomes(){ for(const c in K){ const n = nomeK(K[c]); if(K[c].e.textContent!==n){ K[c].e.textContent = n; } } }
  let guias = [];
  function atualiza(){ if(modo==='mapa'){ for(const c in K) K[c].rot = null; notas = []; } guias = guia(); if(o.todas && o.n){ const quer = o.n.map(x=>cnNota(x)); notas.forEach(v=>{ const g = quer.find(x=>x.m===v.g.m); v.k.e.classList.toggle('guia', !!g); v.k.e.classList.toggle('apagado', !g); v.k.rot = nomeG(g || v.g); }); }
    nomes(); el.dataset.dir = dir; segs.forEach(s=>s.marca && s.marca(s.classList.contains('cn-seg-fole') ? dir : mao)); pos(); registra(); }
  function registra(){ // o teclado do computador e o MIDI tocam as mãos que estão na tela
    solta(); if(modo!=='mapa') return; maos().forEach(h=>{ const de = id=>K[h + id], k = {el, hand:h, held:new Set(), pendente:false, mudouMedida:()=>false, build(){ mapaDe = ''; monta(); atualiza(); }, refresh(){ nomes(); }, clearMarks(){}, mark(){}, tecla(){}, direcao:()=>dir, soltar(){}, tocar(id){ if(de(id)) toca(de(id)); }}; allKeyboards.push(k); registros.push(k); }); }
  function solta(){ registros.forEach(k=>{ const i = allKeyboards.indexOf(k); if(i >= 0) allKeyboards.splice(i, 1); }); registros = []; }
  const lista = () => modo==='mapa' ? guias : o.todas ? notas.filter(v=>v.k.e.classList.contains('guia')).map(v=>v.k) : notas.map(v=>v.k);
  function ouvir(){ ctx.rel.limpa(); const ks = lista(), p = o.ouvir==='acorde' ? 300 : 380; ks.forEach((k, i)=>ctx.rel.depois(i*p, ()=>{ cnSom([midiK(k)], 0, p/1000*.95); acende(k, dir, p); ctx.luz(dir, p); }));
    if(o.ouvir==='acorde') ctx.rel.depois(ks.length*p + 120, ()=>{ cnSom(ks.map(midiK), 0, 1.3); ks.forEach(k=>acende(k, dir, 1300)); ctx.luz(dir, 1300); }); }
  const viraFole = ()=>{ if(!o.fole) return; dir = dir==='open' ? 'close' : 'open'; ctx.luz(dir, 900); vibrar('toque'); atualiza(); if(o.aoVirar) ctx.diz(cnRico(cnTexto(o.aoVirar))); };
  return {
    viraFole, get dir(){ return dir; }, K:()=>K,
    ajusta(a){ area = a; pos(); },
    toca(ms){ const vis = Object.values(K).filter(k=>!k.e.classList.contains('fora')); ms.forEach(m=>{ const k = vis.find(x=>midiK(x)===m && x.e.classList.contains('guia')) || vis.find(x=>midiK(x)===m); if(k) acende(k, dir, 900); }); },
    sai(){ solta(); }, volta(){ registra(); },
    mostra(x){
      monta(); o = x.esc ? {...x, ...x.esc[0]} : x; dir = o.dir || 'open'; mao = o.mao || 'right'; modo = o.arr || 'mapa'; tar = x.passos ? {...x.passos, i:0, erros:0} : null; conta = x.conta ? {open:0, close:0} : null; resp = x.resp ? {...x.resp, tem:new Set()} : null;
      for(const c in K) K[c].e.classList.remove('guia', 'apagado', 'certo', 'nao', 'sus'); segs.forEach(s=>s.remove()); segs = [];
      const arruma = ()=>{ if(modo!=='mapa') poeNotas(o.todas ? Array.from({length:o.todas[1] - o.todas[0] + 1}, (_, i)=>o.todas[0] + i) : o.n); };
      if(o.maos){ const d = cnEl('div', 'cn-seg'); for(const h of ['left','right']){ const b = cnEl('button', h, t(h==='left' ? 'Mão esquerda' : 'Mão direita')); b.onclick = ()=>{ mao = h; atualiza(); }; d.append(b); } d.marca = v=>[...d.children].forEach(b=>b.setAttribute('aria-pressed', String(b.classList.contains(v)))); el.append(d); segs.push(d); }
      if(o.fole){ const s = cnChaveFole(dir, viraFole); el.append(s); segs.push(s); }
      arruma(); area = ctx.area(); if(tar) mostraPasso(); else atualiza();
      if(x.esc) ctx.escolhas(x.esc.map(y=>cnTexto(y.t)), 0, i=>{ o = {...x, ...x.esc[i]}; arruma(); atualiza(); if(x.esc[i].d) ctx.diz(cnRico(cnTexto(x.esc[i].d))); if(o.ouvir) ouvir(); });
      if(o.ouvir) ctx.acao(t('Ouvir'), ouvir);
      if(tar || resp || o.aoTocar) cnMicBotao(ctx, ouviu);
    }};
};
