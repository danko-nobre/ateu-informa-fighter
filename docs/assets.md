# Guia de Assets e Criação de Conteúdo

Especificação exata dos arquivos estáticos em `apps/game/public/` (versionados via Git LFS) e do fluxo para adicionar personagens, cenários, efeitos e áudios.

**Regra geral de armazenamento:** `apps/game/public/` guarda sempre os arquivos originais em alta resolução, sem redução destrutiva. A conversão para WebP (`dist/`) acontece automaticamente no `pnpm build` via `apps/game/vite-optimize-assets.ts`. Todos os nomes de arquivo usam `snake_case` minúsculo sem acentos nem traços (`[a-z0-9_]`).

## Estilo Gráfico

- **Traço e cor:** cartoon 2D de fliperama estilo arcade clássico, contornos pretos firmes e uniformes, cel-shading limpo com sombras definidas e cores saturadas.
- **Proporção dos personagens:** caricatura semi-realista (proporções adultas, sem cabeça desproporcional), corpo inteiro visível em cada célula, sempre voltado para a direita (`→`).
- **Transparência:** spritesheets, camadas animadas e efeitos usam PNG RGBA de 4 canais com fundo 100% transparente (sem borda branca, sem chroma-spill e sem fragmentos vazando para células vizinhas).

## Spritesheets de Lutadores (`apps/game/public/sprites/fighters/<id>.png`)

- **Resolução de origem:** quadrado `2048×2048` PNG RGBA (`512×512` por célula; o motor também aceita `1024×1024` porque o recorte usa `getSpriteCellSize(img, 4, 4)`).
- **Grade:** `4×4` (16 poses fixas). Referência visual em [`spritesheet-template-4x4.png`](spritesheet-template-4x4.png).
- **Renderização em arena:** desenhado em `256×256` (`getFighterDrawSize()`), com os pés ancorados em `GROUND_Y = 480`.
- **Alinhamento (validado em `apps/game/tests/e2e/sprites.spec.ts`):**
  - Poses de chão (`#0`–`#3`, `#6`–`#15`): pés alinhados na baseline entre `84%` e `99.5%` da altura da célula (variação máxima `<= 8%`).
  - Poses aéreas (`#4` `jump`, `#5` `jump_kick`): silhueta elevada (`maxY <= 95%` da altura da célula).
- **Regra de separação:** nenhum projétil, fumaça, texto, moeda ou aura fica desenhado no spritesheet do personagem. Todo efeito extra pertence aos atlases em `sprites/fx/`.

| Índice | Linha, Coluna | Estado (`FighterStateName`)    |
| ------ | ------------- | ------------------------------ |
| `#0`   | `0, 0`        | `idle`                         |
| `#1`   | `0, 1`        | `walk` (passo frente)          |
| `#2`   | `0, 2`        | `walk` (passagem)              |
| `#3`   | `0, 3`        | `walk` (passo alternado)       |
| `#4`   | `1, 0`        | `jump`                         |
| `#5`   | `1, 1`        | `jump_kick`                    |
| `#6`   | `1, 2`        | `block`                        |
| `#7`   | `1, 3`        | `crouch` / `crouch_block`      |
| `#8`   | `2, 0`        | `punch`                        |
| `#9`   | `2, 1`        | `kick`                         |
| `#10`  | `2, 2`        | `crouch_punch` / `crouch_kick` |
| `#11`  | `2, 3`        | `special`                      |
| `#12`  | `3, 0`        | `super`                        |
| `#13`  | `3, 1`        | `hurt`                         |
| `#14`  | `3, 2`        | `ko`                           |
| `#15`  | `3, 3`        | `win` / `taunt`                |

### Folha complementar `4×4` (`<id>_extra.png`, opcional por lutador)

Lutadores registrados em `EXTRA_SPRITE_META` (`apps/game/src/platform/assets.ts` — atualmente `pedro`, `pedro_evil`, `pescador_mmt`, `grande_lider` e `stalin_vargas`) carregam sob demanda um segundo spritesheet `4×4` (`2048×2048` PNG RGBA) para combos, normais direcionais, agarrão, postura defensiva, especiais direcionais, `dash_forward`/`dash_back`, `juggle` e `wakeup`. Quando um lutador ainda não possui `<id>_extra.png`, `getFighterSpriteFrame` (`apps/game/src/game/animation.ts`) faz fallback automático para a folha base.

