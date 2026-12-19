# Roster, Torre Arcade e Cenários

## Jogador

- **Pedro Ivo** (`pedro.png`, spritesheet `4×4` de `256×256` por célula, `115 HP`, velocidade `4.9`).
- 7 xingamentos sorteados no especial (`L`), cada um sincronizado com seu clipe de voz e orbe de energia.
- Super **BANIDO DA LIVE** com cut-in estilo arcade e sequência de 3 projéteis de banimento.

## Torre Arcade (9 fases)

Os lutadores das fases 1 a 7 (além de Pedro Ivo) usam o spritesheet unificado `4×4` (16 poses de `256×256` com walk cycle alternado e pulo neutro dedicado); Grande Líder e Stalin-Vargas usam spritesheet `4×2` (8 poses).

| Fase | Oponente                    | Cenário padrão | HP base | Especial                                                        | Super / Evento                                        |
| ---- | --------------------------- | -------------- | ------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| 1    | Tijolo da Revolução         | Praça Vermelha | 96      | Caça F-50 + livro _O Capital_                                   | **TCHHHHIIIIIO!!** (Cacatua Gigante)                  |
| 2    | Caça F-50                   | Praça Vermelha | 104     | Rajada dupla de mísseis                                         | **Bombardeio BASED** (5 bombas + flood no chat)       |
| 3    | Krupskaiaboladona           | Sala Branca    | 108     | Nota de Repúdio                                                 | **Cancelamento em Massa** (2 threads)                 |
| 4    | Stalin_Kawaii_2007          | Sala Branca    | 114     | Ratio + L                                                       | **Cancelamento em Massa** (2 threads)                 |
| 5    | Capitão Burnout             | Sala Branca    | 118     | Live de 6 Horas                                                 | Sem super; **W.O.** com entrada do Grande Líder       |
| 6    | Velho Fascista Morto        | Sala Branca    | 126     | Baforada Globalista (conspirações aleatórias)                   | **Curso do Além** (4 rajadas negacionistas)           |
| 7    | Nando & Teen                | Sala Branca    | 132     | Mustang Falso (carro de fibra de vidro batido)                  | **Mestres do Capitalismo** (frota de 3 Mustangs)      |
| 8    | Grande Líder (Sub-Chefe)    | Sala Branca    | 142     | Acusações aleatórias + Taunt sem camisa                         | **Jogar o Gado** (manada) ou **Rachar Tudo** (QTE)    |
| 9    | Stalin-Vargas (Chefe Final) | Praça Vermelha | 165     | Banimento para Sibéria / Coletivização Total / Golpe Devastador | **Plano Quinquenal** (3 tanques + 7 bombas diagonais) |

## Padrão de Spritesheet (`4×4`, 16 poses)

Referência visual com todas as 16 poses, linha de chão e linha aérea: [`spritesheet-template-4x4.png`](spritesheet-template-4x4.png) (`1024×1024`, células de `256×256`, PNG transparente, personagem sempre olhando para a direita `→`).

- **Linha 1 (Base & Walk Cycle `[1, 2, 3, 2]`):** `#0` `idle` • `#1` passo frente (perna D) • `#2` passagem • `#3` passo alternado (perna E)
- **Linha 2 (Ar & Defesa):** `#4` `jump` (pulo neutro, sem golpe) • `#5` `jump_kick` (voadora) • `#6` `block` • `#7` `crouch` / `crouch_block`
- **Linha 3 (Ataques):** `#8` `punch` • `#9` `kick` • `#10` `crouch_punch` / `crouch_kick` (rasteira) • `#11` `special`
- **Linha 4 (Super & Reações):** `#12` `super` • `#13` `hurt` • `#14` `ko` • `#15` `win` / `taunt`

## Cenários

- **Praça Vermelha (`kremlin`):** imagem pixel art `public/stages/praca_vermelha/background.jpg` com scrim superior para contraste do HUD.
- **Sala Branca (`training`):** grade arquitetônica minimalista desenhada diretamente no Canvas 2D.
