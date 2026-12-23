---
name: bandoly
description: Guia completo do projeto BanDoly (app para aprender bandoneon, bandoly.app, repositório doly-bandoneon). Use sempre que for mexer neste repositório — código do app, testes, traduções, páginas estáticas (lições, teoria, perguntas, Doly Costa), design e movimento, desempenho, SEO ou publicação — e antes de responder perguntas sobre como o app funciona. Traz a arquitetura, as convenções, o fluxo obrigatório antes de cada commit, as armadilhas já encontradas e as regras de conteúdo (direitos autorais, dedilhado, privacidade).
---

# BanDoly — guia do projeto

BanDoly ("bandoneon + Doly") é um app gratuito para aprender bandoneon, em homenagem a Doly Carlos
da Costa, bandoneonista de Caçapava do Sul (RS). Site: **https://bandoly.app** (GitHub Pages, arquivo
`CNAME`). Repositório: `github.com/LuccaMello7/doly-bandoneon`, branch **main**. O dono do projeto
fala **português do Brasil**: responda e escreva tudo em pt-BR.

## 1. Fluxo obrigatório antes de publicar

**Quando rodar os testes** (combinado com o dono em 2026-12-22):
- **Durante o trabalho:** só os da parte que mudou, `python tests/rodar_testes.py palavra`.
- **Antes de publicar:** todos, uma vez, na versão final. Mudou o código depois disso → todos de novo.
- **Só documentação interna** (README, DESIGN, PRODUCT, ARCHITECTURE, este guia): nenhum. No ARCHITECTURE.md, rode
  `python ferramentas/verificar_arquitetura.py`. Páginas do site, traduções e textos das aulas não são documentação interna.
- O GitHub roda todos de novo a cada envio (`.github/workflows/testes.yml`), mas só avisa: o site já foi publicado.

1. `python tests/rodar_testes.py` → precisa dar **N/N testes passaram**. Ele também confere:
   - que todo `src`/`href` do `index.html` está em `ARQUIVOS` no `sw.js`;
   - que as páginas geradas estão atualizadas (`gerar_idiomas.py`, `gerar_licoes.py`, `gerar_teoria.py`, `gerar_indice.py` e `gerar_referencia.py` com `--verificar`).
2. Mexeu no `index.html`, em `doly-costa/`, em `perguntas-frequentes/` ou no dicionário → `python ferramentas/gerar_idiomas.py`.
3. Mexeu nas lições (`js/licoes.js`, `js/licoes-traducao.js`) → `python ferramentas/gerar_licoes.py`.
4. Mexeu nos textos da teoria (`js/teoria-textos.js`) → `python ferramentas/gerar_teoria.py`. Mexeu no mapa
   (`DEFAULT_LAYOUT` em base.js) ou nos acordes (`chordVoicings` em acordes.js) → `python ferramentas/gerar_referencia.py`.
5. `python ferramentas/extrair_textos.py` → precisa terminar em **0 sem tradução**.
6. Mudou qualquer arquivo servido → suba o número em `const CACHE = 'bandoly-vNN'` no `sw.js`. Arquivo novo
   → acrescente em `ARQUIVOS`.
7. `git fetch` antes de publicar: o dono também trabalha pelo Claude Code na web (ramos `claude/*`, PRs).
   Se o remoto andou, faça merge (`--ff-only` quando der) e rode os testes de novo.
8. Commit em português, explicando o que mudou para quem usa, terminando com:
   `Co-Authored-By: Claude <noreply@anthropic.com>`
9. Publique direto na main: `GIT_TERMINAL_PROMPT=0 git push`. Não precisa de PR; o GitHub Pages
   publica em 1–2 minutos. Se o dono não vir as mudanças, é cache: Ctrl+Shift+R.

Depois de mudanças visuais, **confira por captura de tela** (seção 9) antes de dizer que ficou pronto.
Seja honesto sobre o que não foi testado (celular real, MIDI real, microfone real).

## 2. Arquitetura (sem build)

- `index.html` (todas as abas) + `css/app.css` + `js/*.js` em **scripts clássicos com `type="text/depois"`**, que
  `js/partida.js` carrega depois da página e do CSS (script novo do app: use esse `type`, nunca `defer`). Eles
  compartilham o escopo global e rodam na ordem do `index.html`. **O mapa oficial está em `ARCHITECTURE.md`** (ordem
  dos scripts, áreas, invariantes, fronteiras de dados) e os porquês em `docs/decisoes/`. Mudou a ordem ou as áreas →
  atualize o ARCHITECTURE.md (os testes conferem). Decisão grande nova → registro novo em `docs/decisoes/`.
  Código que roda no carregamento só pode usar o que veio antes; dentro de funções, tudo já existe.
  As **aulas** (Lições e Teoria) são a exceção: o palco e os roteiros não estão no `index.html` e só são baixados quando a aba
  abre (`baixarArquivos(LICOES_ARQUIVOS)` e `carregarTeoria()`, em teoria.js, com as listas em ordem).
  Esses arquivos estão em `ARQUIVOS` do sw.js à mão (o teste de ARQUIVOS só olha o index.html). Nos testes, `await carregarTeoria()` ou `await baixarArquivos(LICOES_ARQUIVOS)`.
  `init.js` é sempre o último.
- PWA: `manifest.webmanifest` + `sw.js` (rede primeiro; o cache guarda tudo de `ARQUIVOS`).
- Estado: `state` (base.js). Tudo é salvo no `localStorage` com prefixo `bandoneon.` via
  `store.get/set`. O backup em Ajustes exporta essas chaves. Chaves principais:
  - `progress`, que inclui `lessons`, `find`, `staff`, `rhythm`, `chords`, `ouvido`, `pautabot`,
    `melodies`, `btnStats`, `days`, `academia`, `marcos`, `insignias`, `tarefas`, `teoria` e `qualnota`
    (`{melhor, notas:{midi:{ok, err}}}`; use `qnProg()`, porque a sincronização da conta pode trocar o `progress`);
  - de preferências e do app: `perfilAluno`, `ultimaAba`, `layout`, `mapaPc`, `pcLigado`, `midiBotoes`,
    `midiCC`, `pressaoFole`, `digitacoes`, `tarefa`, `profHist`, `movimento`, `vibracao`, `names`, `sound`,
    `tuning`, `volume`.
- Notas são números MIDI (60 = Dó4). Fole = `'open'` | `'close'`. Botão = `{id, x, y, open, close}`.
  O mapa padrão é o **Rheinische 142** (38 botões na direita, 33 na esquerda), dos diagramas de
  Omar Caccia e Matías Gobbo.

### Navegação
- Início + 5 áreas no menu e a da conta, em `AREAS` (navegacao.js). Organização de 2026-11-11: cada coisa num lugar só.
  - **aprender:** indice (Índice de estudos, js/indice.js), estudo (Meu estudo: caminho, rotina, recordes e, no fim, as **Conquistas** com o mapa de acertos,
    `#conquistas`), academia (o nível 7 é **Minhas músicas**; tem atalho para as Escalas guiadas), licoes, teoria (aba própria);
  - **tocar:** teclado, melodias (com as Escalas guiadas), acordes (exploração e treino), microfone (aba **Afinador**);
  - **mapas:** mapas (uma sala só, sem abas; ver "Mapas" abaixo);
  - **treinar:** desafios (Encontre a nota, Leitura na pauta, Pauta no bandoneon e um atalho "Acordes" que começa o treino em
    Tocar → Acordes), qualnota (aba **Ouvido**: modos "Qual é a nota?" e "Ache pelo som", `ouvidoModo('nome'|'som')`; o Ache
    pelo som é o js/ouvido.js), eco (RepeTCHÊ, a primeira aba: o gaúcho toca, você repete), ritmo;
  - **professores:** professor (Mandar tarefa), relatorios, turmas (`TURMAS_LIGADAS`; ligada desde 2026-11-10);
  - **perfil** (a área da conta): conta, ajustes. Não tem botão no menu: abre pelo "Entrar" / círculo com a inicial no
    topo (`#contaTopo`, com menu `#contaMenu`). `go('perfil')` ainda funciona: leva às Conquistas no Meu estudo.
