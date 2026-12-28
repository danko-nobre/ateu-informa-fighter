# Convenções de Spritesheets, Assets e Novos Lutadores

Referência completa de resoluções, camadas de cenário, atlases de FX/VFX e áudios em [`docs/assets.md`](../../docs/assets.md).

## Contrato de Spritesheet (`4×4`, `2048×2048` RGBA no fonte)

Todo lutador em `apps/game/public/sprites/fighters/<id>.png` usa grade `4×4` quadrada com fundo PNG transparente e personagem voltado para a direita (`→`), mapeado em `apps/game/src/game/animation.ts` e recortado de forma agnóstica à resolução por `getSpriteCellSize(img, 4, 4)`:

| Índice | Linha, Coluna | Estado (`FighterStateName`)       | Regra de alinhamento                |
| ------ | ------------- | --------------------------------- | ----------------------------------- |
| `#0`   | `0, 0`        | `idle`                            | Pés na baseline (`84%..99.5%`)      |
| `#1`   | `0, 1`        | `walk` (passo frente)             | Pés na baseline (`84%..99.5%`)      |
| `#2`   | `0, 2`        | `walk` (passagem)                 | Pés na baseline (`84%..99.5%`)      |
| `#3`   | `0, 3`        | `walk` (passo alternado)          | Pés na baseline (`84%..99.5%`)      |
| `#4`   | `1, 0`        | `jump` (pulo neutro, sem golpe)   | Aéreo elevado (`maxY <= 95%`)       |
| `#5`   | `1, 1`        | `jump_kick` (voadora)             | Aéreo elevado (`maxY <= 95%`)       |
| `#6`   | `1, 2`        | `block`                           | Pés na baseline (`84%..99.5%`)      |
| `#7`   | `1, 3`        | `crouch` / `crouch_block`         | Agachado na baseline (`84%..99.5%`) |
| `#8`   | `2, 0`        | `punch`                           | Pés na baseline (`84%..99.5%`)      |
| `#9`   | `2, 1`        | `kick`                            | Pés na baseline (`84%..99.5%`)      |
| `#10`  | `2, 2`        | `crouch_punch` / `crouch_kick`    | Baixo na baseline (`84%..99.5%`)    |
| `#11`  | `2, 3`        | `special`                         | Pés na baseline (`84%..99.5%`)      |
| `#12`  | `3, 0`        | `super`                           | Pés na baseline (`84%..99.5%`)      |
| `#13`  | `3, 1`        | `hurt`                            | Pés na baseline (`84%..99.5%`)      |
| `#14`  | `3, 2`        | `ko`                              | Base alinhada (`84%..99.5%`)        |
| `#15`  | `3, 3`        | `win` / `taunt` (e balão de fala) | Pés na baseline (`84%..99.5%`)      |

## Regras de Arte e Pipeline

1. **Partículas, projéteis e props fora do spritesheet:** nunca desenhe moedas, raios, fumaça, textos ou projéteis grudados nas poses do personagem. Objetos extras pertencem a `render/entities.ts`, `render/fx.ts` e aos 8 atlases em `apps/game/public/sprites/fx/` (`cacatua.png`, `golden_frog.png`, `fx_powers.png`, `fx_props.png`, `vfx_melee.png`, `vfx_impacts.png`, `vfx_aoe.png`, `vfx_motion.png`).
2. **Fonte limpo no Git LFS:** nunca reprocessar destrutivamente arquivos em `apps/game/public/`. A conversão para WebP acontece somente em `dist/` no `pnpm build`.
3. **Nomenclatura estrita (`snake_case`):** sem acentos nem hífens (`intro_<id>_<n>.mp3`, `trilha_<nome>.mp3`, `fighters/<id>.png`, `stages/<arena>/background.{jpg,png,webp}` + `anim.png`).
4. **Validação obrigatória após gerar/editar sprites ou áudios:** rodar `pnpm verify`, `pnpm build` e `pnpm test:e2e` (inclui `sprites.spec.ts` e `audio.spec.ts`).

## Checklist para Adicionar um Novo Oponente

1. **Arte:** salvar `apps/game/public/sprites/fighters/<id>.png` (`2048×2048`, `4×4` RGBA transparente) e incluir o portrait em `public/sprites/portraits.png`.
2. **Tipos (`apps/game/src/game/types.ts`):** incluir `<id>` em `OpponentId`, `SpecialType`, `ProjectileKind` (se aplicável), `SuperCutinPayload` e novas `VoiceId` (`intro_<id>_1`, etc.).
3. **Roster (`apps/game/src/game/roster.ts`):** registrar em `OPPONENTS` (`sizeClass`, `archetype`, `hp`, `speed`, `aggr`, `taunts`, `winQuote`, `pedroWinQuote`) e vincular ao capítulo em `ARCADE_CHAPTERS`.
4. **Âncoras de VFX e Hitbox (`apps/game/src/game/vfx-anchors.ts`):** cadastrar em `FIGHTER_VFX_ANCHORS` e calibrar no `/lab` (`VFX` + `Guias` + `Copiar JSON`).
5. **Combate (`specials.ts`, `supers.ts`, `combat.ts`):** implementar especiais, ultimate e eventual passiva; ataques aéreos/laterais usam `scheduleTelegraphedProjectile` ou `scheduleLaneTelegraph`; áreas usam `ShockwaveEntity` com telegrafia em etapas.
6. **Render e Assets (`render/assets-types.ts`, `platform/assets.ts`, `render/entities.ts`):** registrar em `PORTRAIT_INDEX`, `SPRITE_META`, `createAssetStore()` e desenhar eventuais projéteis novos.
7. **Áudio (`platform/audio/voice.ts`, `platform/audio/music.ts`, `game/match.ts`):** salvar `audio/announcer/intro_<id>_1.mp3`, registrar em `VOICE_SRCS`, `VOICE_CHANNEL`, `INTRO_VOICES_BY_OPPONENT`, `INTRO_SUBTITLES` e `OPPONENT_MUSIC_TRACKS`.
8. **Mapa, Dossiê, Acervo e Briga de Rua:** atualizar `arcade-map-data.ts`, `fighter-dossier-data.ts`, `gallery-data.ts` e `game/brawler/stages.ts` (`BRAWLER_ENEMIES`).
9. **Testes e Documentação:** cobrir especial + ultimate em `combat.test.ts`, atualizar `tests/e2e/audio.spec.ts`, `cspell.json` e `docs/roster.md`, e rodar `pnpm verify`, `pnpm build` e `pnpm test:e2e`.
