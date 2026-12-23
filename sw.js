// Service worker: guarda o app no aparelho para funcionar offline.
// Estratégia "rede primeiro": online sempre pega a versão mais nova; offline usa o cache.
// Ao adicionar um arquivo novo ao index.html, inclua-o em ARQUIVOS (os testes conferem).
const CACHE = 'bandoly-v119'; // mudar o nome apaga o cache antigo na ativação
// O som gravado (3,3 MB) tem um cache só dele, que não é refeito a cada versão do app. Ele não entra na instalação:
// é guardado quando a pessoa toca pela primeira vez. Se o arquivo do som mudar, suba o número.
const CACHE_SONS = 'bandoly-sons-1', SONS = 'sons/bandoneon.js';
// Os quadros do gaúcho do RepeTCHÊ (2 a 4 MB) e as falas dele (cerca de 250 KB por idioma) seguem a mesma regra: guardados quando ele aparece pela primeira vez.
const CACHE_GAUCHO = 'bandoly-gaucho-1', GAUCHO = ['gaucho-g', 'gaucho-p', 'gaucho-mapa', 'voz-pt', 'voz-es', 'voz-en'].map(n => `imagens/repetche/${n}.js`);
const ARQUIVOS = [
  "./",
  "css/app.css",
  "css/cenas.css",
  "css/tocar.css",
  "css/teclas.css",
  "css/gravar.css",
  "css/mapas.css",
  "css/salas.css",
  "css/listas.css",
  "css/eco.css",
  "css/inicio.css",
  "css/entrada.css",
  "fontes/onest-latin.woff2",
  "fontes/onest-latin-ext.woff2",
  "favicon.ico",
  "icones/icone-192.png",
  "icones/icone-512.png",
  "icones/icone-maskable-512.png",
  "icones/logo-cabecalho.png",
  "imagens/doly/disco.jpg",
  "imagens/doly/disco-posteiros.jpg",
  "imagens/doly/lp-posteiros.jpg",
  "imagens/doly/tafona.jpg",
  "imagens/doly/estudio.jpg",
  "imagens/doly/grupo.jpg",
  "imagens/doly/juventude.jpg",
  "imagens/doly/medalha-2001.jpg",
  "imagens/doly/palco.jpg",
  "index.html",
  "doly-costa/",
  "perguntas-frequentes/",
  "privacidade/",
  "termos/",
  "professores/",
  "teoria/",
  "licoes/",
  "indice/",
  "notas-do-bandoneon/",
  "acordes/",
  "escalas/",
  "js/ajustes.js",
  "js/goatcounter.js",
  "js/notacao.js",
  "js/cenas.js",
  "js/aulas-dados.js",
  "js/cenas-mais.js",
  "js/cenas-terra.js",
  "js/licoes-cenas.js",
  "js/teoria-cenas.js",
  "js/moldura.js",
  "js/atalhos.js",
  "js/audio.js",
  "js/base.js",
  "js/desafios.js",
  "js/escalas.js",
  "js/fole.js",
  "js/movimento.js",
  "js/menus.js",
  "js/ouvido.js",
  "js/partida.js",
  "js/gaucho.js",
  "js/eco.js",
  "js/qualnota.js",
  "imagens/repetche/gaucho.webp",
  "imagens/repetche/rosto.webp",
  "js/cascata.js",
  "js/trilha.js",
  "js/conta.js",
  "js/relatorio.js",
  "js/turmas.js",
  "js/repertorio.js",
  "js/tocar.js",
  "js/teclas.js",
  "js/gravar.js",
  "js/recital.js",
  "imagens/partituras/suipacha.webp",
  "imagens/partituras/olhos-negros.webp",
  "imagens/partituras/el-cuzquito.webp",
  "js/inicio.js",
  "js/entrada.js",
  "js/sessao.js",
  "js/indice.js",
  "imagens/doly/estudio-retrato.jpg",
  "imagens/doly/videos/pvjzxZ0KdsY.jpg",
  "imagens/doly/videos/CxJt4BrC0qE.jpg",
  "imagens/doly/videos/RkhUPdT80Sc.jpg",
  "js/controles.js",
  "js/professor.js",
  "js/contato.js",
  "js/teoria-textos.js",
  "js/teoria-frases.js",
  "js/teoria-kit.js",
  "js/teoria-topicos.js",
  "css/teoria.css",
  "js/teoria.js",
  "js/init.js",
  "icones/bandeiras/gb.svg",
  "icones/bandeiras/es.png",
  "icones/bandeiras/br.svg",
  "js/i18n.js",
  "js/licoes.js",
  "js/mapas.js",
  "js/melodias.js",
  "js/microfone.js",
  "js/acordes.js",
  "js/bandoneon.js",
  "js/academia.js",
  "js/partituras.js",
  "js/rotina.js",
  "js/musicxml.js",
  "js/navegacao.js",
  "js/ritmo.js",
  "js/teclado.js",
  "manifest.webmanifest",
];
// Espanhol e inglês: só quem usa o app nesses idiomas guarda estas páginas e o dicionário
const TRADUCAO = ["js/i18n-textos.js", "js/licoes-traducao.js"];
const POR_IDIOMA = {
  es: [
    "es/index.html",
    "es/doly-costa/",
    "es/teoria/",
    "es/perguntas-frequentes/",
    "es/licoes/",
    "es/indice/",
    "es/notas-do-bandoneon/",
    "es/acordes/",
    "es/escalas/",
  ],
  en: [
    "en/index.html",
    "en/doly-costa/",
    "en/teoria/",
    "en/perguntas-frequentes/",
    "en/licoes/",
    "en/indice/",
    "en/notas-do-bandoneon/",
    "en/acordes/",
    "en/escalas/",
  ],
};
// o cache próprio de um arquivo pesado, ou nada
const cachePesado = url => { const p = new URL(url).pathname; return p.endsWith('/' + SONS) ? CACHE_SONS : GAUCHO.some(g => p.endsWith('/' + g)) ? CACHE_GAUCHO : null; };

