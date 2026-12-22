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

- **Análise DSP pura (`apps/chiptune/src/engine/fft.ts`, `analyzer.ts`):** detecta BPM via autocorrelação de fluxo de energia, identifica tonalidade/escala (`Menor`, `Maior`, `Frígio`, `Cromática`), quantiza em grade de semicolcheias e extrai 4 canais (`Lead`, `Arpejo`, `Baixo`, `Bateria`).
- **Síntese Web Audio (`apps/chiptune/src/engine/synth.ts`, `presets.ts`):** 4 presets de console (`Arcade 16-Bit`, `NES 8-Bit`, `Game Boy`, `Boss Rush`) com ondas de pulso com duty cycle variável (`12.5%`, `25%`, `50%`), baixo triângulo 4-bit/saw/square, ruído LFSR, equalização de presença (`1.9 kHz`) e recorte de loop sem clique.
- **Comparação e exportação (`wav-encoder.ts`):** alternância instantânea A/B (`CHIPTUNE` vs `ORIGINAL`), osciloscópio + tracker de 4 canais ao vivo e exportação direta em `.WAV` 16-bit PCM ou padrão `.JSON`.
