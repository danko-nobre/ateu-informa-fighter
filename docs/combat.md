# Regras de Combate

## Arena e física

- Janela lógica visível (`ARENA_WIDTH × ARENA_HEIGHT`): `960×540`; palco físico (`STAGE_WIDTH`): `1260px` com chão em `GROUND_Y = 480` e paredes físicas em `[58, 1202]`.
- **Câmera de mundo real (padrão SF/KOF):** `state.cameraX` (`0..300`, centro inicial `150`) acompanha o ponto médio dos dois lutadores e aplica a mesma translação `-renderCamX` a cenário, lutadores, projéteis e efeitos. A separação horizontal entre lutadores é limitada a `MAX_FIGHTER_SEPARATION = 844px` (`constrainFighterSeparation` em `physics.ts`), travando a câmera nos extremos da tela sem arrastar o lutador parado nem fazer os pés deslizarem no chão.
- Gravidade de `0.84` por tick; distância mínima de separação entre lutadores de `62px` quando a diferença vertical é menor que `92px`.
- **Dash / avanço rápido:** dois toques rápidos para frente ou para trás (`←←` / `→→`) executam o mesmo micro-pulo com afterimages (compartilhado entre Pedro Ivo e CPU via `startDash` em `physics.ts`, com invulnerabilidade inicial no backdash).
- **Screen shake isolado da UI:** tremidas de impacto e Ultimate afetam apenas cenário, lutadores e efeitos da arena; HUD, textos flutuantes, balões de fala, cut-in de Ultimate, QTE e anunciador ficam sempre estáveis.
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

## Defesa (Hold-Back-to-Block), Overhead e Feedback de Impacto

- Segurar para trás em pé defende golpes altos, médios e **overheads** (`overhead`, `air_punch`, `jump_kick`).
- Segurar abaixado + para trás defende golpes baixos (`crouch_punch`, `crouch_kick`, ondas de choque baixas e manada), mas **é quebrado por golpes overhead (`→+J`, `air_punch`, `jump_kick`)** e por **agarrões (`J+K` e agarrões de comando `unblockable`)**.
- **Combos encadeados, Juggle e Escala de Dano:** cadeias de até 3 normais (`J→J→J`, `K→K→K`, `J→K`, `J→J→K`, `K→J`, `K→K→J`, `↓+J→↓+K`) cancelam em especiais ou Ultimate ao conectar. Golpes que lançam (`punch_3`, `special_down`, boia-armadilha) colocam o alvo em `juggle` (máximo `3` hits no ar), seguido de `wakeup` com `12` ticks de invulnerabilidade; cada hit adicional no combo reduz `10%` do dano até o piso de `35%`.
- **Agarrão universal e Grab Tech:** apertar `J+K` (janela de `3` ticks) em pé de perto executa `grab_attempt` / `grab_throw` quebrando guarda; apertar `J+K` nos `9` primeiros ticks de `grabbed` dispara `GRAB TECH!!`, anulando o dano e afastando ambos.
- **Super Armor e Contra-Ataque (`←+L`):** golpes pesados e avanços de `stalin_vargas`, `grande_lider` e `pavanaton` possuem `armorHits` (absorvem hits não-Ultimate e não-rasteira sem interrupção, sofrendo `45%` de dano). A postura `counter_stance` (`←+L`) tem `18` ticks ativos de parry/contra-ataque temático por lutador.
- Golpe defendido aplica o `chipRatio` do porte do atacante (mínimo `1`, nunca derruba abaixo de `1 HP`), aplica `hitstop = 3`, `45%` do knockback e concede `+4` de barra ao defensor e `+2` ao atacante (`0` se vier de Ultimate).
- **Projectile Clash:** projéteis normais de lados opostos se anulam no ar (`CLASH!`); projéteis de Ultimate (`isSuper`) atravessam e destroem projéteis normais.
- Partículas de impacto, `hitBursts`, popups numéricos (`-<dmg>`) e `"DEFENDEU! -<chip>"` nascem sempre na posição do defensor.

## Golpes, Barra de Ultimate, Hyper Clash e Telegraphs

