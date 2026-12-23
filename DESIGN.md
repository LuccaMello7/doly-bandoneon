---
name: BanDoly
description: O teclado de um bandoneon de verdade no navegador, sob uma luz violeta à meia-noite.
colors:
  ameixa: "#1c1624"
  ameixa-2: "#2d2734"
  ameixa-3: "#362f3f"
  ferro: "#55505b"
  cinza: "#a5a2a5"
  cinza-2: "#d0c9c4"
  osso: "#f1f0ec"
  borda: "rgba(229,231,235,.12)"
  borda-2: "rgba(229,231,235,.22)"
  lavanda: "#b997ff"
  lavanda-clara: "#cdb6ff"
  verde-vai: "#00f575"
  verde-vai-hover: "#3dff95"
  abrindo: "#4f9cf0"
  fechando: "#f08a4b"
  erro: "#d0524c"
  madreperola: "#ece5d6"
  placa: "#1a1512"
typography:
  display:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 5vw, 4.4rem)"
    fontWeight: 650
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.25rem)"
    fontWeight: 550
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  numeral:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  body:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  body-lead:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Onest, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  sm: "8px"
  botao: "12px"
  painel: "20px"
  pilula: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  painel: "32px"
  cabeca: "48px"
  largo: "64px"
  secao: "112px"
components:
  button-primary:
    backgroundColor: "{colors.verde-vai}"
    textColor: "#000000"
    typography: "{typography.label}"
    rounded: "{rounded.botao}"
    padding: "12px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.verde-vai-hover}"
  button-primary-small:
    backgroundColor: "{colors.verde-vai}"
    textColor: "#000000"
    rounded: "{rounded.botao}"
    padding: "8px 16px"
    height: "38px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.osso}"
    rounded: "{rounded.botao}"
    padding: "12px 24px"
    height: "48px"
  panel:
    backgroundColor: "{colors.ameixa-2}"
    textColor: "{colors.osso}"
    rounded: "{rounded.painel}"
    padding: "{spacing.painel}"
  chave-fole:
    backgroundColor: "{colors.ameixa-2}"
    textColor: "{colors.cinza-2}"
    rounded: "{rounded.botao}"
    padding: "4px"
  chave-fole-abrindo:
    backgroundColor: "{colors.abrindo}"
    textColor: "#06213f"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
    height: "36px"
  chave-fole-fechando:
    backgroundColor: "{colors.fechando}"
    textColor: "#3b1500"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
    height: "36px"
  pill-abrindo:
    backgroundColor: "rgba(79,156,240,.18)"
    textColor: "#8fc2ff"
    rounded: "{rounded.pilula}"
    padding: "3px 10px"
  pill-fechando:
    backgroundColor: "rgba(240,138,75,.16)"
    textColor: "#ffb487"
    rounded: "{rounded.pilula}"
    padding: "3px 10px"
  nav-top:
    backgroundColor: "rgba(28,22,36,.82)"
    textColor: "{colors.cinza-2}"
    height: "64px"
---

# Design System: BanDoly

<!-- Registrado em 2026-11-10 a partir do que foi publicado. O Início foi o primeiro; no mesmo dia todas as abas do app e as páginas abertas (Doly, perguntas, lições, teoria, privacidade) passaram para este mundo, com revisão de acabamento do app inteiro. O que ainda destoa está em "Dívida conhecida". -->

## Overview

**Creative North Star: "O cofre violeta à meia-noite"**

O BanDoly mora num quarto escuro cor de ameixa, iluminado por uma única luz violeta que vem de trás do instrumento. O bandoneon é o objeto principal da tela: um teclado de botões de madrepérola sobre uma placa quase preta, com o fole no meio. Tudo o mais (painéis, textos, navegação) recua para um degrau tonal acima do fundo, com bordas finíssimas e claras, e deixa o instrumento brilhar. A referência fixada pelo dono é o estilo Doppler ("violet-lit vault at midnight"); a composição é própria: o palco do instrumento.

A densidade é baixa e o ritmo é largo: seções separadas por muito ar (110px), títulos grandes e apertados numa única sans geométrica (Onest), texto em osso e cinzas quentes. A cor carrega significado, não decoração: lavanda é a voz da marca, verde vivo é o único "ir", azul e laranja dizem a direção do fole. A profundidade vem do tom e da luz (aurora radial, vidro fosco), não de sombras empilhadas.

O sistema rejeita, por decisão do dono, o dourado e o azul-marinho do visual anterior, a barra lateral no computador e o esquema de título com print ao lado e fileira de cartões iguais.

**Key Characteristics:**
- Fundo ameixa quase preto, painéis um degrau acima com borda de 1px a 12% de branco.
- Uma só família, Onest self-hosted, com tracking negativo nos títulos.
- Lavanda como voz da marca; verde só no botão de ir.
- Azul = fole abrindo, laranja = fole fechando, vermelho só para erro, em todo o app.
- O instrumento é real e tocável: madrepérola sobre placa escura, aceso na cor do fole.
- Movimento com uma curva de saída longa e suave; sem elásticos.

## Colors

Uma paleta escura e quente, de um único acento de marca, onde cada cor viva tem um trabalho fixo.

### Primary
- **Lavanda da Meia-Noite** (lavanda): a voz da marca. Segunda frase dos títulos grandes, etapas concluídas do caminho, valores "próximo", ícones de apoio, anel de foco, estados de hover de links e títulos clicáveis. Nunca como fundo de área grande; o maior uso de superfície é a faixa "Suavez" e as bolinhas da semana.
- **Lavanda Clara** (lavanda-clara): cor de links de texto corrido.

### Secondary
- **Verde de Ir** (verde-vai): só o botão principal de ação ("Começar", "Continuar", "Começar a etapa 1") e a nota atual na partitura de demonstração, que replica o verde da partitura real do app. Hover em Verde de Ir Aceso (verde-vai-hover). Texto do botão em preto puro.

### Tertiary (semântica do fole, fixada pelo dono para o app inteiro)
- **Azul Abrindo** (abrindo): o fole abrindo. Botão aceso, chave "Abrindo", nota abrindo no visor, pílula de direção.
- **Laranja Fechando** (fechando): o fole fechando. Mesmos papéis do azul, no sentido oposto; também o ícone de chama da sequência de dias.
- **Vermelho de Erro** (erro): só erro. Nunca decoração, nunca destaque.

### Neutral
- **Ameixa** (ameixa): fundo de tudo; também a cor do texto sobre superfícies claras (osso, lavanda).
- **Ameixa Degrau** (ameixa-2): painéis, a chave do fole, quadrados de ícone.
- **Ameixa Funda** (ameixa-3): trilhos de progresso vazios e círculos de fase inativos.
- **Ferro** (ferro): linhas de trilho, contornos de círculos vazios, barra de rolagem.
- **Cinza Fumo** (cinza): rótulos, legendas, metadados, rodapé.
- **Cinza Quente** (cinza-2): texto de apoio e corpo de parágrafo sobre o fundo.
- **Osso** (osso): títulos e texto principal.
- **Borda Fina** (borda) e **Borda Média** (borda-2): divisórias e contornos de 1px; a média nos botões fantasma e nas teclas kbd.
- **Madrepérola** (madreperola) e **Placa** (placa): os materiais do instrumento, só no teclado.