| Índice | Linha, Coluna | Estado (`FighterStateName`) |
| ------ | ------------- | --------------------------- |
| `#0`   | `0, 0`        | `punch_2`                   |
| `#1`   | `0, 1`        | `punch_3` / `special_down`  |
| `#2`   | `0, 2`        | `overhead`                  |
| `#3`   | `0, 3`        | `kick_2`                    |
| `#4`   | `1, 0`        | `kick_3`                    |
| `#5`   | `1, 1`        | `crouch_punch`              |
| `#6`   | `1, 2`        | `crouch_kick`               |
| `#7`   | `1, 3`        | `air_punch`                 |
| `#8`   | `2, 0`        | `dash_forward`              |
| `#9`   | `2, 1`        | `dash_back`                 |
| `#10`  | `2, 2`        | `grab_attempt`              |
| `#11`  | `2, 3`        | `grab_throw`                |
| `#12`  | `3, 0`        | `counter_stance`            |
| `#13`  | `3, 1`        | `special_forward`           |
| `#14`  | `3, 2`        | `juggle`                    |
| `#15`  | `3, 3`        | `wakeup`                    |

### Portraits

- `apps/game/public/sprites/portraits.png`: grade `4×4` (`2048×2048` ou `1024×1024`), índices `0..15` mapeados em `PORTRAIT_INDEX` (`apps/game/src/render/assets-types.ts`).
- `apps/game/public/sprites/pedro_evil_portrait.jpg` e `apps/game/public/sprites/deputado_reels_portrait.jpg`: portraits avulsos `1:1`.

## Cenários (`apps/game/public/stages/<arena>/`)

### Fundo estático (`background.{jpg,png,webp}`)

- **Resolução e proporção:** panorâmico `21:9` (`3061×1312` nos 5 cenários ilustrados). O loader (`stageBackgroundUrl` em `platform/asset-url.ts`) aceita `.jpg`, `.png`, `.jpeg` ou `.webp` na origem e gera `dist/stages/<arena>/background.webp` no build.
- **Faixa de chão obrigatória:** os lutadores ficam em `GROUND_Y = 480` de `ARENA_HEIGHT = 540` (`88.9%` da altura). Paredes, pilares, móveis e objetos de fundo devem terminar acima de `~76%` da imagem para deixar a faixa inferior livre para caminhada. Quando a perspectiva desce além disso (`esquerdismo`, `kremlin`), o ajuste vertical é configurado em `STAGE_GROUND_LIFT` (`apps/game/src/render/stage.ts`).
- **Câmera de mundo real:** a arena física mede `STAGE_WIDTH = 1260` (casando 1:1 com a proporção `21:9` em `ARENA_HEIGHT = 540`) e a janela visível padrão mede `ARENA_WIDTH = 960`. A câmera (`state.cameraX`, `0..300`, centro inicial `150`) move cenário, camadas animadas, lutadores e entidades pela mesma translação `-renderCamX`, mantendo os pés cravados no piso sem deslizamento. Em telas mobile mais largas que `16:9` (`viewportPadX > 0`), `renderCamX` é limitado ao intervalo que evita bordas pretas mantendo a mesma simulação de 60 Hz. A câmera volta instantaneamente para `150` em `startRound()` com fade-in de `20` ticks.

### Camadas animadas (`anim.png`)

- **Formato:** PNG RGBA transparente `2×2` (4 frames) em `apps/game/public/stages/<arena>/anim.png` (resolução `1024×1024` ou `2048×2048`), com apenas o elemento móvel isolado (ex.: bandeiras tremulando, lâmpada oscilando, monitor de bateria crítica, vapor de café).
- **Posicionamento:** desenhado dentro da mesma transformação de mundo (`-renderCamX`) do fundo em `apps/game/src/render/stage.ts`, mantendo travamento de pixel com o cenário e com os lutadores.
- **Cameo independente:** o cameo do Pescador na margem do rio (1v1 e Briga de Rua) usa a célula `(1, 1)` em alta resolução de `sprites/fx/pescador_mmt_fx.png` (com fallback para `stages/vale_do_nilo/pescador_cameo.png`).