- Cada aba é `<section id="v-nome">`. O botão dela fica em `#subnav`, com `data-area` e `data-v`.
- `go(v)` troca de aba. Para agir ao entrar ou sair de uma aba: `ganchosAba.push((nova, anterior)=>…)`.
- Links internos: `data-go="aba"`. Endereços: `#aba`, `#licao-N`, `#teoria-N` (ou `#teoria-id`) e `#tarefa=…` (link do professor).
  Pontes: `data-abrir-nivel="N"` (Academia) e `data-abrir-desafio="find|ear|…"` (trilha.js); `abrirDesafio('ear')` vai à aba Ouvido.
- **Minhas músicas** (`minhasMusicas()`, academia.js): as partituras da Academia (`acadPartituras`) e as melodias de
  Melodias (`melodies`) aparecem juntas na Academia (nível 7), em Melodias e no RepeTCHÊ. Os dados ficam onde estão
  (nada é migrado); editar ou apagar mexe na lista de origem (`origem: 'partitura' | 'melodia'`).
- Nomes: "Mapa de botões" é só a disposição dos botões; "Teclado do computador e MIDI" é a janela de controles;
  "Mapa de acertos" é o mapa de acertos e erros (Encontre a nota e Conquistas). O microfone oferece "Calibrar agora"
  (`calibrarSilencio`) na primeira vez que é ligado fora do Afinador.
- **Afinador:** o som não diz a direção do fole (55 das 59 notas existem abrindo e fechando), então não há escolha de fole:
  ele sempre acende os dois, azul (`mc-abre`) onde a nota sai abrindo e laranja (`mc-fecha`) fechando, com o nome só nos
  botões acesos (`opts.rotulo` do teclado) e uma legenda das cores. Oitava exata primeiro; a vizinha só se a exata não existir naquela direção.

### Menus (menus.js): o jeito de escolher em todo o app

No celular o menu vira uma linha com `menuEnxuto(menu)` (chamar logo depois dos `segmentar`); o verde fica em `.menu-acoes`.
Teclado novo no celular: `esticar` diz quanto as fileiras se afastam (`medidaTeclado`). Para posicionar algo sobre um botão use
`api.centro(b)`, nunca `b.x*size`: a distância entre fileiras não é a mesma das colunas. Regras em DESIGN.md, "Celular: o teclado primeiro".
- `segmentar(select, {rotulo, classe})` troca um `<select>` curto por botões lado a lado. O `<select>` continua no DOM
  (escondido, classe `menu-fonte`) e é a fonte da verdade: o resto do código lê `.value` e escuta `change` como antes.
  Mudar `.value` pelo código acende o botão certo; se as opções mudarem (idioma, nomes das notas), os botões se refazem.
  `rotuloFole` põe as bolinhas do fole (e as duas em "Os dois"); `rotuloSimbolo` mostra "Menor (m)" como símbolo grande
  e nome pequeno; `rotuloExplicado` mostra "Nome (explicação)" ou "Nome: explicação" em duas linhas (classe `menu-seg-2l`).
- Marcação: `.menu` > `.menu-grupos` > `.menu-grupo` com `.menu-rot` (rótulo em maiúsculas); interruptores
  `.menu-switch` (checkbox) ou `.menu-toggle` (botão com classe `on`), sempre com `.menu-trilho` e uma linha `<small>`.
- Durante a prática o menu vira uma barra `.menu-resumo` com `menuChips([[rótulo, valor], …])` e "Parar":
  Melodias (`melMenuJogo`), Encontre a nota. Nos outros desafios e no quiz,
  `menuPratica(p, rodando)` faz isso sozinho com os ids `#{p}Menu`, `#{p}Resumo`, `#{p}ResumoChips` (o resumo sai
  dos botões acesos) e `placarBolinhas(p, hist, rodada, acertos, ativo)` desenha o placar (`'certa'`, `'meia'`, `'errada'`).
  Prefixos: `e` (Ache pelo som, ouvido.js), `p` (Pauta no bandoneon, teoria.js), `s` (Leitura na pauta), `qn` (quiz).
  Trocar de desafio ou sair da aba chama `pararOutrosDesafios`. O desafio "Ouvido" agora se chama "Ache pelo som". O Teclado não tem "rodando": os ajustes
  recolhem (`tkAjustes`, guardado em `tecladoAjustes`) e o cabeçalho mostra o resumo.
- O botão verde diz o que vai acontecer: "Começar desafio", "Começar quiz", "Ouvir a melodia" / "Começar a tocar",
  "Começar treino". Nunca "Recomeçar". Interruptores também no RepeTCHÊ, Ritmo, Bandoneon real, Academia (Mais opções) e
  Ajustes (lá, o checkbox vira interruptor só por CSS).

### Desafios → Encontre a nota (desafios.js)
- Cada rodada toca a nota sozinha (`fOuvir`; o cartão `#fAlvo` e "Ouvir a nota" repetem). Placar com bolinhas como no
  Qual é a nota (classes `qn-hud`/`qn-bolinhas` reaproveitadas). A cada nota, com "Círculo na região da nota" ligado
  (padrão; `encontreCirculo`), o teclado da mão em jogo dá um zoom de câmera na região (`fZoom`, dentro de `.fd-janela`)
  e fica um círculo `.fd-circulo` (centro sorteado perto do botão, `fq.zona`). A direção do fole aparece no cartão, num
  selo em cima do teclado (`fLados`) e na frase da rodada. A dica mostra o botão (`hint`; sem círculo, a 1ª dica é ele).
  Ponto só de primeira e sem dica. Sair da aba ou trocar de desafio chama `pararFind()`.
- O menu é de controles segmentados (rádios `fHand`, `fDir`, `fMode`: leia com `fOpcao(nome)`, mude com `fEscolher`),
  guardados em `encontreAjustes`, e o interruptor `#fCirculo`. Durante o desafio, `fMenuJogo(true)` troca o menu por uma
  barra de resumo com "Parar": o botão é sempre "Começar desafio" (o `#fStart` saiu de `botoesDesafio`).

### Telas de lista (css/listas.css)
Ajustes, Meu estudo, Mandar tarefa, Relatórios e Turmas: `.tela-lista` com `.tl-lado` e `.tl-corpo`; grupos `.tl-grupo`, linhas `.tl-lin`. Não use `.card` nelas. Regras no DESIGN.md, "Telas de lista".

### Salas de Treinar (css/salas.css)
Desafios, Ouvido e Ritmo: `.sala` não tem caixa (`display:contents`); `.sala-cabe` em cima, o meio, `.sala-pe` embaixo. Regras no DESIGN.md, "Salas de Treinar".

### Qual é a nota? (qualnota.js, aba "Qual nota?" em Treinar)
- Quiz de ouvido: toca a nota de um botão e mostra quatro nomes. O Dó central de referência nunca toca colado na
  pergunta (parecia que eram duas notas): com "Ouvir o Dó central antes de cada pergunta" ligado (padrão; guardado em
  `qualnotaRef`), o pop-up `#qnRefDlg` toca o Dó sozinho e a pergunta só toca quando ele fecha (`qnAbrirRef`). Níveis: fácil (naturais, erradas a 5+ semitons), médio (naturais, até 9), difícil (com sustenidos, até 5).
  As erradas nunca repetem o nome da certa em outra oitava. O sorteio pesa as notas erradas (`qnPeso`).
