/* ================== Gravar e se ouvir ================== */
// O botão de gravar fica na barra do palco, em Livre e em Melodias. A pessoa escolhe o que gravar (o bandoneon dela, pelo
// microfone, ou o que toca na tela), toca e se ouve; com duas gravações da mesma música, "Antes e agora" toca a mais antiga
// e, em seguida, a mais nova. O áudio mora só no aparelho, num banco à parte (IndexedDB "bandoly-gravacoes"): não entra no
// backup nem na conta, e só sai daqui quando a pessoa toca em Enviar. "Apagar tudo", em Ajustes, também apaga as gravações.
const GV_MAX = 300; // segundos: uma gravação longa ocupa muito lugar no aparelho
const gv = {rec:null, lista:[], toca:null, banco:null, nova:null};
const gvPode = ()=>'MediaRecorder' in window && 'indexedDB' in window;
const gvTempo = s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2, '0')}`;

/* ---------- O banco: cada gravação é {id, mus, nome, quando, dur, fonte, tipo, som} (som = ArrayBuffer) ---------- */
function gvBanco(){
  return gv.banco = gv.banco || new Promise((certo, falha)=>{
    const q = indexedDB.open('bandoly-gravacoes', 1);
    q.onupgradeneeded = ()=>q.result.createObjectStore('gravacoes', {keyPath:'id', autoIncrement:true});
    q.onsuccess = ()=>certo(q.result); q.onerror = ()=>{ gv.banco = null; falha(q.error); };
  });
}
function gvFaz(modo, f){ return gvBanco().then(b=>new Promise((certo, falha)=>{ const x = b.transaction('gravacoes', modo), q = f(x.objectStore('gravacoes')); x.oncomplete = ()=>certo(q.result); x.onerror = x.onabort = ()=>falha(x.error); })); }
function gvLe(){ return gvFaz('readonly', s=>s.getAll()).then(l=>gv.lista = l.sort((a,b)=>b.quando-a.quando)); }
function gvGuarda(g){ return gvFaz('readwrite', s=>s.add(g)); }
function gvApaga(id){ return gvFaz('readwrite', s=>s.delete(id)); }
function gvApagaTudo(){ return gvFaz('readwrite', s=>s.clear()); }

/* ---------- O que está no palco e de onde vem o som ---------- */
function gvMusica(){
  if(currentView==='melodias' && mel.cur) return {mus:mel.cur.guide ? 'escala '+mel.cur.title : mel.cur.id, nome:mel.cur.title};
  const m = tpMus(); return m ? {mus:m.id, nome:m.nome} : {mus:'livre', nome:'Tocar livre'};
}
const gvFonte = ()=>store.get('gvFonte', null) || ((perfilAluno() || {}).inst==='sim' ? 'mic' : 'tela'); // quem tem bandoneon começa pelo microfone
async function gvEntrada(fonte){ // {stream, solta}
  const c = ac();
  if(fonte==='tela'){ const d = c.createMediaStreamDestination(); master.connect(d); return {stream:d.stream, solta:()=>master.disconnect(d)}; }
  const audio = {echoCancellation:false, noiseSuppression:false, autoGainControl:false}, qual = store.get('micEntrada', ''), pede = a=>navigator.mediaDevices.getUserMedia({audio:a}); // sem filtros: eles são feitos para a fala
  const stream = await (qual ? pede({...audio, deviceId:{exact:qual}}).catch(()=>pede(audio)) : pede(audio));
  return {stream, solta:()=>stream.getTracks().forEach(x=>x.stop())};
}

/* ---------- Gravar ---------- */
async function gvComeca(){
  if(gv.rec) return; gvCala(); const fonte = gvFonte(), o = gvMusica(); let e; $('#gvGrava').disabled = true;
  try{ e = await gvEntrada(fonte); } catch(x){ alert(t('Não foi possível usar o microfone (permissão negada ou nenhum microfone encontrado).')); return; } finally { $('#gvGrava').disabled = false; }
  const tipo = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(x=>MediaRecorder.isTypeSupported(x)), partes = []; // mp4 abre em mais aparelhos
  let mr; try{ mr = new MediaRecorder(e.stream, {...(tipo ? {mimeType:tipo} : {}), audioBitsPerSecond:96000}); } catch(x){ e.solta(); alert(t('Este navegador não consegue gravar som.')); return; }
  const R = gv.rec = {mr, e, o, fonte, t0:performance.now(), relogio:0};
  mr.ondataavailable = x=>{ if(x.data.size) partes.push(x.data); };
  mr.onstop = async()=>{
    const dur = (performance.now()-R.t0)/1000, blob = new Blob(partes, {type:mr.mimeType || tipo || 'audio/webm'}); clearInterval(R.relogio); e.solta(); gv.rec = null; gvPinta();
    if(dur<1 || !blob.size) return;
    try{ gv.nova = await gvGuarda({...R.o, quando:Date.now(), dur, fonte, tipo:blob.type, som:await blob.arrayBuffer()}); }
    catch(x){ alert(t('Não coube: falta espaço neste aparelho. Apague alguma gravação e tente de novo.')); return; }
    if(tcAtiva() && !document.querySelector('dialog[open]')) gvAbre();
  };
  $('#gvDlg').close(); mr.start(1000); gvPinta(); R.relogio = setInterval(gvPinta, 250);
}
function gvPara(){ if(gv.rec && gv.rec.mr.state!=='inactive') gv.rec.mr.stop(); }
function gvPinta(){ // o botão da barra e a fita com o tempo
  const vale = gvPode() && ['teclado', 'melodias'].includes(tcAtiva()), R = gv.rec; $('#gvAbre').hidden = !vale; $('#gvFita').hidden = !R; $('#tcCeu').classList.toggle('grava', !!R);
  if(!R) return; const s = (performance.now()-R.t0)/1000; $('#gvTempo').textContent = gvTempo(s); if(s>=GV_MAX) gvPara();
}
$('#gvAbre').onclick = ()=>gv.rec ? gvPara() : gvAbre();
$('#gvParar').onclick = gvPara; $('#gvGrava').onclick = gvComeca;
$('#gvFonte').onclick = e=>{ const b = e.target.closest('[data-f]'); if(!b) return; store.set('gvFonte', b.dataset.f); gvPintaFonte(); };
ganchosAba.push(()=>{ if(gv.rec && !['teclado', 'melodias'].includes(currentView)) gvPara(); gvPinta(); }); // sair do palco termina e guarda

/* ---------- A janela ---------- */
async function gvAbre(){
  if(mel.running) stopMelody(); tcParaRep(); if(tpMus()) tpPara();
  gvPintaFonte(); gvLista(); if(!$('#gvDlg').open) $('#gvDlg').showModal();
  try{ await gvLe(); } catch(x){ gv.lista = []; } gvLista();
}
function gvPintaFonte(){
  const f = gvFonte(); $$('#gvFonte button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.f===f));
  $('#gvDica').textContent = t(f==='mic' ? 'O microfone grava o seu bandoneon. Num lugar silencioso fica melhor.' : 'Grava o som do bandoneon da tela, sem usar o microfone.');
}
function gvLista(){
  const {mus, nome} = gvMusica(), desta = gv.lista.filter(g=>g.mus===mus), outras = gv.lista.filter(g=>g.mus!==mus), L = IDIOMAS[state.lang].html;
  const quando = g=>{ const d = new Date(g.quando); return (dayKey(d)===dayKey() ? t('hoje') : d.toLocaleDateString(L, {day:'numeric', month:'short'}))+', '+d.toLocaleTimeString(L, {hour:'2-digit', minute:'2-digit'}); };
  const linha = (g, comNome)=>`<li class="gv-lin${g.id===gv.nova ? ' nova' : ''}" data-id="${g.id}"><button type="button" class="tc-red" data-gv="toca" aria-label="${t('Ouvir')}: ${quando(g)}">${tcIc('play')}</button><span><b>${comNome ? escHtml(t(g.nome)) : quando(g)}</b><small>${comNome ? quando(g)+', ' : ''}${gvTempo(g.dur)}, ${t(g.fonte==='mic' ? 'no bandoneon' : 'na tela')}</small></span>`
    + `<button type="button" class="tc-red" data-gv="envia" aria-label="${t('Enviar')}" title="${t('Enviar')}">${tcIc('share')}</button><button type="button" class="tc-red" data-gv="apaga" aria-label="${t('Apagar')}" title="${t('Apagar')}">${tcIc('lixo')}</button><i aria-hidden="true"></i></li>`;
  $('#gvTit').textContent = t(nome);
  $('#gvBox').innerHTML = (desta.length>1 ? `<button type="button" class="gv-duas" data-gv="duas"><b>${t('Antes e agora')}</b><small>${t('Ouça a primeira e, em seguida, a mais nova.')}</small></button>` : '')
    + (desta.length ? `<ul>${desta.map(g=>linha(g)).join('')}</ul>` : `<p>${t('Grave uma vez hoje e outra daqui a uma semana. Ouvir as duas mostra o quanto você andou.')}</p>`)
    + (outras.length ? `<h3>${t('De outras músicas')}</h3><ul>${outras.map(g=>linha(g, true)).join('')}</ul>` : '');
}
$('#gvBox').onclick = async e=>{
  const b = e.target.closest('[data-gv]'); if(!b) return; const o = b.dataset.gv, lin = b.closest('[data-id]'), g = lin && gv.lista.find(x=>x.id===+lin.dataset.id);
  if(o==='toca'){ if(gv.toca && gv.toca.g===g) gvCala(); else gvToca([g]); }
  else if(o==='duas'){ if(gv.toca && gv.toca.duas) gvCala(); else { const d = gv.lista.filter(x=>x.mus===gvMusica().mus); gvToca([d[d.length-1], d[0]]); } }
  else if(o==='envia') gvEnvia(g);
  else if(confirm(t('Apagar esta gravação? Isso não pode ser desfeito.'))){ gvCala(); await gvApaga(g.id); await gvLe(); gvLista(); }
};
$('#gvFechar').onclick = ()=>$('#gvDlg').close();
$('#gvDlg').addEventListener('close', ()=>{ gvCala(); gv.nova = null; });

/* ---------- Ouvir: uma gravação, ou duas em seguida ---------- */
function gvToca(fila){
  gvCala(); const duas = fila.length>1, [g, ...resto] = fila, url = URL.createObjectURL(new Blob([g.som], {type:g.tipo})), a = new Audio(url), T = gv.toca = {g, a, url, duas:duas || gv.duas, raf:0}; gv.duas = false;
  const lin = $(`#gvBox [data-id="${g.id}"]`), bt = lin.querySelector('[data-gv=toca]'), risco = lin.querySelector('i'); lin.classList.add('toca'); bt.innerHTML = tcIc('x'); lin.scrollIntoView({block:'nearest'});
  const f = ()=>{ if(gv.toca!==T) return; risco.style.transform = `scaleX(${Math.min(1, a.currentTime/g.dur)})`; T.raf = requestAnimationFrame(f); }; f();
  a.onended = ()=>{ if(gv.toca!==T) return; gvCala(); if(resto.length){ gv.duas = true; gvToca(resto); } };
  a.play().catch(()=>{ if(gv.toca===T) gvCala(); });
}
function gvCala(){
  const T = gv.toca; if(!T) return; gv.toca = null; cancelAnimationFrame(T.raf); T.a.pause(); URL.revokeObjectURL(T.url);
  $$('#gvBox .toca').forEach(l=>{ l.classList.remove('toca'); l.querySelector('[data-gv=toca]').innerHTML = tcIc('play'); l.querySelector('i').style.transform = ''; });
}
async function gvEnvia(g){
  const nome = t(g.nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gravacao', tipo = g.tipo.split(';')[0];
  const r = await enviarArquivo(new File([g.som], `bandoly-${nome}-${dayKey(new Date(g.quando))}.${tipo.includes('mp4') ? 'm4a' : 'webm'}`, {type:tipo}), t('{}, no bandoneon.', t(g.nome)));
  if(r==='baixou') avisar(`<span>${t('Gravação salva em Downloads. Agora é só anexar na mensagem.')}</span>`);
}
gvPinta();