// Os idiomas das páginas do BanDoly abertas agora (é uma delas que está instalando o service worker)
async function idiomasAbertos(){
  const paginas = await self.clients.matchAll({type:'window', includeUncontrolled:true});
  const raiz = new URL('./', self.location).pathname;
  const pastas = paginas.map(p => new URL(p.url).pathname.slice(raiz.length).split('/')[0]);
  return Object.keys(POR_IDIOMA).filter(l => pastas.includes(l));
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const idiomas = await idiomasAbertos();
    const extras = idiomas.length ? [...TRADUCAO, ...idiomas.flatMap(l => POR_IDIOMA[l])] : [];
    await (await caches.open(CACHE)).addAll([...ARQUIVOS, ...extras]);
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // quem já tinha o som guardado num cache antigo não baixa de novo
    const sons = await caches.open(CACHE_SONS), url = new URL(SONS, self.location).href;
    if(!await sons.match(url)){ const antigo = await caches.match(url); if(antigo) await sons.put(url, antigo); }
    const nomes = await caches.keys();
    await Promise.all(nomes.filter(k => k !== CACHE && k !== CACHE_SONS && k !== CACHE_GAUCHO).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if(e.request.headers.has('range')) return; // vídeo e áudio pedem pedaços: o navegador cuida sozinho
  const pesado = cachePesado(e.request.url); if(pesado){ e.respondWith(responderPesado(e.request, pesado)); return; }
  e.respondWith(
    fetch(e.request).then(r => {
      if(r.ok && r.status !== 206){ const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
      return r;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}))
  );
});
// O som e o gaúcho não mudam: guardados uma vez, vêm sempre do aparelho
async function responderPesado(pedido, cache){
  const c = await caches.open(cache), guardado = await c.match(pedido, {ignoreSearch: true});
  if(guardado) return guardado;
  const r = await fetch(pedido);
  if(r.ok && r.status !== 206) await c.put(pedido, r.clone());
  return r;
}
