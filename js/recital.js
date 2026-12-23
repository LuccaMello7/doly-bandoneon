/* ================== Recital ================== */
// Três músicas com 80% ou mais viram um recital: a pessoa escolhe a ordem na estante e toca as três seguidas no palco de
// Melodias, no modo que espera cada nota. No fim, ganha um cartão com as três coxilhas para compartilhar. Cada recital fica em
// progress.recitais como {d, ids, pct}. Sair do palco, ou abrir outra música no meio, encerra o recital sem guardar nada.
const REC_MIN = 80, REC_N = 3;
const rec = {ids:null, i:0, pct:[], ult:null};
const recNome = id=>{ const m = allMelodies().find(x=>x.id===id); const n = m ? parseMelody(m.text).title : ''; return m && m.builtin ? t(n).replace(/ \([^)]*\)$/, '') : n; };
// As músicas que contam: as da estante e as da pessoa (escalas e exercícios não são repertório)
const recTodas = ()=>[...new Set([...$$('.rep-galeria .rep-mus').map(b=>b.dataset.mel), ...minhasMusicas().map(m=>m.id)])];
const recProntas = ()=>recTodas().filter(id=>state.progress.melodies[id]>=REC_MIN && allMelodies().some(m=>m.id===id));
function recEscolha(){ // as escolhidas que ainda valem, completadas pelas de melhor resultado
  const ps = recProntas(), e = store.get('recital', []).filter((id, i, l)=>ps.includes(id) && l.indexOf(id)===i);
  for(const id of ps.sort((a,b)=>state.progress.melodies[b]-state.progress.melodies[a])) if(e.length<REC_N && !e.includes(id)) e.push(id);
  return e.slice(0, REC_N);
}

/* ---------- Na estante ---------- */
function recEstante(){
  const e = recEscolha(), ps = recProntas(), falta = REC_N-e.length, feitos = (state.progress.recitais || []).length;
  $('#recSub').textContent = falta ? t(plural(falta, 'Falta 1 música com 80% ou mais. Toque com "Eu toco", na estante.', 'Faltam {} músicas com 80% ou mais. Toque com "Eu toco", na estante.'), falta)
    : t('As três estão prontas. Escolha a ordem e suba no palco.')+(feitos ? ' '+t(plural(feitos, 'Você já fez 1 recital.', 'Você já fez {} recitais.'), feitos) : '');
  $('#recLugares').innerHTML = Array.from({length:REC_N}, (_, i)=>{
    const id = e[i]; if(!id) return `<li class="vazio"><b>${i+1}</b><span>${t('Uma música sua')}</span></li>`;
    return `<li><b>${i+1}</b><span class="rec-vista" aria-hidden="true">${tcVista(repMonta(allMelodies().find(m=>m.id===id).text, {max:120}))}</span><select data-lugar="${i}" class="menu-select" aria-label="${t('Música {} do recital', i+1)}">${ps.map(p=>`<option value="${escHtml(p)}"${p===id ? ' selected' : ''}>${escHtml(recNome(p))}</option>`).join('')}</select><small>${state.progress.melodies[id]}%</small></li>`;
  }).join('');
  $('#recComeca').hidden = falta>0;
}
$('#recLugares').onchange = x=>{ // escolher uma que já está noutro lugar troca as duas
  const i = +x.target.dataset.lugar, e = recEscolha(), j = e.indexOf(x.target.value), era = e[i]; if(j>=0) e[j] = era; e[i] = x.target.value; store.set('recital', e); recEstante();
  $(`#recLugares [data-lugar="${i}"]`).focus({preventScroll:true});
};
$('#recComeca').onclick = ()=>recComeca(recEscolha());

