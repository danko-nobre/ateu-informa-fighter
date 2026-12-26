# Convenções de Spritesheets, Animações e Novos Lutadores

## Contrato de Spritesheet (`4×4`, `1024×1024`)

Todo lutador em `apps/game/public/sprites/fighters/<id>.png` segue o contrato de 16 células `256×256` em grade `4×4` com fundo PNG transparente e personagem voltado para a direita (`→`), mapeado em `apps/game/src/game/animation.ts`:

| Índice | Linha, Coluna | Estado (`FighterStateName`)       | Regra de alinhamento               |
| ------ | ------------- | --------------------------------- | ---------------------------------- |
| `#0`   | `0, 0`        | `idle`                            | Pés na baseline (`y ≈ 244px`)      |
| `#1`   | `0, 1`        | `walk` (passo frente)             | Pés na baseline (`y ≈ 244px`)      |
| `#2`   | `0, 2`        | `walk` (passagem)                 | Pés na baseline (`y ≈ 244px`)      |
| `#3`   | `0, 3`        | `walk` (passo alternado)          | Pés na baseline (`y ≈ 244px`)      |
| `#4`   | `1, 0`        | `jump` (pulo neutro, sem golpe)   | Aéreo elevado (`maxY <= 236px`)    |
| `#5`   | `1, 1`        | `jump_kick` (voadora)             | Aéreo elevado (`maxY <= 236px`)    |
| `#6`   | `1, 2`        | `block`                           | Pés na baseline (`y ≈ 244px`)      |
| `#7`   | `1, 3`        | `crouch` / `crouch_block`         | Agachado na baseline (`y ≈ 244px`) |
| `#8`   | `2, 0`        | `punch`                           | Pés na baseline (`y ≈ 244px`)      |
| `#9`   | `2, 1`        | `kick`                            | Pés na baseline (`y ≈ 244px`)      |
| `#10`  | `2, 2`        | `crouch_punch` / `crouch_kick`    | Baixo na baseline (`y ≈ 244px`)    |
| `#11`  | `2, 3`        | `special`                         | Pés na baseline (`y ≈ 244px`)      |
| `#12`  | `3, 0`        | `super`                           | Pés na baseline (`y ≈ 244px`)      |
| `#13`  | `3, 1`        | `hurt`                            | Pés na baseline (`y ≈ 244px`)      |
| `#14`  | `3, 2`        | `ko`                              | Base alinhada (`y ≈ 244px`)        |
| `#15`  | `3, 3`        | `win` / `taunt` (e balão de fala) | Pés na baseline (`y ≈ 244px`)      |

## Regras de Arte e Pós-Processamento

1. **Partículas, projéteis e props fora do spritesheet:** nunca desenhe moedas, raios, fumaça, textos ou projéteis grudados nas poses do personagem. Objetos extras pertencem a `render/entities.ts`, `render/fx.ts` e aos atlases compartilhados (`sprites/fx/atlas.png`, `sprites/fx/specials.png`, `sprites/fx/props_extra.png`, `sprites/fx/powers_v2.png`). Todos os 16 portraits vivem na grade `4×4` `public/sprites/portraits.png` (`1024×1024`, `256×256` por célula).
2. **Remoção de fundo branco:** use flood-fill conectado às bordas de cada célula (preservando brancos internos como olhos, dentes e placas) + 2 passes suaves de desbaste de halo nas bordas transparentes + poda de componentes desconexos pequenos encostados nas margens (slivers de células vizinhas).
3. **Validação obrigatória após gerar/editar qualquer sprite:** rode `pnpm build` seguido de `pnpm --filter @ateu-informa-fighter/game exec playwright test tests/e2e/sprites.spec.ts`. O teste valida dimensões, transparência, ausência de chroma-spill, anti-alias, alinhamento de chão e elevação aérea (`#4` e `#5` com `maxY <= 236`).

## Checklist para Adicionar um Novo Oponente

1. **Sprite:** salvar `apps/game/public/sprites/fighters/<id>.png` (`1024×1024`, 4×4 transparente).
2. **Tipos (`apps/game/src/game/types.ts`):** incluir `<id>` em `OpponentId`, `SpecialType`, `ProjectileKind` (se tiver projétil próprio) e `SuperCutinPayload`.
3. **Roster (`apps/game/src/game/roster.ts`):** registrar em `OPPONENTS` com `sizeClass` (`small`/`medium`/`large`), `archetype`, `hp`, `speed`, `aggr`, `taunts`, `winQuote`, `pedroWinQuote` e vincular ao capítulo em `ARCADE_CHAPTERS`.
4. **Combate (`specials.ts`, `supers.ts`, `combat.ts`):**
   - Implementar especiais distintos em `specials.ts` e ultimate em `supers.ts`.
   - Todo ataque aéreo, off-screen ou investida lateral deve usar `scheduleTelegraphedProjectile` ou `scheduleLaneTelegraph` (linha pontilhada animada obrigatória).
   - Se o lutador tiver passiva defensiva/contra-ataque, registrar em `combat.ts`.
5. **Render (`apps/game/src/render/entities.ts`) e Assets (`apps/game/src/platform/assets.ts`):** registrar `SPRITE_META` + `createAssetStore()` e desenhar eventuais projéteis/props novos em `entities.ts`.
6. **Mapa e Dossiê (`arcade-map-data.ts`, `fighter-dossier-data.ts`):** adicionar o nó no capítulo correspondente e a ficha (`Sobre`, `Passiva`, `Especiais`, `Ultimate`).
7. **Briga de Rua (`apps/game/src/game/brawler/stages.ts`):** adicionar entrada em `BRAWLER_ENEMIES` (`Record<OpponentId, BrawlerEnemyConfig>`).
8. **Testes e Ortografia:** cobrir especial + ultimate em `apps/game/src/game/combat.test.ts`, adicionar eventuais palavras novas em `cspell.json`, atualizar `docs/roster.md`, rodar `pnpm verify`, `pnpm build` e `sprites.spec.ts`.