### Named Rules
**A Regra do Fole.** Azul é abrindo e laranja é fechando, sempre e em qualquer tela. Nenhuma das duas cores aparece com outro significado.

**A Regra do Único Verde.** O verde vivo aparece em um tipo de coisa só: a ação de ir adiante. Se há dois verdes competindo num viewport, um deles está errado.

**A Regra da Voz Lavanda.** A lavanda fala pela marca em títulos e marcas de progresso; não vira fundo de painel nem gradiente de cartão.

**A Regra do Lilás Escolhido.** Lavanda também quer dizer "escolhido / certo / é a sua vez": o nível e o exercício ativos, o cartão da nota acertada, o ponto do "Sua vez!", o botão que pisca no "Pedir ajuda". Por isso nunca vira uma faixa inteira: uma faixa lilás grita mais que o próprio teclado.

**A Regra Sem Cor por Nível.** Níveis, áreas e exercícios não ganham cor própria. O que distingue é o número, o nome e o progresso (um fio ou uma barra lavanda), nunca um arco-íris.

**A Regra do Escolhido Único (2026-12-21).** Em qualquer controle (abas da área, botões lado a lado, modos, filtros, exercícios) o escolhido aparece de um só jeito: véu lilás a 16% e contorno lilás de 1px a 60%. Nunca fundo branco, cinza ou lilás cheio. O fole é a exceção: a direção acesa usa o azul ou o laranja dela. Ação que não é "começar" (Gerar o link, Trocar direção) não é verde.

## Typography

**Display Font:** Onest (com Segoe UI, system-ui, sans-serif)
**Body Font:** Onest (com Segoe UI, system-ui, sans-serif)

**Character:** Uma só sans geométrica, self-hosted em `fontes/` (latin e latin-ext, pesos 400 a 900 variáveis). Os títulos ganham peso médio e tracking negativo e ficam compactos; o corpo respira em altura de linha 1.55.

### Hierarchy
- **Display** (650, clamp 2.6rem a 4.4rem, 1.04, -0.035em): o título do primeiro viewport, centralizado, em duas frases; a segunda em lavanda, na linha de baixo. 2.25rem no celular.
- **Headline** (550, clamp 2rem a 3.25rem, 1.06, -0.03em): títulos de seção e o fecho (este até 4.2rem, limitado a 15ch). Sempre com `text-wrap: balance`.
- **Title** (550, 28px, 1.2, -0.02em): títulos dentro de painéis; 20px nas colunas do caminho e nos atalhos.
- **Numeral** (600, 36px, 1.05, -0.03em, algarismos tabulares): números de destaque (aprendidos, próximo).
- **Body** (400, 16px herdado do navegador ou 17px, 1.55): parágrafos, com medida entre 32rem e 44rem.
- **Label** (500, 13px): rótulos, legendas, metadados, botões compactos. Os botões principais usam 500 a 15px.

### Peças comuns (2026-12-23)
As telas usam as mesmas peças. `python ferramentas/pecas.py` mostra as letras e os cantos fora da regra, `--corrigir` ajusta, e os testes falham se algo sair dela. O Início (`inicio.css`, `entrada.css`) é uma cena e tem medidas próprias.
- **Letras:** 13, 15, 17, 20, 28, 36, 48 e 64px. Ficam de fora os títulos que crescem com a tela (`clamp`) e o que é desenho: nome na tecla e barra de baixo do celular (menos de 12px) e a nota gigante (mais de 72px).
- **Cantos:** 8px dentro de outra peça, 12px em botões e campos, 20px em painéis, pílula (999px) e círculo. De 29px para cima, só a moldura de um desenho.
- **Botões:** verde (só "começar"), claro (a ação da tela), contorno (o resto) e ícone. 48px de altura; 40px só dentro de uma régua, lista ou barra.
- **Chave de liga e desliga:** 42 × 24px, lilás quando ligada.
- **Escolhido:** véu lilás a 16% e contorno a 60% (Regra do Escolhido Único). Nas Lições e na Teoria, a resposta escolhida, a letra acesa e o degrau podem usar o lilás cheio ou o claro: ali é conteúdo, não controle.

### Named Rules
**A Regra do Meio-Peso.** Títulos ficam entre 550 e 650. Nada de 800 e 900 no mundo novo; o peso pesado é do visual antigo.

**A Regra da Família Única.** Onest em tudo, inclusive botões e kbd. A única exceção é a clave de sol da partitura de demonstração, que é notação musical.

## Layout

**Grid de 8 pontos (desde 2026-11-11).** Todo espaçamento (margin, padding, gap, min-height) é múltiplo de 8 a partir de 16px (16, 24, 32, 40, 48…); abaixo disso, múltiplos de 4 (4, 8, 12) para ajustes pequenos; linhas de 1-2px ficam de fora. `python ferramentas/grade8.py` mostra o que está fora, `--corrigir` ajusta, e os testes falham se algo sair do grid.

Coluna central de até 1150px, com margem lateral de 32px no computador; o palco do instrumento sangra até as bordas (a aurora ultrapassa a coluna). O primeiro viewport é centralizado: título, apoio, ações e, abaixo, a grade de três colunas do instrumento (mão esquerda, fole, mão direita), dimensionada por container query para caber na largura.

O ritmo vertical é largo: 112px entre seções (80px abaixo de 1000px), 48px entre a cabeça da seção e o conteúdo, 16px entre painéis irmãos, 32px de respiro dentro de painéis (24px no celular), 64px entre colunas de texto e imagem. Listas e grupos de números se separam por divisórias de 1px em vez de caixas.

Pontos de quebra observados: 1000px (barra no topo e grade de três colunas do instrumento acima; abaixo, o instrumento empilha com a mão direita em cima e o fole vira uma faixa com chave e visor lado a lado), 600px (celular: o botão verde ocupa a largura inteira, a barra do topo mostra só marca, idiomas e a conta) e telas baixas de computador (altura até 880px), em que o palco encolhe para o instrumento caber no primeiro viewport.

### Celular: o teclado primeiro (2026-12-21)
Vale até 599px de largura (`css/app.css`, "Celular: o teclado primeiro").
- **O teclado vai de ponta a ponta.** Em pé, a largura limita o dedo, então as fileiras se afastam (1,6 com uma mão, 1,3 com as duas) e o círculo é o maior que não encosta no vizinho: cerca de 38px numa tela de 390 (eram 30). Toque no vão vale o botão mais perto. Contas em `medidaTeclado` (`js/teclado.js`).
- **Uma mão por vez** quando o exercício usa uma só. No Teclado, "Duas mãos | Esquerda | Direita" fica logo acima dele.
- **Opções numa linha:** `menuEnxuto(menu)` mostra o que está escolhido e "Mudar". O botão verde nunca se esconde.
- **A aba é o título:** nas telas de prática o cabeçalho some (continua para leitor de tela).
- **Praticando, só a prática:** topo, abas e barra de baixo saem; "Parar" acompanha a rolagem. Na Academia só a barra de baixo sai, porque lá o exercício começa com um toque num botão e a tela não pode pular.
- **Celular baixo (até 740px):** a pauta das Melodias e os rótulos cedem a vez ao teclado.
- **Início:** no filme de quem chega, uma mão fica embaixo da outra e o texto em cima; na página de quem volta, as cenas ficam do tamanho do conteúdo.
- **Alvos de toque:** 48px; idiomas com 48px de altura e 44px de largura.

