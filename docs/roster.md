# Roster, Capítulos do Modo Luta e Cenários

## Elenco Unificado (18 Lutadores Jogáveis)

Todos os **18 lutadores** (`FighterId` em `apps/game/src/game/roster.ts`) compartilham o mesmo perfil unificado (`getFighterProfile`), com `playableHp` balanceado (`94..138 HP`), Especial (`S`), Antiaéreo/Utilidade (`↓+S`), Ação Única (`U`), EX (`50%`) e Ultimate (`100%`).

- No **Modo Arcade** e **Briga de Rua**, o jogador atua com **Pedro Ivo** ou **Pedro Evil Dourado** (desbloqueado permanentemente ao zerar o Arcade na dificuldade **Hardcore**).
- No **X1 Franco (Luta Rápida)**, o jogador pode escolher **qualquer um dos 18 lutadores** como P1 (respeitando o bloqueio do Pedro Evil até zerar no Hardcore) contra qualquer um dos 16 oponentes.
- Na **Sala de Testes**, **todos os 18 lutadores** ficam livres imediatamente como P1 para treinar combos, botões `U`/`EX` e setups.

### Protagonistas da Campanha

- **Pedro Ivo** (`pedro.png` + `pedro_extra.png`, `115 HP`, porte `Médio`, arquétipo `Shoto`, velocidade `4.9`).
  - **Especial (`S`):** 12 xingamentos com clipe de voz próprio e orbe de energia; **`↓+S`:** antiaéreo `Calma é o Caralho!!`.
  - **Ação Única (`U`):** **Corte de Live** — avanço veloz para estender combos (`EX`: versão rápida com armadura).
  - **Ultimate (`Espaço`):** **Martelo do Ban!!** — cut-in estilo arcade, martelada de curta distância com wall bounce e sequência de 3 projéteis de banimento.
- **Pedro Evil Dourado** (`pedro_evil.png` + `pedro_evil_extra.png` + `pedro_evil_portrait.jpg` + atlas `fx/golden_frog.png`, desbloqueável ao zerar o Arcade no **Hardcore**).
  - **Companheiro — Magnânimo Sapo Dourado (`game/golden-frog.ts`):** acompanha seu dono (`owner`), dispara ataque de língua autônomo quando o rival entra no alcance e acumula sua barra **SAPO (`0..100%`)** no HUD.
  - **Ação Única (`U` / `↓+U`):** comanda o Sapo Dourado manualmente (`Linguada da Clareza` ou `Esmague, Sapo Dourado!` com salto esmagador; no `EX` esmaga com força total).
  - **Especial (`S`):** **Raio da Clareza!!** (15 falas com voz própria em `public/audio/pedro_evil/`); **`↓+S`:** **Ascensão da Clareza** (`+10%` na barra do Sapo).
  - **Ultimate (`Espaço`):**
    - **Barra SAPO < 100% (`MAGNÂNIMO SAPO DOURADO!!`):** cut-in com berro (`ahhhh.mp3`), avanço do Sapo gigante + Raio da Clareza e `+20%` na barra do Sapo.
    - **Barra SAPO em 100% (`SHUN GOKU SAPO!!`):** agarrão de comando de médio alcance (`<= 420px`, pulável) estilo _Shun Goku Satsu_ — monta no Sapo, escurece a arena com 12 impactos e kanjis (`明晰`, `神`, `蛙`) e aplica **K.O. instantâneo** no round!

O progresso da campanha Arcade (`aif_arcade_save_v1`) e desbloqueios são salvos separadamente em `localStorage`. O carrossel infinito da tela `JOGAR` exibe 1 modo em destaque no centro (`Modo Arcade`, `X1 Franco`, `Briga de Rua`, `Testes`) com os adjacentes nas laterais. O menu principal inclui ainda o **Acervo** (`Falas`, `Músicas`, `Personagens`, `Cenários` e `Props`). Para playtest, digitar `puta` no chat abre o **Debug Menu** no lugar do chat.

## Modo Arcade (1v1) — 6 Capítulos (16 oponentes + slots `?` Em Breve)

O Modo Arcade percorre o mapa panorâmico (`2400×640`) com dificuldade travada ao iniciar a campanha; clicar em qualquer inimigo exibe seu dossiê lateral (`Sobre` + `Ataques`). Na tabela abaixo, `HP` indica o valor de Arcade (e `P1` o HP balanceado quando escolhido como lutador jogável):

