# Convenções de Código

## Princípios

- **DRY (Zero Code Dupe):** cada regra de negócio, tabela de dados, constante física ou cálculo existe em um único lugar.
- **SRP (Responsabilidade Única por Arquivo):** cada módulo tem uma única razão para mudar. Divida por responsabilidade real, nunca por camadas vazias de cerimônia.
- **Sem números mágicos:** velocidades, danos, durações, cooldowns, dimensões de arena e limites de hitbox ficam nomeados em `src/game/constants.ts` ou no módulo dono do domínio.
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

## Qualidade automatizada

`pnpm verify` executa em sequência:

- `cspell` (ortografia em inglês, português e identificadores)
- `oxfmt --check` (formatação)
- `knip` (arquivos, exports e dependências não utilizadas)
- `eslint . --max-warnings 0` (regras TypeScript e SolidJS)
- `tsc --noEmit` (checagem de tipos)
- `vitest run` (testes unitários de regras de jogo e fronteiras arquiteturais)
