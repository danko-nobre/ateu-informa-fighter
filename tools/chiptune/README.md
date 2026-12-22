# Pipeline Offline de Trilhas (`tools/chiptune`)

Ferramenta local em Python (gerenciada via `uv`) para transformar músicas com vocal em **MIDI multi-trilha simplificado** e **trilhas instrumentais 16-bit / 8-bit** prontas para edição ou uso no jogo.

## Como funciona

1. **Separação neural de stems (`Demucs htdemucs`):** isola automaticamente `vocals.wav`, `bass.wav`, `other.wav` e `drums.wav`.
2. **Voz isolada → notas de melodia (`librosa.pyin`):** extrai a melodia limpa da voz isolada (com filtro de mediana contra vibrato, re-ataque por sílaba e preenchimento de solos instrumentais nos trechos sem voz).
3. **Simplificação das demais trilhas:** baixo monofônico limpo a partir do stem de baixo, acordes diatônicos por meio compasso a partir do stem harmônico e bumbo/caixa/pratos a partir do stem isolado de bateria.
4. **Saída dupla:**
   - `<musica>_simplified.mid` — arquivo MIDI com 4 trilhas separadas (`Lead`, `Harmony`, `Bass`, `Drums`) para ajustar em qualquer DAW/editor MIDI (MuseScore, Reaper, FL Studio) ou re-arranjar.
   - `<musica>_16bit.mp3` (ou `_8bit.mp3`) — prévia/trilha renderizada em sintetizador 16-bit FM ou 8-bit NES.

## Uso

Requer `uv` e `ffmpeg` no `PATH`:

```powershell
uv run --project tools/chiptune chiptune-convert "caminho/para/musica.m4a" -o out/
```

Opções úteis:

- `--style 16bit` (padrão, estilo Mega Drive FM) ou `--style 8bit` (estilo NES Pulse + Triângulo 4-bit).
- `--start 25 --end 85` para recortar apenas um trecho em loop.
- `--keep-stems` para salvar os 4 stems `.wav` do Demucs na pasta de saída.
- `--stems-dir <pasta>` para reutilizar stems já separados sem rodar o Demucs de novo.
