/* ================== Praticar 5 minutos ================== */
// Uma sessão pronta em três partes, para quem abre o app sem saber o que treinar: os botões que a pessoa mais erra
// (Academia, modo Aprender), o próximo exercício do nível dela e uma fase da música do dia do RepeTCHÊ. As telas são as
// mesmas de sempre: aqui só se escolhe o que vem, mostra a barra "Parte 1 de 3" e, no fim de cada parte (ganchosFim),
// a janela que chama a seguinte. O dia de hoje fica em 'sessao' {dia, feitas, res, plano}: dá para sair e continuar depois.
const SESSAO_PULA = ['n1-direita', 'n1-esquerda', 'n1-sem-ajuda']; // sorteios de botões: a primeira parte já é isso
const sessao = {ativa:false, plano:null, modoAntes:null, timer:0, trocando:false};
const sessaoHoje = () => { const s = store.get('sessao', null); return s && s.dia===dayKey() ? s : null; };
const sessaoFeita = () => { const s = sessaoHoje(); return !!s && s.feitas>=3; };
const diaN = () => Math.floor(new Date(dayKey() + 'T12:00:00').getTime()/864e5);

function sessaoMontar(){
  const lista = todosExercicios().filter(e=>e.nivel<=6 && !e.pendente && !SESSAO_PULA.includes(e.id)), firmes = lista.filter(e=>e.nivel>=3);
  const ex = lista.find(e=>!acadConcluido(e.id)) || firmes[diaN() % firmes.length];
  const id = ecoDoDia(), prox = ecoProximaFase(id);
  return [{tipo:'botoes'}, {tipo:'exercicio', id:ex.id}, {tipo:'musica', id, fase:prox==='tudo' ? diaN() % ecoFases(id).length : prox}];
}
// O nome e a linha de baixo de cada parte
function sessaoTexto(p){
  if(p.tipo==='botoes'){ const f = acadFracos();
    return {t:t(f.tipo==='fracos' ? 'Os botões que você mais erra' : 'Botões que você ainda não tocou'), d:[...new Set(f.itens.map(x=>noteName(x.midi)))].join(', ')}; }
  if(p.tipo==='exercicio'){ const e = exercicioPorId(p.id); return {t:t(e.titulo), d:t('Academia, nível {}', e.nivel)}; }
  const n = ecoFases(p.id).length;
  return {t:ecoTitulo(ecoMusica(p.id).m.title), d:n<2 ? 'RepeTCHÊ' : t('RepeTCHÊ, fase {} de {}', p.fase+1, n)};
}
const sessaoAba = p => p.tipo==='musica' ? 'eco' : 'academia';
function sessaoPartesHtml(plano, feitas, res){
  return plano.map((p, i)=>{ const x = i<feitas && res[i] ? res[i] : sessaoTexto(p);
    return `<li class="${i<feitas ? 'feita' : i===feitas ? 'atual' : ''}"><span class="sess-n">${i<feitas ? '<svg aria-hidden="true"><use href="#i-check"/></svg>' : i+1}</span><span class="sess-txt"><b>${escHtml(x.t)}</b><small>${escHtml(x.d)}</small></span></li>`; }).join('');
}
// O cartão do Início (e o atalho na rotina do Meu estudo)
function renderSessao(){
  const s = sessaoHoje(), feitas = s ? s.feitas : 0, pronta = feitas>=3;
  $('#v-inicio').classList.toggle('sess-feita', pronta);
  $('#sessTit').textContent = pronta ? 'Sessão de hoje feita' : 'Praticar 5 minutos';
  $('#sessSub').textContent = pronta ? 'Amanhã o app monta outra. Se quiser continuar, siga o seu caminho ou faça mais uma.' : 'O app escolheu três partes curtas para hoje. É só começar.';
  $('#sessPartes').innerHTML = sessaoPartesHtml(s ? s.plano : sessaoMontar(), feitas, s ? s.res : []);
  $('#sessBtnTxt').textContent = pronta ? 'Fazer mais uma' : feitas ? t('Continuar na parte {}', feitas+1) : 'Começar';
}