- **Comandos do jogador (Pedro Ivo / Pedro Evil):** Soco (`J`/`Z`: `J→J→J`, `→+J` overhead, `↓+J` baixo, `J` no ar), Chute (`K`/`X`: `K→K→K`, `→+K` empurrão, `↓+K` rasteira, `K` no ar), Agarrão (`J+K`), Especial direcional (`L`/`C` neutro, `→+L` investida ofensiva, `←+L` postura de contra-ataque, `↓+L` antiaéreo invulnerável a ataques aéreos, `L` no ar diagonal), Provocar (`T`, cooldown `180` ticks, `+15` barra ao completar), Ultimate (`Espaço`/`U`/`V` com barra em `100`).
- **Pescador da MMT (`zoner`):** dispara o **Anzol Fisgador (`scorpion_hook`)** ligado por linha de pesca à vara que puxa o alvo atordoado para perto ao acertar (ou recua o Pescador se defendido), planta **Boia-Armadilha (`bobber_trap`)** no chão, usa **Passada de Pano** (`←+L`) e ativa a Ultimate **Maré da Pescaria** (`tideTimer`, 3 fisgadas telegrafadas em alturas diferentes, peixões saltando e Cacatua).
- **Economia de barra (`MAX_METER = 100`):** hit leve `+6`, hit pesado `+9`, hit sofrido `+6`, defesa `+4`/`+2`. **Golpes de Ultimate dão `0` de barra ao atacante** e não existem multiplicadores nem regenerações ocultas.
- **Taunt interrompível:** toda carga de barra/fúria via provocação (`Pedro +15`, `Grande Líder +28`, `Stalin-Vargas +24 + Fúria 4s`, demais `+14`) exibe barra de carregamento sobre a cabeça e só é entregue ao terminar a animação; bater durante a pose cancela o ganho (`TAUNT INTERROMPIDO!`).
- **Super Freeze e Hyper Clash:** ativar Ultimate trava a arena durante o cut-in (`58` ticks) e concede `18` ticks de invulnerabilidade de ativação. Se o oponente com barra cheia apertar Ultimate durante o cut-in do rival, dispara **HYPER CLASH!!**: cancela a Ultimate com explosão simétrica, devolve `50%` de barra para ambos e retorna ao neutro.
- **Especiais padronizados:** especiais de CPU têm `8` ticks de startup interrompível (`COUNTER!!`), cooldown de `76` ticks (leves) ou `108+` ticks (pesados/invocações/curas) e limite de `2` projéteis ativos por lutador.
- **Telegraphs obrigatórios (`state.telegraphs`):** todos os ataques aéreos, projéteis fora da tela, investidas laterais e facadas diagonais desenham primeiro uma linha pontilhada animada antes do impacto.
- **Balões de fala nos cantos inferiores:** falas de combate aparecem nos cantos inferiores (`p1` e `p2`); cameos (`cameo`, `cockatoo`, `f50`) empilham acima do balão principal do oponente.
- **Indicadores visuais no HUD e sprite:** pílulas abaixo das barras exibem `FÚRIA +35%`, `CONGELADO`, `INVERTIDO` e `ESCUDO PRONTO / Ns`; lutadores exibem aura tracejada quando o escudo retórico está pronto e piscam durante invulnerabilidade.
- **Partida:** melhor de 3 rounds (`2` vitórias), relógio de `99s` por round. Ao zerar o HP ocorre `K.O.!!` com `hitstop = 14`; ao zerar o tempo vence quem tiver mais HP.

## Mecânicas especiais de chefes e modo Hardcore