- A onda é o som de verdade: um `AnalyserNode` ligado ao `master` (`qnAnalisador`), janela fixa de 1024 amostras e
  gatilho na subida pelo zero mais íngreme; com movimento reduzido, uma foto só. No Edge invisível o relógio de áudio
  não anda: para capturas, desenhe uma onda sintética com `qnDesenhar` e guarde-a em `qnUlt`.
- Dica em três passos (`qnDica`): zona no mapa da mão (centro sorteado perto do botão, nunca em cima dele), registro em
  relação ao Dó central, e duas erradas riscadas. Depois de responder, o mapa acende o botão exato e lista onde mais a
  nota sai. Acerto com dica conta em Acertos, mas o recorde (`melhor`) é de acertos sem dica.
- Atalhos: 1–4 respondem, Espaço/R repete, D dica, Enter próxima.

### RepeTCHÊ no galpão (eco.js, gaucho.js, css/eco.css; regras visuais em DESIGN.md)
- Cada música é dividida em fases de 8 notas (`ECO_FASE`, `ecoFases(id)`); um jogo é uma fase. Completar uma libera a
  seguinte, e todas liberam a música inteira (`ecoComecar('tudo')`). `ecoComecar(n)` joga a fase n; sem argumento, a
  próxima a fazer (`ecoProximaFase`). `ecoLivre()` é o "Até clarear" (recorde em `progress.ecoRec`).
- Começa com 2 notas e entra 1 por rodada (`ecoCfg.passo`: 1, 2, 3 ou 4). `ecoErrar()`: treino ou três cuias; sem escolha, pelo nível.
- Progresso: `progress.eco[id] = {pts, estrelas, fases:{0:{pts,estrelas}}}`; `pts`/`estrelas` são da música inteira. Revisão em
  `progress.ecoRev['id:fase'] = dia*10 + degrau` (1, 3 e 7 dias) e os dias acesos em `progress.ecoLuz`.
- Mexeu nos quadros do gaúcho → refaça `imagens/repetche/gaucho-mapa.js` (script e originais no computador do dono, em `Desktop/BanDoly/gaucho-fluido`); um teste
  confere um mapa por par de quadros. Sem placa de vídeo (como no navegador dos testes) ele cai para os quadros inteiros: confira a fluidez num Edge com WebGL.
- O gaúcho: `criarGaucho(canvas)` com `jeito()`, `sauda()` e `sopra(lado, segundos)`. Os quadros vêm em dois pacotes (computador e celular),
  baixados quando ele aparece; se forem refeitos, suba `CACHE_GAUCHO` no sw.js.
- A voz: `ecoFala('frase em português')` mostra no balão e, se houver gravação (`ECO_VOZ`), fala e devolve a duração em ms. As falas
  estão em `imagens/repetche/voz-<idioma>.js`. Frase nova: gravar nos três idiomas, pôr em `ECO_VOZ` e subir `CACHE_GAUCHO`.
- A música do dia vale com uma fase.
- Partitura das Melodias: `staffCursor(g)` move a bolinha `#staffBola`, que pula em arco de nota em nota.

### Tela Início (js/inicio.js prefixo pp-, js/entrada.js prefixo ent-)
- Duas páginas sobre a mesma paisagem (`#iniMundo`) e com um gaúcho só (`#iniGau`, que muda de lugar): `.ini-so-novo` é a apresentação
  de quem chega (js/entrada.js, css/entrada.css); `.ini-so-volta` é a de quem já praticou (classe `volta` em `#v-inicio`).
- Quem chega: `entrada.desenha(p)` desenha o filme em p (0 a 1), sem estado; os atos estão em `ATO`. Tudo o que muda na tela sai de p,
  das medidas (`mede()`) e do mapa da pessoa. O título abre em `js/partida.js`, para não esperar os scripts.
- As gravações: `PLAYWRIGHT=… node ferramentas/gravar_telas.js pt|es|en` e `python ferramentas/montar_telas.py`. Mudou o visual da lição,
  da Academia, das Melodias, do RepeTCHÊ ou do relatório, grave de novo nos três idiomas.
- Quem volta: cada cena é um `[data-cena]`; o lugar do gaúcho e a fala estão em `INI_CENAS`, e `iniAtualiza()` faz o resto na rolagem.
  `renderInicio(es, n, atual)`, chamada por `renderTrilha`, preenche o caminho (`INI_PARTES`), a semana e a saudação (`iniSaudar`).
- `<html class="novo">`: o topo mostra as partes da página no lugar do menu do app (`menuDeQuemChega()`, navegacao.js).
- Um `id` vira variável global: não dê a um elemento o nome de um objeto do código (um `id="entrada"` quebrou a página).
- O botão verde do topo (`#topoCta`) leva à próxima etapa e some enquanto o da tela está à vista.
- O texto "O que você encontra", as notas técnicas e o crédito do som ficam em `<details class="ini-sobre">` no rodapé
  (fechado, mas no HTML para a busca). O aviso do professor fica no rodapé.
- Regras de desenho: DESIGN.md, "Início: o bandoneon entra na sua tela"; produto: `PRODUCT.md`.

### Primeira visita e Praticar 5 minutos
- Primeira visita: a apresentação (js/entrada.js) vem antes; `abrirBoasVindas(aoPular)` (trilha.js) só abre
  no `#heroCta` de quem ainda não respondeu ou em Refazer. Nada abre sozinho.
- `js/sessao.js`: `sessaoMontar()` escolhe três partes (`acadFracos()` na Academia com o exercício fora da lista
  `ACAD_SESSAO`; o próximo exercício do nível; uma fase do RepeTCHÊ do dia). O dia fica em `sessao`
  `{dia, feitas, res, plano}`. O fim de cada parte chega por `ganchosFim` (navegacao.js), que `acadFim` e `ecoFim` chamam.
  Qualquer elemento com `data-sessao` começa ou continua a sessão. Trocar de aba no meio larga a sessão (`sessaoLargar`).
- Funil: `contarFunil('tocou'|'terminou'|…)` (base.js) conta cada passo uma vez por aparelho em `funil/N-nome`.
  Roteiro de teste com pessoas e leitura dos números: `docs/pesquisa/teste-com-pessoas.md`.
- Dedilhado com fonte: ao terminar a edição da digitação, o professor pode "Enviar para revisão" (`textoDigitacao`, professor.js).

### Índice de estudos (js/indice.js)
- `INDICE`: 8 assuntos, cada estudo numa linha `['grupo','tipo','alvo','título','onde','busca']`; o gerador da página lê essas linhas,
  então não junte duas. Estudo novo no app (lição, exercício, tópico, melodia) → acrescente uma linha, traduza e rode `gerar_indice.py`.
- `IND_FEITO[tipo]` diz se está feito (sempre pelo progresso salvo) e `IND_IR[tipo]` abre. `#ir-<id>` abre um estudo pelo endereço.
- `IND_MUSICAS`: as paradas até cada música saem do que a partitura dela pede. São uma proposta: falta a revisão de um professor.
- `IND_PROVAS[assunto]`: algo para experimentar. Teclado: `indTeclado(prova, mão)`, sempre com o nome das notas (pedido do dono).
  A prova de prega fechada fica com `hidden`, para o teclado do computador tocar só a que está à vista.

