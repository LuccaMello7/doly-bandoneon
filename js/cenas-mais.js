/* ================== Cenas: revisão, microfone, glossário, leitura em voz alta e músicas ================== */
// O que as duas abas de aula ganham por cima do palco (js/cenas.js), com os dados de js/aulas-dados.js. Só é chamado depois
// de o palco existir. Nada aqui começa sozinho: o som, a voz e o microfone dependem sempre de um toque.

/* ---------- revisão: cada aula feita é uma lâmpada que enfraquece com os dias ---------- */
// progress.revisao[id] = dia*10 + degrau. É um número só para que juntar dois aparelhos (o maior vence, em js/conta.js) fique
// com a revisão mais recente. O degrau diz quantos dias a luz dura; acertar de primeira sobe um, errar volta ao começo.
const REV_DIAS = [1, 3, 7, 16, 35];
const revLe = id => { const n = (state.progress.revisao || {})[id]; return n ? {dia:Math.floor(n/10), k:Math.min(n%10, REV_DIAS.length - 1)} : null; };
function revPoe(id, k, dia=diaN()){ (state.progress.revisao = state.progress.revisao || {})[id] = dia*10 + cnLim(k, 0, REV_DIAS.length - 1); saveProgress(); }
const revFalta = id => { const r = revLe(id); return r ? r.dia + REV_DIAS[r.k] - diaN() : null; };
const revLuz = id => { const r = revLe(id); return r ? cnLim((r.dia + REV_DIAS[r.k] - diaN())/REV_DIAS[r.k], .08, 1) : 1; };
// quem já tinha aulas feitas antes de a revisão existir: elas voltam aos poucos, e não todas no mesmo dia
function revSemeia(c){ if(!c.id) return; for(let i=0; i<c.total; i++) if(c.feito(i) && !revLe(c.id(i))) revPoe(c.id(i), 1 + i%3); }
const revDevidas = c => (revSemeia(c), Array.from({length:c.total}, (_, i)=>i).filter(i=>c.feito(i) && revFalta(c.id(i)) <= 0).sort((a, b)=>revFalta(c.id(a)) - revFalta(c.id(b))).slice(0, 3));
// a cena de revisão de uma aula: c.revisao(i, fim) devolve a pergunta e chama fim(acertou de primeira) quando a pessoa acerta
function revItens(P, lista){
  return lista.map(i=>({i, cena(){ const c = P.cfg, id = c.id(i); return c.revisao(i, deUma=>{ const r = revLe(id); revPoe(id, deUma ? (r ? r.k : 0) + 1 : 0);
    const d = REV_DIAS[revLe(id).k]; return deUma ? t('A luz desta aula agora dura {} dias.', d) : t('Esta pergunta volta amanhã.'); }); }}));
}
// o botão verde: uma vez por dia, até três perguntas antes de uma aula nova. Dá para pular.
function revAntes(P, i, n){
  const c = P.cfg, dias = store.get('revisaDia', {}) || {}, itens = !c.feito(i) && dias[c.tipo]!==dayKey() ? revItens(P, revDevidas(c)) : [];
  if(!itens.length){ P.abre(i, n); return; }
  store.set('revisaDia', {...dias, [c.tipo]:dayKey()}); P.revisa(itens, ()=>P.abre(i, n), true);
}

/* ---------- o microfone nas aulas: "Tocar no meu bandoneon" ---------- */
const cnMic = {f:null, dono:false, mudoAte:0};
const cnMicPode = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
// enquanto o próprio app toca, o microfone não conta (ele ouviria a caixa de som)
function cnCala(seg){ cnMic.mudoAte = Math.max(cnMic.mudoAte, performance.now() + seg*1000 + 350); }
function cnOuviu(m){ if(cnMic.f && performance.now() > cnMic.mudoAte) cnMic.f(m); } // chamado por onMicNote (js/microfone.js)
function cnMicSolta(){ cnMic.f = null; } // a cena mudou: ninguém ouve até outra cena pedir uma nota
function cnMicDesliga(){ cnMic.f = null; if(cnMic.dono && mic.on) micStop(); cnMic.dono = false; }
function cnMicBotao(ctx, f){
  if(!cnMicPode()) return; cnMic.f = f;
  const b = ctx.acao('', async ()=>{
    if(mic.on && cnMic.dono){ micStop(); cnMic.dono = false; pinta(); return; }
    b.disabled = true; const ok = mic.on || await micStart(); b.disabled = false;
    if(ok){ cnMic.dono = true; if(!cnMic.f || !b.isConnected){ cnMicDesliga(); return; } ctx.diz(t('Estou ouvindo. O microfone reconhece a nota, mas não o lado do fole.')); } pinta();
  }, 'mic');
  const pinta = ()=>{ b.classList.toggle('ouve', mic.on); b.setAttribute('aria-pressed', String(mic.on)); b.querySelector('span').textContent = t(mic.on ? 'Ouvindo…' : 'Tocar no meu bandoneon'); };
  b.classList.remove('cn-acao'); b.classList.add('cn-mic'); pinta();
}

