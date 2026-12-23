/* ================== A partida ================== */
// Os scripts do app ficam no fim do index.html com type="text/depois", que o navegador não baixa sozinho. Baixados junto com
// o CSS, eles disputavam a rede e, num celular lento, seguravam o primeiro texto por quase 2 segundos. Este arquivo roda quando a página
// e o CSS chegaram, e só então põe os scripts, na mesma ordem. Quem toca num botão antes da hora não perde o toque: ele é
// guardado e vale assim que o app fica pronto. A classe "espera" (js/moldura.js) esconde a apresentação de quem já usa o app.
(function(){
  var html = document.documentElement, L = document.querySelectorAll('script[type="text/depois"]'), pronto = false, tocado = null;
  function guarda(e){
    var b = e.target.closest && e.target.closest('button,a[href^="#"]'); if(!b) return;
    e.preventDefault(); e.stopPropagation(); tocado = b;
  }
  function fim(){
    if(pronto) return; pronto = true;
    html.classList.remove('espera'); document.removeEventListener('click', guarda, true);
    if(tocado && tocado.isConnected) tocado.click();
  }
  document.addEventListener('click', guarda, true);
  abreTitulo();
  for(var i = 0; i<L.length; i++){
    var s = document.createElement('script'); s.src = L[i].src; s.async = false; // false: rodam na ordem, não na chegada
    if(i===L.length-1) s.onload = s.onerror = fim;
    document.body.appendChild(s);
  }
  // O título de quem chega se abre como um fole, letra por letra (css/entrada.css). Fica aqui, e não em js/entrada.js, para começar já
  // no primeiro desenho da página. No fim ele volta a ser texto comum, e o tempo todo o leitor de tela lê a frase inteira.
  function abreTitulo(){
    var h = document.getElementById('entTit'), parado = false; if(!h || !h.animate || html.classList.contains('espera')) return;
    try{ parado = JSON.parse(localStorage.getItem('bandoneon.movimento') || '""')==='reduzido'; }catch(e){}
    if(parado || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var txt = h.textContent, linhas = {}, fim = 0;
    h.setAttribute('aria-label', txt); h.setAttribute('translate', 'no');
    h.innerHTML = txt.split(' ').map(function(p){ return '<span class="pal" aria-hidden="true">' + Array.from(p).map(function(l){ return '<span class="let">' + l + '</span>'; }).join('') + '</span>'; }).join(' ');
    var L = Array.from(h.querySelectorAll('.let')), B = L.map(function(l){ return l.getBoundingClientRect(); });
    if(!B[0].width){ volta(); return; }
    B.forEach(function(b, i){ var k = Math.round(b.top/8); (linhas[k] = linhas[k] || []).push(i); });
    Object.keys(linhas).forEach(function(k, n){
      var e = B[linhas[k][0]].left;
      linhas[k].forEach(function(i){
        L[i].animate([{transform:'translateX(' + (e - B[i].left)*.82 + 'px) scaleX(.35)', opacity:0}, {opacity:1, offset:.3}, {transform:'none', opacity:1}], {duration:1150, delay:60 + n*110, easing:'cubic-bezier(.16,1,.3,1)', fill:'backwards'});
      }); fim = 1210 + n*110;
    });
    setTimeout(volta, fim + 100);
    function volta(){ h.textContent = txt; h.removeAttribute('aria-label'); h.removeAttribute('translate'); }
  }
  setTimeout(function(){ html.classList.remove('espera'); }, 8000); // nunca deixa a página escondida
})();