## Elevation & Depth

A profundidade é tonal e luminosa, não por sombras. Painéis sobem um degrau de cor (ameixa para ameixa-2) e se contornam com uma borda interna de 1px; o vidro fosco separa a barra do topo do conteúdo; a aurora radial (violeta, rosa e brasa, desfocada) dá a sensação de luz vindo de trás do instrumento. Sombras existem só onde há objeto físico: as placas do teclado, os botões de madrepérola e a foto do Doly.

### Shadow Vocabulary
- **Placa do instrumento** (`box-shadow: inset 0 0 0 1px rgba(255,255,255,.07), 0 30px 60px -28px rgba(0,0,0,.8)`): a placa de cada mão, pousada no palco.
- **Botão de madrepérola** (`box-shadow: 0 .05em 0 rgba(0,0,0,.55), inset 0 -.04em .06em rgba(0,0,0,.18)`): a borda física do botão; ao apertar, desce para `0 .01em 0` com sombra interna, e o botão afunda .04em.
- **Retrato** (`box-shadow: 0 40px 70px -30px rgba(0,0,0,.9), inset 0 0 0 1px rgba(229,231,235,.12)`): a foto do Doly.
- **Borda de painel** (`box-shadow: inset 0 0 0 1px rgba(229,231,235,.12)`): o contorno padrão de painéis, chave e visor.

### Named Rules
**A Regra da Luz por Trás.** O que destaca o instrumento é a aurora atrás dele, não uma sombra sob os painéis. Painéis são planos.

**A Regra do Objeto Físico.** Sombra projetada só em coisas que existem no mundo: o instrumento e a foto. Interface não projeta sombra.

## Shapes

Cantos generosos e consistentes: painéis e a foto a 20px, botões a 12px, a chave do fole, o visor e as miniaturas de vídeo a 12px, os botões internos da chave, kbd e pregas do fole a 8px. Pílulas, bolinhas de progresso e botões de fase são círculos ou cápsulas (999px); a fase final do RepeTCHÊ é um quadrado arredondado (11px) para se distinguir. As placas do teclado arredondam em proporção ao tamanho do botão (.42em). Bordas são sempre 1px, quase sempre internas (box-shadow inset), para não alterar o tamanho da caixa.

## Components

### Buttons
Diretos e calmos: uma cor chapada, sem gradiente, sem brilho.
- **Shape:** cantos de 12px, altura mínima de 48px (40px dentro de uma régua, lista ou barra).
- **Primary (botão de ir):** Verde de Ir com texto preto, Onest 500 a 15px, 12px 24px, com seta à direita.
- **Hover / Focus:** o verde clareia para o Verde de Ir Aceso e a seta anda 3px para a direita; ao apertar, o botão desce 1px. Transições de .2s com a curva de saída.
- **Ghost (fantasma):** transparente, texto osso, contorno interno de 1px em borda-2 que sobe para 45% de branco no hover. Para a ação secundária ao lado do botão verde.
- **Link de ação (ir):** texto osso 500 com seta; no hover vira lavanda e a seta anda 4px. Para o fim de painéis.

### Peças das ferramentas (todas as abas, desde 2026-11-10)
- **Botão claro** (`.btn`): osso com texto ameixa, Onest 500, cantos de 12px, 48px de altura (40px nos grupos de ferramentas). A ação principal de uma ferramenta que não é "começar" (Trocar direção, Exportar backup).
- **Fantasma** (`.btn.sec`): transparente, contorno interno em borda-2. Ligado (`.btn.sec.on`, um interruptor): lavanda a 16% com contorno lavanda.
- **Começar** (`.btn-grande`): o verde de ir, só no começo de cada ferramenta (Academia, Melodias, Desafios, Ritmo). O botão verde do topo aparece só no Início, para não haver dois verdes na mesma tela.
- **Segmentado** (`.segmento`): painel ameixa-2 com o item ativo na Regra do Escolhido Único.
- **Abas da área** (`.subnav`): texto cinza-2; a ativa em ameixa-2 com contorno e ícone lavanda.
- **Cabeçalho de tela** (`.pg-topo`): título 600 com tracking -0.03em, apoio em cinza-2, ícone lavanda num quadrado ameixa-2 de 48px. Sem degradê e sem ornamento.
- **Pílula do fole** (`.dirpill`): a chave do Início em versão única: bolinha e "Abrindo"/"Fechando" em 500, fundo azul ou laranja com texto escuro. Sem setas e sem caixa alta.
- **Teclado** (`.kbd`, `.key`): a placa e a madrepérola do instrumento do Início em todas as abas. O botão apertado acende na cor do fole (a placa leva `data-fole`); a pista de "toque aqui" é um contorno lavanda que pulsa, não um brilho.
- **Grupos de ajustes** (`.grupo`): o nome em cima, 13px cinza, sem caixa alta.
- **Página de texto** (`privacidade/`): coluna de 760px, título display, seções separadas por divisória de 1px.
- **Botão de tocar** (`.btn-play`): o triângulo é desenhado no próprio botão (`::before`) e vira um quadrado enquanto toca (`.rodando`). Nada de caracteres ▶ e ■ nem de emoji no texto.
- **Janelas** (`.boas`, `.boas.janela`): primeira visita, Sugestões, Controles de tocar e Compartilhar. Painel ameixa-2 com contorno borda-2, fundo de trás ameixa com desfoque; as opções são linhas com contorno fino, lavanda quando marcadas.
- **Avisos flutuantes** (`.toast`, `.som-carregando`): a mesma pílula ameixa-2 com contorno, texto em 500. Ficam embaixo; se há um teclado na tela, sobem para o alto (`.alto`), porque embaixo cobririam os botões.
- **Mapa do teclado do computador** (`.pc-tecla`): mão esquerda em lilás, direita em osso. Azul e laranja nunca marcam mão, só a direção do fole.
- **Perguntas frequentes** (`.faq-item`) e as perguntas nas páginas abertas das lições (`.q`): linhas separadas por divisória de 1px, sem caixa dentro do painel; a pergunta aberta fica em lavanda.

### O palco (console) — desde 2026-11-18
O lugar onde se toca, em qualquer tela de prática (Início, Melodias, Academia), é um console só, com tudo o que a pessoa precisa para tocar dentro dele, e o resto fora:
- **Moldura:** cantos de 20px, borda de 1px a 7% de branco, fundo translúcido (4% → 1,2% de branco) e um fio de luz de 1px no alto (`.palco-console` em `css/app.css`). Rótulo opcional no canto ("BANDONEON", 13px, 600, caixa alta, .08em).
- **Ordem dentro:** o que é (título do exercício ou da música) com o Começar ao lado → os controles (modo, velocidade, engrenagem de mais opções) → o fole → o teclado → a faixa de notas e o aviso de acerto/erro.
- **A Academia tem a própria sala** (abaixo), sem moldura: lá a nota da vez vem primeiro e os controles ficam no pé.
- **Tocar tem o próprio palco** ("Tocar no pampa", abaixo), sem moldura e na largura toda. **O RepeTCHÊ também** ("RepeTCHÊ no galpão").
- **Nada de barra de controle em cartão separado acima do palco**, e nada fixo (sticky) que possa passar por baixo do menu do topo (64px): o que for sticky usa `top` ≥ 72px.
- **Ajustes recolhidos:** chaves de apoio (fole automático, microfone, partitura, nomes…) ficam atrás de um botão "Ajustes" ou da engrenagem, e o botão mostra ao lado o que está ligado.

