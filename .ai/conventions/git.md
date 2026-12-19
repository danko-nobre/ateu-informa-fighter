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

## Branches e PRs

- A branch `main` exige Pull Request, aprovação e o check `CI (Syntax, Assets & Tests)` verde.
- Assets binários (`*.png`, `*.jpg`, `*.jpeg`, `*.webp`, `*.mp3`, `*.wav`, `*.ogg`) são rastreados via Git LFS (`.gitattributes`).
