# Regras de Combate

## Arena e física

- Resolução lógica da arena: `960×540`, chão em `GROUND_Y = 480`, limites horizontais `[58, 902]`.
- Gravidade de `0.84` por tick; distância mínima de separação entre lutadores de `62px` quando a diferença vertical é menor que `92px`.
- **Dash / avanço rápido:** dois toques rápidos para frente ou para trás (`←←` / `→→`) executam um impulso rápido com afterimages.
- Multiplicador de HP dos oponentes por dificuldade: Fácil `0.85×`, Normal `1.0×`, Hardcore `1.18×`.
- Taxa de reação da IA por dificuldade: Fácil `0.55×`, Normal `1.0×`, Hardcore `1.35×`.

## Portes (`sizeClass`) e Arquétipos Satíricos

Hitboxes, duração dos golpes, alcance, dano, knockback, chip damage e altura de pulo são calibrados por porte em `apps/game/src/game/frame-data.ts`:

| Porte (`sizeClass`)   | Hitbox (`L×A`) | Duração | Startup | Alcance | Dano    | Knockback | Chip  | Pulo    |
| --------------------- | -------------- | ------- | ------- | ------- | ------- | --------- | ----- | ------- |
| **Pequeno** (`small`) | `58×132`       | `0.82×` | `-1`    | `0.90×` | `0.78×` | `0.82×`   | `26%` | `1.06×` |
| **Médio** (`medium`)  | `68×150`       | `1.00×` | `0`     | `1.00×` | `1.00×` | `1.00×`   | `18%` | `1.00×` |
| **Grande** (`large`)  | `84×174`       | `1.24×` | `+3`    | `1.18×` | `1.35×` | `1.28×`   | `22%` | `0.90×` |

Os arquétipos definem o perfil da IA e são exibidos ao jogador com nomes satíricos: `shoto` (**SHOTO**), `rushdown` (**GENTE RUIM**), `zoner` (**ZONER**), `grappler` (**TAPORRA**), `footsies` (**RASTEIRO**), `mixup` (**DOIDÃO**), `bait_punish` (**BAITEIRO**), `pixie` (**PENTELHO**), `trapper` (**SACANA**), `big_body` (**INSUPORTÁVEL**) e `frouxo` (**FROUXO**).

## Defesa (Hold-Back-to-Block) e Feedback de Impacto

- Segurar para trás em pé defende golpes altos e médios; segurar abaixado + para trás defende golpes baixos (`crouch_punch`, `crouch_kick`, ondas de choque e manada).
- Golpe defendido aplica o `chipRatio` do porte do atacante (mínimo `1`, nunca derruba abaixo de `1 HP`), aplica `45%` do knockback e concede `+6` de barra ao defensor e `+4` ao atacante.
- Partículas de impacto, `hitBursts`, popups numéricos (`-<dmg>`) e `"DEFENDEU! -<chip>"` nascem sempre na posição do defensor.

## Golpes, barra, telegraphs e balões de fala

- **Pedro Ivo:** Soco (`J`/`Z`, `↓+J` baixo), Chute (`K`/`X`, `↓+K` rasteira, `↑+K` voadora), Especial/Xingamento (`L`/`C`), Provocar (`T`, `+14` barra), Ultimate (`Espaço`/`U`/`V` com barra em `100`, exibido como keycap diretamente na barra de ULT).
- **Dano base corpo a corpo:** soco `7` (`17` ticks), soco abaixado `7` (`15` ticks), rasteira `10`, chute/voadora `11` (`24` ticks). Em estado de fúria (`furyTimer > 0`), o dano aumenta `35%`.
- **Telegraphs obrigatórios (`state.telegraphs`):** todos os ataques aéreos, projéteis fora da tela, investidas laterais (Mustang, Cacatua, manada, cavaleiro templário) e facadas diagonais desenham primeiro uma linha pontilhada animada (`scheduleTelegraphedProjectile` / `scheduleLaneTelegraph`) antes do impacto.
- **Balões de fala nos cantos inferiores:** todas as falas de combate aparecem nos cantos inferiores esquerdo (`p1`) e direito (`p2`) com recorte do sprite; participações extras (`cameo`, `cockatoo`, `f50`) empilham acima do balão principal do oponente sem atropelá-lo.
- **Partida:** melhor de 3 rounds (`2` vitórias), relógio de `99s` por round. Ao zerar o HP ocorre `K.O.!!` com `hitstop = 14`; ao zerar o tempo vence quem tiver mais HP.