### Peças do palco
- **Fole segmentado** (`.ac-fole-seg`, a chave do Início): "Abrindo | Fechando", o ativo em azul ou laranja com texto escuro, Espaço ao lado. Nunca quatro botões soltos na mesma linha.
- **Chave em pílula** (`.ac-chave`): trilho de 30×18 que acende em lavanda, rótulo ao lado; para ligar/desligar coisas do palco.
- **Pré-visualização por botão**: prévias (de música, de som) abrem num botão de tocar, nunca tocando sozinhas.
- **Avisos discretos**: o aviso "não substitui um professor" é uma linha com (i), não uma faixa com triângulo de alerta.

### Salas de Treinar (desde 2026-12-23)
Desafios, Ouvido e Ritmo têm o mesmo desenho (`css/salas.css`), sem painel dentro de painel:
- **Em cima, o que fazer.** O título do treino e, ao lado, os outros treinos. Jogando, a pergunta ou o aviso toma o lugar da explicação, e o placar, o dos outros treinos. O nome da área fica na aba (e para leitor de tela).
- **No meio, o que se toca ou se olha,** no maior tamanho que cabe na primeira tela: o teclado sem caixa, a pauta, a onda ou o compasso. Uma mão por vez; as duas só em "As duas" (`opcoesSala` e `salaRefaz`, em `js/teclado.js`).
- **Embaixo, uma faixa:** o Começar (único verde) e as escolhas; jogando, as ajudas à esquerda e Parar à direita.
- **Ritmo:** as oito colcheias são pregas do fole, e a mais alta é a mais forte.
- **Celular:** as escolhas e o Começar vêm antes do meio. Depois de responder, "Próxima nota" fica logo abaixo das alternativas.

### Telas de lista (desde 2026-12-23)
Ajustes, Meu estudo (com as Conquistas), Mandar tarefa, Relatórios e Turmas têm o mesmo desenho (`css/listas.css`), sem painel dentro de painel:
- **À esquerda, parado,** o nome da tela e o que vale olhar o tempo todo: os recordes, a prévia da tarefa, a lista de relatórios ou de turmas.
- **À direita, grupos** separados por um fio de 1px. Uma linha tem o nome (e a explicação embaixo) de um lado e o controle do outro.
- **Conquistas:** as ganhas primeiro, em linha inteira, com a data e o Compartilhar; as que faltam, duas a duas, apagadas.
- **Única caixa:** a prévia do aviso em Mandar tarefa, porque é assim que ela aparece para o aluno.
- **Celular:** uma coluna. Em Meu estudo, a ordem é continuar, caminho, rotina, recordes, mapa e conquistas.

### Academia: siga a luz (desde 2026-12-22)
A ideia inteira cabe numa frase: o botão certo acende, a luz enfraquece a cada acerto e, no fim, a pessoa toca no escuro. A luz é a ajuda, e aprender é precisar cada vez menos dela.
- **A luz é da cor do fole** (azul abrindo, laranja fechando), nunca de outra cor. Três forças: cheia (o botão brilha), meia (fraca e com 0,6 s de atraso, para a memória chegar antes) e apagada. Erro devolve a luz só do botão que errou.
- **A sala escurece junto:** o teclado passa de madrepérola a madrepérola fosca e, no escuro, a botões de placa; o fundo desce para `#0d0a12`. Os nomes das notas continuam sempre à vista (só "Sem auxílio visual" os esconde).
- **As quatro etapas** (`.ac-etapas`): Com luz, Meia-luz, No escuro e No tempo, com o desenho da própria luz e a escolhida em lilás. O app passa de uma para a outra sozinho; a pessoa também pode pular. Etapa que não existe na aula some, não fica apagada.
- **A faixa de lâmpadas** (`.ac-lamp`): uma por nota da frase, na altura da nota, com um fio do tamanho da duração. A mesma força de luz do botão; sabida vira contorno lilás; errada no tempo, vermelho. A nota da vez tem um anel em osso. No tempo, uma agulha passa por cima.
- **Frases curtas** (até 16 notas, cortadas no fim do compasso). Uma frase por vez; a próxima só vem quando a atual foi tocada no escuro.
- **A nota da vez** é o maior texto da tela (até 56px), com uma frase embaixo: o fole (na cor dele) e onde fica o próximo botão. Antes de começar, nunca "?": o que vai acontecer.
- **O bandoneon** (`js/bandoneon.js`, `.aa-*`): desenhado em SVG à moda do Doble A (caixa preta, filetes, flores de madrepérola, medalhão, alças), abre e fecha no tamanho do ar de cada nota, e a luz de dentro das pregas é a cor do fole. Tocar nele vira o fole. É desenho nosso: não usar foto nem o logotipo da fábrica.
- **Um verde só:** Começar, ou "Agora no tempo"/"Próxima" quando a aula acaba.
- **Todas as aulas à vista** (`.ac-aulas`), em linhas por nível, sem cartões, sem porcentagem e sem "Em breve". A bolinha ao lado do nome é a lâmpada da aula: vazia, acesa, meia ou lilás (concluída).
- **No celular, tocando:** as etapas saem de cena e a tela sobe até o teclado caber junto com a nota da vez. Quem começa tocando num botão do teclado não vê a tela pular.
- **Tela cheia:** só a sala. Com o celular deitado, o texto e o bandoneon ficam numa coluna à esquerda, a faixa em cima, e o teclado leva o resto da altura; Sair vira um X no canto.

