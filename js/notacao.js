/* ================== Notação: nomes grafados, pauta e figuras em SVG ================== */
// Usado pelas cenas das Lições e da Teoria (js/cenas.js) e pelos laboratórios. Baixado com elas: ver baixarArquivos() em
// teoria.js. grafa() dá o nome certo da nota (Mi♭ e não Ré♯ quando a letra é Mi); pautaT(), figuraT() e pausaT() desenham.

/* ---------- nomes das notas ---------- */
// grafa(midi, letra): a letra (0 = Dó … 6 = Si) vem da regra (do intervalo, da escala, do acorde);
// o acidente e a oitava saem da distância até a nota natural. Dó♭5 é a tecla do Si4.
const T_NAT = [0,2,4,5,7,9,11];
const T_SINAL = {'-2':'𝄫','-1':'♭','0':'','1':'♯','2':'𝄪'};
const T_LETRA_SUST = [0,0,1,1,2,3,3,4,4,5,5,6], T_LETRA_BEMOL = [0,1,1,2,2,3,4,4,5,5,6,6];
const pcDe = m => ((m%12)+12)%12;
function grafa(m, letra){
  let oct = Math.floor(m/12) - 1, acid = m - ((oct+1)*12 + T_NAT[letra]);
  if(acid > 6){ oct++; acid -= 12; } else if(acid < -6){ oct--; acid += 12; }
  return {m, letra, acid, oct, d: oct*7 + letra};
}
const grafaSust = m => grafa(m, T_LETRA_SUST[pcDe(m)]);
const grafaBem = m => grafa(m, T_LETRA_BEMOL[pcDe(m)]);
const nomeG = (g, oit=true) => letterNames()[g.letra] + T_SINAL[g.acid] + (oit ? g.oct : '');
const nomeL = l => letterNames()[((l%7)+7)%7];

/* ---------- a pauta ---------- */
// o: {clave, notas:[{d, acid, x, cls, vazia}], W, armadura:{acid:±1, n}, compasso:[4,4], barras:[x], chave:{i, j, rotulo}, rotulos:[...]}
// Notas com o mesmo x formam um acorde (a segunda vizinha vai para o lado). A linha de baixo é Mi4 (sol) ou Sol2 (fá).
const T_BASE = {sol:30, fa:18};
const T_ARM = {sol:{s:[38,35,39,36,33,37,34], b:[34,37,33,36,32,35,31]}, fa:{s:[24,21,25,22,19,23,20], b:[20,23,19,22,18,21,17]}};
function pautaT(o){
  const clave = o.clave || 'sol', base = T_BASE[clave], W = o.W || 360, Y = d=>120 - (d-base)*6;
  let s = `<svg class="tq-pauta" viewBox="0 0 ${W} 168" role="img" aria-label="${clave==='sol' ? t('Clave de sol') : t('Clave de fá')}">`;
  for(let i=0;i<5;i++) s += `<line class="pl" x1="8" x2="${W-8}" y1="${120-i*12}" y2="${120-i*12}"/>`;
  s += clave==='sol' ? '<text class="clave" x="14" y="131" font-size="74">𝄞</text>' : '<text class="clave" x="16" y="110" font-size="50">𝄢</text>';
  let x = 64;
  if(o.armadura && o.armadura.n){
    const lista = T_ARM[clave][o.armadura.acid > 0 ? 's' : 'b'];
    for(let i=0;i<o.armadura.n;i++) s += `<text class="acid arm" x="${x + i*11}" y="${Y(lista[i]) + 7}" style="--i:${i}">${o.armadura.acid > 0 ? '♯' : '♭'}</text>`;
    x += o.armadura.n*11 + 8;
  }
  if(o.compasso) s += `<text class="tsig" x="${x+8}" y="94">${o.compasso[0]}</text><text class="tsig" x="${x+8}" y="118">${o.compasso[1]}</text>`;
  (o.barras || []).forEach(bx=>{ s += `<line class="pl barra" x1="${bx}" x2="${bx}" y1="72" y2="120"/>`; });
  const notas = (o.notas || []).map((n, i)=>({...n, i, xx:n.x}));
  const porX = {}; notas.forEach(n=>{ (porX[n.x] = porX[n.x] || []).push(n); });
  Object.values(porX).forEach(g=>{ g.sort((a, b)=>a.d-b.d); for(let k=1;k<g.length;k++) if(g[k].d - g[k-1].d === 1 && g[k-1].xx === g[k-1].x) g[k].xx = g[k].x + 15; });
  notas.forEach(n=>{
    const y = Y(n.d), xx = n.xx; let g = '';
    for(let k=base-2; k>=n.d; k-=2) g += `<line class="pl" x1="${xx-14}" x2="${xx+14}" y1="${Y(k)}" y2="${Y(k)}"/>`;
    for(let k=base+10; k<=n.d; k+=2) g += `<line class="pl" x1="${xx-14}" x2="${xx+14}" y1="${Y(k)}" y2="${Y(k)}"/>`;
    if(n.acid || n.bequadro) g += `<text class="acid" x="${n.x-26 - (porX[n.x].length > 1 && n.acid ? 0 : 0)}" y="${y+7}">${n.bequadro ? '♮' : T_SINAL[n.acid]}</text>`;
    g += `<ellipse class="${n.vazia ? 'cab-vazia' : 'cab'}" cx="${xx}" cy="${y}" rx="8" ry="6" transform="rotate(-20 ${xx} ${y})"/>`;
    s += `<g class="nota ${n.cls || ''}" data-i="${n.i}">${g}</g>`;
  });
  if(o.chave){
    const a = notas[o.chave.i], b = notas[o.chave.j];
    if(a && b){ const yt = Math.max(16, Math.min(Y(a.d), Y(b.d)) - 26);
      s += `<g class="chave-g"><path class="chave" d="M${a.xx} ${yt+8} V${yt} H${b.xx} V${yt+8}"/><text class="chave-txt" x="${(a.xx+b.xx)/2}" y="${yt-6}">${o.chave.rotulo}</text></g>`; }
  }
  (o.rotulos || []).forEach((r, i)=>{ const n = notas.find(q=>q.i===i); if(n && r) s += `<text class="rot-nota" x="${n.x}" y="162">${r}</text>`; });
  return s + (o.extra || '') + '</svg>';
}
// x das notas espalhadas na pauta
const xsT = (n, x0=110, W=360, max=46) => Array.from({length:n}, (_, i)=>x0 + i*(n > 1 ? Math.min(max, (W - x0 - 26)/(n-1)) : 0));