## Mecânicas especiais de chefes e modo Hardcore

- **Interferências do Grande Líder (exclusivo do modo Hardcore):** nas lutas do capítulo **Olavismo**, o Grande Líder pode disparar uma facada diagonal telegrafada pelas costas do Pedro Ivo; nas lutas do capítulo **Esquerdismo**, pode fortalecer a energia dos inimigos via diálogo/chat (sem entrar fisicamente na arena).
- **W.O. do Capitão Burnout:** ele recua e defende sem atacar enquanto a Cacatua aparece nos balões pedindo paz. Ao acionar o evento, o Grande Líder entra na arena gritando `"SECTÁRIO!!"`, dispara chuva de facas nas costas do Capitão Burnout (zerando o HP dele durante a cutscene de `510` ticks / `8,5s` sincronizada com `wo_sectario.mp3`), o Capitão se rende e a campanha avança.
- **Rachar Tudo (Grande Líder):** o Grande Líder carrega barra `1.75×` mais rápido e prioriza rachar a tela ao meio com separação visual das duas metades e aberração cromática. O racha inverte esquerda/direita imediatamente, bloqueia Xingar e Ultimate do Pedro Ivo enquanto ativo e abre um QTE com barra de progresso de `95` ticks exigindo `4` toques em soco ou ultimate (`J`/`Z`/`Espaço`, controle ou touch). Completar anula o racha e contra-ataca com `12` de dano; falhar causa `14` de dano e mantém controles invertidos por `240` ticks (`4s`).
- **Passivas de contra-ataque/bloqueio:** Brasão de Armas (`NÃO EXISTIU!`), O Crepe (`AUTOCRÍTICA PREVENTIVA!`), Pikachu do Grande Líder (`PUREZA REVOLUCIONÁRIA!`) e Pescador da MMT (`ADULTO NA SALA!`) possuem chance de anular/bloquear golpes pesados e ganhar barra de Ultimate.
- **Mini Burnout (Pikachu do Grande Líder):** especial que invoca um mini Capitão Burnout na arena para tomar facada nas costas, concedendo `+26 ULT`, `+12 HP` e fúria ao Pikachu.
- **Banimento para Sibéria (Stalin-Vargas):** projétil de gelo que congela o alvo por `85` ticks caso acerte sem defesa.

## Modo Briga de Rua — Vale do Nilo (Beat 'em Up 2.5D)

- **Estrutura:** 4 zonas sequenciais de scroll horizontal (`960px` por zona, `3840px` totais) com câmera travada durante cada onda, avanço com indicador `GO! →` na borda direita e faixa de movimento em profundidade (`Y` entre `365` e `504`).
- **Pulo 2.5D e efeitos compartilhados:** `A` no controle (ou `I`/`Shift` no teclado) salta no eixo vertical `Z` desviando de golpes no chão e permitindo voadora aérea (`jump_kick`). Projéteis de energia, moedas giratórias, partículas, hitstop e afterimages compartilham o mesmo renderizador de FX (`render/fx.ts`) do modo 1v1.
- **Progressão, mapa e pausa:** o Modo Luta e a Briga de Rua compartilham o componente de mapa animado (`CampaignMapOverlay`) com o retrato do Pedro Ivo caminhando entre os nós, zoom no cursor e botão de centralização (`Z`). `Esc` (teclado) ou `Start` (controle) abre o menu de pausa sem encerrar a partida. Todos os menus e abas são navegáveis por teclado (`Q`/`E`, `Tab`, setas, `Enter`, `Esc`), controle (`L1`/`R1`, D-Pad/Stick, `A`/`B`) e touch.
- **Aprimoramentos e checkpoint:** após cada uma das 3 primeiras zonas, o jogador escolhe um de dois aprimoramentos (dano físico `+15%`, vida máxima `+30`, recarga `-20%` ou dano especial `+25%`), recuperando parte do HP e salvando checkpoint local (`platform/brawler-checkpoint.ts`).
- **Telegraph de chefes:** inimigos e chefes (`Grande Líder` na Zona 3 e `Pavanaton` na Zona 4) exibem zonas de aviso no chão antes de ataques em área e faixas de aviso antes de projéteis.
