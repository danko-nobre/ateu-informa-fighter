# Áudio

Todo acesso a áudio passa pela porta única em `apps/game/src/platform/audio/`, com volumes individuais e preferências persistidas em `localStorage` (`aif.settings`).

## Controles de volume e efeitos

- **Som Geral (`masterVolume`):** escala global aplicada a todos os canais (SFX, falas e música).
- **Narrador (`announcerVolume`):** todos os clipes em `public/audio/announcer/` (`intro_<id>_<n>.mp3`, `round_um.mp3`, `lutem.mp3`, `ko_pedro.mp3`, `ko_derrota.mp3`, `taunt_camisa.mp3` e `wo_sectario.mp3`), sempre com eco sutil focado na cauda final de cada fala. No Round 1, a luta aguarda o primeiro movimento ou ataque do jogador enquanto o narrador apresenta o oponente com legenda completa na tela; ao iniciar o combate, toca `lutem.mp3`.
- **Pedro Ivo / Pedro Evil Dourado (`pedroVolume`, `pedroEffects`):** volume dedicado para as falas do jogador (`public/audio/pedro/` e 20 clipes em `public/audio/pedro_evil/`) e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Inimigos (`enemiesVolume`, `enemiesEffects`):** volume dedicado para falas dos oponentes e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Efeitos Sonoros (`sfxVolume`):** sintetizador retrô via Web Audio API (`apps/game/src/platform/audio/sfx.ts`) agendado diretamente no relógio de hardware (`currentTime + offset`).

## Música de fundo por modo e oponente (`apps/game/src/platform/audio/music.ts`)

A trilha alterna automaticamente conforme o modo e o oponente ativo, reproduzida via `<audio>` em loop com streaming por `Range` requests, pausada quando o volume é `0%`, em mudo ou quando a aba fica em segundo plano (`visibilitychange`):

| Trilha (`MusicTrack`)  | Arquivo (`public/audio/music/`)   | Onde toca                                                                                        |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `classic`              | `trilha_ateu_robo.mp3`            | Menus, mapa da campanha e lutas padrão (`brasao_armas`)                                          |
| `velho_fascista_morto` | `trilha_velho_fascista_morto.mp3` | Velho Fascista Morto (`velho_fascista`)                                                          |
| `calma_rock`           | `trilha_calma_rock.mp3`           | Nando & Teen (`nando_duo`)                                                                       |
| `nile`                 | `trilha_nilo.mp3`                 | Pavanaton (`pavanaton`) e modo Briga de Rua — Vale do Nilo                                       |
| `nkvd_teen`            | `trilha_nkvd_teen.mp3`            | Turma do Esquerdismo (`tijolo`, `chimarrao`, `f50`, `krupskaia`, `stalin_kawaii`)                |
| `farol_brazino`        | `trilha_farol_brazino.mp3`        | Grande Líder (`grande_lider`)                                                                    |
| `eu_avisei`            | `trilha_eu_avisei.mp3`            | Capitão Burnout e Oportunismo de Esquerda (`crepe`, `gaiofato`, `pescador_mmt`, `stalin_vargas`) |