### Mapas (js/mapas.js, css/mapas.css)
- Estado em `mp` (modo, fole, nota ou bot, pc, tipo, harm, pos, mao, repete); `mpPinta()` redesenha tudo. As classes `mp-open/close/raiz/quieto/agora`
  ficam nos botões do `kb()`; elas se perdem em `build()`, então quem refaz o teclado chama `mpPinta()` (`mpMede`, `mpRedesenha`).
- `mpToca()` toca os passos de `mpPassos()` por um relógio que soma (não atrasa); `mpVel()` é lida a cada passo e fica em `tcVels.mapas`.
- Endereços: `#mapa-notas`, `#mapa-acordes-<pc>-<maior|menor|dom7>`, `#mapa-escalas-<pc>-<maior|menor|harmonica>`; no HTML, `data-mapa-ir="acordes"`.
- Mudou a tela? Regrave: `node ferramentas/gravar_telas.js pt mapas` e `python ferramentas/montar_telas.py pt mapas`.

### Tocar no pampa (js/tocar.js, css/tocar.css)
- O palco das abas Livre (`teclado`), Melodias, Acordes e Afinador (`microfone`). `#tcCeu` e `#tcFaixa` são um só: `tcAtualiza()` os leva
  para o `[data-tc-cabe]` da aba aberta; `tcPinta()` redesenha. `tcAtiva()` é null na estante, na importação, no editor e nas escalas.
- Os motores avisam: `tcNota/tcSolta/tcVirou` (fole.js), `tcMel/tcMelAnda/tcMelPasso` (melodias.js, repertorio.js), `tcAc` (acordes.js), `tcAfina` (microfone.js).
- **Gravação do Livre:** `tc.hist` em segundos; `tcTexto()` a transforma em texto de melodia (120 bpm, passo de 1/16 s). Notas da mesma mão que se
  sobrepõem sem começar juntas são encurtadas. O texto aceita notas juntas: `Dó4+Mi4:4`.
- **Velocidade:** `tcVel()`/`tcPoeVel(v)`; em Melodias é o próprio `#melSpeed`. Som que dá para cortar: `tcSoa`/`tcCala`.
- **Melodias:** `mel.pos` (em tempos) é a posição; "Ouvir" anda por quadros (muda de velocidade no meio) e o trecho (`rep.tr`, `repVolta()`) se repete, sem cortar a música.
- **Acordes:** `ch.vs/ch.sels` por mão; sequência i, iv, V7, i (`chSequencia`); treino de 5 acordes (`chordPress(b, mão)`, 2, 1 ou 0 pontos cada).
- **Medida dos teclados:** `opcoesPalco()` (teclado.js). O `translate="no"` do palco pede `t()` em tudo.

### Livre com o teclado do computador (js/teclas.js, css/teclas.css)
- Vale quando `tpLigado()` (teclado do computador ligado, `palcoLargo()` e fora da tela cheia). Carrega antes de `tocar.js`. Estado: `tp`
  (`mao`, `letras`, `mus`, `i`, `pend`). É `function` para os testes poderem trocar: use `comTeclas(async()=>{…})` em `tests/testes.js`.
- **Mapas:** `tpMapaAgora()` é o que vale agora. Uma mão usa o teclado inteiro (`TP_UMA`, fileira do bandoneon = fileira do teclado); as duas
  usam `pc.mapa`; numa música, `tpMapaDa` respeita o mapa editado pela pessoa se ele basta. Não use `pc.mapa` direto no Livre.
- **Músicas:** as mesmas de `BUILTIN_MELODIES` e as da pessoa, com o dedilhado de sempre (`repMonta`). Mais de 3 notas juntas ficam de fora:
  muitos teclados não reconhecem tantas teclas de uma vez.
- Quem toca ligado aperta a próxima tecla antes de soltar a anterior: `tpAntes()` vira o fole na hora, senão a nota certa sairia errada.
- **Pedaço difícil:** `tp.erros` guarda onde errou, `tcPior` acha as 8 notas, `tp.tr = [de, até)` é o pedaço. Em Melodias: `mel.ruins`, `tcMelFim`, `rep.pior`.
- **No tempo:** `tp.tempo`, com o relógio do som em `tpAgora()` (`function`, para os testes trocarem). `tpTempoAnda()` é um quadro.
- O melhor resultado da música inteira vai para `progress.melodies[id]`, como em Melodias, e `ganchosFim` avisa com `{tipo:'melodia', id, pct, inteira}`.
- O palco tem `translate="no"`: todo texto daqui passa por `t()`.

### Gravar e recital (js/gravar.js, js/recital.js, css/gravar.css)
- **Gravar:** `gv.rec` é a gravação em andamento, `gv.lista` as guardadas. Áudio no IndexedDB `bandoly-gravacoes` (`gvLe/gvGuarda/gvApaga/gvApagaTudo`,
  todas `function` para os testes trocarem: o navegador dos testes não abre o IndexedDB). Limite de 5 minutos (`GV_MAX`). A gravação da tela
  sai do `master`; a do microfone pede som sem filtros. Não entra no backup nem na conta; "Apagar tudo" também a apaga.
- **Recital:** `rec.ids` diferente de null = há um recital no palco. Outra música (`recConfere`) ou sair da aba encerra. `recFim(score)` devolve true quando
  ele cuida do que vem depois. Música nova na estante entra sozinha nas escolhas (`recTodas` lê os cartões).
- **Música nova pronta:** só com fonte escrita na `descrição:` e conferida nota por nota contra ela. Prenda minha veio de uma página digitalizada
  de Mário de Andrade (1928): as alturas são claras, mas algumas figuras foram deduzidas da soma do compasso. Falta a conferência de um músico.

### Repertório (js/repertorio.js)
- Melodias tem três telas (`repTela('estante'|'importar'|'estudo')`). `loadMelody`, `loadScale`, `#scaleOpen` e `openEditor` vão para o estudo;
  tocar na aba estando nela volta à estante. `[data-rep]`, `[data-mel]` e `[data-estudo]` são os botões delas.
- **Importar é uma porta só:** `repRecebe(arquivo)` lê, guarda (`guardarPartitura`) e abre. `repAbrirImportar(true)` (Academia) volta para lá no fim.
  A parte da partitura só se troca enquanto ela está na memória (`rep.score`).
- **Deixar mais fácil:** `repMonta(texto, {maos, semis, vel})` refaz a música sem mudar o texto guardado; o fole segue a velocidade
  escolhida (`m.vel`). Trecho, ou uma mão de uma música pronta, não vira recorde (`repParcial`).
- **Página impressa:** `REP_PAPEL[id]` tem as barras de compasso em pontos da imagem; em outro tom ela dá lugar à pauta.
- Suipacha foi transcrita da imagem de O Malho (1921) e o andamento é uma escolha nossa: falta a conferência de um músico. As sugestões
  "Estude antes" e o ritmo da chacarera também. Música protegida entra só como pauta vazia, nunca com notas.

### Peças principais
- **Teclado** (`kb(el, mão, opções)`, teclado.js):
  - opções: `getDir`, `showLabels`, `onPress(b, midi, dir, api)`, `perRow`, `largura()`, `editable`, `canSound`;
  - api: `mark(id, 'ok'|'bad'|'hint'|'guia'|'chord', ms)` (ok/bad também vibram), `tocar(id, vel)`,
    `soltar(id)`, `tecla(id, rótulo)`, `dedo(id, n)`, `tint`, `setDim`, `refresh`, `build`;
  - teclados em aba escondida ficam **pendentes** e são desenhados por `construirPendentes()`, chamada
    em `go()` e ao mostrar painéis.