### Aulas em cena: Lições e Teoria (desde 2026-12-22)
Uma ideia por tela: um título enorme, uma ou duas frases e uma coisa grande para mexer. O texto inteiro continua a um toque, para quem quer ler.
- **Tela cheia, da borda à borda** (`.cn`): nada de coluna no meio nem painel dentro de painel. No computador, o texto à esquerda e a peça à direita, ou o texto em cima e a peça na largura toda; no celular, o texto em cima, a peça embaixo e os menus saem de cena.
- **O fole acende a tela inteira:** violeta em repouso, azul abrindo, laranja fechando, lilás no acerto. Nenhuma outra luz.
- **As peças** (`CN_PECAS`): o bandoneon de puxar, os botões (no lugar, em fila, em escada ou em torre), a pauta, o mapa, as faixas de resposta, a batida, o desenho do som. Clicar sempre responde: som, luz e uma frase curta. Nada toca sozinho.
- **Texto da cena:** título de até cinco palavras, no máximo duas frases curtas e, em negrito, o que fazer. O que não couber fica no Texto completo. A cena nunca diz algo que o texto completo não diga.
- **Notas no texto** (`.cn-toca`): sublinhadas em lavanda, tocam no clique e acendem na peça.
- **Perguntas:** faixas da altura da tela (em ordem sorteada), os países no mapa ou os botões do bandoneon, quando a resposta é uma nota. A certa enche de lilás e explica em uma frase; a errada diz por que não é aquela, e pode tentar de novo.
- **A luz anda:** o brilho do fundo muda de lugar de uma cena para a outra, e atrás dele as pregas do fole (listras a 7% de osso) começam juntas e se abrem conforme a aula avança (`--lx`, `--ly`, `--prega`). As peças entram pelo lado para onde a pessoa vai (`--ida`).
- **Lâmpadas da revisão:** na lista, cada aula feita tem uma luz lilás que enfraquece com os dias. Acertar a pergunta de revisão acende de novo. Uma aula feita nunca deixa de estar feita.
- **O fim** mostra o que a pessoa viu, uma ideia por linha (tocar volta à cena), e uma lâmpada por pergunta.
- **Trecho de música** (`.cn-fita`): blocos de madrepérola com o nome da nota; para a direita é o tempo, para cima é o agudo. Lilás é o que está sendo explicado, azul o que soa.
- **Palavras com pontinhos** (`.cn-termo`) abrem uma explicação curta: no máximo uma por cena.
- **Laboratório no celular:** o bandoneon vem primeiro, inteiro, e fica colado no alto. Seis escolhas ou mais viram uma fita com ‹ e ›. Texto de 13px para cima (só o número da oitava, dentro do botão, é menor); controles de 44px ou mais.
- **Voz e microfone** só por toque. "Ouvir o texto" some quando o aparelho não tem voz no idioma.
- **O caminho** são as pregas embaixo, uma por cena. Dá para pular tudo; a aula só conta como feita com as perguntas certas, e o fim diz o que falta.
- **Tamanho da letra** (`--l`: 1, 1,16 e 1,34): vale para as cenas e a leitura e fica guardado. Tamanho novo de texto corrido na aula multiplica por `--l`.
- **Texto completo** (`.cn-ler`): o único lugar claro do app (papel `#f3f1f8`, tinta `#1c1624`), com a opção Noite, linha de até 36em e as notas que tocam.
- **Todas as aulas** em linhas, sem cartões. O bandoneon ao lado abre um pouco a cada aula feita.
- **Um verde só:** a próxima aula. "Continuar", de uma cena para a outra, é osso.

### Chips
- **Pílula de direção:** cápsula de 12px de texto, azul ou laranja translúcido, com o texto num tom claro da mesma cor.
- **Círculos de fase:** 38px, ameixa-3 com texto cinza quando inativos, lavanda translúcida quando feitos, osso com texto ameixa no atual.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** ameixa-2.
- **Shadow Strategy:** nenhuma; só o contorno interno (ver Elevation & Depth).
- **Border:** 1px interno a 12% de branco; no hover de painéis clicáveis, o contorno vira lavanda a 50%.
- **Internal Padding:** 32px (24px no celular); 28px nos painéis de "Praticar hoje".
- **Listas sem caixa:** caminho, perguntas, fatos e atalhos são linhas separadas por divisórias de 1px, não cartões.

### Navigation
- **Barra do topo, em vidro:** sticky, 64px no computador, fundo ameixa a 82% com `backdrop-filter: blur(16px) saturate(140%)` e borda inferior a 8%. Marca à esquerda (logo de 32px, BanDoly em 650), áreas em texto cinza-2 500 a .92rem, sem ícones; a área ativa fica em osso sobre um indicador translúcido que desliza até ela. Idiomas (PT ES EN) em 13px cinza, o ativo em osso. Botão verde compacto à direita.
- **Celular e tablet (até 999px):** a barra do topo mostra marca, idiomas, a conta e o botão verde; as seis áreas descem para uma barra flutuante embaixo, com ícones sobre rótulos de .7rem; cada coluna tem a largura do seu nome, no mínimo 44px.
- **Áreas (desde 2026-11-10):** Início, Aprender, Tocar, Treinar e Professores. Conquistas, Ajustes e Conta formam a área da conta, sem botão no menu: no canto direito do topo fica "Entrar" (fantasma; só o ícone no celular) ou o círculo com a inicial (ameixa-3, contorno lavanda, pontinho lavanda quando está tudo salvo), que abre um menu em painel ameixa-2.
- **Entrar:** um cartão de 440px centralizado sob um brilho violeta, um passo por vez (escolher Google ou e-mail → "Confira o seu e-mail"); campo com rótulo que sobe; a caixa dos 18 anos acende em vermelho de erro só quando falta marcar.

### O instrumento (componente de assinatura)
O teclado Rheinische 142 inteiro, tocável. Cada mão é uma placa quase preta (placa) com os botões em madrepérola, com degradê radial de luz no canto superior esquerdo e o nome da nota em 600 a .205em. Aceso, o botão ganha a cor do fole (azul abrindo, laranja fechando) e afunda. No centro, o fole: pregas em listras ameixa e vinho que estreitam ao fechar (.5s, curva de saída), a chave Abrindo/Fechando (painel de 14px com dois botões; o pressionado toma a cor do fole) e o visor, que mostra a nota tocada em 30px e as duas notas do botão em azul e laranja. Ao trocar o fole, os nomes dos 71 botões trocam em cascata da esquerda para a direita (34ms por coluna, 140ms por troca). O foco de teclado é um anel lavanda de 2px.

### Movimento que responde (desde 2026-11-11)
- **Anel no toque:** todo botão tocado (Início e teclados do app) solta um anel na cor do fole que cresce e some em .6s; no celular, vibração de 8 ms.
- **Visor:** a nota nova sobe 7px ao entrar.
- **Aurora que ouve:** a luz atrás do instrumento cresce e clareia com o volume (`--som`), e para sozinha no silêncio.
- **Troca de aba:** o conteúdo entra deslizando 28px no sentido do menu.
- **A Conta** (desde 2026-12-23) usa o desenho de Ajustes e Turmas (`.tela-lista`), sem cartões. Fora dela, à esquerda ficam o convite e o bandoneon desenhado, que respira; dentro, os números da pessoa.
- **Números que contam:** Conta, Conquistas (mapa de botões) e Relatórios contam do zero ao abrir.
- **Mapa de botões (Conquistas):** cada botão em lavanda, mais forte quanto maior o acerto; não treinado na cor da placa.
Tudo some com Animações reduzidas (`sem-mov`) ou com o "reduzir movimento" do sistema.

### Logo
O bandoneonista desenhado do logo original, repintado na paleta do app (escolha do dono, 2026-11-10): o traço em madrepérola (`#cdbf9c`), os claros em osso e o fundo ameixa com uma luz violeta no alto. O ícone do app e o do topo levam só o desenho; o nome BanDoly vem ao lado (no topo) ou embaixo (no celular), em Onest, com "Doly" em lavanda nas peças de divulgação. Os arquivos saem de `ferramentas/gerar_logo.py`; a versão azul e dourada fica em `icones/originais/`. Dívida: falta a versão em vetor do desenho, feita por um designer.

**O logo é um só, em todo tamanho:** o desenho do Doly, também no topo do site e na aba do navegador (decisão do dono, 2026-12-22). Não trocar sem ele pedir.

