# Roster, Capítulos do Modo Luta e Cenários

## Personagens Jogáveis

- **Pedro Ivo** (`pedro.png`, spritesheet `4×4` de `256×256` por célula, `115 HP`, porte `Médio`, arquétipo `Shoto`, velocidade `4.9`).
  - 12 xingamentos sorteados no especial (`L`), cada um sincronizado com seu clipe de voz e orbe de energia, além de despedidas de vitória com voz própria e frase de vitória específica contra cada oponente.
  - Ultimate **BANIDO DA LIVE** com cut-in estilo arcade e sequência de 3 projéteis de banimento.
- **Pedro Evil Dourado** (`pedro_evil.png` + `pedro_evil_portrait.jpg` + atlas `fx/golden_frog.png`, desbloqueável permanentemente ao zerar a Campanha Arcade na dificuldade **Hardcore**).
  - **Companheiro autônomo — Magnânimo Sapo Dourado:** entidade própria na simulação `60 Hz` (`game/golden-frog.ts`) que acompanha o Pedro Evil mantendo zona morta de distância (só salta quando fica longe), dispara **ataque autônomo de língua** quando o oponente entra no alcance (dano + hitstun + recarga da própria barra) e acumula sua própria barra **SAPO (`0..100%`)** no HUD sem gastá-la sozinho.
  - Provocação (`T`): sorteia entre 5 provocações com áudio dedicado em `public/audio/pedro_evil/` (`clareza`, `kakakakakaka`, `financiamento`, `bruno`, `pai`) e carrega `+15%` na barra do Sapo.
  - Especial (`L` — **RAIO DA CLAREZA!!**): dispara o raio dourado (`clarity_bolt`) alternando 15 falas com voz própria em `public/audio/pedro_evil/`.
  - Ultimate (`Espaço`):
    - **Com barra SAPO < 100% (`MAGNÂNIMO SAPO DOURADO!!`):** cut-in com berro (`ahhhh.mp3`), invoca o Sapo Dourado gigante (`golden_frog`) cruzando a arena acompanhado de 2 raios da clareza e `+20%` na barra do Sapo.
    - **Com barra SAPO em 100% (`明晰 • SHUN GOKU SAPO!!`):** finalização instantânea estilo _Shun Goku Satsu_ / _Ride-On King_ — Pedro Evil monta no Sapo Dourado e desliza imune a projéteis, a tela inteira escurece em blackout total com 12 impactos e kanjis japoneses (`明晰`, `神`, `蛙`) e termina com a pose triunfal montado no Sapo e **K.O. instantâneo** no round!
  - Selecionável no card do jogador do Mapa da Campanha, no **X1 Franco (Luta Rápida)** e na Briga de Rua após desbloqueado; progresso da campanha Arcade (`aif_arcade_save_v1`) e desbloqueios são salvos separadamente em `localStorage`. Ao selecionar **Modo Arcade** no carrossel de 3 modos (`Modo Arcade`, `X1 Franco (Luta Rápida)` e `Briga de Rua`), a dificuldade é escolhida apenas ao iniciar uma nova campanha (travada no mapa) e, havendo save ativo, oferece **Continuar** ou **Recomeçar** com aviso de perda de progresso. No **X1 Franco**, qualquer um dos 15 oponentes e a dificuldade podem ser escolhidos livremente a qualquer momento. O menu principal também inclui o **Acervo** (`Falas`, `Músicas` e `Personagens` com visualizador animado em loop estilo Lab, além de cenários e props). Para playtest, digitar `puta` no chat abre o **Debug Menu** no lugar do chat com opção de liberar/bloquear o personagem, encher ult, curar HP, dar K.O. instantâneo e pular fases.

## Modo Arcade (1v1) — 6 Capítulos (15 oponentes jogáveis + slots `?` Em Breve)

O Modo Arcade percorre o mapa panorâmico (`2400×640`) com dificuldade travada ao iniciar a campanha; clicar em qualquer inimigo exibe seu dossiê lateral (`Sobre` + `Ataques`). Slots `?` ficam visíveis nos capítulos em expansão e são pulados automaticamente na campanha. Para lutas avulsas com escolha livre de oponente e dificuldade, o jogo oferece o modo dedicado **X1 Franco (Luta Rápida)** no carrossel de modos.