/* ---------- No palco ---------- */
function recComeca(ids){ if(ids.length<REC_N) return; Object.assign(rec, {ids:[...ids], i:0, pct:[]}); recEntra(); }
function recEntra(){
  const id = rec.ids[rec.i], i = rec.i; loadMelody(id); if(!rec.ids) return;
  tcFimMostra(escHtml(recNome(id)), t(i ? 'A próxima. Respire e comece quando quiser.' : 'O palco é seu. A música espera cada nota sua.'), [[t('Tocar a música {} de {}', i+1, REC_N), ()=>melComecar('wait')], [t('Sair do recital'), ()=>{ recSai(); tcMel(); }]]);
}
const recTxt = ()=>rec.ids ? t('Recital: música {} de {}', rec.i+1, REC_N) : '';
function recSai(){ rec.ids = null; }
// Chamada por loadMelody: outra música, escolhida fora do recital, encerra
function recConfere(id){ if(rec.ids && rec.ids[rec.i]!==id) recSai(); }
// Chamada no fim de cada música em Melodias. true = o recital cuida do que vem depois
function recFim(score){
  if(!rec.ids) return false;
  if(repParcial()){ tcFimMostra(t('No recital a música vai inteira'), t('Comece de novo, do primeiro compasso.'), [[t('De novo'), recEntra], [t('Sair do recital'), recSai]]); return true; }
  rec.pct.push(score); if(++rec.i<REC_N){ recEntra(); return true; }
  const r = rec.ult = {d:dayKey(), ids:rec.ids, pct:rec.pct}; recSai();
  (state.progress.recitais = state.progress.recitais || []).push(r); saveProgress(); comemorar(); tcCadentes(); tcMel();
  tcFimMostra(t('Recital completo!'), t('Três músicas seguidas, do começo ao fim.'), [[t('Ver o cartão'), recCartao], [t('Outro recital'), ()=>recComeca(r.ids)], [t('Voltar ao repertório'), ()=>repTela('estante')]]);
  return true;
}

/* ---------- O cartão: as três músicas, uma coxilha atrás da outra (1080 × 1080) ---------- */
function recDesenha(r){
  const cv = document.createElement('canvas'); cv.width = cv.height = 1080; const c = cv.getContext('2d'), F = 'Onest, "Segoe UI", sans-serif', nomes = r.ids.map(recNome);
  const ceu = c.createLinearGradient(0, 0, 0, 1080); ceu.addColorStop(0, '#1c1624'); ceu.addColorStop(.5, '#4d3f78'); ceu.addColorStop(.86, '#b997ff'); c.fillStyle = ceu; c.fillRect(0, 0, 1080, 1080);
  c.fillStyle = 'rgba(255,255,255,.55)'; for(let i=0; i<80; i++){ const x = (i*137.5)%1080, y = (i*73.7)%520; if(y>70 && x<1000 && (y<250 || y<510 && x<720)) continue; c.beginPath(); c.arc(x, y, 1.2+(i%3)*.8, 0, 7); c.fill(); } // sem estrela em cima do texto
  ['#7a62b8', '#40325f', '#150f1a'].forEach((cor, k)=>{ // o relevo de cada música, como na estante
    const m = repMonta(allMelodies().find(x=>x.id===r.ids[k]).text), rel = tcRelevo(m, 1080, 1080/(m.totalBeats || 1), .75+k*.08, .59+k*.1);
    c.beginPath(); c.moveTo(0, 1080); for(let x=0; x<=1080; x+=3) c.lineTo(x, rel.em(x)); c.lineTo(1080, 1080); c.closePath(); c.fillStyle = cor; c.fill();
  });
  const cabe = (txt, peso, tam, larg)=>{ do{ c.font = `${peso} ${tam}px ${F}`; tam -= 2; }while(c.measureText(txt).width>larg && tam>24); };
  c.textAlign = 'left'; c.fillStyle = '#e5d8ff'; c.font = `500 34px ${F}`; c.fillText(t('Meu recital de bandoneon'), 80, 120);
  c.fillStyle = '#f1f0ec'; nomes.forEach((n, i)=>{ cabe(n, 650, 72, 920); c.fillText(n, 80, 226+i*94); });
  c.fillStyle = '#d0c9c4'; c.font = `400 30px ${F}`; c.fillText(new Date(r.d+'T12:00').toLocaleDateString(IDIOMAS[state.lang].html, {day:'numeric', month:'long', year:'numeric'}), 80, 484);
  c.fillStyle = '#f1f0ec'; c.font = `600 40px ${F}`; c.fillText('BanDoly', 80, 1020); c.textAlign = 'right'; c.fillStyle = '#d0c9c4'; c.font = `500 28px ${F}`; c.fillText('bandoly.app', 1000, 1020);
  return cv;
}
function recCartao(){ const r = rec.ult; if(!r) return; $('#recImg').src = recDesenha(r).toDataURL('image/png'); $('#recImg').alt = t('Cartão do recital: {}', r.ids.map(recNome).join(', ')); $('#recDlg').showModal(); }
$('#recManda').onclick = ()=>compartilharImagem(recDesenha(rec.ult), 'recital', t('Meu recital de bandoneon no BanDoly: {}.', rec.ult.ids.map(recNome).join(', ')));
$('#recFechar').onclick = ()=>$('#recDlg').close();