### Aurora
Três gradientes radiais (rosa `rgba(255,158,250,.34)`, violeta `rgba(107,19,245,.5)`, brasa `rgba(255,86,50,.3)`) desfocados em 28px, atrás do instrumento e só dele.

## Estados de cada tela

Antes de desenhar ou mudar uma tela, liste os estados dela e desenhe cada um. Telas desenhadas só no estado "cheio" quebram nos outros (os "?" da Academia antiga antes do Começar eram um estado esquecido). A lista mínima:

1. **Primeira vez:** quem nunca usou (sem progresso, sem conta). O que precisa saber para começar?
2. **Vazio:** nenhuma música importada, nenhuma turma, nenhum aluno, nenhum resultado.
3. **Antes de começar:** o exercício escolhido, nada tocando. Diz o que vem (nunca "?" nem "–").
4. **Durante:** tocando, a vez da pessoa, o app tocando.
5. **Acerto e erro:** o que muda na tela, com que cor (lavanda e vermelho) e com que texto.
6. **Fim:** resultado, estrelas, o próximo passo.
7. **Volta:** quem já usou e volta à tela (o currículo recolhe, o palco vem antes).
8. **Sem recurso:** sem microfone, sem som carregado, sem internet, sem conta.
9. **Celular (390px):** onde fica o teclado? Quanto é preciso rolar até ele? E na tela cheia, deitado.
10. **Sem movimento e outros idiomas:** `sem-mov` e textos mais longos em es/en.

Na maquete, mostre pelo menos o estado principal, o "antes de começar" e o celular; nos pontos da maquete, diga quais estados mudam.

## Primeira visita e sessão de 5 minutos (desde 2026-12-22)

- **Mostrar vem antes de perguntar.** Quem chega vê, ouve e pode tocar antes de qualquer pergunta. As três perguntas só abrem num botão que a pessoa tocou (Começar ou "Nunca toquei"). Nenhuma janela abre sozinha.
- **Praticar 5 minutos** é o cartão principal de quem volta e fica com o verde. O Continuar do caminho fica sem fundo ao lado dele. Com a sessão feita, os dois trocam.
- **Lista de partes:** número em círculo de 32px; a parte da vez em osso, a feita em lavanda com o sinal de certo. O nome em cima, o detalhe em 13px embaixo.
- **Durante a sessão, no celular,** a barra "Parte 1 de 3" fica no lugar do menu de baixo, e o topo e os textos de apoio saem, para o teclado caber inteiro.
- **Entre uma parte e outra** há uma janela só, com um botão de ir. "Voltar ao Início" não é ir adiante: fica em osso, sem verde.

## Índice de estudos (desde 2026-12-22)

- **O índice é um fole:** uma prega por assunto, uma aberta por vez. No computador (1200px ou mais) as pregas ficam em pé; abaixo disso, deitadas, e a prega aberta para logo abaixo do topo.
- **A luz é o progresso:** cada prega se enche de lavanda conforme a pessoa estuda (`--p`). Nada é marcado à mão e nenhum assunto tem cor própria.
- **Toda prega se experimenta** antes de ler: um botão, um fole de puxar, uma nota na pauta, um compasso ou um teclado.
- **Nome da nota sempre à vista** nos teclados do índice, mesmo com os nomes desligados em Ajustes: a tela serve a quem está sem o instrumento na mão. A etiqueta da tecla do computador não aparece ali, porque cobriria o nome.
- **"Quero tocar"** numera as paradas até uma música: a feita em lavanda com o sinal de certo, a da vez em osso, as outras só com contorno. O que não faz parte do caminho apaga para 42%.
- **Um verde só:** o botão de ir da prega aberta. Em tela baixa ele sobe para antes da prova.
- **No Início** de quem volta, a porta "Aprender" leva ao índice.

## Repertório (Melodias, desde 2026-12-22)

- **Três telas, uma por vez:** a estante, o importador e o estudo. A aba abre no estudo, com La Cumparsita pronta para ouvir no palco ("Tocar no pampa", abaixo). Na estante, cada música é uma paisagem: o relevo é a melodia dela.
- **Uma porta só para importar.** Nenhuma outra tela ganha um importador próprio: a Academia leva a esta e volta com o exercício pronto.
- **O relevo** (`tcRelevo`, `tcVista`) é o retrato de uma música: colina alta é nota aguda, colina larga é nota longa. Serve de capa do cartão e de caminho no palco.
- **Pauta vazia** é a imagem de música protegida: nome, autor, o que estudar antes, e nenhuma nota.
- **"Deixar mais fácil"** mostra o antes e o depois em números (13 → 10 botões). Fica ao lado do tocador; com duas mãos ou em tela pequena, embaixo, porque o teclado precisa da largura.
- **A estante tem dois grupos:** "Para começar" (as mais fáceis primeiro) e "Tangos e choro". Grupo novo só quando houver músicas para enchê-lo.
- **Ritmo se marca em lilás** (chacarera). Azul e laranja continuam só do fole.

## Tocar no pampa (desde 2026-12-22)

As quatro abas de Tocar (Livre, Melodias, Acordes, Afinador) são um palco só, na largura toda: céu, faixa e, embaixo, teclado | meio | teclado (`js/tocar.js`, `css/tocar.css`).
- **O céu é o fole.** Noite azul quando abre, entardecer laranja quando fecha. É o único lugar em que azul e laranja ocupam a tela inteira, e continuam dizendo só a direção.
- **O céu mostra o som** e muda com a aba: em Livre, cada nota vira uma estrela; em Melodias, a música é uma coxilha que passa; em Acordes, cada forma é uma constelação; no Afinador, o sol fica na linha do horizonte quando a nota está certa.
- **A faixa** diz quanto tempo se segura cada botão: barra comprida, nota comprida, com o fundo na cor do fole. Tocar nela leva até aquele ponto.
- **O meio** tem sempre a mesma ordem: nome grande da nota e pauta curta, a barra do fole, e as ações da aba. Os nomes das notas ficam sempre nos botões.
- **Velocidade** em cinco passos (0,5×, 0,75×, 1×, 1,5×, 2×), lembrada por aba. A altura das notas não muda.
- **Um verde só:** "Ouvir", e só com a música parada. O escolhido e o certo são lilás. No treino de acordes, estrela apagada tracejada é nota que falta (o "?" ali é o jogo, não um estado de espera).
- **O fole nunca corta uma nota.** Com "Fole vira sozinho", ele só vira quando a pessoa solta a última nota, e a tela diz que no bandoneon de verdade não é assim.
- **O resto fica abaixo da dobra** (`.tc-mais`): partitura inteira, "Deixar mais fácil", lista de formas. As opções raras ficam na engrenagem de cada aba.
- **No celular** aparece uma mão por vez, a velocidade é uma lista e "Ouvir" é só o ícone.

### Livre com o teclado do computador (desde 2026-12-23)