- **Interferências do Grande Líder (exclusivo do modo Hardcore):** nas lutas do capítulo **Olavismo**, o Grande Líder pode disparar uma facada diagonal telegrafada pelas costas do Pedro Ivo; nas lutas do capítulo **Esquerdismo**, pode fortalecer a energia dos inimigos (`+18 ULT`, `+8 HP`, fúria `2,5s`) via diálogo/chat.
- **W.O. do Capitão Burnout:** ele recua e defende sem atacar enquanto a Cacatua aparece nos balões pedindo paz. Ao acionar o evento, o Grande Líder entra na arena gritando `"SECTÁRIO!!"`, dispara chuva de facas nas costas do Capitão Burnout durante a cutscene de `510` ticks (`8,5s` sincronizada com `wo_sectario.mp3`), o Capitão se rende e a campanha avança.
- **Rachar Tudo (Grande Líder):** o racha parte a tela em duas metades com aberração cromática, inverte esquerda/direita imediatamente, bloqueia Xingar e Ultimate do Pedro Ivo e abre um QTE com barra de progresso de `95` ticks exigindo `4` toques em soco ou ultimate (`J`/`Z`/`Espaço`, controle ou touch). Completar anula o racha e contra-ataca com `12` de dano; falhar causa `14` de dano e mantém controles invertidos por `240` ticks (`4s`).
- **Escudo de Retórica recarregável (`7s`, zero RNG):** Brasão de Armas (`NÃO EXISTIU!`), O Crepe (`AUTOCRÍTICA PREVENTIVA!`), Pikachu do Grande Líder (`PUREZA REVOLUCIONÁRIA!`) e Pescador da MMT (`ADULTO NA SALA!`) bloqueiam deterministicamente 1 golpe forte não-Ultimate enquanto em guarda, ganham `+10 ULT` e entram em recarga visível de `420` ticks (`7s`).
- **Mini Burnout interrompível (Pikachu do Grande Líder):** especial que invoca um mini Capitão Burnout para tomar facada nas costas (`+18 ULT`, `+8 HP`, fúria `2,5s`); acertar o Pikachu antes da facada cancela o bônus (`FACADA INTERROMPIDA!`).
- **Expurgo Ideológico e Sibéria (Stalin-Vargas):** a curta distância aplica agarrão de comando indefensável (`16` de dano); à distância dispara raio de gelo (`48` ticks / `0,8s` de congelamento, sem freeze-lock).

## Modo Briga de Rua — Vale do Nilo (Beat 'em Up 2.5D)

- **Estrutura:** 4 zonas sequenciais de scroll horizontal (`960px` por zona, `3840px` totais) com câmera travada durante cada onda, avanço com indicador `GO! →` na borda direita e faixa de movimento em profundidade (`Y` entre `365` e `504`).
- **Pulo 2.5D e efeitos compartilhados:** `A` no controle (ou `I`/`Shift` no teclado) salta no eixo vertical `Z` desviando de golpes no chão e permitindo voadora aérea (`jump_kick`). Projéteis de energia, moedas giratórias, partículas, hitstop e afterimages compartilham o mesmo renderizador de FX (`render/fx.ts`) do modo 1v1.
- **Progressão, mapa e pausa:** o Modo Luta e a Briga de Rua compartilham o componente de mapa animado (`CampaignMapOverlay`) com o retrato do Pedro Ivo caminhando entre os nós, zoom no cursor e botão de centralização (`Z`). `Esc` (teclado) ou `Start` (controle) abre o menu de pausa sem encerrar a partida. Todos os menus e abas são navegáveis por teclado (`Q`/`E`, `Tab`, setas, `Enter`, `Esc`), controle (`L1`/`R1`, D-Pad/Stick, `A`/`B`) e touch.
- **Aprimoramentos e checkpoint:** após cada uma das 3 primeiras zonas, o jogador escolhe um de dois aprimoramentos (dano físico `+15%`, vida máxima `+30`, recarga `-20%` ou dano especial `+25%`), recuperando parte do HP e salvando checkpoint local (`platform/brawler-checkpoint.ts`).
- **Telegraph de chefes:** inimigos e chefes (`Grande Líder` na Zona 3 e `Pavanaton` na Zona 4) exibem zonas de aviso no chão antes de ataques em área e faixas de aviso antes de projéteis.

## Modo Testes (Sala Branca)

- **Acesso e seleção:** acessível como 4º modo na tela `JOGAR`, com painel próprio (`TrainingPanel`) para escolher o lutador jogável (`Pedro Ivo` ou `Pedro Evil Dourado`, ambos livres na sala de testes), o oponente usado como espantalho e a postura inicial (`Parado`, `Defesa`, `Abaixado` ou `Pulando`).
- **Regras da sala:** fixa o cenário `training` (Sala Branca), inicia direto em `fight` sem introdução, mantém relógio infinito (`∞` no HUD), desativa K.O., W.O. do Capitão Burnout, escudos retóricos passivos e interferências do Grande Líder, e regenera automaticamente HP e barra de Ultimate (`MAX_METER`) após `75` ticks de pausa entre combos.
- **Pausa de treino:** o menu de pausa inclui atalhos para alternar a postura do espantalho, reiniciar posições (`resetTrainingPositions`) e trocar personagem sem voltar ao menu principal.
