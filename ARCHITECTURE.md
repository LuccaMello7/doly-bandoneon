# Arquitetura do BanDoly

Um mapa curto para quem vai mexer no código: o que existe, onde fica e o que nunca pode quebrar.
O visual está em [DESIGN.md](DESIGN.md), o produto em [PRODUCT.md](PRODUCT.md) e o porquê das decisões grandes
em [docs/decisoes/](docs/decisoes/). Este arquivo é conferido pelos testes (`ferramentas/verificar_arquitetura.py`):
se a ordem dos scripts ou as áreas mudarem no código, atualize aqui.

## Visão de cima

O BanDoly é um site estático que vira app (PWA). Não tem build nem servidor próprio: o navegador baixa
`index.html`, `css/` e `js/` do GitHub Pages, e o service worker guarda tudo para funcionar sem internet.
O progresso mora no aparelho (`localStorage`), e as gravações de áudio também (IndexedDB). A conta no Supabase é opcional e só guarda uma cópia.

```mermaid
flowchart LR
  P[GitHub Pages<br>bandoly.app] -->|HTML, CSS, JS, sons| N[Navegador]
  N <--> SW[sw.js<br>cache offline]
  N <--> LS[(localStorage<br>bandoneon.*)]
  N -. só com conta .-> SB[(Supabase<br>progresso, turmas)]
  N -. links #tarefa= #relatorio= .-> N2[Navegador de outra pessoa]
```

Professor e aluno trocam tarefas e relatórios **dentro do próprio link** (base64url), sem servidor. Só as
turmas usam o banco.

## Mapa do código

- **Entrada:** `index.html` tem todas as abas (`<section id="v-nome">`) e lista os scripts clássicos com
  `type="text/depois"`: o navegador não os baixa sozinho. `js/partida.js` (este, sim, com `defer`) os põe na página depois do HTML e do
  CSS, para o primeiro texto não esperar por eles num celular lento, e guarda o clique de quem toca num botão antes da hora.
  Eles dividem o mesmo escopo global e rodam nesta ordem:

<!--scripts-->
`moldura, partida, goatcounter, base, i18n-textos, i18n, licoes-traducao, audio, teclado, movimento, navegacao, menus, fole, desafios, ritmo, atalhos, controles, melodias, musicxml, escalas, microfone, acordes, bandoneon, academia, partituras, rotina, licoes, ajustes, ouvido, gaucho, eco, qualnota, cascata, trilha, inicio, entrada, sessao, indice, professor, relatorio, teoria, contato, conta, turmas, repertorio, teclas, tocar, gravar, recital, mapas, init`
<!--/scripts-->

  Código que roda no carregamento só usa o que veio antes; dentro de funções, tudo já existe. `init.js` é o último.
- **Só nas páginas `es/` e `en/`:** `i18n-textos` e `licoes-traducao`. No `index.html` em português há marcadores no lugar
  deles; `gerar_idiomas.py` põe os scripts nas páginas traduzidas (e os testes também, porque trocam de idioma).
- **Sob demanda:** as aulas. Lições e Teoria dividem o mesmo palco (`cenas`, `cenas-mais`, `aulas-dados`, `notacao`, `css/cenas.css`), baixado quando uma
  das abas abre, com o roteiro de cada uma: `licoes-cenas` e `cenas-terra` (o mapa) para as Lições; `teoria-cenas`,
  `teoria-kit`, `teoria-textos`, `teoria-frases`, `teoria-topicos` e `css/teoria.css` para a Teoria. As listas ficam no topo de
  `teoria.js` (`CENAS_ARQUIVOS`, `LICOES_ARQUIVOS`, `TEORIA_ARQUIVOS`). Os sons gravados (`sons/bandoneon.js`) vêm no primeiro gesto
  (`carregarSons`). Os quadros do gaúcho
  (`imagens/repetche/gaucho-g.js` no computador, `gaucho-p.js` no celular) só quando ele aparece (`carregarGaucho`); antes disso, uma foto. Com eles vem
  `gaucho-mapa.js` (77 KB): para onde cada pedaço dele vai de um quadro ao seguinte, para o WebGL desenhar qualquer ponto entre os dois. As falas
  (`voz-<idioma>.js`), ao abrir o RepeTCHÊ (`carregarFalas`).
  A biblioteca do Supabase (`js/vendor/supabase.js`) só para quem usa a conta.
- **Áreas e abas** (`AREAS` em `navegacao.js`; `go(aba)` troca, `ganchosAba` avisa quem precisa saber):

<!--areas-->
- inicio: inicio
- aprender: indice, estudo, academia, licoes, teoria
- tocar: teclado, melodias, acordes, microfone
- mapas: mapas
- treinar: eco, desafios, qualnota, ritmo
- professores: professor, relatorios, turmas
- perfil: conta, ajustes
<!--/areas-->