| Cap.                           | Cód. | Oponente                       | Porte   | Arquétipo    | Cenário        | HP  | Passiva / Destaque                                                          | Especial(is)                                                         | Ultimate / Evento                                                      |
| ------------------------------ | ---- | ------------------------------ | ------- | ------------ | -------------- | --- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **1. Olavismo**                | 1a   | Velho Fascista Morto           | Médio   | Sacana       | Olavismo       | 96  | —                                                                           | Baforada Filosófica (nuvem tóxica / onda psicológica + cura)         | **A Grande Conspiração** (teia vermelha + rajadas negacionistas)       |
| **1. Olavismo**                | 1b   | Nando Moura & Nando Moura Teen | Médio   | Doidão       | Olavismo       | 106 | —                                                                           | Mustang da Shopee (carro de fibra + peças) / Solo da Indignação      | **Apocalipse do Mustang** (frota de 3 Mustangs de fibra)               |
| **2. Oportunismo de Direita**  | 2a   | Brasão de Armas                | Médio   | Baiteiro     | Olavismo       | 114 | **Escudo 7s (`Não Existiu!`)**: anula 1 golpe forte em guarda (`+10 ULT`)   | Fonte: Confia no Pai (tomos bibliográficos / cavaleiros)             | **A História Não Contada** (reescreve arena + carimbo de apagamento)   |
| **3. Bolsonarismo**            | 3a   | Pavanaton — Faraó do Capital   | Grande  | Insuportável | Vale do Nilo   | 126 | —                                                                           | Moeda do Faraó (moeda quicando / triângulo de 3 moedas)              | **Teoria do Útero** (chuva telegrafada de moedas de ouro)              |
| **4. Esquerdismo**             | 4a   | Tijolo da Revolução            | Pequeno | Gente Ruim   | Esquerdismo    | 98  | —                                                                           | Avanço Rushdown "Moggado" / Apoio Aéreo F-50 + livro _O Capital_     | **TCHHHHIIIIIO!!** (Cacatua Gigante telegrafada)                       |
| **4. Esquerdismo**             | 4b   | Chimarrão da Revolução         | Pequeno | Sacana       | Esquerdismo    | 100 | —                                                                           | Erva-Mate Fervente (80°C) / Roda do DCE (`-10 ULT`) / Chama o Tijolo | **Chimarreada Revolucionária** (mate + Tijolo + F-50)                  |
| **4. Esquerdismo**             | 4c   | Caça F-50                      | Médio   | Zoner        | Esquerdismo    | 106 | —                                                                           | Rajada dupla de mísseis F-50 / Bomba de Radar aérea telegrafada      | **Bombardeio BASED** (5 bombas aéreas telegrafadas + flood no chat)    |
| **4. Esquerdismo**             | 4d   | Krupskaiaboladona              | Pequeno | Rasteiro     | Esquerdismo    | 102 | —                                                                           | Nota de Repúdio no Megafone / Panfletagem do DCE                     | **Cancelamento em Massa** (threads + chuva de tweets telegrafada)      |
| **4. Esquerdismo**             | 4e   | Stalin_Kawaii_2007             | Pequeno | Pentelho     | Esquerdismo    | 94  | —                                                                           | Teclado RGB Voador / Spam no X (`Ratio + L + UwU`)                   | **Botnet UwU + Ratio** (rajada aérea telegrafada)                      |
| **5. Covardismo**              | 5a   | Capitão Burnout                | Médio   | Frouxo       | Covardismo     | 124 | Foge e defende sem bater enquanto a Cacatua pede paz nos cantos             | Live de 6 Horas                                                      | **W.O.** (`8,5s`): Grande Líder entra + chuva de facas nas costas      |
| **6. Oportunismo de Esquerda** | 6a   | O Crepe                        | Médio   | Baiteiro     | Praça Vermelha | 148 | **Escudo 7s (`Autocrítica`)**: bloqueia 1 golpe forte em guarda (`+10 ULT`) | Benção do Grande Líder / Passada de Pano / Ouroboros Mamatório       | **A Grande Convergência** (Pikachu + Pescador + Grande Líder + crepes) |
| **6. Oportunismo de Esquerda** | 6b   | Pikachu do Grande Líder        | Pequeno | Pentelho     | Praça Vermelha | 138 | **Escudo 7s (`Pureza`)**: bloqueia 1 golpe forte em guarda (`+10 ULT`)      | Indignação Seletiva / História Cabeluda / Desembarque / Mini Burnout | **Revolução Contra a Revolução** (chuva telegrafada de 5 raios)        |
| **6. Oportunismo de Esquerda** | 6c   | Pescador da MMT                | Médio   | Zoner        | Praça Vermelha | 144 | **Escudo 7s (`Adulto na Sala`)**: bloqueia 1 golpe forte (`+10 ULT`)        | Isca da MMT / Vídeo na Sequência (`+6 HP`) / Cacatua de apoio (`11`) | **Abstenção Consciente** (onda + 5 iscas telegrafadas + Cacatua)       |
| **6. Oportunismo de Esquerda** | 6d   | Grande Líder                   | Grande  | Gente Ruim   | Praça Vermelha | 158 | Taunt sem camisa carregável e interrompível (`+28 ULT`); Hardcore           | Avanço Rushdown "Rache Já!" / Onda Sectária                          | **Rachar Tudo** (tela partida em 2 + QTE) ou **Jogar o Gado**          |
| **6. Oportunismo de Esquerda** | 6e   | Stalin-Vargas (Chefe Final)    | Grande  | Taporra      | Praça Vermelha | 175 | Taunt Fúria Histórica interrompível (`+24 ULT` + `+35%` dano `4s`)          | Expurgo Ideológico (agarrão!) / Sibéria (`0,8s`) / Frente Patriótica | **Plano Quinquenal** (3 tanques + 7 bombas diagonais telegrafadas)     |

