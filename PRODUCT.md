# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Principal: o iniciante sem instrumento.** Uma pessoa curiosa pelo bandoneon, pelo tango ou pela música gaúcha, que ainda não tem o instrumento e quer descobrir se consegue tocar. Chega pelo celular ou pelo computador, muitas vezes por uma busca ou por um link compartilhado, sem saber nada do sistema bisonoro. As telas são pensadas primeiro para ela.

Outros públicos confirmados, que o app também atende:

- **Professores de bandoneon**, que mandam tarefas por link (pelo WhatsApp, por exemplo), recebem o relatório do aluno e, com conta, acompanham uma turma.
- **Quem já tem um bandoneon** e toca no instrumento real, com o app ouvindo pelo microfone.
- **Falantes de espanhol e de inglês**, pelas versões `/es/` e `/en/`.

## Product Purpose

O BanDoly é um app gratuito e interativo para aprender bandoneon no navegador. Ele põe na tela o teclado de um bandoneon de verdade, com o som gravado do instrumento, e guia a pessoa do primeiro botão ao primeiro tango.

O nome é uma homenagem a Doly Carlos da Costa, bandoneonista de Caçapava do Sul (RS).

Sucesso, segundo o dono:

- muita gente começando a tocar bandoneon;
- professores adotando o app com os alunos;
- a memória do Doly e do bandoneon gaúcho preservada e divulgada.

## Positioning

Quatro argumentos que o BanDoly sustenta e que devem aparecer sempre:

1. **O teclado real na tela.** O mapa do Rheinische 142 (38 botões na direita, 33 na esquerda), com as duas notas de cada botão (abrindo e fechando o fole) e o som gravado de um bandoneon de 1930. Dá para aprender sem ter o instrumento.
2. **Gratuito e sem cadastro.** Abre no navegador, pode ser instalado e funciona sem internet. Não pede conta para nada; a conta é opcional, só para levar o progresso a outro aparelho e entrar em turmas.
3. **A ponte com professores.** O professor manda uma tarefa por link, e o aluno devolve o relatório, sem cadastro no caminho. Com conta, o professor cria uma turma e vê o resultado das tarefas.
4. **A raiz gaúcha e o Doly.** A homenagem a um bandoneonista real e vivo, e a ligação com o tango e a música do Rio Grande do Sul.

## Operating Context

- **Onde:** no navegador do celular e do computador, ou instalado na tela inicial (PWA), inclusive sem internet. O app recomenda fones de ouvido.
- **Como se toca:**
  - toque na tela;
  - teclado do computador (fileiras mapeadas aos botões; setas para o fole);
  - controlador MIDI;
  - o bandoneon real, ouvido pelo microfone.
- **Progresso:** fica salvo no próprio navegador. Em Ajustes dá para exportar e importar um backup. Com a conta opcional (só maiores de 18 anos), uma cópia fica na nuvem.
- **Professores:** criam a tarefa na área Professores e mandam o link ou a passam para uma turma. O aluno abre o exercício pronto e envia o relatório de volta.
- **Idiomas:**
  - português (principal);
  - espanhol neutro, com toque rio-platense;
  - inglês britânico.

## Capabilities and Constraints

**O que existe hoje:**

- **Início:** o bandoneon entra na sua tela. Quem chega entende, rolando a página, o que é o site, o que é um bandoneon, por que um botão tem duas notas e como a luz ensina; pode ouvir e tocar, vê gravações das telas de verdade, conhece o Doly e escolhe por onde começar (nunca tocou, já toca, ensina); quem volta vê os 5 minutos de hoje, a parada do caminho e as portas das áreas.
- **Aprender:**
  - Meu estudo: caminho, rotina diária, sequência de dias, recordes e conquistas;
  - Academia: 6 níveis em que o botão certo acende e a luz enfraquece a cada acerto (com luz, meia-luz, no escuro e no tempo), frase por frase, com um bandoneon desenhado que abre e fecha com as notas, e o nível 7 com as partituras do próprio aluno (MusicXML ou MIDI);
  - 11 lições em tela cheia, uma ideia por vez, com perguntas e o texto completo a um toque;
  - Teoria: 16 tópicos com laboratório e teste com "Por quê".