/* ---------- palavras que se explicam ---------- */
// Marca no texto a primeira vez que cada palavra do glossário aparece (até "max"). Fora ficam títulos, links e os termos em
// negrito, que o próprio texto está explicando.
function cnGlossario(raiz, max, titulo=''){
  const l = CN_LINGUA[state.lang], usados = new Set();
  const letras = 'A-Za-zÀ-ÿ', tudo = GLOSSARIO.map((g, i)=>({g, i, re:new RegExp(`(^|[^${letras}])(${g.re[l]})(?![${letras}])`, 'i')})).filter(x=>!x.re.test(titulo));
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), nos = []; for(let x=w.nextNode(); x; x=w.nextNode()) if(!x.parentNode.closest('a,b,code,button,h3,h4')) nos.push(x);
  for(let no of nos) while(no && usados.size < max){
    const a = tudo.filter(x=>!usados.has(x.i)).map(x=>({x, m:x.re.exec(no.nodeValue)})).filter(y=>y.m).sort((p, q)=>p.m.index - q.m.index)[0]; if(!a) break;
    usados.add(a.x.i); const ini = a.m.index + a.m[1].length, resto = no.splitText(ini), b = cnEl('button', 'cn-termo'); no = resto.splitText(a.m[2].length);
    b.textContent = resto.nodeValue; b.dataset.g = a.x.i; b.setAttribute('aria-expanded', 'false'); resto.replaceWith(b);
  }
}
function cnVerbeteFecha(raiz){ const v = raiz.querySelector('.cn-verbete'); if(v) v.remove(); raiz.querySelectorAll('.cn-termo[aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded', 'false')); }
function cnVerbete(raiz, b){
  const aberto = b.getAttribute('aria-expanded')==='true'; cnVerbeteFecha(raiz); if(aberto) return;
  const g = GLOSSARIO[+b.dataset.g], v = cnEl('div', 'cn-verbete', `<b>${cnTexto(g.t)}</b><p>${cnTexto(g.d)}</p>`); v.setAttribute('role', 'status'); b.setAttribute('aria-expanded', 'true'); raiz.append(v);
  const r = raiz.getBoundingClientRect(), a = b.getBoundingClientRect(), w = v.offsetWidth, h = v.offsetHeight, embaixo = a.bottom + 12 + h < Math.min(r.bottom, innerHeight) - 8;
  v.style.left = cnLim(a.left - r.left - 16, 12, Math.max(12, r.width - w - 12)) + 'px'; v.style.top = (embaixo ? a.bottom + 12 : a.top - h - 12) - r.top + 'px';
}

/* ---------- ler em voz alta, com a voz do aparelho ---------- */
const cnVoz = {fala:null};
const cnVozTem = () => { const S = window.speechSynthesis; if(!S || !window.SpeechSynthesisUtterance) return null; const vs = S.getVoices(), de = re=>vs.find(v=>re.test(v.lang));
  return state.lang==='pt' ? de(/^pt[-_]BR/i) || de(/^pt/i) : state.lang==='es' ? de(/^es[-_](AR|UY)/i) || de(/^es/i) : de(/^en[-_]GB/i) || de(/^en/i); };
