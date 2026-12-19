# Áudio

Todo acesso a áudio passa pela porta única em `src/platform/audio/`.

## Efeitos sonoros (SFX)

- Sintetizador retrô via Web Audio API (`apps/game/src/platform/audio/sfx.ts`) com osciladores (`square`, `sawtooth`, `triangle`, `sine`) e buffers de ruído branco agendados diretamente no relógio de hardware do `AudioContext` (`currentTime + offset`).
- Compartilha o estado global de mudo (`Som: ON/OFF`) com as vozes e com a música de fundo.

## Falas (Voice)

- 19 arquivos MP3 em `public/audio/` (`announcer/`, `pedro/`, `pedro/rants/`, `grande_lider/`) buscados e pré-decodificados via `OfflineAudioContext` para tocar sem atraso via `AudioBufferSourceNode`.
- **Eco de arcade exclusivo no locutor:** apenas `round_um`, `ko_pedro`, `ko_derrota`, `intro_tijolo`, `intro_f50`, `intro_capitao_burnout` e `intro_grande_lider` passam pelo `DelayNode` (`0.19s`, feedback `0.44`, filtro passa-baixa `2600 Hz`, ganho molhado `0.48`). Falas dos personagens tocam secas.
- Fallback automático via `<audio>` enquanto a decodificação assíncrona não conclui.

## Música de fundo (BGM)

- Faixa `"Pixelated Pursuit"` (`public/audio/music/pixelated_pursuit.mp3`) reproduzida por elemento `<audio>` em loop (`volume = 0.35`, streaming via `Range` requests) para evitar decodificação de ~70 MB em RAM.
- Inicia após a primeira interação do usuário, pausa automaticamente quando a aba fica em segundo plano (`visibilitychange`), respeita o botão global de mudo e possui toggle próprio (`Música: ON/OFF`) persistido em `localStorage` (`aif.music`).
