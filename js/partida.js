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
  for(var i = 0; i<L.length; i++){
    var s = document.createElement('script'); s.src = L[i].src; s.async = false; // false: rodam na ordem, não na chegada
    if(i===L.length-1) s.onload = s.onerror = fim;
    document.body.appendChild(s);
  }
  setTimeout(function(){ html.classList.remove('espera'); }, 8000); // nunca deixa a página escondida
})();
