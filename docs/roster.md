# Roster, Capítulos do Modo Arcade e Cenários

## Jogador

- **Pedro Ivo** (`pedro.png`, spritesheet `4×4` de `256×256` por célula, `115 HP`, velocidade `4.9`).
- 12 xingamentos sorteados no especial (`L`), cada um sincronizado com seu clipe de voz e orbe de energia, além de despedidas de vitória com voz própria.
- Ultimate **BANIDO DA LIVE** com cut-in estilo arcade e sequência de 3 projéteis de banimento.

## Modo Arcade — Capítulos (4 capítulos, 10 batalhas)

Todos os 11 lutadores do jogo (Pedro Ivo + 10 oponentes) usam o spritesheet unificado `4×4` (16 poses de `256×256` com walk cycle alternado e pulo neutro dedicado).

| Capítulo           | Batalha | Oponente                       | Cenário padrão | HP base | Especial                                                        | Ultimate / Evento                                         |
| ------------------ | ------- | ------------------------------ | -------------- | ------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| **1. Olavismo**    | a       | Velho Fascista Morto           | Sala Branca    | 96      | Baforada Globalista (conspirações aleatórias)                   | **Curso do Além** (4 rajadas negacionistas)               |
| **1. Olavismo**    | b       | Nando Moura & Nando Moura Teen | Sala Branca    | 104     | Mustang Falso (carro de fibra de vidro batido)                  | **Mestres do Capitalismo** (frota de 3 Mustangs)          |
| **1. Olavismo**    | c       | Pavanaton — Faraó do Capital   | Sala Branca    | 108     | Moeda do Faraó (projétil giratório `$`)                         | **Teoria do Útero** (chuva de 4 moedas de ouro)           |
| **2. Esquerdismo** | a       | Tijolo da Revolução            | Praça Vermelha | 108     | Caça F-50 + livro _O Capital_                                   | **TCHHHHIIIIIO!!** (Cacatua Gigante)                      |
| **2. Esquerdismo** | b       | Caça F-50                      | Praça Vermelha | 112     | Rajada dupla de mísseis                                         | **Bombardeio BASED** (5 bombas + flood no chat)           |
| **2. Esquerdismo** | c       | Krupskaiaboladona              | Sala Branca    | 116     | Nota de Repúdio                                                 | **Cancelamento em Massa** (2 threads)                     |
| **2. Esquerdismo** | d       | Stalin_Kawaii_2007             | Sala Branca    | 120     | Ratio + L                                                       | **Cancelamento em Massa** (2 threads)                     |
| **3. Covardismo**  | a       | Capitão Burnout                | Sala Branca    | 124     | Live de 6 Horas                                                 | Sem ultimate; **W.O.** com entrada do Grande Líder        |
| **4. Oportunismo** | a       | Grande Líder                   | Sala Branca    | 158     | Acusações aleatórias + Taunt sem camisa (barra rápida)          | **Rachar Tudo** (inversão + bloqueio) ou **Jogar o Gado** |
| **4. Oportunismo** | b       | Stalin-Vargas (Chefe Final)    | Praça Vermelha | 165     | Banimento para Sibéria / Coletivização Total / Golpe Devastador | **Plano Quinquenal** (3 tanques + 7 bombas diagonais)     |

## Padrão de Spritesheet (`4×4`, 16 poses)

Referência visual com todas as 16 poses, linha de chão e linha aérea: [`spritesheet-template-4x4.png`](spritesheet-template-4x4.png) (`1024×1024`, células de `256×256`, PNG transparente, personagem sempre olhando para a direita `→`).

- **Linha 1 (Base & Walk Cycle `[1, 2, 3, 2]`):** `#0` `idle` • `#1` passo frente (perna D) • `#2` passagem • `#3` passo alternado (perna E)
- **Linha 2 (Ar & Defesa):** `#4` `jump` (pulo neutro, sem golpe) • `#5` `jump_kick` (voadora) • `#6` `block` • `#7` `crouch` / `crouch_block`
- **Linha 3 (Ataques):** `#8` `punch` • `#9` `kick` • `#10` `crouch_punch` / `crouch_kick` (rasteira) • `#11` `special`
- **Linha 4 (Super & Reações):** `#12` `super` • `#13` `hurt` • `#14` `ko` • `#15` `win` / `taunt`

## Cenários

- **Praça Vermelha (`kremlin`):** imagem pixel art `public/stages/praca_vermelha/background.jpg` com scrim superior para contraste do HUD.
- **Sala Branca (`training`):** grade arquitetônica minimalista desenhada diretamente no Canvas 2D.
- **Vale do Nilo (`vale_do_nilo`):** panorama horizontal `public/stages/vale_do_nilo/background.webp` usado no modo **Briga de Rua** com 4 zonas contínuas (`Margens do Nilo`, `Portal dos Escribas`, `Guarda do Templo` e `Palácio do Faraó`).
