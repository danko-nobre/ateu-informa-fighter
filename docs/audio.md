# Áudio

Todo acesso a áudio passa pela porta única em `apps/game/src/platform/audio/`, com volumes individuais e preferências persistidas em `localStorage` (`aif.settings`).

## Controles de volume e efeitos

- **Som Geral (`masterVolume`):** escala global aplicada a todos os canais (SFX, falas e música), além do botão rápido de mudo na barra do canal.
- **Narrador (`announcerVolume`):** volume dedicado para `round_um`, `ko_pedro`, `ko_derrota`, `intro_*`, `taunt_camisa` e `wo_sectario`, sempre com eco sutil focado na cauda final de cada fala.
- **Pedro Ivo / Pedro Evil Dourado (`pedroVolume`, `pedroEffects`):** volume dedicado para as falas do jogador (incluindo os 24 clipes de voz do Pedro Evil Dourado em `public/audio/pedro_evil/`) e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Inimigos (`enemiesVolume`, `enemiesEffects`):** volume dedicado para falas dos oponentes e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Efeitos Sonoros (`sfxVolume`):** sintetizador retrô via Web Audio API (`apps/game/src/platform/audio/sfx.ts`) agendado diretamente no relógio de hardware (`currentTime + offset`).

## Música de fundo por modo e oponente (`apps/game/src/platform/audio/music.ts`)

A trilha alterna automaticamente conforme o modo e o oponente ativo, reproduzida via `<audio>` em loop com streaming por `Range` requests, pausada quando o volume é `0%`, em mudo ou quando a aba fica em segundo plano (`visibilitychange`):

| Trilha (`MusicTrack`)  | Arquivo (`public/audio/music/`) | Onde toca                                          |
| ---------------------- | ------------------------------- | -------------------------------------------------- |
| `classic`              | `pixelated_pursuit.mp3`         | Menus, mapa e demais oponentes sem trilha dedicada |
| `velho_fascista_morto` | `velho_fascista_morto.mp3`      | Velho Fascista Morto (`velho_fascista`)            |
| `calma_o_caralho`      | `calma_o_caralho.mp3`           | Nando Moura & Nando Moura Teen (`nando_duo`)       |
| `nile`                 | `trilha_nilo.mp3`               | Pavanaton (`pavanaton`) e modo Briga de Rua        |
| `nkvd_teen`            | `nkvd_teen.mp3`                 | Tijolo, Chimarrão, Krupskaia e Stalin_07           |