- **Áudio** (audio.js):
  - `startVoice`/`stopVoice`/`playNote`, com o som gravado (`SF`) ou o sintetizado;
  - `sons/bandoneon.js` (3,3 MB) só é baixado no primeiro gesto (`carregarSons()`);
  - o que se toca passa pelo `foleBus`, cujo ganho é a pressão do fole (`setPressao`).
- **Formato de texto das melodias** (melodias.js):
  - cabeçalho `título:` / `mão:` / `bpm:` / `descrição:`;
  - notas `Dó4:4`: 1, 2, 4, 8 e 16 são as figuras, `.` é o ponto e `t` a tercina;
  - `~` liga à próxima nota, `p:4` é pausa;
  - `/a` e `/f` forçam a direção do fole, `@3,2` dá o dedo e os alternativos;
  - `direita:` e `esquerda:` abrem as linhas de cada mão.
  - Fluxo: `parseMelody` → `buildTimeline` → `fingerMelody`, que escolhe o fole por programação
    dinâmica, com um fole só para as duas mãos.
- **Academia** (academia.js):
  - 7 níveis (o 7 são as partituras do usuário: MusicXML ou MIDI, em partituras.js; o importador fica em Melodias);
  - "Siga a luz" (v99): `acad.etapa` 0 Com luz, 1 Meia-luz (modo `aprender`), 2 No escuro (`praticar`), 3 No tempo (`desafio`);
    os nomes dos modos seguem nos dados (tarefas, relatórios). `acad.luz[g]` = 2 cheia, 1 meia, 0 apagada, -1 sabida; acerto
    desce, erro volta a 2. `acad.estado` = pronto, demo, vez, tempo ou fim; `acadDiz()` e `acadBotoes()` desenham cada um;
  - frases: `acadFrases()` corta em até 16 notas no fim do compasso; `acad.fr` é a atual, guardada em `progEx(id).fr`;
  - concluída = `acadConcluido(id)`: tocada toda no escuro (`escuro`) ou 80% em praticar/desafio;
  - `acadIniciar()` começa direto (use nos testes); `#acStart` pode tocar a frase antes (`acadTocarDemo`). `acad.uma` = uma
    passada só (sessão de 5 minutos). A avaliação separa nota, botão, mão, fole, ritmo e dedo;
  - `criarBandoneon(el)` (bandoneon.js) → `{abertura(), abrir(0..1, ms)}`; `acadFolego()` calcula o ar de cada nota;
  - tamanho do teclado: `acadTamanho()` (altura e largura que sobram) e `acadAlturaCel()` (celular em tela cheia).
- **Caminho e conquistas** (trilha.js):
  - três perguntas na primeira visita (`perfilAluno`) definem `ETAPAS`;
  - `ETAPAS` e `INSIGNIAS` têm `feito()` calculado a partir do progresso; só a data da insígnia é salva;
  - cartão de compartilhar em canvas de 1080 px.
- **Professores** (professor.js): `#tarefa=` + base64url de JSON. Um exercício: `{v:1, ex, modo, vel, prof, msg,
  prazo?, titulo?, texto?, dedos?}`; plano: `{v:2, itens:[{ex, modo, vel, …}], prof, msg, prazo?}` (`dadosTarefa()`).
  - O aluno guarda em `tarefa` = `{prof, msg, prazo, i, itens:[{ex, modo, vel, feito, vz, rel}]}` (`tarefaGuardada()`,
    `receberTarefa()`); cada tentativa da Academia gera `acad.rel` (o resultado em dados) e marca o item (`registrarNaTarefa`).
  - Relatório: "Enviar ao professor" manda o texto + um link `#relatorio=` (`linkRelatorio`). O professor abre em
    Professores → Relatórios (relatorio.js: `limparRel` limpa o que vem do link; guardados em `relatorios`, só no aparelho).
  - Editor de digitação, salvo em `digitacoes[exId][eventoId]`.
  - **Turmas** (turmas.js + `supabase/turmas.sql`): professor e alunos com conta; convite `#turma=CÓDIGO`; o aluno envia
    um resumo (`resumoParaTurma`: dias de prática e a tarefa da turma) a cada sincronização. Entrar/criar turma só por
    funções do banco. Mudou o que o professor vê → atualize Privacidade e Termos.
- **Controles** (controles.js):
  - teclado do computador por `event.code`, ligado por padrão onde há mouse; o mapa padrão segue as
    fileiras de botões e é editável;
  - setas: ← e → seguram a válvula, ↑ e ↓ mudam a pressão;
  - MIDI: a nota acha o botão na direção do fole; botões ensinados; CC aprendidos para pressão e direção.