Só para quem tem um teclado de computador e tela larga (`js/teclas.js`, `css/teclas.css`). No celular nada muda.
- **A letra em cima, a nota verdadeira embaixo,** no céu, na tecla desenhada e no botão. A letra é a muleta; a nota é o que se aprende.
- **A tecla e o botão acendem juntos,** ligados por um fio pontilhado que passa por trás dos dois.
- **Nenhuma letra cobre o nome da nota.** Se os botões ficam pequenos, a letra sai dos dois lados e fica só no teclado desenhado.
- **Numa música, só as teclas dela ficam claras.** A da vez é branca com anel lilás; as outras escurecem, com o nome à vista.
- **Errar não para nem castiga:** a tela diz que nota saiu e qual tecla procurar, e espera.
- **A barra de espaço é o fole** e está no desenho no lugar em que fica no teclado.
- **O caminho de uma música:** com letras → sem letras → o pedaço difícil → no tempo. O painel do fim (`tcFimMostra`, o mesmo em Melodias) diz como foi e mostra até três próximos passos; o primeiro é o recomendado.
- **O pedaço difícil** são as 8 notas seguidas com mais erros (em Melodias, os 4 compassos). O resto da música escurece, e ele se repete até sair sem erro. A nota errada fica vermelha na faixa e no céu.
- **No tempo:** quatro batidas e o céu corre; a nota chega ao lugar da vez na hora de tocar. Foi bem abaixo de 1×? O app sugere subir a velocidade. Foi mal? Sugere descer.

### Gravar e se ouvir (desde 2026-12-23)

`js/gravar.js`, `css/gravar.css`. O botão fica na barra do palco, só em Livre e em Melodias.
- **O ponto de gravação é lilás,** não vermelho: vermelho continua só para erro. Ele pulsa devagar, ao lado do tempo e de "Parar".
- **A janela pergunta uma coisa só:** o meu bandoneon ou o que toco na tela. Uma frase explica a opção escolhida.
- **Nada julga a gravação.** Não há nota nem porcentagem: a pessoa se ouve. "Antes e agora" toca a mais antiga e, em seguida, a mais nova.
- **"O som fica só neste aparelho"** está sempre escrito na janela. Só sai quando a pessoa toca em enviar.
- **Parar é um X, apagar é uma lixeira.** Os dois ficam na mesma linha e nunca usam o mesmo desenho.

### O recital (desde 2026-12-23)

`js/recital.js`. Fica na estante, depois das músicas prontas.
- **Três lugares:** o vazio só tem contorno; o cheio mostra o relevo da música, como a capa do cartão dela.
- **Abre com três músicas em 80% ou mais.** Antes disso a tela diz quantas faltam, sem cadeado.
- **No palco, entre uma e outra, há uma pausa:** o painel chama a próxima e a pessoa começa quando quiser. A comemoração fica para o fim.
- **O cartão** (1080 × 1080) tem o relevo das três músicas, uma coxilha atrás da outra. Mostra os nomes e a data, nunca a porcentagem.
- **"Subir no palco" é osso,** porque o verde da estante é o de importar.
- **Em tela estreita o painel do palco esconde o título,** que diria a mesma coisa por trás dele.

**Mapas ou Tocar › Acordes?** Em Mapas se consulta (as duas direções, a roda dos tons); em Acordes se toca e se treina. Cada um tem um botão que leva ao outro no mesmo acorde.

## Mapas (desde 2026-12-23)

Uma sala para os três mapas: mão esquerda | meio | mão direita, com um piano embaixo (`js/mapas.js`, `css/mapas.css`). É uma área do menu, e não uma aba, porque é para onde se volta a toda hora.
- **Os dois teclados nunca saem do lugar.** Trocar de mapa, de tom ou de fole muda o que acende, não onde as coisas estão.
- **Acende só o que responde à pergunta.** O resto fica em madrepérola escura, com o nome à vista. Traços e fios passam por trás dos botões: nada cobre um nome.
- **Azul abrindo, laranja fechando,** também nos fios, nos traços e no piano. Um botão que serve aos dois lados fica metade de cada cor.
- **O anel claro é a fundamental** (ou a primeira nota da escala). **O botão branco é a nota da vez** enquanto a escala toca.
- **A roda** põe os tons em quintas; as linhas ligam o acorde escolhido aos dois que mais andam com ele. "Ouvir a volta" toca os três e volta para casa.
- **Para tocar junto:** velocidade em cinco passos (os de Tocar) e "Repetir". Mudar a velocidade no meio vale já na próxima nota.
- **Sem verde:** aqui nada começa nem é avaliado; "Ouvir" é o botão claro.
- **No celular:** nome, roda, controles, uma mão por vez e o piano, que rola de lado. Ao ouvir, a tela desce até a mão caber inteira.
- **As páginas abertas** mostram o nome em todos os botões e levam ao mapa que toca. Só as imagens de compartilhar ficam sem nome nos botões apagados.

## Início: o bandoneon entra na sua tela (desde 2026-12-23)

Uma paisagem só, presa na tela, e duas páginas sobre ela. Quem chega vê a apresentação (`js/entrada.js`, `css/entrada.css`); quem já praticou vê os 5 minutos de hoje (`js/inicio.js`, `css/inicio.css`).

**Quem chega: o movimento explica.** Cada animação responde a uma pergunta de quem nunca viu um bandoneon; nenhuma é enfeite.
- **A ordem é a das perguntas:** o que é este site (abertura), o que é um bandoneon, por que ele assusta (duas notas por botão), como o app resolve (os 71 botões entram na tela, a luz ensina), o que tem dentro, de onde vem o nome, por onde começar.
- **O filme anda com a rolagem,** para a frente e para trás, e nunca prende a pessoa. Texto curto: um título e uma ou duas frases por ato.
- **O fole é a assinatura do movimento:** o título abre como um fole, a troca das gravações abre em pregas e "Bandoneon" se fecha para virar "BanDoly". Não usar outro efeito de entrada nesta página.
- **Mostrar a tela de verdade,** gravada do app, nunca um desenho dela. Mudou o visual de uma das cinco telas gravadas, grava-se de novo, nos três idiomas (`ferramentas/gravar_telas.js`).
- **O topo tem as partes da página** (com um fio lavanda que desliza), e não o menu do app: "Aprender, Tocar, Treinar" não diz nada a quem não sabe o que é o site. No celular não há barra de baixo. Abriu qualquer área, o menu do app aparece e fica.
- **"Por onde você começa?"** tem três entradas iguais em peso (nunca toquei, já toco, dou aulas), todas em osso. As três perguntas só abrem num botão que a pessoa tocou.
- **Som, só a pedido.** O gaúcho toca em silêncio até a pessoa pedir para ouvir. No celular os botões do filme soam no toque, nunca ao rolar por cima deles.
- **Sem movimento,** cada ato é um quadro parado, com o mesmo texto, e as gravações ficam paradas na capa.

**Quem volta** vê três cenas: os 5 minutos de hoje (uma lâmpada por dia da semana no varal), a parada em que está e quatro portas. Para essa pessoa o céu segue o relógio.
- **O caminho é um varal:** uma lâmpada por parada, acesa quando feita, com anel lavanda na escolhida.
- **O gaúcho anda com a pessoa** de cena em cena, com uma frase curta por cena. Ele nunca fala em voz alta sozinho.