| Cap.                           | Cód. | Oponente                       | Porte   | Arquétipo    | Cenário        | HP (P1)   | Especial (`S`)                  | Ação Única (`U`)                              | Ultimate (`100%`)                                         |
| ------------------------------ | ---- | ------------------------------ | ------- | ------------ | -------------- | --------- | ------------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| **1. Olavismo**                | 1a   | Velho Fascista Morto           | Médio   | Sacana       | Olavismo       | 96 (104)  | Baforada Filosófica (nuvem)     | Fio Vermelho (detona nuvem / planta)          | **A Grande Conspiração** (3 tentáculos telegrafados)      |
| **1. Olavismo**                | 1b   | Nando Moura & Nando Moura Teen | Médio   | Doidão       | Olavismo       | 106 (108) | Mustang da Shopee (rasteiro)    | Cavalinho Overhead / Finta Baixa (`↓+U`)      | **Turnê do Mustang** (ida rasteira + volta aérea)         |
| **2. Oportunismo de Direita**  | 2a   | Brasão de Armas                | Médio   | Baiteiro     | Olavismo       | 114 (114) | Fonte: Confia no Pai (tomo)     | **Não Existiu!** (parry ativo)                | **A História Não Contada** (`+10 HP` + golpe wall bounce) |
| **3. Bolsonarismo**            | 3a   | Pavanaton — Faraó do Capital   | Grande  | Insuportável | Vale do Nilo   | 126 (130) | Moeda do Faraó (quica 1×)       | Pirâmide Blindada (avanço + Armor)            | **Teoria do Útero** (onda dourada + moedas em arco)       |
| **3. Bolsonarismo**            | 3b   | Deputado Reels                 | Médio   | Zoner        | Olavismo       | 112 (108) | Jato de Bosta (projétil)        | **Gravando Reels** (parry ativo)              | **Palanquinho da Peruca** (3 ondas baixo/alto/baixo)      |
| **4. Esquerdismo**             | 4a   | Tijolo da Revolução            | Médio   | Gente Ruim   | Esquerdismo    | 98 (106)  | Tijolada Voadora (rushdown)     | Modo Muro (investida + Armor)                 | **TCHHHHIIIIIO!!** (Cacatua Gigante telegrafada)          |
| **4. Esquerdismo**             | 4b   | Chimarrão da Revolução         | Médio   | Sacana       | Esquerdismo    | 100 (106) | Erva-Mate 80°C (poça armada)    | Sopro na Bomba (detona gêiser / recua)        | **Chimarreada a 80°C** (explosão + onda rasteira)         |
| **4. Esquerdismo**             | 4c   | Caça F-50                      | Médio   | Zoner        | Esquerdismo    | 106 (106) | Míssil Based (linha reta)       | Rasante Supersônico (chão ou ar)              | **Corredor Based** (voo + 3 bombas telegrafadas)          |
| **4. Esquerdismo**             | 4d   | Krupskaiaboladona              | Pequeno | Rasteiro     | Esquerdismo    | 102 (100) | Nota de Repúdio (onda curta)    | Exposed no Fio (avanço evasivo)               | **Thread de 99 Tweets** (feixe sônico 3×)                 |
| **4. Esquerdismo**             | 4e   | Stalin_Kawaii_2007             | Pequeno | Pentelho     | Esquerdismo    | 94 (94)   | Teclado RGB Bumerangue          | Passo RGB (dash) / Divekick UwU (ar)          | **Ratio + L** (dash + rajada curta RGB)                   |
| **5. Covardismo**              | 5a   | Capitão Burnout                | Médio   | Frouxo       | Covardismo     | 124 (108) | Vamos Contextualizar (X1)       | Tropeção Acidental (X1)                       | **W.O. Reverso** (X1) / **Evento W.O.** (Arcade)          |
| **6. Oportunismo de Esquerda** | 6a   | Crepe                          | Médio   | Baiteiro     | Praça Vermelha | 148 (112) | Panfleto do Líder (arco)        | **Autocrítica Preventiva** (parry ativo)      | **Ouroboros Mamatório** (vórtice + explosão)              |
| **6. Oportunismo de Esquerda** | 6b   | Pikachu do Grande Líder        | Pequeno | Pentelho     | Praça Vermelha | 138 (100) | Indignação Seletiva (raio)      | Mini Burnout (carga + choque EX)              | **Volt Tackle do Purismo** (3 descargas alternadas)       |
| **6. Oportunismo de Esquerda** | 6c   | Pescador da MMT                | Médio   | Zoner        | Praça Vermelha | 144 (116) | Anzol Fisgador (puxão)          | Boia-Armadilha MMT (máx. 1 no chão)           | **Maré da Pescaria** (onda + 2 fisgadas + peixões)        |
| **6. Oportunismo de Esquerda** | 6d   | Grande Líder                   | Grande  | Gente Ruim   | Praça Vermelha | 158 (132) | Onda Sectária (projétil pesado) | Rache Imediatamente! (avanço + Armor)         | **Rachar Tudo!!** (tela partida + QTE)                    |
| **6. Oportunismo de Esquerda** | 6e   | Stalin-Vargas (Chefe Final)    | Grande  | Taporra      | Praça Vermelha | 175 (138) | Vento da Sibéria (gelo + clash) | Expurgo Ideológico (agarrão!) / Ombrada Armor | **A Grande Conciliação** (onda + 2 tanques BNDES)         |

## Padrão de Spritesheet (`4×4`, 16 poses + Extras)

