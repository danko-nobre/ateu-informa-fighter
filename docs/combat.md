# Regras de Combate

## Arena e física

- Janela lógica visível (`ARENA_WIDTH × ARENA_HEIGHT`): `960×540`; palco físico (`STAGE_WIDTH`): `1260px` com chão em `GROUND_Y = 480` e paredes físicas em `[58, 1202]`.
- **Câmera de mundo real (padrão SF/KOF):** `state.cameraX` (`0..300`, centro inicial `150`) acompanha o ponto médio dos dois lutadores e aplica a mesma translação `-renderCamX` a cenário, lutadores, projéteis e efeitos. A separação horizontal entre lutadores é limitada a `MAX_FIGHTER_SEPARATION = 844px` (`constrainFighterSeparation` em `physics.ts`), travando a câmera nos extremos da tela sem arrastar o lutador parado nem fazer os pés deslizarem no chão.
- Gravidade base de `0.84` por tick (com gravidade progressiva de `+15%` por hit adicional durante `juggle` para impedir infinites); distância mínima de separação entre lutadores de `62px` quando a diferença vertical é menor que `92px`.
- **Dash, Pulo Duplo e Rolamento Evasivo:** dois toques rápidos para frente ou para trás (`←←` / `→→`) executam micro-pulo com afterimages (compartilhado entre P1 e CPU via `startDash` em `physics.ts`, com invulnerabilidade inicial no backdash). `Stalin_Kawaii`, `Caça F-50` e `Pikachu do Grande Líder` possuem **Pulo Duplo** (`airJumpsLeft`); `Krupskaia`, `Crepe` e `Capitão Burnout` executam **Rolamento Evasivo** (`roll`, rotação 360° com invulnerabilidade inicial atravessando o rival) no dash para frente.
- **Animação procedural de impacto:** golpes pesados aplicam leve antecipação no startup, aterrissagem aplica squash & stretch de 6 ticks (`landingSquash`) e golpes EX exibem aura dourada (`exFlash`).
- **Screen shake isolado da UI:** tremidas de impacto e Ultimate afetam apenas cenário, lutadores e efeitos da arena; HUD, textos flutuantes, balões de fala, cut-in de Ultimate, QTE e anunciador ficam sempre estáveis.
- Multiplicador de HP dos oponentes por dificuldade: Fácil `0.85×`, Normal `1.0×`, Hardcore `1.32×`.
- Taxa de reação da IA por dificuldade: Fácil `0.45×`, Normal `0.78×`, Hardcore `1.15×`. A IA mantém guarda contínua (`guardHoldTimer`) durante blockstrings e Ultimates multi-hit, pune whiffs de golpes pesados/recovery longo mesmo fora do `aiTimer`, tenta parry em golpes lentos (personagens com parry), escapa de pressão no canto (roll, EX reversal, pulo ou grab tech) e sincroniza pressão baixa/agarrão com as facas do Grande Líder no Hardcore.

## Portes (`sizeClass`) e Arquétipos Satíricos

Hitboxes, hurtboxes, duração dos golpes, alcance, dano, knockback, chip damage e altura de pulo são calibrados por porte em `apps/game/src/game/frame-data.ts`:

| Porte (`sizeClass`)   | Hurtbox (`L×A`) | Duração | Startup | Alcance | Dano    | Knockback | Chip  | Pulo    |
| --------------------- | --------------- | ------- | ------- | ------- | ------- | --------- | ----- | ------- |
| **Pequeno** (`small`) | `78×178`        | `0.82×` | `-1`    | `0.90×` | `0.78×` | `0.82×`   | `26%` | `1.06×` |
| **Médio** (`medium`)  | `92×192`        | `1.00×` | `0`     | `1.00×` | `1.00×` | `1.00×`   | `18%` | `1.00×` |
| **Grande** (`large`)  | `110×206`       | `1.24×` | `+3`    | `1.18×` | `1.35×` | `1.28×`   | `22%` | `0.90×` |

Os arquétipos definem o perfil da IA e são exibidos ao jogador com nomes satíricos: `shoto` (**SHOTO**), `rushdown` (**GENTE RUIM**), `zoner` (**ZONER**), `grappler` (**TAPORRA**), `footsies` (**RASTEIRO**), `mixup` (**DOIDÃO**), `bait_punish` (**BAITEIRO**), `pixie` (**PENTELHO**), `trapper` (**SACANA**), `big_body` (**INSUPORTÁVEL**) e `frouxo` (**FROUXO**).

## Layout 4 Botões + EX 50% e Fluxo de Combos