## Padrão de Spritesheet (`4×4`, 16 poses)

Todos os 17 lutadores (Pedro Ivo, Pedro Evil Dourado + 15 oponentes) usam o spritesheet unificado `4×4` quadrado (`1024×1024`, `2048×2048` ou superior — PNG com canal alfa transparente em `apps/game/public/sprites/fighters/`, personagem olhando para a direita `→`). A renderização é agnóstica à resolução (`naturalWidth / 4`), e o build de produção converte os arquivos de `dist/` para WebP RGBA mantendo a resolução nativa sem alterar os originais em `public/`. Referência visual: [`spritesheet-template-4x4.png`](spritesheet-template-4x4.png).

- **Linha 1 (Base & Walk Cycle `[1, 2, 3, 2]`):** `#0` `idle` • `#1` passo frente • `#2` passagem • `#3` passo alternado
- **Linha 2 (Ar & Defesa):** `#4` `jump` (pulo neutro, sem golpe) • `#5` `jump_kick` (voadora) • `#6` `block` • `#7` `crouch` / `crouch_block`
- **Linha 3 (Ataques):** `#8` `punch` • `#9` `kick` • `#10` `crouch_punch` / `crouch_kick` (rasteira) • `#11` `special`
- **Linha 4 (Super & Reações):** `#12` `super` • `#13` `hurt` • `#14` `ko` • `#15` `win` / `taunt`

**Regras obrigatórias de arte e qualidade (validadas por `tests/e2e/sprites.spec.ts`):**

- **Fonte original preservada em Git LFS:** `apps/game/public/` guarda sempre os PNGs/JPGs originais em resolução máxima; otimizações de entrega (WebP/MozJPEG) acontecem exclusivamente em `dist/` no `pnpm build`.
- **Partículas, projéteis e props ficam fora do spritesheet:** efeitos extras são desenhados em `render/entities.ts`, `render/fx.ts` e nos atlases compartilhados (`sprites/fx/atlas.png`, `sprites/fx/specials.png`, `sprites/fx/props_extra.png`, `sprites/fx/powers_v2.png`, `sprites/fx/golden_frog.png`).
- **Portraits unificados (`4×4` + desbloqueáveis):** os 16 lutadores base compartilham `public/sprites/portraits.png` (`4×4` quadrado); Pedro Evil Dourado usa portrait dedicado `public/sprites/pedro_evil_portrait.jpg`.
- **Fundo 100% transparente e sem sobras:** zero fundo branco/chroma-spill, bordas com anti-alias suave e sem fragmentos invadindo células vizinhas.
- **Alinhamento proporcional:** poses de chão alinhadas de forma consistente na linha de base (`84%..99.5%` da altura da célula, variação máxima `<= 8%`) e poses aéreas (`#4` e `#5`) elevadas (`<= 95%` da célula).

## Cenários (6 arenas)

Todos os cenários ilustrados incluem **parallax suave horizontal e vertical** (acompanhando o deslocamento lateral e o pulo dos lutadores com overscan de `6%` sem expor bordas) e camadas ambientais animadas em `render/stage.ts` (alternáveis ao vivo pelo botão `FX PALCO` no profiler):

- **Olavismo (`olavismo`):** escritório escuro em `public/stages/olavismo/background.jpg` com lâmpada cintilante, poeira e fumaça de cachimbo.
- **Vale do Nilo (`nile`):** panorama `public/stages/vale_do_nilo/background.webp` com sol pulsante, areia ao vento e **cameo animado do Pescador da MMT** sentado na margem do rio pescando (presente no 1v1 e com parallax no modo Briga de Rua).
- **Esquerdismo (`esquerdismo`):** cenário `public/stages/esquerdismo/background.jpg` com brilho RGB pulsante, caça F-50 cruzando o céu e panfletos voando.
- **Covardismo (`covardismo`):** estúdio de live `public/stages/covardismo/background.jpg` com chuva na janela, letreiro piscante, equalizador de áudio e fumaça de café.
- **Praça Vermelha (`kremlin`):** cenário `public/stages/praca_vermelha/background.jpg` com holofotes cruzados e partículas caindo.
- **Sala Branca (`training`):** grade arquitetônica minimalista desenhada diretamente no Canvas 2D.
