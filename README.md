# Ateu Informa Fighter II

Jogo de luta 2D pixel art 16-bit estilo *Street Fighter II* / *Marvel vs. Capcom* com **Pedro Ivo** enfrentando webcomunistas, sub-chefes e chefões na Torre Arcade.

**Jogue ao vivo:** https://ateu-informa-fighter.cloud.run

## Personagens & Torre Arcade
1. **Tijolo da Revolução** — Praça Vermelha + invocação do Caça F-50 e Super da Cacatua Gigante (*"VESTE A CAMISADE!!!!"*)
2. **Caça F-50** — Mísseis F-50 + Super *Bombardeio BASED* floodando o chat ao vivo
3. **Krupskaiaboladona** — Megafone + *Nota de Repúdio*
4. **Stalin_Kawaii_2007** — Teclado RGB + *Ratio + L*
5. **Capitão Burnout** — Evento especial de derrota por **W.O.** quando o Grande Líder invade gritando *"SECTÁRIO!!"*
6. **Grande Líder** *(Sub-Chefe)* — Acusações aleatórias, provocação sem camisa + 2 Supers (*Jogar o Gado* e *Rachar Tudo*)
7. **Stalin-Vargas** *(Chefe Final)* — *Banimento para Sibéria* (congela), *Golpe Devastador*, *Coletivização Total*, *Entrar para a História* (buff de fúria) e Super *Plano Quinquenal* (tanques + artilharia)

## Controles (Detecção Automática)
- **PC (Teclado)**: `WASD` / Setas (segurar **pra trás** defende), `J` Soco (`↓+J` baixo), `K` Chute (`↓+K` rasteira, `↑+K` voadora), `L` Xingar, `Espaço` Super BAN, `T` Provocar, `ESC` Menu.
- **Celular (Touch)**: Stick virtual na esquerda + botões `SOCO`, `CHUTE`, `SP`, `BAN` na direita (tela cheia automática na horizontal).
- **Controle (Xbox / PlayStation / Arcade Stick)**: D-Pad ou Analógico Esquerdo, `X/A` Soco, `B` Chute, `Y` Xingar, `R1/R2` Super BAN, `L1/L2` Provocar, `Start` Menu.

## Rodar localmente
```bash
npm start
# Acesse http://localhost:8080
```

### Testes
```bash
npm install                         # só na primeira vez
npx playwright install chromium     # só na primeira vez: baixa o navegador dos testes
npm test                            # roda tudo
npm run test:server                 # só o servidor (rápido, sem navegador)
npm run test:e2e                    # só os testes no navegador
```
- `tests/server.test.js`: rotas, tipos de arquivo, cache, ETag/304 e bloqueio de caminhos fora de `public/` (usa o test runner do próprio Node).
- `tests/e2e/`: abrem o jogo de verdade no Chromium com [Playwright](https://playwright.dev):
  - `smoke.spec.js`: carrega sem erros, menu → torre → luta → ESC, controles touch no celular
  - `game-loop.spec.js`: 60 updates/s em telas de 30 a 240 Hz, e o jogo não trava com um sprite faltando
  - `combat.spec.js`: dano, defesa, golpe baixo, chip damage e K.O.
  - `audio.spec.js`: todas as falas decodificam

Os testes no navegador precisam dos assets reais (`git lfs pull`). Todo teste falha se a página der erro ou algum arquivo não carregar. O CI roda tudo em cada PR e, se algo falhar, anexa o relatório do Playwright.

### Código do jogo
O JavaScript fica em `public/js/`, dividido por área, e é carregado em ordem por `<script>` comuns no fim de `index.html`:
```
public/js/
├── assets.js        sprite sheets e imagens dos cenários
├── audio/           sfx.js (efeitos sintetizados), voice.js (falas), music.js (música de fundo)
├── roster.js        oponentes da Torre Arcade
├── chat.js          chat ao vivo
├── state.js         estado global da partida
├── match.js         fluxo da torre e das partidas
├── combat.js        golpes, defesa e supers
├── ai-physics.js    IA dos oponentes e física
├── render/          stage.js, sprites.js, hud.js
├── ui.js            menus e teclado
├── input/           touch.js (celular), gamepad.js (controles)
└── main.js          loop do jogo e inicialização (sempre por último)
```
Os arquivos compartilham variáveis globais (`phase`, `p1`, `tick`…), então **a ordem dos `<script>` importa**: um arquivo só pode usar, no carregamento, o que foi definido nos anteriores.

### Estilos
O CSS fica em `public/css/`:
- `tailwind.css`: gerado por `npm run build:css` (não editar à mão)
- `base.css`: cores do tema, comportamento da página e canvas pixel art
- `components.css`: botões touch e animações da interface
- `mobile-landscape.css`: celular na horizontal (luta em tela cheia e menu compacto)

### Estrutura de assets
Tudo que o navegador carrega fica em `public/`:
```
public/
├── audio/
│   ├── announcer/        round_um, ko_pedro, ko_derrota, intro_<oponente> (tijolo, f50,
│   │                     capitao_burnout, grande_lider)
│   ├── pedro/            taunt, banido, super
│   │   └── rants/        xingamentos (calma, vtnc, seu_cretino, anime, dce, livro, merda)
│   ├── grande_lider/     taunt_camisa, wo_sectario
│   └── music/            pixelated_pursuit (música de fundo)
├── sprites/
│   ├── fighters/         <personagem>.png (sprite sheets 256 px por célula)
│   └── fx/               atlas.png
└── stages/
    └── <cenário>/        background.jpg
```

### CSS (Tailwind)
O CSS é gerado a partir das classes usadas em `public/index.html` e `public/js/**/*.js`. Depois de mudar classes, rode:
```bash
npm install        # só na primeira vez
npm run build:css  # gera public/css/tailwind.css (commitar o resultado)
```
O CI falha se `public/css/tailwind.css` estiver desatualizado.

### Cache de assets
Sprites, áudios e cenários pedidos com `?v=N` ficam em cache por 1 ano no navegador. **Ao trocar um arquivo, aumente o `?v=` dele onde for referenciado** (`public/js/assets.js`, `public/js/audio/voice.js`, `public/js/audio/music.js` ou `public/index.html`), senão os jogadores continuam vendo a versão antiga.

## Deploy automático na `main` (GitHub Actions → Cloud Run)
O workflow [`.github/workflows/ci-deploy.yml`](.github/workflows/ci-deploy.yml) valida sintaxe e assets em todo Pull Request e faz deploy automático no Google Cloud Run em todo push/merge na `main` assim que os secrets do GCP estiverem configurados em **Settings → Secrets and variables → Actions**:
- `GCP_WORKLOAD_IDENTITY_PROVIDER` (ou `GCP_SA_KEY`)
- `GCP_SERVICE_ACCOUNT` (quando usar Workload Identity Federation)