## Props, Companheiros e Efeitos VFX (`apps/game/public/sprites/fx/`)

Todos os 10 arquivos em `apps/game/public/sprites/fx/` são PNG RGBA transparente (`2048×2048` nos atlases principais e `1024×1024` em `deputado_reels_fx.png`):

| Arquivo                 | Grade | Conteúdo                                                                                                                             | Uso no motor                                                          |
| ----------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `cacatua.png`           | `4×2` | Ciclo de voo em 8 frames da Cacatua (voltada para `→`)                                                                               | `drawCacatuaFrame` (`fx.ts`), `drawCockatoos`, portrait no balão      |
| `golden_frog.png`       | `4×2` | 7 poses do Sapo Dourado (`#0`–`#6`: idle, salto, aterrissagem, língua) + `#7` Raio da Clareza                                        | `drawGoldenFrogFrame` (`fx.ts`), `sprites.ts`, `hud.ts`, `brawler`    |
| `deputado_reels_fx.png` | `2×2` | Projétil de bosta, splat de bosta para balão de fala, palanquinho da Câmara e ring light                                             | `drawProjectiles`, `drawPodiumRantBack/Front`, `drawSpeechBubbles`    |
| `pescador_mmt_fx.png`   | `2×2` | Anzol horizontal com linha, boia-armadilha, peixão saltando e cameo remasterizado na cadeirinha                                      | `drawProjectiles`, `drawNileFishermanCameo` (`entities.ts`, `stage`)  |
| `fx_powers.png`         | `4×4` | 16 poderes e projéteis coloridos (F-50, míssil, esferas de energia, anzol, raio, mate, Ban Hammer, gelo, vórtice, som, fumaça, nota) | `drawProjectiles`, `drawJets`, `drawVortex` (`entities.ts`, `fx.ts`)  |
| `fx_props.png`          | `4×4` | 16 props satíricos (livros, tentáculo, faca, moedas, alerta, crepe, Mustang, caixa Shopee, tanque, megafone, teclado RGB)            | `drawProjectiles`, `drawConspiracyWeb`, `drawTanks`, `drawBurnoutGag` |
| `vfx_melee.png`         | `4×4` | 4 linhas × 4 frames monocromáticos brancos: L0 soco, L1 chute, L2 rasteira, L3 voadora                                               | `drawFighterSprite` (`sprites.ts`) alinhado 1:1 a `getMeleeHitbox`    |
| `vfx_impacts.png`       | `4×4` | 4 linhas × 4 frames monocromáticos brancos: L0 hit leve, L1 hit pesado, L2 escudo de defesa, L3 choque                               | `drawHitBursts` (`entities.ts`)                                       |
| `vfx_aoe.png`           | `4×4` | 4 linhas × 4 frames monocromáticos brancos: L0 telegrafia de área, L1 explosão, L2 aura de ki, L3 pulso de debuff                    | `drawShockwaves` (`entities.ts`) e aura frente/trás (`sprites.ts`)    |
| `vfx_motion.png`        | `4×4` | 4 linhas × 4 frames monocromáticos brancos: L0 arrancada, L1 poeira de chão, L2 flash, L3 invocação                                  | Poeira de dash no `GROUND_Y` (`sprites.ts`)                           |

### Regras de tingimento e âncoras de VFX

- **Monocromático branco na origem:** os 4 sheets `vfx_*.png` são brancos sobre transparência para serem tingidos em tempo real pelo buffer offscreen `assets.vfxTintBuffer` (`drawTintedVfxCell` em `render/fx.ts`).
- **Cores padrão em combate:** jogador (`p1`) em amarelo (`#facc15`), inimigos (`p2`) em vermelho (`#ef4444`) e defesa (`block`) em azul claro (`#38bdf8`).
- **Âncoras individuais (`apps/game/src/game/vfx-anchors.ts`):** cada lutador define `{ offsetX, offsetY, angleDeg, scaleX, scaleY }` para `punch`, `crouch_punch`, `kick`, `crouch_kick`, `jump_kick` e `special`. `getMeleeHitbox` (`frame-data.ts`) e `drawFighterSprite` (`sprites.ts`) usam exatamente a mesma âncora.
- **Ajuste fino no `/lab`:** abra `pnpm dev:lab` (ou `/lab/` publicado), ative os botões **VFX** e **Guias**, selecione o golpe, ajuste os sliders do painel **Âncora VFX** e clique em **Copiar JSON** para atualizar `FIGHTER_VFX_ANCHORS`.