function sessaoComecar(){
  let s = sessaoHoje();
  if(!s || s.feitas>=3){ s = {dia:dayKey(), feitas:0, res:[], plano:sessaoMontar()}; store.set('sessao', s); contarUso('sessao-comecou'); }
  if(!sessao.ativa) sessao.modoAntes = acad.modo;
  sessao.ativa = true; sessao.plano = s.plano; sessaoParte(s.feitas);
}
function sessaoParte(i){
  const p = sessao.plano[i]; clearTimeout(sessao.timer);
  sessao.trocando = true; go(sessaoAba(p)); sessao.trocando = false;
  sessaoBarra(i);
  if(p.tipo==='musica'){ eco.id = p.id; store.set('ecoMusica', eco.id); ecoComecar(p.fase); return; }
  const id = p.tipo==='botoes' ? ACAD_SESSAO.id : p.id, feito = state.progress.academia[id];
  carregarExercicio(id);
  // a primeira vez é no Aprender (o app mostra o botão); com ele dominado, no Praticar
  sessaoModo(p.tipo==='exercicio' && feito && (feito.melhor.aprender||0)>=80 ? 'praticar' : 'aprender');
  $('#acStart').click();
}
const sessaoModo = m => { if(acad.modo!==m) $(`#acModo [data-modo="${m}"]`).click(); };
function sessaoBarra(i){
  $('#sessBarra').hidden = false; document.body.classList.add('em-sessao');
  $('#sessPontos').innerHTML = [0,1,2].map(k=>`<i class="${k<i ? 'f' : k===i ? 'a' : ''}"></i>`).join('');
  $('#sessBarraTxt').innerHTML = `<small>${t('Parte {} de 3', i+1)}</small><b>${escHtml(sessaoTexto(sessao.plano[i]).t)}</b>`;
}
// Fim da sessão ou saída no meio: a barra some e a Academia volta ao modo que a pessoa usava
function sessaoLargar(){
  if(!sessao.ativa) return;
  clearTimeout(sessao.timer); sessao.ativa = false; $('#sessBarra').hidden = true; document.body.classList.remove('em-sessao');
  if($('#sessDlg').open) $('#sessDlg').close();
  acadParar(); if(sessao.modoAntes) sessaoModo(sessao.modoAntes);
  renderSessao();
}
ganchosFim.push(f=>{
  const s = sessaoHoje(); if(!sessao.ativa || !s) return;
  const p = s.plano[s.feitas]; if(!p || f.id!==(p.tipo==='botoes' ? ACAD_SESSAO.id : p.id)) return;
  acadParar(); // sem o "repetir sozinho" da Academia
  s.res[s.feitas] = {t:sessaoTexto(p).t, d:f.tipo==='eco' ? t(plural(f.estrelas, '{} estrela', '{} estrelas'), f.estrelas) : t('{} de {} de primeira', f.certas, f.total)};
  s.feitas++; store.set('sessao', s);
  if(s.feitas>=3){ logPractice('sessao'); contarUso('sessao-terminou'); }
  sessao.timer = setTimeout(sessaoJanela, movReduzido() ? 300 : f.tipo==='eco' ? 2200 : 1100); // dá tempo de ver o último acerto
});
function sessaoJanela(){
  const s = sessaoHoje(); if(!sessao.ativa || !s || $('#sessDlg').open) return;
  const fim = s.feitas>=3, dias = streak();
  $('#sessDlgTit').textContent = fim ? 'Sessão completa!' : t('Parte {} pronta', s.feitas);
  $('#sessDlgTxt').textContent = fim ? t(plural(dias, 'Você praticou {} dia seguido. Amanhã tem outra.', 'Você praticou {} dias seguidos. Amanhã tem outra.'), dias)
    : t(s.feitas===1 ? 'Faltam duas partes curtas.' : 'Só falta a música.');
  $('#sessDlgPartes').innerHTML = sessaoPartesHtml(s.plano, s.feitas, s.res);
  $('#sessSeguir').textContent = fim ? 'Voltar ao Início' : t('Ir para a parte {}', s.feitas+1);
  $('#sessParar').textContent = fim ? 'Fazer mais uma' : 'Parar por agora';
  $('#sessDlg').dataset.fim = fim ? '1' : '';
  $('#sessDlg').showModal(); if(fim) comemorar();
}
$('#sessSeguir').onclick = ()=>{ const s = sessaoHoje(); $('#sessDlg').close(); if(!s || s.feitas>=3){ sessaoLargar(); go('inicio'); } else sessaoParte(s.feitas); };
$('#sessParar').onclick = ()=>{ const fim = sessaoFeita(); sessaoLargar(); if(fim) sessaoComecar(); else go('inicio'); };
$('#sessDlg').addEventListener('cancel', e=>{ e.preventDefault(); sessaoLargar(); go('inicio'); });
$('#sessSair').onclick = ()=>{ sessaoLargar(); go('inicio'); };
document.addEventListener('click', e=>{ if(e.target.closest('[data-sessao]')) sessaoComecar(); });
ganchosAba.push(v=>{ if(sessao.ativa && !sessao.trocando && v!==sessaoAba(sessao.plano[Math.min(2, sessaoHoje() ? sessaoHoje().feitas : 0)])) sessaoLargar(); });
renderSessao();
