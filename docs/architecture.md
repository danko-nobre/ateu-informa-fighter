# Arquitetura

## Stack

- **Build e bundlers:** Vite + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Interface DOM:** SolidJS (reagindo apenas a mudanças discretas via signals, sem Virtual DOM)
- **Motor e renderização:** TypeScript puro + Canvas 2D (espaço lógico `960×540`)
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

- **`apps/game/src/game/`** contém toda a regra do jogo sem dependências de DOM, SolidJS ou Web Audio. Efeitos colaterais (áudio, mensagens no chat, transições de resultado) são emitidos em uma fila de eventos (`GameEvent[]`) drenada pelo loop em `src/app/loop.ts`. Ações temporizadas (rajadas, tanques, telegraphs, falas) usam um agendador por ticks da própria simulação, garantindo determinismo mesmo sob pausa ou troca de aba.
- **`apps/game/src/render/`** recebe `Readonly<GameState>` e `RenderAssets` para desenhar cenário, entidades, lutadores, efeitos, cut-ins, balões de fala e HUD no Canvas 2D.
- **`apps/game/src/platform/`** centraliza todo acesso a APIs do navegador: carregamento de imagens, Web Audio, `<audio>` de música, teclado, Gamepad API, gestos touch e `localStorage`.
- **`apps/game/src/ui/`** renderiza o shell responsivo estilo YouTube Live (menu principal, mapa panorâmico unificado Arcade/Luta Rápida com dossiê lateral, overlay de pausa/resultado, chat ao vivo dividido entre espectadores aliados e trolls/inimigos com buffer anti-repetição, barra inferior do canal, controles touch mobile e profiler de FPS).
- **`apps/game/src/app/`** conecta todas as camadas, mantém o acumulador fixo de 60 Hz (`STEP_MS = 1000 / 60`, limite `MAX_STEPS_PER_FRAME = 5`), o profiler de performance (`src/app/profiler.ts`) e sincroniza apenas o estado observado pela UI.
- **`apps/lab/`** consome `@ateu-informa-fighter/game` em modo somente-leitura e aponta `publicDir` para `../game/public` para inspecionar personagens, frames da spritesheet e transições de estados de forma controlada.

## Pipeline de Assets (Fonte Original + Otimização na Build)

- **`apps/game/public/` (Git LFS) é a fonte original intocada:** spritesheets (`1024×1024`, `2048×2048` ou superior), atlases de FX, portraits, cenários e áudios ficam no repositório em resolução máxima e formato original, **sem edição destrutiva ou redução prévia em `public/`**.
- **Renderização agnóstica à resolução (`getSpriteCellSize`):** nenhum módulo de `src/render/` ou `apps/lab/` assume células fixas de `256px`; cada recorte calcula `img.naturalWidth / cols` e `img.naturalHeight / rows` em tempo real, permitindo atualizar qualquer lutador para 2K/4K simplesmente trocando o arquivo em `public/`.
- **Carregamento sob demanda de lutadores (`assets.ensureSprite`):** `createAssetStore()` carrega inicialmente apenas o lutador padrão (`pedro`) e dispara o download dos demais lutadores sob demanda conforme entram em cena, reduzindo drasticamente o consumo de RAM/VRAM em dispositivos móveis mesmo com spritesheets 2K.
- **Otimização não-destrutiva e cenários agnósticos de formato (`apps/game/vite-optimize-assets.ts`):**
  - Cenários em `apps/game/public/stages/<arena>/background.{png,jpg,jpeg,webp}` aceitam **qualquer formato de imagem** sem alterar código. Toda a aplicação consome a URL canônica `/stages/<arena>/background.webp` via `STAGE_URLS` em `apps/game/src/platform/assets.ts` (`stageBackgroundUrl()`).
  - Em **`pnpm dev`**, o middleware do plugin intercepta `/stages/<arena>/background.webp` e serve diretamente o arquivo original encontrado em `public/stages/<arena>/` (`.png`, `.jpg`, `.jpeg` ou `.webp`) com o `Content-Type` correto; os demais sprites passam por `optimizedSpriteUrl()` servindo o `.png` cru.
  - Em **`pnpm build`** (usado tanto em `apps/game` quanto em `apps/lab`), o plugin (`copyPublicDir: false`) converte via `sharp` os PNGs de `sprites/fighters/`, `sprites/fx/`, `sprites/portraits.png` e camadas animadas de `stages/` para **WebP RGBA em resolução nativa** (`quality: 90, alphaQuality: 96`) e converte qualquer `stages/<arena>/background.{png,jpg,jpeg,webp}` para `dist/stages/<arena>/background.webp` (`quality: 86`), mantendo `apps/game/public/` 100% intacto.

## Performance de Canvas 2D e Profiler de FPS

- **Resolução e DPR adaptativos (`src/app/loop.ts`):** o redimensionamento do canvas usa `ResizeObserver` (sem `getBoundingClientRect()` dentro do `requestAnimationFrame`). No mobile, o padrão é `1x` (`960×540`); no desktop, `min(devicePixelRatio, 2)`.
- **Smoothing e efeitos leves:** `ctx.imageSmoothingQuality` é configurado uma única vez por frame em `loop.ts` (`"low"` no mobile, `"medium"` no desktop), sem overrides nos módulos de `src/render/`. Flash de impacto/bloqueio usa `globalCompositeOperation = "lighter"` em vez de `ctx.filter`, e raios usam traço duplo em vez de `ctx.shadowBlur`.
- **Skip de canvas encoberto:** quando overlays opacos cobrem 100% da tela (`tower` ou `brawler` em `travel`), o loop pula a renderização do Canvas 2D.
- **Profiler ao vivo (`src/app/profiler.ts` + `PerfProfilerOverlay.tsx`):** acessível pelo botão `FPS` na barra inferior, tecla `F3` ou `?perf=1` na URL. Tem custo zero quando fechado; quando aberto, publica a cada `250ms` FPS, mínimo, gráfico sparkline, breakdown em ms (`sim`, `stage`, `fighters`, `entities`, `hud`, `render`), resolução real, contagens e toggles ao vivo de `DPR (1X/AUTO)` e `FX PALCO (ON/OFF)`.

## Fronteiras travadas por teste

As regras de isolamento entre `src/game/`, `src/render/`, `src/platform/`, `src/ui/`, `src/app/` e `apps/lab/` são verificadas automaticamente em `apps/game/src/architecture.test.ts` durante `pnpm verify`.