- **Tocar:**
  - um palco só, "Tocar no pampa": o céu muda com o fole e uma faixa mostra quanto dura cada nota, em cinco velocidades;
  - Livre: o que se toca vira estrela, dá para ouvir de novo e guardar como música;
  - gravar e se ouvir, em Livre e em Melodias: o bandoneon da pessoa pelo microfone, ou o que ela toca na tela, com "Antes e agora"; o som fica só no aparelho;
  - treinar só o trecho difícil e tocar no tempo;
  - Melodias e escalas guiadas, com partitura;
  - recital: três músicas com 80% ou mais, tocadas seguidas, com um cartão para compartilhar no fim;
  - Repertório (Melodias): músicas em domínio público prontas, das primeiras (Noite feliz, Prenda minha) aos tangos, um importador só (MusicXML ou MIDI) e "Deixar mais fácil" (mão, tom, trecho e velocidade);
  - acordes: formas nas duas mãos, sequência de quatro acordes e treino de cinco;
  - Bandoneon real: afinador e calibragem.
- **Mapas:** uma área própria, com três mapas numa sala só (notas, acordes, escalas), nas duas mãos, com um piano que mostra a mesma nota. Tudo toca; os acordes e as escalas repetem e vão de 0,5× a 2×, para a pessoa tocar junto. As páginas abertas de cada acorde e escala levam ao mapa certo.
- **Treinar:**
  - desafios: encontre a nota e leitura na pauta;
  - ouvido: Qual é a nota? e Ache pelo som;
  - RepeTCHÊ: o gaúcho toca, a pessoa repete, com uma nota nova por rodada, fases de 8 notas, treino ou três cuias, o modo sem fim
    "Até clarear" e a volta das fases depois de 1, 3 e 7 dias;
  - ritmo.
- **Professores:** mandar tarefa, relatórios recebidos e turmas (com conta).
- **Você:** conta opcional (e-mail ou Google) e Ajustes.
- **Páginas estáticas:**
  - a história do Doly (`doly-costa/`);
  - perguntas frequentes;
  - lições e teoria abertas para o Google.

**Restrições técnicas:**

- Site estático, sem build: HTML, CSS e JS clássico, publicado no GitHub Pages em bandoly.app. Detalhes em `ARCHITECTURE.md` e `docs/decisoes/`.
- Conta e turmas no Supabase (São Paulo), opcionais, com regras de acesso por linha.
- PWA com service worker; o app funciona offline.
- As páginas em espanhol e inglês são geradas a partir do português.
- Há testes automáticos no navegador (`tests/`).

**Regras de conteúdo:**

- **Nunca inventar** dedilhado, posição de notas ou melodias. Dedilhado só com fonte real (método, professor), e o app nunca afirma ter conferido o dedo.
- **Partituras:** transcrever só de partitura legível; se não der para ler com segurança, pedir uma melhor.
- **Músicas prontas:** só as de domínio público. Já foram recusadas, por estarem protegidas:
  - Nada (Dames);
  - Adiós Nonino (Piazzolla);
  - El sueño del pibe (Puey);
  - o Hino do Grêmio.

  O usuário pode importá-las por conta própria, para uso pessoal.
- **Fotos, áudio e vídeo do Doly:** só com autorização da família.
- **Professor:** o app não substitui um professor de bandoneon, e diz isso de forma honesta.

**Privacidade:**

- Sem cadastro obrigatório. A conta é opcional, só para maiores de 18 anos, com RLS em todas as tabelas, servidor em São Paulo e nunca a chave secreta no site.
- Sem conta, nenhum dado sai do aparelho além da contagem anônima de visitas (GoatCounter, sem cookie).
- Não publicar o e-mail pessoal do dono.

