/* ================== O bandoneon desenhado (um Doble A) ================== */
// Vista de frente, como quem assiste: as duas caixas de laca preta com filete e flores de madrepérola, e o fole em leque de três
// seções, apoiado no joelho. É um desenho próprio, feito olhando fotos de instrumentos da fábrica de Alfred Arnold. Nada é imagem:
// abrir e fechar é geometria. O fole é um setor de círculo: embaixo as pregas quase não se afastam, em cima elas abrem.
//   const b = criarBandoneon(elemento);   b.abrir(0 a 1, ms);   b.abertura();
// Quem usa põe a cor do fole em --cor (azul abrindo, laranja fechando): ela aparece como luz entre as pregas.
const BANDONEON = {alto:210, caixa:104, pregas:7, secoes:3, papel:'62 44 516 306'};
let bandoneonSeq = 0;
function criarBandoneon(el){
  const {alto:H, caixa:D, pregas:N, secoes:S} = BANDONEON, id = 'aa' + (bandoneonSeq++), n1 = v => v.toFixed(1);
  // a flor de quatro pétalas e o losango da marchetaria
  const flor = (x, y, r) => `<g transform="translate(${x} ${y})">${[0,90,180,270].map(a=>`<path transform="rotate(${a})" d="M0 0C${r*.5} ${-r*.35} ${r*.5} ${-r} 0 ${-r}C${-r*.5} ${-r} ${-r*.5} ${-r*.35} 0 0Z"/>`).join('')}</g>`;
  const los = (x, y, r) => `<path d="M${x} ${y-r}L${x+r*.7} ${y}L${x} ${y+r}L${x-r*.7} ${y}Z"/>`;
  // uma caixa, de pé, com o fole à esquerda dela (x = 0) e os botões à direita; a outra é o espelho
  const corpo = `
    <path class="aa-alca" d="M${D-2} ${-H*.78}C${D+30} ${-H*.7} ${D+30} ${-H*.3} ${D-2} ${-H*.22}"/>
    ${[.3,.42,.54,.66].map(k=>`<rect class="aa-bt" x="${D-1}" y="${n1(-H*k-5)}" width="9" height="10" rx="3"/>`).join('')}
    <path fill="url(#${id}l)" d="M0 0V${-H}H${D-12}L${D} ${-H+12}V-12L${D-12} 0Z"/>
    <path fill="url(#${id}b)" d="M6 -4V${-H+4}H18V-4Z" opacity=".5"/>
    <rect fill="url(#${id}m)" x="0" y="${-H}" width="6" height="${H}"/>
    <path class="aa-metal" d="M74 0V${-H}"/><path class="aa-metal fino" d="M${D-6} -8V${-H+8}"/>
    <rect class="aa-filete" x="13" y="${-H+9}" width="54" height="${H-18}" rx="2"/><rect class="aa-filete" x="17" y="${-H+13}" width="46" height="${H-26}" rx="1"/>
    <path class="aa-ramo" d="M40 ${-H+28}C22 ${-H+52} 58 ${-H+62} 40 ${-H+84}M40 -28C58 -52 22 -62 40 -84"/>
    <g class="aa-perola">${flor(40,-H+30,9)}${flor(29,-H+54,7)}${flor(51,-H+68,7)}${los(47,-H+46,4)}${los(33,-H+76,4)}
      ${flor(40,-30,9)}${flor(51,-54,7)}${flor(29,-68,7)}${los(33,-46,4)}${los(47,-76,4)}</g>`;
  // as letras não podem sair espelhadas na caixa da esquerda: entram por cima, no centro de cada uma
  const selo = `<circle r="17" fill="url(#${id}o)"/><circle r="13.5" class="aa-aro"/><text class="aa-letras" y="5">AA</text>`;
  const T = N*S + (S-1); // pregas mais as duas madeiras do meio
  let pregas = '';
  for(let i=0;i<T;i++) pregas += '<path class="aa-luz"/><path class="aa-prega"/><path class="aa-brilho"/><path class="aa-ponta"/><path class="aa-ponta"/>';
  el.innerHTML = `<svg class="aa" viewBox="${BANDONEON.papel}" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#2b2320"/><stop offset=".3" stop-color="#15100f"/><stop offset=".72" stop-color="#1d1715"/><stop offset=".8" stop-color="#3a302b"/><stop offset="1" stop-color="#0d0a09"/></linearGradient>
    <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}m" x1="0" x2="1"><stop offset="0" stop-color="#8d8993"/><stop offset=".5" stop-color="#f3f0ea"/><stop offset="1" stop-color="#77737d"/></linearGradient>
    <linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d9a0"/><stop offset=".5" stop-color="#b98f48"/><stop offset="1" stop-color="#7d5a25"/></linearGradient></defs>
    <ellipse class="aa-chao" cx="320" cy="334" rx="150" ry="9"/>
    <g class="aa-fole">${pregas}</g><g class="aa-c">${corpo}</g><g class="aa-c">${corpo}</g><g class="aa-s">${selo}</g><g class="aa-s">${selo}</g></svg>`;
  const svg = el.firstElementChild, ps = [...svg.querySelectorAll('.aa-fole path')], cs = svg.querySelectorAll('.aa-c'), ss = svg.querySelectorAll('.aa-s'), chao = svg.querySelector('.aa-chao');
  let ab = .3, raf = 0;
  function desenha(){
    const larg = 46 + 34*ab, ang = .1 + 1.42*ab, ri = larg/ang, ro = ri + H, y0 = 262 + 14*(1-ab), cx = 320, cy = y0 + ri;
    const P = (r, a) => n1(cx + r*Math.sin(a)) + ' ' + n1(cy - r*Math.cos(a));
    const madeira = 9/ro, passo = (ang - (S-1)*madeira)/(N*S);
    let a = -ang/2;
    for(let i=0;i<T;i++){
      const wood = (i+1) % (N+1) === 0, w = wood ? madeira : passo, m = a + w/2, p = i*5;
      // a quina de couro tem sempre a mesma espessura: o que cresce ao abrir é o papel entre uma e outra
      const eT = wood ? w/2 : Math.min(w/2, 3.6/ro), eB = wood ? w/2 : Math.min(w/2, 1.5/ri), sobe = wood ? 5 : 3;
      ps[p].setAttribute('d', wood ? '' : `M${P(ri,a)}L${P(ro-6,a)}L${P(ro,m)}L${P(ro-6,a+w)}L${P(ri,a+w)}Z`);
      ps[p+1].setAttribute('d', `M${P(ri-1,m-eB)}L${P(ro+sobe,m-eT)}L${P(ro+sobe,m+eT)}L${P(ri-1,m+eB)}Z`);
      ps[p+2].setAttribute('d', `M${P(ri+4,m-eB*.6)}L${P(ro-8,m-eT*.6)}`);
      ps[p+3].setAttribute('d', `M${P(ro-(wood?22:9),m-eT)}L${P(ro+sobe+1,m-eT)}L${P(ro+sobe+1,m+eT)}L${P(ro-(wood?22:9),m+eT)}${wood ? `L${P(ro-28,m)}` : ''}Z`);
      ps[p+4].setAttribute('d', `M${P(ri-3,m-eB)}L${P(ri+(wood?14:7),m-eB)}L${P(ri+(wood?14:7),m+eB)}L${P(ri-3,m+eB)}Z`);
      ps[p+1].classList.toggle('madeira', wood); a += w;
    }
    const g = ang/2*180/Math.PI, [x, y] = P(ri, ang/2).split(' ').map(Number), meio = -H/2;
    cs[0].setAttribute('transform', `translate(${x} ${y}) rotate(${n1(g)})`);
    cs[1].setAttribute('transform', `translate(${n1(640-x)} ${y}) rotate(${n1(-g)}) scale(-1 1)`);
    ss[0].setAttribute('transform', `translate(${x} ${y}) rotate(${n1(g)}) translate(40 ${meio})`);
    ss[1].setAttribute('transform', `translate(${n1(640-x)} ${y}) rotate(${n1(-g)}) translate(-40 ${meio})`);
    chao.setAttribute('rx', n1(120 + 90*ab));
  }
  desenha();
  return {
    abertura: () => ab,
    // vai até v em ms, em passo constante (o fole é puxado, não salta)
    abrir(v, ms = 420){
      cancelAnimationFrame(raf); v = Math.max(0, Math.min(1, v)); const de = ab, t0 = performance.now();
      if(!ms || movReduzido() || document.hidden){ ab = v; desenha(); return; }
      const anda = agora => { const k = Math.min(1, Math.max(0, (agora - t0)/ms)); ab = de + (v - de)*k; desenha(); if(k<1) raf = requestAnimationFrame(anda); };
      raf = requestAnimationFrame(anda);
    },
  };
}
