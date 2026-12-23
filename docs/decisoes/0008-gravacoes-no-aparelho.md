# 0008. Gravações de áudio só no aparelho

- **Situação:** Aceita
- **Data:** 2026-12-23

## Contexto
Quem estuda aprende muito ao se ouvir. O app passou a gravar o bandoneon pelo microfone, ou o que se toca na tela.
Áudio é grande demais para o `localStorage`, que guarda texto e tem poucos megabytes, e é a voz da casa de alguém.

## Decisão
As gravações moram num banco à parte no navegador (IndexedDB `bandoly-gravacoes`). Não entram no backup nem na
conta. Só saem do aparelho quando a pessoa toca em enviar. Cada uma tem no máximo 5 minutos.

## Alternativas
- **Guardar no Supabase:** permitiria ouvir em outro aparelho, mas levaria áudio de pessoas para um servidor, com custo e obrigações de privacidade.
- **Guardar no `localStorage`:** não cabe e tomaria o lugar do progresso.

## Consequências
- Trocar de aparelho ou limpar os dados do navegador perde as gravações. A janela diz que o som fica só ali.
- "Apagar tudo", em Ajustes, precisa apagar também este banco (`gvApagaTudo`).
- O navegador dos testes não abre o IndexedDB: os testes usam uma lista na memória, e o banco de verdade se confere num navegador comum.
