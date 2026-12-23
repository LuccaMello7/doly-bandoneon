// Grava as telas de verdade do app, num celular de 390 px e sem som, para "O que tem dentro" da página inicial (js/entrada.js).
// Rode de novo quando uma dessas telas mudar de visual, e depois ferramentas/montar_telas.py, que faz os vídeos:
//   PLAYWRIGHT=caminho/do/playwright-core node ferramentas/gravar_telas.js pt|es|en [aula,academia,melodia,mapas,eco,prof]
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core');
const LINGUA=process.argv[2]||'pt';
const fs=require('fs'),path=require('path');
setTimeout(()=>{console.log('TEMPO');process.exit(1)},85000).unref();
process.on('unhandledRejection',e=>{console.log('ERRO',e.message.slice(0,400));process.exit(1)});
const W=390,H=780,D=1.6;
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const CENAS={
  aula:{dur:7.5,hash:'#licao-3',async antes(p){await espera(2600)},async roda(p){await p.evaluate(()=>{let i=0;const f=()=>{const b=[...document.querySelectorAll('.cn-prox')].find(b=>b.offsetParent&&!b.hidden);if(b&&!b.disabled)b.click();if(++i<4)setTimeout(f,1800)};setTimeout(f,900)})}},
  academia:{dur:8,hash:'#academia',async antes(p){await p.evaluate(()=>{carregarExercicio('n6-choclo');document.querySelector('#acAuto').checked=true;acadIniciar()});await espera(900)},async roda(p){await p.evaluate(()=>{let i=0;const f=()=>{const e=acad.eventos[[...acad.pend][0]];if(e)acadToque(e.botao,e.botao[e.fole],e.fole,akOf(e.mao));if(++i<13)setTimeout(f,560)};setTimeout(f,500)})}},
  melodia:{dur:8,hash:'#melodias',async antes(p){await p.evaluate(()=>{go('melodias');loadMelody('cumparsita')});await espera(900);await p.evaluate(()=>{melComecar('listen')});await espera(1600)},async roda(){}},
  eco:{dur:9,hash:'#eco',async antes(p){await p.evaluate(()=>{ecoEscolher('ode',0);ecoAjusta('modo','musica');ecoComecar(0)});
    // toca sozinho as duas primeiras rodadas, para a gravação pegar a terceira
    await p.evaluate(()=>{window.__e=setInterval(()=>{if(eco.fase==='vez'&&!window.__q){window.__q=1;setTimeout(()=>{window.__q=0;if(eco.fase!=='vez')return;const n=eco.seq[eco.pos];ecoPress(n.btn,n.midi,ecoKb())},430)}},60)});
    await p.waitForFunction(()=>eco.rodada>=2,null,{timeout:30000})},async roda(){}},
  mapas:{dur:8.5,hash:'#mapa-acordes',async antes(p){await p.evaluate(()=>{tcVels.mapas=1;mp.repete=true;mpPinta();document.documentElement.style.scrollBehavior='auto';mpToca()});await espera(900)},async roda(p){await p.evaluate(()=>{setTimeout(()=>{mpMapa('escalas',0,'maior');tcVels.mapas=1.5;mpToca()},4600)})}},
  // o relatório de exemplo: os números contam até a nota e a tela desce até o mapa das notas
  prof:{dur:5.5,hash:'#relatorios',async antes(p){await p.evaluate(()=>{const s=document.createElement('style');s.textContent='#relVazio{display:none!important}.rel-detalhe{margin-top:0!important;padding-top:0!important;border:0!important}';document.head.append(s);document.documentElement.style.scrollBehavior='auto'});await espera(500)},async roda(p){await p.evaluate(()=>{document.querySelector('#relVerExemplo').click();const t0=performance.now()+1500,f=()=>{const k=Math.max(0,Math.min(1,(performance.now()-t0)/2200)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*e);k<1&&requestAnimationFrame(f)};f()})}},
};
(async()=>{
const b=await chromium.launch({channel:'msedge',args:['--allow-file-access-from-files','--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
await Promise.all((process.argv[3]||Object.keys(CENAS).join()).split(',').map(async nome=>{
  const c=CENAS[nome],dir=path.join(require('os').tmpdir(),'bandoly-telas',LINGUA,nome);fs.mkdirSync(dir,{recursive:true});
  const x=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:D,isMobile:true,hasTouch:true,bypassCSP:true});
  await x.route(/goatcounter|supabase/,r=>r.abort());
  await x.addInitScript(l=>{localStorage['bandoneon.lang']=JSON.stringify(l);localStorage['bandoneon.avisoProfVisto']='true';localStorage['bandoneon.instalarNao']='true';localStorage['bandoneon.pcLigado']='false';localStorage['bandoneon.perfilAluno']=JSON.stringify({exp:'nunca',inst:'nao',obj:'tango',data:'2026-12-01'});localStorage['bandoneon.progress']=JSON.stringify({lessons:{0:true,1:true},marcos:{teclado:true},days:{'2026-12-21':{fole:true}}})},LINGUA);
  const p=await x.newPage();p.on('pageerror',e=>console.log(nome,'JS',e.message));
  await p.goto('file:///'+path.join(__dirname,'..',LINGUA==='pt'?'':LINGUA,'index.html').replace(/\\/g,'/')+c.hash);await espera(1800);
  await p.evaluate(()=>{const s=document.createElement('style');s.textContent='.toast{display:none!important}';document.head.append(s);return carregarSons()});
  await c.antes(p);
  const cdp=await x.newCDPSession(p),q=[];let n=0;
  cdp.on('Page.screencastFrame',f=>{const a=path.join(dir,String(n++).padStart(4,'0')+'.jpg');fs.writeFileSync(a,Buffer.from(f.data,'base64'));q.push([a.replace(/\\/g,'/'),f.metadata.timestamp]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:W*D,maxHeight:H*D,everyNthFrame:1});
  await c.roda(p);await espera(c.dur*1000);const fim=Date.now()/1000;await cdp.send('Page.stopScreencast'); // a tela parada no fim também conta
  const L=['ffconcat version 1.0'];q.forEach(([a,t],i)=>{L.push(`file '${a}'`,`duration ${Math.max(.005,((q[i+1]||[0,Math.max(t+.05,fim)])[1]-t)).toFixed(4)}`)});L.push(`file '${q[q.length-1][0]}'`); // o último quadro vai duas vezes: sem isso o ffmpeg ignora a duração dele
  fs.writeFileSync(path.join(dir,'lista.txt'),L.join('\n'));console.log(nome,q.length,'quadros');await x.close();
}));await b.close()})();