/* ---------- figuras e pausas desenhadas (Figuras, Compasso e Ritmo do tango) ---------- */
function figuraT(tipo, x, y=96, o={}){
  const vazia = tipo==='semibreve' || tipo==='minima', haste = tipo!=='semibreve', band = {colcheia:1, semicolcheia:2}[tipo] || 0;
  let s = `<g class="fig ${o.cls || ''}" data-i="${o.i ?? ''}"><ellipse class="${vazia ? 'cab-vazia' : 'cab'}" cx="${x}" cy="${y}" rx="8" ry="6" transform="rotate(-20 ${x} ${y})"/>`;
  if(haste) s += `<line class="ph" x1="${x+7}" x2="${x+7}" y1="${y-1}" y2="${y-36}"/>`;
  for(let b=0;b<band;b++) s += `<path class="pb" d="M${x+7} ${y-36+b*8} c 2 6 11 8 9 18"/>`;
  if(o.ponto) s += `<circle class="cab" cx="${x+15}" cy="${y-3}" r="2.6"/>`;
  if(o.acento) s += `<text class="acento" x="${x}" y="${y+28}">&gt;</text>`;
  return s + '</g>';
}
function pausaT(tipo, x, o={}){ // na pauta de 5 linhas (linhas em 72…120)
  let s = `<g class="fig pausa ${o.cls || ''}" data-i="${o.i ?? ''}">`;
  if(tipo==='semibreve') s += `<rect class="cab" x="${x-8}" y="84" width="16" height="6"/>`;
  else if(tipo==='minima') s += `<rect class="cab" x="${x-8}" y="90" width="16" height="6"/>`;
  else if(tipo==='seminima') s += `<path class="pausa-sem" d="M${x-3} 75 L${x+4} 84 L${x-3} 92 L${x+4} 100 Q${x-7} 97 ${x-1} 108"/>`; // o zigue-zague com o gancho embaixo
  else { const n = tipo==='semicolcheia' ? 2 : 1;
    s += `<line class="ph" x1="${x+5}" x2="${x-3}" y1="88" y2="${tipo==='semicolcheia' ? 118 : 110}"/>`;
    for(let k=0;k<n;k++) s += `<circle class="cab" cx="${x-3}" cy="${90+k*10}" r="3"/><path class="ph" d="M${x-3} ${92+k*10} q 5 1 ${8 - k*2} ${-4}"/>`; }
  return s + '</g>';
}