- **Núcleo:**
  - `base.js`: o `state` e o `store` (localStorage com prefixo `bandoneon.`).
  - `teclado.js`: `kb()`, o teclado do bandoneon, usado por todas as telas de prática.
  - `audio.js`: as vozes, o `foleBus` e a pressão do fole.
  - `melodias.js`: o formato de texto das músicas e o fluxo `parseMelody` → `buildTimeline` → `fingerMelody`.
  - `repertorio.js`: as três telas de Melodias (estante, importar, estudo), a única porta de entrada de partituras e o painel
    "Deixar mais fácil", que refaz a música a partir do texto (`repMonta`) sem mudar a que está guardada.
  - `tocar.js` + `css/tocar.css`: o palco "Tocar no pampa" das abas Livre, Melodias, Acordes e Afinador. O céu e a faixa são um só e
    mudam de aba (`tcAtualiza`); os motores avisam o que aconteceu (`tcNota`, `tcMel`, `tcAc`, `tcAfina`) e continuam nos seus arquivos.
  - `teclas.js` + `css/teclas.css`: o Livre para quem usa o teclado do computador (classe `tp-on` no `body`). Desenha o teclado no meio do palco e
    faz tocar uma música com as letras. O estado é `tp`; o som e os botões continuam em `fole.js` e `controles.js`, que perguntam o mapa a
    `tpMapaAgora()`. Em tela estreita, na tela cheia ou com o teclado do computador desligado, `tpLigado()` é falso e o Livre é o de `tocar.js`.
  - `gravar.js` + `css/gravar.css`: gravar e se ouvir, em Livre e em Melodias. O estado é `gv`; o áudio fica num banco à parte (IndexedDB
    `bandoly-gravacoes`, decisão 0008), fora do `store`, do backup e da conta.
  - `recital.js` (estilo também em `css/gravar.css`): três músicas com 80% ou mais tocadas seguidas no palco de Melodias. O estado é `rec`; `loadMelody` chama
    `recConfere` e o fim da música chama `recFim`. Cada recital fica em `progress.recitais`.
  - `css/listas.css`: o desenho comum de Ajustes, Meu estudo, Mandar tarefa, Relatórios e Turmas (`.tela-lista`: `.tl-lado` parado à esquerda, `.tl-grupo` e `.tl-lin` à direita).
  - `css/salas.css`: o desenho comum de Desafios, Ouvido e Ritmo (`.sala`: em cima, meio, faixa). O tamanho do teclado vem de `opcoesSala` (`teclado.js`).
  - `mapas.js` + `css/mapas.css`: a sala dos três mapas (notas, acordes, escalas). O estado é `mp` e `mpPinta()` redesenha tudo a partir dele.
    Não tem conta própria: as formas vêm de `chordVoicings` e o caminho das escalas de `fingerMelody`, com o mapa de botões da pessoa. As
    páginas abertas (`notas-do-bandoneon/`, `acordes/`, `escalas/`) usam as mesmas funções e levam à sala por `#mapa-acordes-9-menor`.
  - `eco.js` + `gaucho.js` + `css/eco.css`: o RepeTCHÊ. `ecoFase()` diz em que momento o jogo está (sala, contagem, ouvir, vez, entre, fim)
    e o resto da tela segue; `criarGaucho(canvas)` desenha o personagem e só trabalha enquanto ele está à vista. A revisão das fases é
    `progress.ecoRev['música:fase'] = dia*10 + degrau`, como a das aulas.
  - `inicio.js` + `css/inicio.css`: a paisagem do Início, o gaúcho e a página de quem volta (classe `volta` em `#v-inicio`). `INI_CENAS` diz o
    lugar do gaúcho e a fala de cada cena (`data-cena`); `iniCeu(hora)` pinta a paisagem. Tudo roda no máximo uma vez por quadro, na rolagem
    (`iniAgenda`), e só escreve variáveis na paisagem e nele, nunca na página toda.
  - `entrada.js` + `css/entrada.css`: o Início de quem chega. A rolagem é o tempo de um filme: `entrada.desenha(p)` põe tudo no lugar para
    p de 0 a 1, sem guardar estado entre um quadro e outro, e por isso funciona para a frente e para trás. `mede()` recalcula as posições
    quando a tela muda. `entrada.teclado(mão)` entrega os botões do filme ao teclado do computador, quando eles estão prontos.
    As gravações (`imagens/telas/<idioma>/`) são feitas por `ferramentas/gravar_telas.js` e `montar_telas.py` e só são baixadas quando aparecem.
  - A classe `novo` no `<html>` (`js/moldura.js` antes do desenho, `menuDeQuemChega()` depois) troca o menu do app pelas partes da página
    para quem nunca abriu uma área.
  - `cenas.js`: `criarPalco()`, a tela cheia das aulas (texto, caminho, lista, leitura), e `CN_PECAS`, o que se mexe em cada cena.
  - `cenas-mais.js`: o que as aulas têm por cima do palco: revisão espaçada, microfone, glossário, voz, trechos de música e pontes. Os
    dados (comentário de cada erro, palavras, trechos) ficam em `aulas-dados.js`. A revisão é `progress.revisao[id] = dia*10 + degrau`, um número
    só, para que juntar dois aparelhos fique com a mais recente.
  - `fole.js`, `controles.js`: fole, teclado do computador e MIDI.
