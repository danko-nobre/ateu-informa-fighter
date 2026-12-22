# Áudio

Todo acesso a áudio passa pela porta única em `apps/game/src/platform/audio/`, com volumes individuais e preferências persistidas em `localStorage` (`aif.settings`).

## Controles de volume e efeitos

- **Som Geral (`masterVolume`):** escala global aplicada a todos os canais (SFX, falas e música), além do botão rápido de mudo na barra do canal.
- **Narrador (`announcerVolume`):** volume dedicado para `round_um`, `ko_pedro`, `ko_derrota`, `intro_*`, `taunt_camisa` e `wo_sectario`, sempre com eco sutil focado na cauda final de cada fala.
- **Pedro Ivo (`pedroVolume`, `pedroEffects`):** volume dedicado para as falas do Pedro e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Inimigos (`enemiesVolume`, `enemiesEffects`):** volume dedicado para falas dos oponentes e opção de ativar/desativar o eco de arcade (desligado por padrão).
- **Efeitos Sonoros (`sfxVolume`):** sintetizador retrô via Web Audio API (`apps/game/src/platform/audio/sfx.ts`) agendado diretamente no relógio de hardware (`currentTime + offset`).
- **Música de fundo (`musicVolume`):** alterna automaticamente entre `"Pixelated Pursuit"` (`apps/game/public/audio/music/pixelated_pursuit.mp3`) no modo clássico/menus e `"Trilha do Nilo"` (`apps/game/public/audio/music/trilha_nilo.mp3`) no modo Briga de Rua, reproduzida via `<audio>` em loop com streaming por `Range` requests, pausada automaticamente quando o volume é `0%`, quando o som está em mudo ou quando a aba fica em segundo plano (`visibilitychange`).

## Chiptune Studio (`apps/chiptune`, publicado em `/chiptune/`)

Aplicativo isolado do monorepo para transformar faixas de áudio (`.mp3`, `.m4a`, `.wav`, `.ogg`) em versões chiptune 8-bit/16-bit no navegador:

- **Análise DSP e síntese PCM em Web Worker (`apps/chiptune/src/engine/chiptune.worker.ts`, `fft.ts`, `analyzer.ts`, `synth.ts`):** decima a análise para ~22 kHz com FFT de 4096 pontos, usa separação estéreo Mid/Side para isolar a melodia vocal e rastreá-la por programação dinâmica (Viterbi) com frases ligadas, detecta progressão de acordes diatônicos por meio compasso e alinha a fase da batida, sintetizando em PCM direto (modo `16-Bit FM` estilo Mega Drive com lead FM+pulso, acordes synth, baixo FM slap e delay estéreo, ou modo `8-Bit Pulse` com arpejo nos acordes e baixo triângulo 4-bit) fora da thread principal.
- **Presets, comparação e exportação (`presets.ts`, `wav-encoder.ts`):** 4 presets de console (`Arcade 16-Bit`, `NES 8-Bit`, `Game Boy`, `Boss Rush`), alternância instantânea A/B (`CHIPTUNE` vs `ORIGINAL`), osciloscópio + tracker de 4 canais ao vivo e exportação direta em `.WAV` 16-bit PCM ou padrão `.JSON`.