- **Outras abas:**
  - Bandoneon real: afinador e calibragem (microfone.js, YIN);
  - Treino de ouvido (ouvido.js) e notas caindo (cascata.js);
  - **Aulas em cena** (cenas.js, v100): Lições e Teoria no mesmo palco, `criarPalco(raiz, cfg)` → `palcoLicoes`/`palcoTeoria`
    (`abre(i, n)`, `vai(n)`, `lista()`, `ler()`, `redesenha()`, `sai()`, `volta()`). Uma cena é `{v:'peça', o:{…}, t:[pt, es, en], exige}`,
    com o texto `'Título|Frase|O que fazer'` e notas que tocam `[60]`, `[n69]`, `[#57m:57,60,64]`; o formato está no topo do arquivo.
    - Roteiros: licoes-cenas.js (`LICOES_CENAS`, `LICOES_FIM`, `LICOES_PRATICA`) e teoria-cenas.js (`TEORIA_CENAS`, `TEORIA_FIM`), com as três
      línguas lado a lado (estão em `IGNORAR_JS`; os testes montam toda cena em pt/es/en). A cena resume; o texto completo é o de `LESSONS` ou teoria-textos.js.
    - Mudou uma lição em `LESSONS` → confira a cena dela. Lição nova → cenas, fim e prática nos roteiros.
    - Peça nova: `CN_PECAS.nome = (el, ctx) => ({mostra(o), ajusta(area), sai(), volta()})`, `CN_FORMA` (lado, cima, sangra, todo) e `CN_MIN` (altura mínima no celular).
    - Guardado: `cenas` (onde parou em cada aba) e `leitura` (tamanho da letra e noite).
    - **cenas-mais.js + aulas-dados.js (v101):** `LICOES_ERROS[lição][pergunta]` tem um comentário por opção errada (pergunta nova → escreva os dela; um teste cobra).
      `{q, toca:[7], mao}` faz a pergunta ser respondida tocando. `MUSICA_TEORIA[tópico]` são os trechos do repertório (um teste confere nota por nota: nunca escreva de memória).
      `GLOSSARIO`, `PONTES`. Revisão: `revPoe/revLe/revFalta/revDevidas`, dias em `REV_DIAS` (1, 3, 7, 16, 35); `revAntes` põe até 3 perguntas antes de uma aula nova, uma vez por dia
      (`revisaDia`); `P.revisa(itens, depois, aula)` usa `cfg.id(i)` e `cfg.revisao(i, fim)`. Microfone: `cnMicBotao(ctx, f)`; `cnCala()` ignora o que o próprio app toca.
  - Teoria: 16 tópicos em 3 módulos (`TEORIA_MODULOS` em teoria-textos.js: Ler a partitura 7, Escalas e tonalidades 5,
    Harmonia 4), aprovados pela maquete de 2026-11-17. teoria.js (sempre carregado) tem só `pautaSVG` (Início e desafios),
    o carregador e o desafio Pauta no bandoneon. O resto vem sob demanda:
    - teoria-textos.js: título, texto e quadro "Por que isso importa no bandoneon" (`band_*`) de cada tópico, nos três
      idiomas, um campo por linha (o gerador lê assim); `slug_*` guarda o endereço antigo de quem mudou de nome;
    - teoria-frases.js: ~980 frases dos laboratórios e das perguntas em `TF.pt/es/en`, lidas com `tf('chave', valores)`.
      Fica em `IGNORAR_JS` do extrair_textos.py; os testes conferem que toda chave existe nas três línguas com os mesmos `{}`;
    - teoria-kit.js: o teclado em SVG (`tecladoT`: setas `arcos/maisArco/moveArcos`, `forma` do acorde, `onda`), `instrumentoT`
      (teclado + fole + mão), `pautaT` (armadura, compasso, chave, acordes), grafia certa (`grafa`, `grafar`, `escalaT`,
      `acordeT`) e `testeT`: 5 perguntas sorteadas, uma resposta por pergunta e, depois, a caixa "Por quê" (comentário da
      opção errada, conta animada `cadeia/pontos/barras`, Ouvir, "Ver no laboratório" com o botão "Voltar ao teste");
      4 acertos concluem o tópico (`progress.teoria[id]`);
    - teoria-topicos.js: cada tópico = `lab(el)` → `{mostra(cfg)}` + `perguntas` (geradores; cada opção errada leva um
      comentário próprio) + `pratica`. Endereços `#teoria-N` e `#teoria-intervalos`;
  - Sugestões (contato.js): abre uma issue preenchida no GitHub. `CONTATO_EMAIL` = contato@bandoly.app (caixa Microsoft 365 da GoDaddy, testada em 2026-11-10).
  - **Conta opcional** (conta.js, aba `conta`, aberta pelo topo; entrada em dois passos `#contaPasso1`/`#contaPasso2`; banco em `supabase/banco.sql`):
    - Supabase, projeto `venbupxwqgofwjkhixhc` (São Paulo). No site vai só a chave **publicável** (`sb_publishable_…`); a secreta nunca.
    - Só maiores de 18 anos: a caixa de aceite libera "Entrar com Google" e o link por e-mail (PKCE, volta com `?code=`). O aceite vai para a tabela `progresso`.
    - A biblioteca (`js/vendor/supabase.js`, 2.118.0) só carrega para quem entra ou já tem login; não está em `ARQUIVOS`.
    - Sincronização: uma linha por pessoa com as chaves `bandoneon.*`, menos as do aparelho (`NAO_SINCRONIZA`). Sempre junta antes de gravar: `progress` fica com o maior número, o verdadeiro e a soma de listas e objetos (`juntarProgresso`); listas de melodias se somam por id.
    - `CONTA_LIGADA = false` esconde a aba do menu até o envio de e-mail e o Google estarem configurados; ela abre por `#conta` para testar.
    - Excluir conta: função `excluir_minha_conta()` no banco (apaga o login e, em cascata, o progresso).
    - Páginas: `termos/` (Termos de Uso) e `privacidade/` falam da conta; mudou o que a conta guarda → atualize as duas.

## 3. Traduções (pt → es, en)

- O app é escrito em português. `js/i18n.js` traduz a tela com um MutationObserver, usando
  `js/i18n-textos.js`, no formato `'texto pt': ['es', 'en']`; `{}` marca valores, como em `'Rodada {}/10 · Acertos: {}'`.
- No código, para alert, confirm, prompt e para canvas, use `t('texto', valores)`. Nos textos montados em
  HTML, escreva em português e deixe o observer traduzir.
- Texto rico (com `<b>`, links) fica inteiro por idioma em arquivo próprio: `licoes-traducao.js` e
  `teoria-textos.js`. O container leva `translate="no"`. Senão o observer picota a frase.
- Nomes próprios e coisas que não se traduzem: `translate="no"` ou a lista `IGUAIS`/`NAO_E_TEXTO` em
  `ferramentas/extrair_textos.py`.
- As páginas `es/` e `en/` são **geradas**: nunca edite à mão. O espanhol é **rio-platense, com voseo** (tocá, podés, acá; subjuntivo como no Rio da Prata: "que puedas"); o inglês é britânico
  (crotchet, quaver, practise).
- Ao criar uma tela, acrescente-a em `percorrerApp()` (tests/testes.js). O teste de tradução percorre o
  app em es e en procurando texto em português (`PARECE_PT`).

## 4. Páginas estáticas (SEO)

- `doly-costa/`: a história do Doly, contada pela rolagem.
- **Logo:** opção B (madrepérola sobre ameixa). Os ícones, o favicon e as imagens de compartilhar saem de
  `python ferramentas/gerar_logo.py`, a partir de `icones/originais/` (os arquivos azul e dourado de antes). O logo não muda sem o dono pedir.
- `professores/`: página aberta para professores (pt é a fonte; es/en gerados). `professores/panfleto.pdf` e
  `icones/qr-professores.svg` saem de `python ferramentas/gerar_panfleto.py`.
- `perguntas-frequentes/`: busca e categorias pelo script da página; o FAQPage (JSON-LD) fica fixo no `<head>`, entre
  `<!--faq-ld-->` e `<!--/faq-ld-->`, montado por `gerar_idiomas.py` a partir das perguntas (também na versão pt).
- `indice/`: gerada por `ferramentas/gerar_indice.py` a partir da lista `INDICE` de js/indice.js (um estudo por linha), depois das lições e da teoria.
- `licoes/` e `teoria/`: geradas por `ferramentas/gerar_licoes.py` e `ferramentas/gerar_teoria.py`, nos três idiomas.
- `notas-do-bandoneon/` (mapa dos 71 botões e tabela de onde fica cada nota) e `acordes/` (índice + 36 páginas: maior,
  menor e 7 nas 12 tônicas, com os 4 mapas mão × fole): geradas por `ferramentas/gerar_referencia.py`, que roda o
  `chordVoicings` do próprio app no Node (a página mostra o mesmo que o Relembre). As notas são grafadas por terças
  (Fá♯ maior = Fá♯ · Lá♯ · Dó♯), a mesma regra de `notasDoAcorde` no app (o gerador confere que as duas batem), e o
  gerador confere que todo botão aceso é nota do acorde naquela direção.
- `escalas/` (índice + 36 páginas: maior, menor natural e menor harmônica nas 12 tônicas): o mesmo gerador roda
  `scaleNotes`/`validStarts` (escalas.js) e `fingerMelody` (melodias.js) no Node. Cada página tem 4 mapas (mão × fole),
  subindo uma oitava, com `force` na direção do mapa (o fole só troca onde a nota não existe) e andamento 120 (a regra
  dos 6 s de fole não interfere). Os botões são o caminho do app (botão mais perto do anterior), **não dedilhado**.
- Imagens de compartilhamento (`og:image`) das páginas de acorde e de escala: cartões 1200×630 em
  `imagens/compartilhar/<idioma>/<pasta>/<slug>.jpg`, desenhados em HTML e fotografados pelo Edge (em lotes, recortados
  pelo Pillow). `imagens/compartilhar/manifesto.json` guarda o resumo de cada cartão: o gerador refaz só os que mudaram
  e o `--verificar` acusa imagem faltando, desatualizada ou sobrando.
- "Veja também": `VEJA_LICOES` (gerar_licoes.py, pelo slug pt da lição) e `VEJA_TEORIA` (gerar_teoria.py, pelo id do
  tópico) ligam lições e teoria ao mapa de notas, aos acordes e às escalas. Lição renomeada → atualize `VEJA_LICOES`.
