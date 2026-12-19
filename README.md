# Ateu Informa Fighter II

Jogo de luta 2D meme estilo Street Fighter II / Marvel vs. Capcom, construído com **Vite**, **TypeScript**, **SolidJS**, **Tailwind CSS v4** e **Canvas 2D**.

**Jogar online (GitHub Pages):** https://danko-nobre.github.io/ateu-informa-fighter/
**Bancada de sprites (Lab):** https://danko-nobre.github.io/ateu-informa-fighter/lab/

## Requisitos

- **Node.js 26+**
- **pnpm 12+**
- **Git LFS** (para spritesheets, cenários e áudios em `public/`)

## Como rodar

```bash
git lfs pull
pnpm install
pnpm dev:game      # Jogo em http://localhost:8080
pnpm dev:lab       # Bancada de sprites e transições em http://localhost:8081
```

Para build e servidor de produção local (`apps/game/dist/`):

```bash
pnpm build
pnpm start
```

## Qualidade e testes

```bash
pnpm verify        # cspell, oxfmt, knip, eslint, tsc e vitest (regras + fronteiras arquiteturais)
pnpm test:server   # testa server/index.mjs sobre dist/ (roteamento, ETag/304, cache e Range)
pnpm test:e2e      # testes E2E no Chromium com Playwright
```

Na primeira vez rodando E2E localmente:

```bash
pnpm exec playwright install chromium
```

## Documentação e governança

- [`AGENTS.md`](AGENTS.md) — entrada rápida e regras duras do repositório.
- [`.ai/README.md`](.ai/README.md) — convenções de código e Git.
- [`docs/README.md`](docs/README.md) — cânone consolidado de arquitetura, combate, roster e áudio.
- [`specs/README.md`](specs/README.md) — backlog e índice de specs aposentadas.
