import { onCleanup, onMount } from "solid-js";
import type { StudioPlayer } from "../engine/player";
import type { ChiptuneTrack } from "../engine/types";

interface VisualizerCanvasProps {
  player: StudioPlayer;
  track: ChiptuneTrack | null;
  loopStartSec: number;
  tempoScale: number;
  sourceMode: "chiptune" | "original";
}

const WIDTH = 920;
const HEIGHT = 260;

export function VisualizerCanvas(props: VisualizerCanvasProps) {
  let canvasRef: HTMLCanvasElement | undefined;

  onMount(() => {
    const canvas = canvasRef;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const waveBuf = new Uint8Array(new ArrayBuffer(512));
    let rafId = 0;

    const draw = () => {
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < WIDTH; x += 46) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y < HEIGHT; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }

      const splitY = 104;
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.beginPath();
      ctx.moveTo(0, splitY);
      ctx.lineTo(WIDTH, splitY);
      ctx.stroke();

      props.player.readWaveform(waveBuf);
      ctx.save();
      ctx.strokeStyle = props.sourceMode === "chiptune" ? "#22d3ee" : "#facc15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < waveBuf.length; i++) {
        const x = (i / (waveBuf.length - 1)) * WIDTH;
        const v = ((waveBuf[i] ?? 128) - 128) / 128;
        const y = splitY / 2 + v * (splitY * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      const track = props.track;
      if (track && track.steps.length > 0) {
        const playSec = props.player.getCurrentTime();
        const songSec =
          props.sourceMode === "chiptune"
            ? props.loopStartSec + playSec * props.tempoScale
            : playSec;
        const activeStep = Math.floor(songSec / track.stepDurationSec);
        const visibleSteps = 64;
        const startStep = Math.max(0, activeStep - 12);
        const stepW = WIDTH / visibleSteps;
        const rollTop = splitY + 12;
        const rollH = HEIGHT - rollTop - 10;

        for (let i = 0; i < visibleSteps; i++) {
          const stepIdx = startStep + i;
          const step = track.steps[stepIdx];
          if (!step) continue;
          const sx = i * stepW;

          if (stepIdx % 4 === 0) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
            ctx.fillRect(sx, rollTop, 1, rollH);
          }

          if (step.leadMidi !== null) {
            const norm = Math.max(0, Math.min(1, (step.leadMidi - 48) / 36));
            const ny = rollTop + (1 - norm) * (rollH - 28);
            ctx.fillStyle = stepIdx === activeStep ? "#ffffff" : "#facc15";
            ctx.fillRect(sx + 1, ny, Math.max(2, stepW - 2), 6);
          }

          for (const arpMidi of step.arpNotes) {
            const norm = Math.max(0, Math.min(1, (arpMidi - 48) / 36));
            const ny = rollTop + (1 - norm) * (rollH - 28);
            ctx.fillStyle = "rgba(34, 211, 238, 0.65)";
            ctx.fillRect(sx + 2, ny + 2, Math.max(2, stepW - 4), 3);
          }

          if (step.bassMidi !== null) {
            const norm = Math.max(0, Math.min(1, (step.bassMidi - 36) / 20));
            const ny = rollTop + rollH - 22 - norm * 18;
            ctx.fillStyle = "#c084fc";
            ctx.fillRect(sx + 1, ny, Math.max(2, stepW - 2), 5);
          }

          if (step.kick > 0.1 || step.snare > 0.1 || step.hat > 0.1) {
            const dy = HEIGHT - 12;
            ctx.fillStyle = step.kick > 0.1 ? "#ef4444" : step.snare > 0.1 ? "#fb923c" : "#94a3b8";
            ctx.fillRect(sx + 2, dy, Math.max(2, stepW - 4), 5);
          }
        }

        const playheadX = (activeStep - startStep) * stepW;
        if (playheadX >= 0 && playheadX <= WIDTH) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
          ctx.fillRect(playheadX, splitY, 2, HEIGHT - splitY);
        }
      }

      ctx.font = '800 10px "Bahnschrift", monospace';
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(
        props.sourceMode === "chiptune" ? "OSCILOSCÓPIO • CHIPTUNE" : "OSCILOSCÓPIO • ORIGINAL",
        10,
        16,
      );
      ctx.fillText("TRACKER 4 CANAIS (LEAD • ARP • BASS • DRUMS)", 10, splitY + 14);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    onCleanup(() => cancelAnimationFrame(rafId));
  });

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      class="w-full h-auto block border border-slate-700/80 bg-[#080b12]"
    />
  );
}