- **Segurança das páginas estáticas:** todas têm CSP numa `<meta>` (o GitHub Pages não manda cabeçalhos) que só deixa
  rodar scripts do site e os scripts escritos na página, pelo hash sha256 (`gl.csp`). Nas páginas geradas isso é
  automático; nas feitas à mão o bloco `<!--csp--><!--/csp-->` no `<head>` é preenchido por `gerar_idiomas.py` (também
  na versão pt). Mudou um script de uma página → rode o gerador, senão o script é bloqueado. Nada de `onclick=` no HTML.
- `js/moldura.js` (em todas as páginas, logo depois da CSP): o site não funciona dentro de um iframe de outro site
  (contra clickjacking); em `file:` e no próprio site segue normal.
- `js/goatcounter.js`: cópia do `count.js` do GoatCounter (licença ISC), servida pelo próprio site. Para atualizar,
  baixe de novo, leia o arquivo inteiro e troque o conteúdo.
- Título da página: até ~60 caracteres; se passar, vira "{assunto} | BanDoly" (`gl.titulo_pagina`). Descrição: até ~160.
  Um só `<h1>` por página (no início, o da volta é `<h2>`).
- Links com `data-local` não ganham `../` no gerador. O bloco `<!--bandeiras-->` é refeito por idioma.
- `sitemap.xml` é todo gerado, em blocos: `<!--paginas-->` (gerar_idiomas), `<!--licoes-->`, `<!--teoria-->` e
  `<!--referencia-->` (notas, acordes e escalas). Cada endereço tem `lastmod`: `ferramentas/datas-paginas.json` guarda um resumo do conteúdo de
  cada página e a data em que mudou (página igual mantém a data). Commite esse arquivo junto. Depois de criar
  páginas, lembre o dono de reenviar o sitemap no Search Console e pedir a indexação das principais.
- O CSS global esconde `section` que não é aba ativa. Em páginas estáticas, use `.pagina>section{display:block}`.

## 5. Design e movimento

- **Grid de 8 pontos:** margin, padding, gap e min-height em múltiplos de 8 a partir de 16px; abaixo, múltiplos de 4 (4, 8,
  12); 1-2px ficam de fora. `ferramentas/grade8.py` confere (`--corrigir` ajusta) e `tests/rodar_testes.py` falha se algo sair do grid.
- **Peças comuns:** letras 13/15/17/20/28/36/48/64px, cantos 8/12/20/999px, botões de 48px, um só jeito de mostrar o escolhido
  (DESIGN.md, "Peças comuns"). `ferramentas/pecas.py` confere (`--corrigir` ajusta) e os testes falham se algo sair da regra.

- Mundo do Doppler (desde 2026-11-10, aprovado pelo dono): fundo ameixa quase preto `--bg #1c1624`, painéis
  `--panel #2d2734` com bordas finíssimas (`--borda`), lavanda `--lavanda #b997ff` para a voz da marca (o token
  `--gold` agora É a lavanda), verde `--verde-vai #00f575` só no botão de "ir" (`.btn-vai`), fonte **Onest** local
  (`fontes/`), barra do topo em vidro fosco no computador (o desfoque fica em `header::before`: no próprio header
  ele prenderia a barra fixa de baixo do celular). Ícones em sprite SVG (`<svg aria-hidden="true"><use href="#i-nome"/></svg>`;
  a regra geral de `svg[aria-hidden]` encolhe qualquer desenho que use esse atributo).
- **O sistema de design está em `DESIGN.md` (raiz).** Leia antes de qualquer mudança visual: cores com significado
  (verde só para ir, azul abrindo, laranja fechando, vermelho só erro, lilás = escolhido/certo, sem cor por nível),
  o palco (console) com os controles dentro, as peças (fole segmentado, pílulas, cartões, "Prepare-se") e os
  Do's and Don'ts. Regra nova aprovada pelo dono → escreva lá no mesmo commit.
- **Antes de cada maquete, liste os estados da tela** (seção "Estados de cada tela" do `DESIGN.md`: primeira vez,
  vazio, antes de começar, durante, acerto/erro, fim, volta, sem recurso, celular, sem movimento e outros idiomas)
  e diga nos pontos da maquete quais mudam.
- A marca é sempre **BanDoly**, junta, nunca "Ban Doly".
- Teclado com caixa escura e botões de madrepérola. Azul = abrindo, laranja = fechando, e para texto em
  cima use `--open-texto`/`--close-texto` (contraste ≥ 4,5). Vermelho só para erro.
- Movimento (movimento.js):
  - `cascata(sec)` ao abrir uma aba;
  - `data-revela` (e `="cascata"` ou `="aneis"`) ao rolar;
  - `comemorar()` (confete + vibração), `vibrar()`, `avisar(html)` (toast).
  - Tudo respeita `movReduzido()`, que vem do sistema ou de Ajustes → Animações; a classe `sem-mov` desliga tudo.
- Armadilhas:
  - animação de entrada com `both` prende o `transform` e mata o hover: use `backwards`;
  - não leia `offsetWidth`/`clientWidth` de coisas escondidas durante o carregamento, porque isso força o
    layout da página inteira.

## 6. Testes

- `tests/testes.js` roda dentro do `index.html` no Edge invisível (`tests/rodar_testes.py`), em três partes ao mesmo tempo
  (uns 6 s). `python tests/rodar_testes.py palavra` roda só os testes com essa palavra no nome. Se um travar, o nome aparece.
- `ferramentas/limpar_css.py --corrigir` tira o CSS que nunca vale; a suíte falha se sobrar algum.
- Escreva com `teste('nome', () => {...})`, `ok(cond, msg)`, `igual(a, b)`, e use `async` quando precisar
  de `await esperar()` ou `await carregarSons()`.
- Testes de interface chamam as funções do app diretamente (`go`, `acadToque`, `earPress`, `midiNota`…)
  e devolvem o estado ao normal no fim.
- Toda função nova relevante merece um teste. Toda tela nova entra em `percorrerApp()`.

## 7. Ambiente (Windows) e armadilhas já encontradas

- **Python 3.9:** `write_text(newline=)` não existe. Use `write_bytes(texto.encode('utf-8'))`.
- **Node 14** só serve para `node --check`: não use `||=` nem `??=`. **npm 6**: `npx` sem `-y`.
- **Git Bash:** um heredoc com acentos pode corromper o texto, e um com aspas pode quebrar o comando.
  Para editar arquivos, escreva um script Python com a ferramenta Write no scratchpad e rode-o, com
  substituições exatas que confirmam `count == 1`. Depois, `node --check js/*.js`.
- **Comentários "engolem" código:** ao inserir `// comentário` numa linha que continua depois, o resto da
  linha vira comentário. Já quebrou `teclado.js` e `atalhos.js`. Sempre rode `node --check`.
- **Edge invisível pelo Git Bash** às vezes não grava nada (nem testes, nem capturas), sobretudo com o Edge
  do dono aberto. Rode `python tests\rodar_testes.py` e as capturas pelo **PowerShell**
  (`Start-Process ... -Wait`, com `--user-data-dir` próprio).
- O Doly está vivo: em 2026 tem **97 anos e ainda toca**. Escreva sobre ele no presente ("Quem é Doly Costa?").
- Em laço no bash, use `"$W/$h.png"`. Com `"$W\\$h.png"` o `$h` não é expandido.
- **Lighthouse:** a página do PageSpeed só mostra resultados com JavaScript, a API grátis tem cota diária e
  o `lighthouse@9` local trava com o Edge. Peça ao dono a lista de itens que falharam.

## 8. Regras de conteúdo e privacidade

