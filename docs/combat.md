# Regras de Combate

## Arena e física

- Resolução lógica da arena: `960×540`, chão em `GROUND_Y = 480`, limites horizontais `[58, 902]`.
- Gravidade de `0.84` por tick; distância mínima de separação entre lutadores de `62px` quando a diferença vertical é menor que `92px`.
- Multiplicador de HP dos oponentes por dificuldade: Fácil `0.85×`, Normal `1.0×`, Hardcore `1.18×`.
- Taxa de reação da IA por dificuldade: Fácil `0.55×`, Normal `1.0×`, Hardcore `1.35×`.

## Defesa (Hold-Back-to-Block)

- Segurar para trás em pé defende golpes altos e médios.
- Segurar abaixado + para trás defende golpes baixos (`crouch_punch`, `crouch_kick`, ondas de choque e manada).
- Golpe defendido causa **18% de chip damage** (`Math.max(1, Math.round(dmg * 0.18))`), nunca derruba o defensor abaixo de `1 HP`, aplica `45%` do knockback e concede `+6` de barra ao defensor e `+4` ao atacante.

## Golpes, barra e K.O.

- **Pedro Ivo:** Soco (`J`/`Z`, `↓+J` baixo), Chute (`K`/`X`, `↓+K` rasteira, `↑+K` voadora), Especial/Xingamento (`L`/`C`), Provocar (`T`, `+14` barra), Ultimate (`Espaço`/`U`/`V` com barra em `100`).
- **Dano base corpo a corpo:** soco `7`, rasteira `10`, chute/voadora `11`. Em estado de fúria (`furyTimer > 0`), o dano aumenta `35%`.
- **Partida:** melhor de 3 rounds (`2` vitórias), relógio de `99s` por round. Ao zerar o HP ocorre `K.O.!!` com `hitstop = 14`; ao zerar o tempo vence quem tiver mais HP.

## Mecânicas especiais de chefes

- **W.O. do Capitão Burnout:** ao cair para `<= 65%` de HP ou após `450` ticks (`7,5s`) de luta, o Grande Líder cai na arena gritando `"SECTÁRIO!!"`, o Capitão Burnout se rende com bandeira branca e Pedro vence a partida por W.O.
- **Rachar Tudo (Grande Líder):** o Grande Líder carrega barra `1.75×` mais rápido (além de ganho passivo) e prioriza rachar a tela. O racha inverte esquerda/direita imediatamente, bloqueia Xingar e Ultimate do Pedro Ivo enquanto ativo e abre um QTE de `95` ticks exigindo `4` toques em soco ou ultimate (`J`/`Z`/`Espaço`, controle ou touch). Completar anula o racha e contra-ataca com `12` de dano; falhar causa `14` de dano e mantém controles invertidos por `240` ticks (`4s`).
- **Banimento para Sibéria (Stalin-Vargas):** projétil de gelo que congela o alvo por `85` ticks caso acerte sem defesa.
- **Fúria Histórica (Stalin-Vargas):** taunt que concede `+30` de barra e `+35%` de dano por `260` ticks.

## Modo Briga de Rua — Vale do Nilo (Beat 'em Up 2.5D)

- **Estrutura:** 4 zonas sequenciais de scroll horizontal (`960px` por zona, `3840px` totais) com câmera travada na tela durante cada onda, avanço com indicador `GO! →` na borda direita e faixa de movimento em profundidade (`Y` entre `365` e `504`).
- **Pulo 2.5D e efeitos compartilhados:** `A` no controle (ou `I`/`Shift` no teclado) salta no eixo vertical `Z` desviando de golpes no chão e permitindo voadora aérea (`jump_kick`). Projéteis de energia, moedas giratórias, partículas, hitstop e afterimages compartilham o mesmo renderizador de FX (`render/fx.ts`) do modo 1v1.
- **Progressão, mapa e pausa:** tanto o Modo Arcade quanto a Briga de Rua compartilham o mapa animado de campanha (`CampaignMapOverlay`) com o retrato do Pedro Ivo caminhando entre os pontos. `Esc` (teclado) ou `Start` (controle) abre o menu de pausa (`Continuar`, `Reiniciar`, `Configurar`, `Voltar ao Menu`) congelando a simulação sem encerrar a partida. Todos os menus e overlays são navegáveis por teclado e controle.
- **Aprimoramentos e checkpoint:** após cada uma das 3 primeiras zonas, o jogador escolhe um de dois aprimoramentos (dano físico `+15%`, vida máxima `+30`, recarga `-20%` ou dano especial `+25%`), recuperando parte do HP e salvando checkpoint local (`platform/brawler-checkpoint.ts`).
- **Telegraph de chefes:** inimigos e chefes (`Grande Líder` na Zona 3 e `Pavanaton` na Zona 4) exibem zonas de aviso no chão antes de ataques em área (`SECTÁRIO!`, `TEORIA DO ÚTERO!`) e faixas de aviso antes de projéteis.