Todos os **18 lutadores** compartilham a mesma estrutura de comandos (`apps/game/src/game/actions.ts`, `unique.ts`, `specials.ts`, `supers.ts`):

- **Soco (`P` — `J`/`Z` | Gamepad `X`):** golpe rápido e curto; `J→J→J` (`Soco → Soco → Cabeçada/Overhead`), `←+J` overhead com `projectileArmor`, `↓+J` baixo, `J` no ar e `Dash+J` (`dash_punch`).
- **Chute (`K` — `K`/`X` | Gamepad `B`):** golpe mais longo e lento que o soco; `K→K→K` (com wall bounce no final), `J→J→K` gancho lançador (`punch_3`), `→+K` empurrão, `↓+K` rasteira, `K` no ar e `Dash+K` (`dash_kick`).
- **Especial (`S` — `L`/`C` | Gamepad `Y`):** no chão sempre executa o especial característico do lutador mesmo andando; `↓+S` executa antiaéreo (invulnerável a ataques aéreos) ou golpe de recuo/utilidade específico do lutador.
- **Ação Única (`U` — `I`/`V` | Gamepad `L1` | Touch botão ciano):** habilidade assinatura (Drive) exclusiva de cada um dos 18 lutadores (parry ativo, detonação de armadilha, comando do Sapo Dourado, agarrão de comando, investida com armadura, divekick/dash, boia-armadilha ou carga do Mini Burnout).
- **EX (`O` ou `L+I` | Gamepad `R2` | Touch botão vermelho vira dourado entre 50% e 99%) e Combo Breaker (Burst):** consome `50%` de barra (`EX_METER_COST = 50`) para executar a versão amplificada da Ação Única; pressionado enquanto apanha (`hurt` ou `juggle`), dispara **COMBO BREAKER!!**, gastando `50%` de barra para repelir o atacante e resetar o neutro.
- **Throws 2.0 (`J+K` | Gamepad `B+Y` | botão `AGR` no touch), Clinch e Grab Tech:**
  - **Forward Throw (`J+K`):** puxa o rival colado, ergue com arco físico e arremessa em hard knockdown.
  - **Back Throw (`←+J+K`):** gira o rival 180° por cima da cabeça trocando de lado (útil para sair do canto).
  - **Air Throw (`J+K` no ar):** disponível para `Pedro Ivo`, `Pedro Evil`, `Caça F-50`, `Tijolo` e `Nando & Teen`; crava o alvo no chão com **Ground Bounce**.
  - **Clinch com Follow-up (`Stalin-Vargas`, `Grande Líder` e `Pavanaton`):** prende o alvo por `36` ticks (`clinch_hold`) aceitando `J` (**Clinch Porradão** com Wall Bounce), `K` (**Clinch Launcher** para juggle), `L` (**Clinch Slam** com Ground Bounce) ou arremesso padrão ao expirar. O Expurgo de perto (`U`) do Stalin-Vargas entra em `clinch_hold` não-techável.
  - **Grab Tech:** apertar `J+K` / `B+Y` nos `9` primeiros ticks de `grabbed` (quando techável) dispara `GRAB TECH!!`, anulando o dano e afastando ambos.
- **Provocar (`T` | Gamepad `L2`)** e **Ultimate (`Espaço`/`U` | Gamepad `R1` com barra em `100%`)**.
- **Rota de cancelamento, Reverse Beat, Proration e Ground Bounce:**
  - Fluxo de cancelamento em hit: `Normal → Target → Ação Única (U) → Especial (S/↓S) → EX (50%) → Ultimate (100%)`.
  - **Reverse Beat limitado:** permite cancelar `K → P` na defesa uma vez por sequência (`usedReverseBeat`) para criar pressão segura sem loop infinito.
  - **Proration por starter e Counter-Hit:** iniciar combo com golpe leve (`P`, `↓P`, agarrão) aplica proration inicial de `80%`; iniciar com golpe médio/pesado/especial/único mantém `100%`; acertar durante o startup de um ataque inimigo dispara **COUNTER HIT!!** (`110%` de proration + `+4` ticks de hitstop). Cada hit seguinte reduz `14%` até o piso de `30%`.
  - **Juggle, Ground Bounce e Wakeup:** lançadores (`punch_3`, `special_down`, boia-armadilha, detonações de fumaça/mate, Clinch `K`) colocam o alvo em `juggle` (máximo `3` hits no ar com gravidade crescente). Golpes com `groundBounce` (Air Throw e Clinch `L`) quicam o alvo uma vez no chão (`GROUND BOUNCE!!`) reabrindo combo antes do `wakeup` com `12` ticks de invulnerabilidade.