- **Telas:** um arquivo por área (`academia`, `eco`, `licoes`, `teoria`, `professor`, `turmas`…), com o
  comentário do topo explicando o que a tela faz.
- **Fora do app:**
  - `doly-costa/`, `perguntas-frequentes/`, `privacidade/`, `termos/`, `professores/`: páginas estáticas.
  - `es/`, `en/`, `licoes/`, `teoria/`, `indice/`, `notas-do-bandoneon/`: **geradas** por `ferramentas/gerar_*.py`.
  - `supabase/*.sql`: o banco (tabelas, regras de acesso e funções).
  - `tests/`: `testes.js` roda dentro do `index.html` num Edge invisível (`rodar_testes.py`).

## Invariantes

Regras que valem para qualquer mudança. Quebrar uma delas é um defeito, mesmo que os testes passem.

1. **O app inteiro funciona sem conta e sem internet** (depois da primeira visita). A conta só copia.
2. **Sem build.** O que está no repositório é o que vai para o site. Nada de bundler, nada de dependência de npm em produção.
3. **Todo arquivo servido está em `ARQUIVOS` no `sw.js`** (ou em `TRADUCAO`/`POR_IDIOMA`, se for só de es/en), e qualquer
   mudança sobe o `CACHE` (`bandoly-vNN`). O som tem cache próprio (`CACHE_SONS`), guardado no primeiro toque; só muda de
   número se o arquivo do som mudar. Os quadros do gaúcho seguem a mesma regra (`CACHE_GAUCHO`).
4. **`es/`, `en/` e as páginas de lições e teoria são geradas:** nunca à mão.
5. **O app é escrito em português;** a tradução vem de `i18n-textos.js` (e `t()` no código), com 0 textos sem tradução.
6. **Só a chave publicável do Supabase vai para o site.** A chave secreta nunca entra no site nem no repositório.
7. **Toda tabela tem RLS:** cada pessoa só lê e grava o que é dela; o professor vê da turma só o resumo da tarefa.
8. **Contas só para maiores de 18 anos** (LGPD). Sem conta, nenhum dado sai do aparelho além da contagem anônima de visitas.
9. **Nenhum script de outro servidor:** a CSP só permite scripts do bandoly.app (GoatCounter e Supabase são cópias locais).
10. **O conteúdo musical tem fonte:** nada de dedilhado, técnica ou melodia inventada; só obras em domínio público.

## Fronteiras de dados

| Onde | O quê | Quem vê |
|------|-------|---------|
| Aparelho (`localStorage`) | tudo: progresso, músicas, ajustes, relatórios recebidos | só o aparelho |
| Aparelho (IndexedDB `bandoly-gravacoes`) | o áudio que a pessoa gravou | só o aparelho, até a pessoa enviar uma gravação |
| Supabase `progresso` | uma cópia do que o app guarda, menos o que é do aparelho (`NAO_SINCRONIZA`) | só a própria pessoa |
| Supabase `turmas`, `turma_alunos` | nome escolhido pelo aluno, dias de prática, resultado da tarefa | o professor da turma |
| Links `#tarefa=`, `#relatorio=` | o que a pessoa decidiu mandar | quem recebe o link |
| GoatCounter | contagem de visitas, sem cookie | o dono |

O que vem de fora (links, arquivos importados, linhas do banco) é sempre limpo antes de usar (`limparRel` e afins).

## O que atravessa tudo

- **Tradução:** MutationObserver em `i18n.js`; texto rico fica inteiro por idioma (`translate="no"`).
- **Movimento:** `movimento.js`; tudo respeita `movReduzido()` e a classe `sem-mov`.
- **Desempenho:** nada de ler medidas de coisa escondida no carregamento; teclados de abas escondidas ficam pendentes.
- **Testes:** `python tests/rodar_testes.py` confere os testes (em três partes ao mesmo tempo), o `sw.js`, as páginas geradas, o grid de 8 pontos, o CSS que sobra e este arquivo.
- **Uso:** `contarUso` e `contarFunil` (base.js) somam eventos no GoatCounter, sem dado de ninguém. O funil tem quatro passos, um por aparelho; como ler está em `docs/pesquisa/teste-com-pessoas.md`.
- **Erros em produção:** `anotarErro` (base.js) conta `erro/arquivo.js:linha` no GoatCounter, sem a mensagem.
- **Publicar:** direto na `main`; o GitHub Pages publica em 1 a 2 minutos. O GitHub roda os mesmos testes a cada envio
  (`.github/workflows/testes.yml`) e avisa se falharem, mas não segura a publicação: rode antes de enviar.

## Quando registrar uma decisão

Mudança que troca uma invariante, acrescenta um serviço de fora, muda onde o dado mora ou cria uma dependência
nova vira um registro em `docs/decisoes/` (contexto, decisão, alternativas, consequências) antes de ser feita.