## Áudios (`apps/game/public/audio/`)

Formato padrão: **MP3 (`128 kbps`)** em `snake_case`:

- **`audio/announcer/`:**
  - Intros de oponente: `intro_<opponentId>_<n>.mp3` (ex.: `intro_pescador_mmt_1.mp3` .. `_5.mp3`), sorteados automaticamente no Round 1 em `game/match.ts`.
  - Chamadas de luta: `round_um.mp3`, `lutem.mp3`, `ko_pedro.mp3`, `ko_derrota.mp3`, `taunt_camisa.mp3`, `wo_sectario.mp3`.
- **`audio/music/`:** `trilha_<nome>.mp3` (`trilha_ateu_robo.mp3`, `trilha_nilo.mp3`, `trilha_nkvd_teen.mp3`, `trilha_calma_rock.mp3`, `trilha_velho_fascista_morto.mp3`, `trilha_farol_brazino.mp3`, `trilha_eu_avisei.mp3`).
- **`audio/pedro/` e `audio/pedro_evil/`:** falas de especiais, provocações, ultimates e vitórias dos personagens jogáveis.

## Checklist Completo para Adicionar um Novo Personagem

1. **Arte:** salvar `apps/game/public/sprites/fighters/<id>.png` (`2048×2048`, `4×4` RGBA transparente) e adicionar o portrait em `public/sprites/portraits.png` (ou portrait dedicado).
2. **Tipos (`apps/game/src/game/types.ts`):** adicionar `<id>` em `OpponentId`, `SpecialType`, `ProjectileKind` (se aplicável), `SuperCutinPayload` e novas `VoiceId` (`intro_<id>_1`, etc.).
3. **Roster (`apps/game/src/game/roster.ts`):** cadastrar em `OPPONENTS` (`sizeClass`, `archetype`, `hp`, `speed`, `aggr`, `taunts`, `winQuote`, `pedroWinQuote`) e incluir no capítulo em `ARCADE_CHAPTERS`.
4. **Âncoras de VFX e Hitbox (`apps/game/src/game/vfx-anchors.ts`):** adicionar entrada em `FIGHTER_VFX_ANCHORS` e calibrar no `/lab`.
5. **Combate (`specials.ts`, `supers.ts`, `combat.ts`):** implementar especiais, ultimate e eventual passiva. Ataques aéreos/laterais usam `scheduleTelegraphedProjectile` ou `scheduleLaneTelegraph`; ataques em área usam `ShockwaveEntity` (telegrafia em etapas automática).
6. **Assets e Render (`platform/assets.ts`, `render/assets-types.ts`, `render/entities.ts`):** registrar em `SPRITE_META`, `PORTRAIT_INDEX`, `createAssetStore()` e desenhar eventuais projéteis novos.
7. **Áudio (`platform/audio/voice.ts`, `platform/audio/music.ts`, `game/match.ts`):** adicionar `audio/announcer/intro_<id>_1.mp3`, registrar em `VOICE_SRCS`, `VOICE_CHANNEL`, `INTRO_VOICES_BY_OPPONENT`, `INTRO_SUBTITLES` e vincular a trilha em `OPPONENT_MUSIC_TRACKS`.
8. **UI e Briga de Rua:** registrar nó em `arcade-map-data.ts`, ficha em `fighter-dossier-data.ts`, entradas no Acervo (`gallery-data.ts`) e inimigo em `game/brawler/stages.ts` (`BRAWLER_ENEMIES`).
9. **Testes e Documentação:** cobrir especial + ultimate em `combat.test.ts`, adicionar `intro_<id>_1` em `tests/e2e/audio.spec.ts`, atualizar `cspell.json` e `docs/roster.md`, rodar `pnpm verify`, `pnpm build` e `pnpm test:e2e`.