**Custo:** gratuito hoje, com o futuro em aberto. Os textos não prometem "grátis para sempre" nem "sem anúncios".

**Decisões em aberto:**

- o modelo de sustentação no futuro;
- ranking ou hall da fama (exigiria servidor e comparação entre pessoas);
- professores cadastrando alunos nas turmas.

**Já decidido:** contas só para maiores de 18 anos (2026-11-10); contato pelas sugestões em contato@bandoly.app.

## Non-Goals

O que o BanDoly não faz, de propósito:

- conta obrigatória ou cadastro para começar;
- rastrear pessoas ou vender dados (anúncios no futuro seguem em aberto, ver Custo);
- dedilhado, técnica ou melodia inventada para preencher a tela;
- músicas protegidas prontas no app (o usuário pode importar as dele);
- substituir o professor, ou prometer que ensina tudo sozinho;
- promessas de "grátis para sempre".

## Brand Commitments

- **Nome:** sempre **BanDoly**, junto, nunca "Ban Doly". Domínio: bandoly.app.
- **Homenagem:** Doly Carlos da Costa, de Caçapava do Sul (RS), que aos 97 anos ainda toca.
  - Tocou nas orquestras de tango das rádios Farroupilha e Gaúcha, em Porto Alegre.
  - Fundou o grupo Os Posteiros (1977).
  - Recebeu a Medalha Simões Lopes Neto (2001) e o Prêmio Vitor Mateus Teixeira (2011).
- **Mascote:** o gauchinho do RepeTCHÊ diz "Muy bueno!", com a voz gravada pelo dono. As outras falas são da voz clonada
  dele, feita com a autorização dele, nos três idiomas.
  - O nome RepeTCHÊ é igual nos três idiomas.
- **Voz:**
  - português do Brasil, direto e caloroso, com toques gaúchos ("Buenas", "Muy bueno");
  - honesto sobre o que o app faz e não faz.
- **Convenções da interface que o dono fixou:**
  - a direção do fole tem cor própria: azul para abrindo, laranja para fechando;
  - vermelho só para erro.

## Evidence on Hand

**Disponível:**

- **Doly:**
  - foto e capa do disco "Recital de Tangos" (`imagens/doly/`);
  - certificado da Medalha Simões Lopes Neto;
  - dez vídeos no YouTube com Doly, listados em `doly-costa/`;
  - linha do tempo da carreira.
- **Som:** SoundFont *Bandoneon V2.5*, de Jörg Bleymehl, gravado num bandoneon ELA de 1930, de uso livre (`sons/`).
- **Mapa dos botões:** transcrito dos diagramas de Omar Caccia e Matías Gobbo.
- **Mascote:** quadros recortados e fotos do gauchinho (`imagens/repetche/`; os vídeos antigos só servem aos Reels).
- **Conteúdo do app:**
  - 11 lições;
  - as páginas de teoria;
  - as perguntas frequentes;
  - melodias em domínio público já transcritas, como La Cumparsita, a introdução de El Choclo, Tico-tico no fubá e a Ode à Alegria.

**Não existe e não deve ser inventado:**

- depoimentos de alunos ou de professores;
- números de usuários;
- cobertura de imprensa;
- parcerias;
- prêmios do app.

## Product Principles

1. **Tocar antes de explicar.** A primeira coisa que a pessoa faz é apertar um botão e ouvir o bandoneon. A teoria vem quando ela já quer saber por quê.
2. **Nenhuma barreira para começar.** Grátis, sem cadastro, no navegador e no celular, até offline. Cada passo a mais antes do primeiro som custa um aluno.
3. **Verdade do instrumento.** Mapa, som, partituras e dedilhado vêm de fontes reais. Na dúvida, o app não afirma.
4. **O app apoia, o professor ensina.** O BanDoly abre caminho até um professor e trabalha junto com ele, sem fingir que o substitui.
5. **Memória viva.** O Doly e a raiz gaúcha são o motivo do projeto, não um enfeite.
