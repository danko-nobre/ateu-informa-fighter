# Áudio

Todo acesso a áudio passa pela porta única em `apps/game/src/platform/audio/`, com volumes individuais e preferências persistidas em `localStorage` (`aif.settings`).

## Controles de volume e efeitos

- **Som Geral (`masterVolume`):** escala global aplicada a todos os canais (SFX, falas e música), além do botão rápido de mudo na barra do canal.
- **Narrador (`announcerVolume`):** volume dedicado para `round_um`, `ko_pedro`, `ko_derrota`, `intro_*`, `taunt_camisa` e `wo_sectario`, sempre com eco sutil focado na cauda final de cada fala.
- **Pedro Ivo (`pedroVolume`, `pedroEffects`):** volume dedicado para as falas do Pedro e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Inimigos (`enemiesVolume`, `enemiesEffects`):** volume dedicado para falas dos oponentes e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Efeitos Sonoros (`sfxVolume`):** sintetizador retrô via Web Audio API (`apps/game/src/platform/audio/sfx.ts`) agendado diretamente no relógio de hardware (`currentTime + offset`).
- **Música de fundo (`musicVolume`):** alterna automaticamente entre `"Pixelated Pursuit"` (`apps/game/public/audio/music/pixelated_pursuit.mp3`) no modo clássico/menus e `"Trilha do Nilo"` (`apps/game/public/audio/music/trilha_nilo.mp3`) no modo Briga de Rua, reproduzida via `<audio>` em loop com streaming por `Range` requests, pausada automaticamente quando o volume é `0%`, quando o som está em mudo ou quando a aba fica em segundo plano (`visibilitychange`).

## Pipeline offline de trilhas (`tools/chiptune/`)

Ferramenta CLI local em Python (`uv run --project tools/chiptune chiptune-convert <arquivo>`) que usa **Demucs (`htdemucs`)** para separar voz, baixo, base harmônica e bateria, converte a voz isolada e solos instrumentais em notas limpas via `librosa.pyin`, simplifica acordes, baixo e bateria em um `.mid` de 4 trilhas e renderiza prévias instrumentais em `16bit` ou `8bit`.