- **Nunca invente** dedilhado, posição de notas nem melodias de memória. O dedilhado só entra com uma
  fonte real (método, professor). Sem ela, a Academia dá dicas de posição tiradas do mapa
  (`dicasPosicao`). O app **nunca afirma ter conferido o dedo**.
- Transcreva só de partitura legível. Se a imagem não deixa ler com segurança, diga isso e peça uma
  melhor ou um MusicXML. Foi assim com o "Canto" de El Choclo: só a introdução entrou.
- **Direitos autorais:** música só entra pronta se estiver em domínio público (no Brasil e na Argentina,
  70 anos após a morte do autor). Recusadas por estarem protegidas: Nada (Dames), Adiós Nonino (Piazzolla),
  El sueño del pibe (Puey), Hino do Grêmio (Lupicínio Rodrigues, livre só em 2045). O usuário pode
  importá-las para uso pessoal.
- **Já transcritas de partitura** (fonte na descrição de cada uma): La Cumparsita, parte A (edição Tony
  Wilkinson, IMSLP, CC BY 3.0) e Tico-tico no fubá, parte A (Musica Brasilis, CC BY-SA). Uma voz só: onde a
  mão direita tem duas vozes, fica a que conduz a melodia.
- Fotos do Doly: só com autorização da família. Áudio e vídeo dele também: vídeo do YouTube "não
  listado", com fachada que só carrega no clique e `youtube-nocookie`, ou áudio próprio com o vinil girando.
- Não publique o e-mail pessoal do dono sem ele pedir.
- **Política de segurança (CSP)** num `<meta>` do `index.html`: o app só carrega código do próprio site, do
  GoatCounter e só conversa com o Supabase. Serviço externo novo (script, imagem, conexão, vídeo) precisa entrar
  nela, senão é bloqueado. O teste registra como erro qualquer bloqueio (`securitypolicyviolation`).
- **Contagem de usos:** `contarUso('nome')` (base.js) manda um evento agregado ao GoatCounter (hoje: academia-comecou,
  tarefa-gerada, conta-google, conta-email, conta-entrou). Evento novo é ok; dado pessoal no nome, nunca.
- **Login com domínio próprio:** `SUPA_DOMINIO` em conta.js (vazio = endereço padrão do Supabase). Ao ativar, acrescente
  `https://auth.bandoly.app` e `wss://auth.bandoly.app` no `connect-src` da CSP do index.html (hoje fora: o domínio não existe).
- O responsável pelos dados (controlador, LGPD) é **Lucca Costa**, citado na Privacidade e nos Termos.
- O repositório é público, com `LICENSE` de **todos os direitos reservados**.
- Mantenha "sem cadastro". Login (por exemplo, Supabase) só se opcional, com RLS em todas as tabelas,
  LGPD (menores!), região de São Paulo e nunca a chave secreta no site.

## 9. Conferir por captura de tela

```bash
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; W=$(cygpath -w "$PWD")
"$E" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion \
  --virtual-time-budget=5000 --window-size=1400,1000 --screenshot="$W/tela.png" "file:///C:/.../index.html#aba"
```
- `--force-prefers-reduced-motion` mostra o estado final. Sem ele, as animações aparecem pela metade;
  para ver o movimento terminado, use `--run-all-compositor-stages-before-draw`.
- Para um estado específico: copie o `index.html` para o scratchpad com
  `<base href="file:///C:/Users/lucca/bandoneon-app/">` e um `<script>setTimeout(()=>{…},400)</script>`
  no fim. Para pular a pergunta inicial, defina antes `localStorage['bandoneon.perfilAluno']`.
  **Tire a `<meta http-equiv="Content-Security-Policy">` da cópia**: ela bloqueia script inline (sem erro visível),
  e o seu script simplesmente não roda. Para abrir a Teoria num tópico, use o endereço (`…html#teoria-intervalos`).
  Com `<base href>`, `url(#id)` em SVG aponta para outro documento: por isso o teclado da teoria usa o endereço inteiro.
- Celular: uma página com `<iframe style="width:390px">` e `--allow-file-access-from-files`.
- Desempenho: injete `performance.now()` entre os scripts e compare antes e depois.

### Transcrever partituras e tratar mídia
- PDF → imagem: `pip install pymupdf`, renderize a 300–400 dpi e recorte cada sistema.
- `ferramentas/medir_notas.py` (precisa de numpy, pillow e scipy) acha as 5 linhas da pauta e a posição de
  cada cabeça de nota (0 = linha de baixo, 1 = 1º espaço…). Use para confirmar a leitura nota a nota;
  posições "x,5" na impressão antiga = ilegível, não adivinhe.
- Depois de escrever no formato de texto, confira que cada compasso soma a fórmula de compasso e compare a
  pauta desenhada nas Melodias com a partitura.
- Áudio e vídeo: `pip install imageio-ffmpeg` traz o ffmpeg. Corte, normalize (`loudnorm`) e grave MP4 H.264
  com `-movflags +faststart`. Vídeo não entra em `ARQUIVOS` do `sw.js` (o service worker deixa passar os
  pedidos com Range).

## 10. Como o dono gosta de trabalhar

- Pede melhorias amplas ("faça todas"). Implemente, teste, publique e então relate em pt-BR, de forma
  curta: o que mudou, o que precisa da parte dele e o que não deu para testar.
- Para mudanças grandes de visual, ele gosta de ver uma **maquete** antes (em `scratchpad/maquetes/`): capturas do
  app de verdade com a proposta aplicada numa cópia, alternando Proposta/Hoje e computador/celular, e a lista de pontos
  ("Na proposta" e "Mantido"). Ele aprova ponto a ponto.
- Análises de outras IAs: confira cada afirmação no app antes de seguir (já vieram defeitos que eram efeito de
  captura e regras "que fizemos" que não fizemos) e diga com clareza onde discorda.
- Quer opinião honesta, inclusive para discordar ("não recomendo… porque…").
- Gosta de movimento e de visual forte, mas com propósito e sem poluir a tela inicial.

## 11. Pendências conhecidas

- Testes com aprendizes e professores reais, num celular real e com o bandoneon no microfone.
- Músicas:
  - **Prenda Minha:** a edição de Mário de Andrade (1928, IMSLP #865527) é ilegível demais. Transcrever da
    versão para piano de Ernani Braga (IMSLP #731321, Ricordi 1947, domínio público) quando o dono baixar.
  - **Hino Rio-Grandense:** melodia de Mendanha (1838) é livre, mas a versão cantada hoje tem revisão de
    Antônio Corte Real (1934), com data de morte não confirmada. Precisa de partitura (não há no site do
    Estado, só MP3) e de confirmar os direitos dessa versão. Alternativa livre: a partitura de 1887 (jornal
    *A Federação*, Hemeroteca Digital).
  - Sugeridas, com partitura em domínio público no IMSLP: Gaúcho (O Corta-jaca), de Chiquinha Gonzaga, e
    Odeon, de Ernesto Nazareth.
- Do dono:
  - foto nítida do Canto de El Choclo;
  - páginas de um método de digitação (ex.: Pedro Maffia), como referência e não como regra;
  - áudio ou vídeo do Doly com autorização;
  - conta no GoatCounter (e então uma nota de privacidade);
  - revisão do es/en por nativos;
  - lista do PageSpeed.
- Ideias:
  - Cloudflare Pages com repositório privado, que também melhora o cache;
  - Supabase opcional para sincronizar o progresso e criar turmas de professores;
  - 4º Encontro de Bandoneón em Caçapava do Sul (homenagem ao Doly) como lançamento.