## Defesa (Hold-Back-to-Block), Parry Ativo, Super Armor e Clash

- Segurar para trás em pé defende golpes altos, médios e **overheads** (`overhead`, `air_punch`, `jump_kick`).
- Segurar abaixado + para trás defende golpes baixos (`crouch_punch`, `crouch_kick`, ondas baixas e manada), mas **é quebrado por overheads e agarrões**.
- **Parry Ativo (`U` de `brasao_armas`, `crepe` e `deputado_reels`):** substitui os antigos escudos automáticos passivos. O lutador entra em `counter_stance` (`18` ticks ativos; `24` no EX) e só anula + contra-ataca se o golpe acertar dentro da janela ativa.
- **Super Armor:** golpes pesados e avanços de `stalin_vargas`, `grande_lider`, `pavanaton`, `tijolo` (`U`) e `capitao_burnout` (`↓+S`) possuem `armorHits` (absorvem hits não-Ultimate e não-rasteira sofrendo `45%` do dano).
- Golpe defendido aplica o `chipRatio` do porte do atacante (mínimo `1`, nunca derruba abaixo de `1 HP`), `hitstop = 3`, `45%` do knockback e concede `+4` de barra ao defensor e `+2` ao atacante (`0` se vier de Ultimate).
- **Projectile Clash:** projéteis normais de lados opostos se anulam no ar (`CLASH!`); projéteis de Ultimate (`isSuper`) e `Vento da Sibéria` (`destroyProjectiles`) atravessam e destroem projéteis normais.
- Partículas de impacto, `hitBursts`, popups numéricos (`-<dmg>`) e `"DEFENDEU! -<chip>"` nascem sempre na posição do defensor.

## Economia de Barra, Hyper Clash e Telegraphs

- **Economia de barra (`MAX_METER = 100`):** hit leve `+8`, hit pesado `+12`, hit sofrido `+8`, defesa `+6`/`+3`. **Golpes de Ultimate dão `0` de barra ao atacante.** A barra de P1 no HUD marca a divisão de `50%` indicando `EX` disponível.
- **Taunt interrompível:** toda carga de barra/fúria via provocação (`Pedro +15`, `Grande Líder +28`, `Stalin-Vargas +24 + Fúria 4s`, demais `+14`) exibe barra de carregamento sobre a cabeça e só é entregue ao terminar a animação; bater durante a pose cancela o ganho (`TAUNT INTERROMPIDO!`).
- **Super Freeze e Hyper Clash:** ativar Ultimate trava a arena durante o cut-in (`58` ticks) e concede `18` ticks de invulnerabilidade. Se o oponente com barra cheia apertar Ultimate durante o cut-in do rival, dispara **HYPER CLASH!!**: cancela a Ultimate com explosão simétrica, devolve `50%` de barra para ambos e retorna ao neutro.
- **Especiais anti-spam:** especiais de CPU têm `8` ticks de startup interrompível (`COUNTER!!`), cooldown de `135` ticks (leves) ou `185` ticks (pesados), e limite estrito de `MAX_ACTIVE_SPECIAL_PROJECTILES = 2` por lado.
- **Telegraphs obrigatórios (`state.telegraphs`):** ataques fora da tela, bombas aéreas, investidas laterais e facadas diagonais desenham primeiro uma linha pontilhada animada antes do impacto.
- **Indicadores visuais no HUD:** pílulas abaixo das barras exibem `FÚRIA +35%`, `CONGELADO`, `CHOQUE CARREGADO` e `INVERTIDO` (de forma bidirecional conforme o lado atingido).
- **Partida:** melhor de 3 rounds (`2` vitórias), relógio de `99s` por round. Ao zerar o HP ocorre `K.O.!!` com `hitstop = 14`; ao zerar o tempo vence quem tiver mais HP.

## Mecânicas especiais de chefes e modo Hardcore

