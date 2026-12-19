# AGENTS.md

Ateu Informa Fighter II é um jogo de luta 2D de navegador construído com Vite, TypeScript, SolidJS, Tailwind CSS v4 e Canvas 2D, servido em produção por um servidor HTTP Node sem dependências externas.

Para agentes e humanos: [`.ai/README.md`](.ai/README.md) indexa as convenções do repositório. Carregue o documento pertinente antes de alterar código.

O cânone do jogo e as decisões consolidadas de design e arquitetura moram em [`docs/`](docs/README.md). O trabalho em andamento, estudos e backlog moram em [`specs/`](specs/README.md). Este arquivo não repete o conteúdo de lá.

## Regras duras

1. **A implementação atual é a fonte de verdade.** Documento em `docs/` que divergir do código está errado: corrija o documento no mesmo commit. `docs/` descreve apenas o que existe hoje, sem suposições nem possibilidades em aberto.
2. **Fronteiras arquiteturais são travadas por teste.** Todas rodam em `pnpm verify` por [`apps/game/src/architecture.test.ts`](apps/game/src/architecture.test.ts) e estão documentadas em [`.ai/conventions/code.md`](.ai/conventions/code.md).
3. **DRY e responsabilidade única, com tipagem estrita.** Cada regra tem uma única implementação; cada arquivo tem uma única razão para mudar. Sem camadas de cerimônia. `any`, `@ts-ignore` e `enum` são proibidos e bloqueados pelo ESLint.
4. **Zero comentários no código.** Código deve ser autoexplicável, sem números mágicos nem abstrações obscuras. Comentários são aceitos apenas como exceção rara para sinalizar uma armadilha inline não óbvia que o código não consegue expressar sozinho. Decisões de design e arquitetura pertencem a `docs/`. Citar `specs/` fora de `specs/` é proibido.
5. **Código, arquivos e pastas em inglês.** Texto exibido ao jogador e documentação em prosa ficam em português.
6. **Spec fecha.** Uma spec em `specs/` é unidade temporária de trabalho: concluída, ela é removida do repositório e vira uma linha em [`specs/index.md`](specs/index.md) com o que foi feito e o porquê.
7. **Conventional Commits em português sem acento**, descrevendo o efeito da mudança ([`.ai/conventions/git.md`](.ai/conventions/git.md)).

## Estrutura

```text
/                     raiz do workspace pnpm: lockfile, packageManager e suíte de verificação
apps/game/            o jogo: Vite + TypeScript + SolidJS + Tailwind v4 + Canvas 2D
apps/game/src/        game/ (60 Hz puro) | render/ (Canvas) | platform/ | ui/ | app/
apps/game/public/     assets estáticos em Git LFS (audio/, sprites/, stages/, logo.png)
apps/game/tests/      testes do servidor e testes E2E com Playwright
apps/lab/             bancada isolada de sprites, estados e transições (só lê apps/game)
server/               servidor HTTP Node puro (zero deps) que serve apps/game/dist/ no Cloud Run
docs/                 cânone consolidado de design, mecânicas e arquitetura
specs/                trabalho vivo: backlog, estudos ativos e índice de specs aposentadas
.ai/                  convenções técnicas e playbooks para agentes
```

## Antes de concluir uma tarefa

Rode `pnpm verify` na raiz: ortografia (`cspell`), formatação (`oxfmt`), código morto (`knip`), ESLint, checagem de tipos (`tsc --noEmit`) e testes unitários/arquitetura (`vitest`). Para mudanças de build, servidor ou fluxo de jogo, rode também `pnpm build`, `pnpm test:server` e `pnpm test:e2e`.
