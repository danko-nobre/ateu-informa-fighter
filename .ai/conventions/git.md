# Convenções de Git

## Commits

Use **Conventional Commits em português sem acento**, descrevendo o efeito da mudança:

- `feat: ...` — nova funcionalidade ou mecânica visível
- `fix: ...` — correção de bug
- `refactor: ...` — reorganização sem mudança de comportamento
- `perf: ...` — melhoria de desempenho
- `docs: ...` — documentação (`docs/`, `README.md`, `.ai/`, `AGENTS.md`)
- `test: ...` — testes unitários, de servidor ou E2E
- `chore: ...` — build, dependências, CI e tooling

## Versionamento

A cada mudança publicada na `main`, incremente a versão semântica de forma sincronizada nos 4 arquivos:

- `apps/game/src/game/constants.ts` (`APP_VERSION`)
- `package.json`
- `apps/game/package.json`
- `apps/lab/package.json`

## Branches, Deploy e Git LFS

- O workflow `.github/workflows/ci-deploy.yml` valida e publica automaticamente o jogo e o lab no GitHub Pages a cada push na `main`.
- Assets binários (`*.png`, `*.jpg`, `*.jpeg`, `*.webp`, `*.mp3`, `*.wav`, `*.ogg`) são rastreados via Git LFS (`.gitattributes`).