Todos os 18 lutadores usam o spritesheet base unificado `4×4` quadrado (`1024×1024`, `2048×2048` ou superior — PNG com canal alfa transparente em `apps/game/public/sprites/fighters/`, personagem olhando para a direita `→`). Lutadores com moveset estendido (`pedro`, `pedro_evil`, `deputado_reels`, `pikachu`, `f50`, `pavanaton`, `pescador_mmt`, `grande_lider`, `stalin_vargas`) também possuem folha complementar `<id>_extra.png` (`4×4`, mapeada em `apps/game/src/game/animation.ts`). A renderização é agnóstica à resolução (`naturalWidth / 4`), e o build de produção converte os arquivos de `dist/` para WebP RGBA mantendo a resolução nativa sem alterar os originais em `public/`. Referência visual: [`spritesheet-template-4x4.png`](spritesheet-template-4x4.png).

- **Linha 1 (Base & Walk Cycle `[1, 2, 3, 2]`):** `#0` `idle` • `#1` passo frente • `#2` passagem • `#3` passo alternado
- **Linha 2 (Ar & Defesa):** `#4` `jump` (pulo neutro, sem golpe) • `#5` `jump_kick` (voadora) • `#6` `block` • `#7` `crouch` / `crouch_block`
- **Linha 3 (Ataques):** `#8` `punch` • `#9` `kick` • `#10` `crouch_punch` / `crouch_kick` (rasteira) • `#11` `special`
- **Linha 4 (Super & Reações):** `#12` `super` • `#13` `hurt` • `#14` `ko` • `#15` `win` / `taunt`

**Regras obrigatórias de arte e qualidade (validadas por `tests/e2e/sprites.spec.ts`):**

- **Fonte original preservada em Git LFS:** `apps/game/public/` guarda sempre os PNGs/JPGs originais em resolução máxima; otimizações de entrega (WebP/MozJPEG) acontecem exclusivamente em `dist/` no `pnpm build`.
- **Partículas, projéteis e props ficam fora do spritesheet:** efeitos extras são desenhados em `render/entities.ts`, `render/fx.ts` e nos 8 atlases compartilhados em `sprites/fx/` (`cacatua.png`, `golden_frog.png`, `fx_powers.png`, `fx_props.png`, `vfx_melee.png`, `vfx_impacts.png`, `vfx_aoe.png`, `vfx_motion.png`). Detalhes completos de resolução, âncoras e pipeline em [`assets.md`](assets.md).
- **Portraits unificados (`4×4` + dedicados):** os 16 lutadores base compartilham `public/sprites/portraits.png` (`4×4` quadrado); Pedro Evil Dourado (`public/sprites/pedro_evil_portrait.jpg`) e Deputado Reels (`public/sprites/deputado_reels_portrait.jpg`) usam portraits dedicados.
- **Fundo 100% transparente e sem sobras:** zero fundo branco/chroma-spill, bordas com anti-alias suave e sem fragmentos invadindo células vizinhas.
- **Alinhamento proporcional:** poses de chão alinhadas de forma consistente na linha de base (`84%..99.5%` da altura da célula, variação máxima `<= 8%`) e poses aéreas (`#4` e `#5`) elevadas (`<= 95%` da célula).

## Cenários (6 arenas)

Todos os cenários ilustrados ficam em `public/stages/<arena>/background.{png,jpg,jpeg,webp}` (formato agnóstico na origem, convertidos para `background.webp` no build e servidos via `STAGE_URLS`) e operam no espaço físico de `1260×540` com **câmera unificada de mundo real** (`state.cameraX` em `physics.ts` + `-renderCamX` em `render/renderer.ts` e `render/stage.ts`): cenário, lutadores e entidades compartilham a mesma coordenada de piso, eliminando deslizamento quando um lutador se move. As camadas ambientais animadas podem ser alternadas ao vivo pelo botão `FX PALCO` no profiler:

- **Olavismo (`olavismo`):** escritório escuro em `public/stages/olavismo/background.*` com camada animada `anim.png` (lâmpada oscilante e fumaça de cachimbo) e poeira.
- **Vale do Nilo (`nile`):** panorama `public/stages/vale_do_nilo/background.*` (`21:9`) com água do rio animada via ondas horizontais em tempo real + reflexos solares, areia ao vento e **cameo animado do Pescador da MMT** sentado na margem do rio pescando (presente no 1v1 e com parallax no modo Briga de Rua).
- **Esquerdismo (`esquerdismo`):** panorama `public/stages/esquerdismo/background.*` (`21:9`) com camada animada `anim.png` (faixas vermelhas tremulando entre os pilares do DCE), brilho RGB pulsante nos PCs, caça F-50 cruzando o céu e panfletos voando.
- **Covardismo (`covardismo`):** panorama `public/stages/covardismo/background.*` (`21:9`) com camada animada `anim.png` (bateria crítica piscando no monitor da direita e vapor subindo das canecas de café), chuva na janela, letreiro piscante e equalizador de áudio.
- **Praça Vermelha (`kremlin`):** panorama `public/stages/praca_vermelha/background.*` (`21:9`) com camada animada `anim.png` (bandeiras do Brasil e soviética tremulando nos mastros), holofotes cruzados e partículas caindo.
- **Sala Branca (`training`):** grade arquitetônica minimalista desenhada diretamente no Canvas 2D.