- **Interferências do Grande Líder (exclusivo do modo Hardcore):** nas lutas do capítulo **Olavismo**, o Grande Líder pode disparar uma facada diagonal telegrafada pelas costas de P1; nas lutas do capítulo **Esquerdismo**, pode fortalecer a energia de P2 (`+18 ULT`, `+8 HP`, fúria `2,5s`) via diálogo/chat.
- **W.O. do Capitão Burnout (exclusivo do modo Arcade):** no Modo Arcade, ele recua e defende sem atacar enquanto a Cacatua aparece nos balões pedindo paz até o evento externo em que o Grande Líder invade a call gritando `"SECTÁRIO!!"`, dispara chuva de facas (`510` ticks / `8,5s` sincronizada com `wo_sectario.mp3`) e encerra a luta por W.O. Em **X1 Franco** e **Testes**, o Capitão Burnout usa seu kit jogável completo (`S`, `U`, `↓+S`, `ULT`).
- **Rachar Tudo (Grande Líder):** funciona para qualquer lado (`p1` ou `p2`). Parte a tela em duas metades com aberração cromática, inverte controles imediatamente e bloqueia Especial/EX/Ultimate do alvo durante o racha; quando o alvo é P1, abre o QTE de `95` ticks exigindo `4` toques em soco ou ultimate (`J`/`Z`/`Espaço`, controle ou touch). Completar anula o racha e contra-ataca com `12` de dano; falhar causa `14` de dano e mantém controles invertidos por `240` ticks (`4s`).
- **Mini Burnout interrompível (`U` do Pikachu do Grande Líder):** funciona para qualquer lado (`owner`), invocando o mini Capitão Burnout para tomar facada nas costas (`+18 ULT`, `+8 HP`, fúria `2,5s` e estado `CHOQUE CARREGADO` no próximo `S`); bater no dono antes da facada cancela o bônus (`FACADA INTERROMPIDA!`).
- **Expurgo Ideológico (`U` de perto) e Vento da Sibéria (`S`) de Stalin-Vargas:** a curta distância aplica agarrão de comando indefensável (`17` de dano); à distância dispara raio de gelo que destrói projéteis normais e congela por `48` ticks (`0,8s`).

## Modo Briga de Rua — Vale do Nilo (Beat 'em Up 2.5D)

- **Estrutura:** 4 zonas sequenciais de scroll horizontal (`960px` por zona, `3840px` totais) com câmera travada durante cada onda, avanço com indicador `GO! →` na borda direita e faixa de movimento em profundidade (`Y` entre `365` e `504`).
- **Pulo 2.5D e efeitos compartilhados:** `A` no controle (ou `I`/`Shift` no teclado) salta no eixo vertical `Z` desviando de golpes no chão e permitindo voadora aérea (`jump_kick`). Projéteis de energia, moedas giratórias, partículas, hitstop e afterimages compartilham o mesmo renderizador de FX (`render/fx.ts`) do modo 1v1.
- **Progressão, mapa e pausa:** o Modo Luta e a Briga de Rua compartilham o componente de mapa animado (`CampaignMapOverlay`) com o retrato do Pedro Ivo caminhando entre os nós, zoom no cursor e botão de centralização (`Z`). `Esc` (teclado) ou `Start` (controle) abre o menu de pausa sem encerrar a partida. Todos os menus e abas são navegáveis por teclado (`Q`/`E`, `Tab`, setas, `Enter`, `Esc`), controle (`L1`/`R1`, D-Pad/Stick, `A`/`B`) e touch.
- **Aprimoramentos e checkpoint:** após cada uma das 3 primeiras zonas, o jogador escolhe um de dois aprimoramentos (dano físico `+15%`, vida máxima `+30`, recarga `-20%` ou dano especial `+25%`), recuperando parte do HP e salvando checkpoint local (`platform/brawler-checkpoint.ts`).
- **Telegraph de chefes:** inimigos e chefes (`Grande Líder` na Zona 3 e `Pavanaton` na Zona 4) exibem zonas de aviso no chão antes de ataques em área e faixas de aviso antes de projéteis.

## Modo Testes (Sala Branca)

- **Acesso e seleção:** acessível como 4º modo no carrossel de `JOGAR`, compartilhando o seletor unificado estilo SF6 (`FighterSelectPanel`) com o `X1 Franco` (grade central única com cursores `1P` azul e `2P` vermelho, fichas laterais frente a frente e modal de configuração de dificuldade/espantalho após confirmar os lutadores). Na Sala de Testes todos os 18 lutadores (incluindo `Pedro Evil Dourado`) ficam livres.
- **Regras da sala:** fixa o cenário `training` (Sala Branca), inicia direto em `fight` sem introdução, mantém relógio infinito (`∞` no HUD), desativa K.O., W.O. do Capitão Burnout e interferências do Grande Líder, e regenera automaticamente HP e barra de Ultimate (`MAX_METER`) após `75` ticks de pausa entre combos.
- **Pausa de treino:** o menu de pausa inclui atalhos para alternar a postura do espantalho, reiniciar posições (`resetTrainingPositions`) e trocar personagem sem voltar ao menu principal.