function cnVozPara(){ if(!cnVoz.fala) return; const f = cnVoz.fala; cnVoz.fala = null; window.speechSynthesis.cancel(); f.fim(); }
// ♯ e ♭ por extenso: nem toda voz sabe ler o sinal
const cnFalado = s => s.replace(/♯/g, {pt:' sustenido', es:' sostenido', en:' sharp'}[state.lang]).replace(/♭/g, {pt:' bemol', es:' bemol', en:' flat'}[state.lang]).replace(/\s+/g, ' ').trim();
// partes: elementos; cada um acende enquanto é lido
function cnVozLe(partes, bt){
  const de = cnVoz.fala; cnVozPara(); if(de && de.bt===bt) return; const voz = cnVozTem(); if(!voz) return;
  const apaga = ()=>partes.forEach(p=>p.classList.remove('lendo')), f = cnVoz.fala = {bt, fim(){ apaga(); bt.setAttribute('aria-pressed', 'false'); }}; bt.setAttribute('aria-pressed', 'true');
  partes.forEach((p, i)=>{ const u = new SpeechSynthesisUtterance(cnFalado(p.textContent)); u.voice = voz; u.lang = voz.lang; u.rate = .95;
    u.onstart = ()=>{ if(cnVoz.fala!==f) return; apaga(); p.classList.add('lendo'); const r = p.getBoundingClientRect(); if(p.closest('.cn-ler') && (r.bottom > innerHeight || r.top < 140)) p.scrollIntoView({block:'center', behavior:movReduzido() ? 'auto' : 'smooth'}); };
    u.onend = u.onerror = ()=>{ if(cnVoz.fala===f && i===partes.length - 1){ cnVoz.fala = null; f.fim(); } }; window.speechSynthesis.speak(u); });
}
// o botão só aparece quando o aparelho tem voz no idioma da pessoa (a lista de vozes chega depois da página)
const cnVozBotoes = () => $$('.cn-voz').forEach(b=>{ b.hidden = !cnVozTem(); });
if(window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', cnVozBotoes);

/* ---------- mais duas peças ---------- */
// O fim da aula: o bandoneon abre inteiro e embaixo fica o que a pessoa viu, uma ideia por linha. Tocar volta à cena.
// As perguntas são lâmpadas: acesa é respondida. Assim o que falta aparece sem precisar procurar.
CN_PECAS.resumo = (el, ctx)=>{
  el.innerHTML = '<div class="cr-band" aria-hidden="true"></div><ol class="cr-ideias"></ol><div class="cr-perg"></div>'; const band = criarBandoneon(el.firstElementChild), ol = el.children[1], pg = el.children[2];
  return {caixa:true, mostra(){
    const P = ctx.P, feito = P.cfg.feito(P.i); ol.innerHTML = ''; pg.innerHTML = ''; band.abrir(.2, 0); ctx.rel.depois(60, ()=>band.abrir(feito ? 1 : .55, 1800));
    P.cenas.forEach((s, k)=>{ if(s.fim || s.v==='lab') return; const perg = s.exige && s.h || s.v==='teste', b = cnEl('button', '', perg ? '' : `<span>${P.titulo(s)}</span>`); b.onclick = ()=>P.vai(k);
      if(perg){ const sim = feito || P.ok.has(k); b.className = 'cr-lamp' + (sim ? ' on' : ''); b.setAttribute('aria-label', P.titulo(s) + ': ' + t(sim ? 'respondida' : 'falta responder')); b.title = P.titulo(s); pg.append(b); }
      else { const li = cnEl('li'); li.style.setProperty('--i', k); li.append(b); ol.append(li); } });
    if(pg.children.length) pg.prepend(cnEl('span', '', t(pg.children.length===1 ? 'Pergunta' : 'Perguntas')));
    const s = ctx.cena(); s.min = ctx.cel() ? 190 + ol.children.length*48 : 0;
  }};
};
CN_FORMA.resumo = ()=>'lado'; CN_MIN.resumo = 360;

// Um trecho de música em blocos: para a direita é o tempo, para cima é o agudo. o: um item de MUSICA_TEORIA
const cnTrechos = {};
function cnTrecho(o){ const k = o.m + o.c; return cnTrechos[k] = cnTrechos[k] || (()=>{ const m = parseMelody(BUILTIN_MELODIES.find(x=>x.id===o.m).text); return {titulo:m.title, bpm:m.bpm, notas:m.notes.filter(n=>!n.rest && n.t >= o.c[0] - EPS && n.t < o.c[1] - EPS)}; })(); }
const cnNomeTrecho = (m, o) => { const pc = m%12, bem = !o.sust && (pc===3 || pc===10); return nomeG(bem ? grafaBem(m) : grafaSust(m), false); };
CN_PECAS.fita = (el, ctx)=>{
  let o = null, T = null, bs = [], tocando = null;
  const seg = () => 60/T.bpm, dentro = (n, c) => n.t >= c[0] - EPS && n.t < c[1] - EPS;
  const acende = c => bs.forEach((b, i)=>b.classList.toggle('on', !!c && dentro(T.notas[i], c)));
  const para = ()=>{ ctx.rel.limpa(); bs.forEach(b=>b.classList.remove('soa')); if(tocando){ tocando.querySelector('span').textContent = t('Ouvir'); tocando = null; } };
  const segue = b=>{ const r = el.firstElementChild; if(r.scrollWidth > r.clientWidth + 2) r.scrollTo({left:b.offsetLeft - r.clientWidth*.3, behavior:movReduzido() ? 'auto' : 'smooth'}); };
  function toca(c, fim){ para(); ac(); T.notas.forEach((n, i)=>{ if(!dentro(n, c)) return; const em = (n.t - c[0])*seg()*1000, d = n.beats*seg(); // em volume de uma voz só
      ctx.rel.depois(em, ()=>{ cnSom([n.midi], 0, d*.92); bs[i].classList.add('soa'); segue(bs[i]); ctx.luz('open', d*900); }); ctx.rel.depois(em + d*1000 - 15, ()=>bs[i].classList.remove('soa')); });
    ctx.rel.depois((c[1] - c[0])*seg()*1000 + 60, ()=>{ para(); if(fim) fim(); }); }
  return {caixa:true, sai:para, toca(){},
    mostra(x){
      o = x; T = cnTrecho(o); const [a, z] = o.c, N = T.notas, lo = Math.min(...N.map(n=>n.midi)), hi = Math.max(...N.map(n=>n.midi)), W = z - a, pct = v => (v/W*100).toFixed(3) + '%'; bs = []; tocando = null;
      const menor = Math.min(...N.map(n=>n.beats)); // o bloco mais curto ainda mostra o nome: em tela estreita, a fita rola para o lado
      el.innerHTML = `<div class="cf-rola"><div class="cf-papel" style="min-width:${Math.round(W*38/menor)}px">${Array.from({length:Math.ceil(W/o.bar)}, (_, i)=>`<i class="cf-barra" style="left:${pct(i*o.bar)}"></i>`).join('')}</div></div><p class="cf-nome">${t(T.titulo)}</p>`;
      N.forEach(n=>{ const b = cnEl('button', 'cf-nota' + (n.beats < .5 ? ' curta' : ''), `<span>${cnNomeTrecho(n.midi, o)}</span>`); b.style.cssText = `left:${pct(n.t - a)};width:calc(${pct(Math.min(n.beats, z - n.t))} - 3px);bottom:${(6 + (n.midi - lo)/Math.max(1, hi - lo)*70).toFixed(1)}%`;
        b.setAttribute('aria-label', cnNomeTrecho(n.midi, o)); b.onclick = ()=>{ cnSom([n.midi], 0, .6); b.classList.add('soa'); setTimeout(()=>b.classList.remove('soa'), 500); }; el.querySelector('.cf-papel').append(b); bs.push(b); });
      const marca = ctx.escolhas(o.marcas.map(m=>cnTexto(m.r)), -1, i=>{ const m = o.marcas[i]; ctx.diz(cnRico(cnTexto(m.d))); acende(m.c); segue(bs[T.notas.findIndex(n=>dentro(n, m.c))]); toca(m.c, m.ac && (()=>{ cnSom(m.ac, 0, 1.6); ctx.luz('certo', 1600); })); });
      const ouvir = ctx.acao(t('Ouvir'), ()=>{ const era = tocando; para(); if(era) return; marca(-1); acende(null); ctx.diz(''); toca(o.c); tocando = ouvir; ouvir.querySelector('span').textContent = t('Parar'); });
      ctx.acao(t('Abrir em Melodias'), ()=>{ go('melodias'); loadMelody(o.m); }, null).classList.remove('cn-acao');
    }};
};
CN_FORMA.fita = ()=>'cima'; CN_MIN.fita = 180;

/* ---------- as pontes entre as duas abas ---------- */
const cnPonteLicao = i => { const p = PONTES.find(x=>x.l===i); return p ? [t('Ir mais fundo: {}', cnTexto(PONTE_NOME[p.t])), ()=>abrirTeoria(p.t)] : null; };
// quem já fez a lição é lembrado logo na primeira cena do tópico
const cnAntesTeoria = id => { const p = PONTES.find(x=>x.t===id); return p && state.progress.lessons[p.l] ? [t('Você já viu isto na lição {}', p.l + 1), ()=>abrirLicao(p.l)] : null; };
const cnPonteTeoria = id => { const p = PONTES.find(x=>x.t===id); return p ? [t('Rever a lição {}: {}', p.l + 1, tituloLicao(p.l)), ()=>abrirLicao(p.l)] : null; };
