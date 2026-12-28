# Convenções de Código

## Princípios

- **DRY (Zero Code Dupe):** cada regra de negócio, tabela de dados, constante física ou cálculo existe em um único lugar.
- **SRP (Responsabilidade Única por Arquivo):** cada módulo tem uma única razão para mudar. Divida por responsabilidade real, nunca por camadas vazias de cerimônia.
- **Sem números mágicos:** velocidades, danos, durações, cooldowns, dimensões de arena e limites de hitbox ficam nomeados em `src/game/constants.ts`, `src/game/frame-data.ts` ou no módulo dono do domínio.
- **Tipagem estrita:** `strict: true` e `noUncheckedIndexedAccess: true`. `any`, `@ts-ignore` e `enum` são proibidos (prefira union types literais e objetos `as const`).
- **Idioma:** nomes de pastas, arquivos, tipos, funções e variáveis sempre em inglês. Textos visíveis ao jogador e documentação em prosa em português.

## Política de comentários

O padrão do repositório é **nenhum comentário no código**.

- Se um trecho precisa de explicação, extraia uma função ou constante com nome claro.
- Decisões consolidadas de design, arquitetura e regras de negócio pertencem a `docs/`.
- A única exceção aceita é um comentário inline curto quando existe uma armadilha técnica real que o código não consegue comunicar sozinho (por exemplo, um comportamento específico de API de navegador). Mesmo assim, trate como último recurso.
- Nunca cite `specs/` dentro de `src/`, `server/`, `docs/` ou `tests/`.

## Fronteiras arquiteturais (travadas em `src/architecture.test.ts`)

1. **`src/game/` é puro:** não importa `solid-js`, `src/ui/`, `src/render/`, `src/platform/` nem `src/app/`. Não referencia `window`, `document`, `AudioContext`, `setTimeout` nem `Math.random` diretamente (usa RNG injetado e agendador por ticks da simulação).
2. **`src/render/` só desenha:** não importa `solid-js`, `src/ui/` nem `src/app/`. Recebe estado em modo leitura e assets já carregados.
3. **`src/ui/` é declarativo:** não importa `src/render/` nem muta `GameState` diretamente. Lê signals de `src/app/store.ts` e dispara intenções via `src/app/controller.ts`.
4. **Áudio tem porta única:** nada fora de `src/platform/audio/` instancia `AudioContext`, `OfflineAudioContext` ou `Audio`.
5. **Input e persistência isolados:** nada fora de `src/platform/storage.ts` acessa `localStorage`.

## Regras de Performance (Canvas 2D e Mobile)

- **Nunca manipule nem comprima destrutivamente arquivos em `apps/game/public/`:** `public/` (Git LFS) é a fonte original em resolução máxima. Toda otimização de entrega (conversão para WebP RGBA e padronização de `stages/*/background.{png,jpg,jpeg,webp}` para `background.webp`) acontece exclusivamente em tempo de build dentro de `dist/` via `apps/game/vite-optimize-assets.ts` (`sharp`), usando `optimizedSpriteUrl()` e `STAGE_URLS` no código.
- **Escala tipográfica mínima da UI:** a base do projeto (`html, body`, botões, abas, textos corridos, chat, formulários e dossiês) é no mínimo **`16px` (`text-base` / `1rem`)**. Use `<small>` (`14px` / `text-sm`) apenas quando realmente necessário para metadados compactos (teclas/atalhos, chips de capítulo, contadores, legendas auxiliares e telemetria do profiler). Nenhum elemento DOM de UI pode usar tamanho menor que `14px`.
- **Renderização agnóstica à resolução e lazy-load de sprites:** nunca assuma `256px` fixos por célula — use sempre `getSpriteCellSize(img, cols, rows)` e `assets.ensureSprite(key)` para carregar lutadores sob demanda.
- **Nunca use `ctx.filter` nem `ctx.shadowBlur` no Canvas 2D:** para flashes de dano/bloqueio use `globalCompositeOperation = "lighter"`; para brilho em raios/linhas use traço duplo sem blur.
- **Não sobrescreva `ctx.imageSmoothingQuality` dentro de `src/render/`:** a qualidade é definida uma única vez por frame em `src/app/loop.ts` (`"low"` no mobile, `"medium"` no desktop).
- **Nunca chame `getBoundingClientRect()` dentro de `requestAnimationFrame`:** use `ResizeObserver` para medir o canvas apenas quando o layout mudar.
- **UI responsiva mobile:** menus, mapa e barra inferior devem funcionar tanto em landscape quanto em portrait estreito (`360px`), ocultando legendas de teclado em telas `< sm` ou modo mobile.
- **Acessibilidade de menus:** toda tela e aba navegável precisa responder a teclado (`Q`/`E`, `Tab`, setas, `Enter`, `Esc`), controle (`L1`/`R1`, D-Pad/Stick, `A`/`B`) e touch, exibindo atalhos junto dos próprios botões (sem textos soltos espalhados).

## Qualidade automatizada

`pnpm verify` executa em sequência:

- `cspell` (ortografia em inglês, português e identificadores — adicione termos novos do jogo em `cspell.json`)
- `oxfmt --check` (formatação)
- `knip` (arquivos, exports e dependências não utilizadas)
- `eslint . --max-warnings 0` (regras TypeScript e SolidJS)
- `tsc --noEmit` (checagem de tipos em `apps/game` e `apps/lab`)
- `vitest run` (testes unitários de regras de jogo e fronteiras arquiteturais)