**As duas:**
- **O céu é a hora, nunca a direção do fole.** Azul e laranja ficam só no fole e nas notas.
- **Um verde por tela:** Começar. Nas três entradas não há verde. Com a sessão do dia feita, ele passa para a próxima parada. Os outros botões são em osso (`.pp-osso`) ou fantasma.
- **Texto sobre a paisagem** precisa de céu escuro atrás ou de um painel ameixa a 60%. O sol nunca fica atrás de um texto.
- **Os nomes das notas ficam sempre nos botões.**
- **A foto vem primeiro, a animação depois.** Os quadros do gaúcho (2 a 4 MB) e as gravações só são baixados depois que a página abriu, e nunca sozinhos em rede lenta ou sem movimento.
- **O texto não espera os scripts** (`js/partida.js`). O que aparece antes deles já está no lugar final. Quem volta não vê a abertura piscar.

## RepeTCHÊ no galpão (desde 2026-12-22)

O gaúcho toca, a pessoa repete, e a cada rodada entra mais uma nota (`js/eco.js`, `js/gaucho.js`, `css/eco.css`). É a seção mais lúdica do site; o personagem dela também recebe a pessoa no Início.

**O movimento dele é contínuo.** Nunca troca de quadro aos saltos: entre dois quadros, a imagem é desenhada no ponto exato (mapa de movimento, `js/gaucho.js`). Ele arranca e para aos poucos (`segue`, uma mola que não balança), também quando muda de jeito no meio do caminho, e nenhum vaivém é igual ao anterior. No Início, desliza até o lugar de cada cena em vez de seguir os pulos da roda do mouse.
- **O gaúcho é o maior elemento da tela** e age o tempo todo: o fole dele abre e fecha com as notas (o mesmo lado que a pessoa vai usar), ele fala, estranha o erro, sorri, tira o chapéu e responde ao toque. Um jeito por acontecimento; nunca um laço sem motivo.
- **O corte dele é limpo:** os quadros saem sempre do vídeo original em alta, com transparência. Nunca ampliar os quadros nem usar os vídeos pequenos antigos.
- **O balão** traz uma frase curta por vez, no "tu" gaúcho em português e no voseo em espanhol. O que é instrução continua escrito também fora dele.
- **A voz nunca cobre uma nota.** Ele fala antes de tocar, entre as rodadas e ao passar a vez, e se cala na primeira tecla. As frases variam e nem toda vez que passa a vez ele fala. Com o microfone ouvindo, fica só no balão. Nenhuma fala toca sozinha ao abrir a página.
- **O varal é a memória:** uma lâmpada por nota, na ordem. Acesa na cor do fole (azul abrindo, laranja fechando), com o nome depois do acerto; a da vez tem anel em osso; a errada queima em vermelho.
- **A noite cai** conforme a pessoa avança. Em "Até clarear" (notas sorteadas, sem fim), o dia nasce para quem aguenta. O céu conta o progresso, nunca a direção do fole.
- **Errar ensina.** No Treino (padrão de quem começa), o botão certo brilha e a pessoa segue. Com três cuias, o erro gasta uma e ele toca de novo. Pelo microfone, errar nunca gasta cuia.
- **Os nomes das notas ficam sempre nos botões,** nas três ajudas (Com luzes, Só o fole, De ouvido).
- **Um verde só:** Começar na sala; no fim, a próxima fase ou, se faltou cuia, Jogar de novo.
- **Para relembrar:** fase feita volta depois de 1, 3 e 7 dias, três por vez no máximo. Nada do que foi feito se perde.
- **No Início** ele é o anfitrião da página: abre a apresentação tocando e recebe a pessoa na escolha de por onde começar.
- **Sem movimento,** ele fica num quadro parado por jeito, e o jogo é o mesmo.

### Telas longas no celular
- Lições e Teoria não rolam: uma cena por vez. Com a letra bem maior ou o laboratório da Teoria, a cena rola por dentro e o fim dela esmaece.
- Melodias parada mostra o teclado logo depois do Começar; tocando, a partitura volta para cima dele.
- Conquistas mostra as ganhas e as próximas; o resto abre em "Ver todas as conquistas".
- Texto que só explica um rótulo já claro (rotina, passos do professor) aparece no computador e sai no celular.

## Do's and Don'ts

### Do:
- **Do** usar azul (abrindo) e laranja (fechando) para a direção do fole em qualquer tela, e vermelho só para erro.
- **Do** escrever a marca sempre junta: BanDoly.
- **Do** pôr o verde vivo só no botão de ir, com texto preto.
- **Do** usar a lavanda na segunda frase dos títulos grandes e nas marcas de progresso.
- **Do** contornar painéis com 1px interno a 12% de branco sobre ameixa-2, cantos de 20px, sem sombra.
- **Do** separar listas com divisórias de 1px em vez de caixas.
- **Do** animar com a curva de saída `cubic-bezier(.16,1,.3,1)` e respeitar o modo sem movimento (classe `sem-mov`).
- **Do** desenhar o teclado com botões de madrepérola sobre placa escura.
- **Do** pôr os controles de tocar dentro do palco, junto do teclado.
- **Do** listar os estados da tela (seção acima) antes de cada maquete.

### Don't:
- **Don't** usar o dourado nem os gradientes azul-marinho do visual anterior.
- **Don't** usar o verde para outra coisa que não seja ir adiante.
- **Don't** usar azul ou laranja como decoração ou destaque sem relação com o fole.
- **Don't** voltar à barra lateral no computador; a navegação é a barra de vidro no topo.
- **Don't** usar easings elásticos (overshoot) nem pesos 800 e 900 em superfícies do mundo novo.
- **Don't** montar o primeiro viewport como título com print ao lado e fileira de cartões iguais.
- **Don't** dar cor própria a nível, área ou exercício.
- **Don't** pintar uma faixa inteira de lilás (ou de qualquer cor) para um aviso de estado.
- **Don't** empilhar blocos (aviso, banner, cartão de controles) entre a escolha e o teclado.
- **Don't** mostrar "?" ou "–" como estado de espera.
- **Don't** inventar dica técnica (postura, dedo) para enfeitar a tela: só com fonte real.

### Dívida conhecida (não é regra do sistema)
Todas as abas e as páginas abertas seguem o sistema desde 2026-11-10. O que ainda destoa:
- **CSS em camadas:** as regras antigas continuam no começo do `css/app.css` e os blocos do mundo novo, no fim, as completam. Desde 2026-12-22 não sobra regra morta: `ferramentas/limpar_css.py` tira a classe que ninguém usa e a propriedade sempre trocada mais abaixo, e os testes falham se voltar a sobrar. Os aliases `--gold`, `--gold2`, `--navy` e `--cream` existem por causa das regras antigas. Ao mexer numa peça, reescreva a regra de origem em vez de empilhar mais uma sobrescrita; superfícies novas usam só os nomes do mundo novo. Ainda falta juntar, área por área, as regras do mesmo componente que estão longe uma da outra.
- **Resolvido em 2026-11-10:** o afinador não usa mais vermelho nem verde (a zona afinada e a nota ficam em lavanda); "certo" e "feito" em todo o app são lavanda (`--green` virou lavanda); Anterior/Próxima usam o ícone de seta; Ritmo ganhou palco próprio (o compasso grande e o andamento em numeral) e Ajustes virou listas de linhas em duas colunas.
