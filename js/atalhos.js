/* ================== Teclado do computador ================== */
// Espaço: troca o fole (Teclado, Melodias, Acordes e Academia) ou marca o tempo (Ritmo). A/F: seguram a válvula de ar.
document.addEventListener('keydown',e=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName) || document.querySelector('dialog[open]')) return; // numa janela, Espaço aperta o botão dela
  if(e.code==='Space'){
    if(currentView==='teclado'){ e.preventDefault(); if(!e.repeat) setDir(state.dir==='open'?'close':'open'); }
    else if(currentView==='ritmo'){ e.preventDefault(); if(!e.repeat) tap(); }
    else if(currentView==='melodias'){ e.preventDefault(); if(!e.repeat && !$('#melAuto').checked) setMelDir(mel.dir==='open'?'close':'open'); }
    else if(currentView==='acordes' && !(e.target.closest && e.target.closest('button,a,[tabindex]'))){ e.preventDefault(); if(!e.repeat) $('#chVira').click(); }
    else if(currentView==='academia'){ e.preventDefault(); if(!e.repeat && !acadFoleAuto()) acadVirarFole(); }
    else if(currentView==='indice' && !(e.target.closest && e.target.closest('button,a,[tabindex]'))){ e.preventDefault(); if(!e.repeat) indTrocarFole(); }
    else if(currentView==='mapas' && !(e.target.closest && e.target.closest('button,a,input,[tabindex]'))){ e.preventDefault(); if(!e.repeat) mpFole(mp.fole==='open' ? 'close' : 'open'); }
  }
  if(currentView==='teclado' && (e.code==='KeyA'||e.code==='KeyF') && !(typeof pc!=='undefined' && pc.ligado)){ e.preventDefault(); // com o teclado do computador ligado, A e F tocam notas
    valve(e.code==='KeyA'?'open':'close'); }
});
document.addEventListener('keyup',e=>{ if((e.code==='KeyA' && bel.valve==='open') || (e.code==='KeyF' && bel.valve==='close')) valve(null); });
