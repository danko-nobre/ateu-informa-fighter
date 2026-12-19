# Arquitetura

## Stack

- **Build e bundlers:** Vite + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Interface DOM:** SolidJS (reagindo apenas a mudanças discretas via signals, sem Virtual DOM)
- **Motor e renderização:** TypeScript puro + Canvas 2D (espaço lógico `960×540` escalado dinamicamente para a resolução física HiDPI até `2×` com `imageSmoothingQuality = "high"`)
- **Workspace pnpm:** `apps/game/` contém o jogo principal e `apps/lab/` contém a bancada isolada de inspeção de sprites, estados e sequências de transição (lendo diretamente os módulos de renderização, estado e assets de `apps/game/` sem duplicação).
- **Publicação:** o workflow `.github/workflows/ci-deploy.yml` publica `apps/game/dist/` na raiz (`/ateu-informa-fighter/`) e `apps/lab/dist/` em `/ateu-informa-fighter/lab/` automaticamente no **GitHub Pages** a cada push na `main`. Os caminhos de assets estáticos passam por `apps/game/src/platform/asset-url.ts` usando `import.meta.env.BASE_URL`.
- **Servidor local / produção Node:** `server/index.mjs` em Node.js puro (zero dependências de runtime), servindo `apps/game/dist/` com `ETag`/304, `Cache-Control: immutable` para assets versionados/hasheados e `Range` requests (`206`/`416`) para streaming de áudio.

## Camadas e fluxo de dados

```text
Input (Teclado / Gamepad / Touch) ──► apps/game/src/app/loop.ts (60 Hz fixos)
                                           │
                                           ▼
                               apps/game/src/game/step.ts (simulação pura)
                                           │
                       ┌───────────────────┼───────────────────┐
                       ▼                   ▼                   ▼
              src/render/         src/platform/audio/     src/app/store.ts
            (Canvas 2D puro)     (SFX, Vozes, Música)    (Signals SolidJS)
                                                               │
                                                               ▼
                                                           src/ui/
                                                   (Shell YouTube Live + Touch)
```

- **`apps/game/src/game/`** contém toda a regra do jogo sem dependências de DOM, SolidJS ou Web Audio. Efeitos colaterais (áudio, mensagens no chat, transições de resultado) são emitidos em uma fila de eventos (`GameEvent[]`) drenada pelo loop em `src/app/loop.ts`. Ações temporizadas (rajadas de mísseis, tanques, ondas de choque, fala de introdução) usam um agendador por ticks da própria simulação, garantindo determinismo mesmo sob pausa ou troca de aba.
- **`apps/game/src/render/`** recebe `Readonly<GameState>` e `RenderAssets` para desenhar cenário, entidades, lutadores, efeitos, cut-ins e HUD no Canvas 2D.
- **`apps/game/src/platform/`** centraliza todo acesso a APIs do navegador: carregamento de imagens, Web Audio, `<audio>` de música, teclado, Gamepad API, gestos touch e `localStorage`.
- **`apps/game/src/ui/`** renderiza o shell estilo YouTube Live (menu principal, Torre Arcade, overlay de resultado, chat ao vivo, barra inferior do canal e controles touch mobile).
- **`apps/game/src/app/`** conecta todas as camadas, mantém o acumulador fixo de 60 Hz (`STEP_MS = 1000 / 60`, limite `MAX_STEPS_PER_FRAME = 5`) e sincroniza apenas o estado observado pela UI.
- **`apps/lab/`** consome `@ateu-informa-fighter/game` em modo somente-leitura e aponta `publicDir` para `../game/public` para inspecionar personagens, frames da spritesheet e transições de estados de forma controlada.

## Fronteiras travadas por teste

As regras de isolamento entre `src/game/`, `src/render/`, `src/platform/`, `src/ui/`, `src/app/` e `apps/lab/` são verificadas automaticamente em `apps/game/src/architecture.test.ts` durante `pnpm verify`.
