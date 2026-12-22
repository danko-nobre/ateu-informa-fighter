import { analyzeAudioToChiptune } from "./analyzer";
import { renderChiptunePcm } from "./synth";
import type { ChiptuneParams, ChiptuneTrack, ScaleMode } from "./types";

export type WorkerRequest =
  | {
      readonly id: number;
      readonly kind: "set-source";
      readonly mono: Float32Array;
      readonly sampleRate: number;
    }
  | {
      readonly id: number;
      readonly kind: "clear-source";
    }
  | {
      readonly id: number;
      readonly kind: "analyze";
      readonly title: string;
      readonly scaleMode: ScaleMode;
    }
  | {
      readonly id: number;
      readonly kind: "render";
      readonly track: ChiptuneTrack;
      readonly params: ChiptuneParams;
      readonly useOriginalGhost: boolean;
    };

export type WorkerResponse =
  | {
      readonly id: number;
      readonly kind: "ack";
    }
  | {
      readonly id: number;
      readonly kind: "progress";
      readonly phase: "bpm" | "channels" | "quantize" | "synth";
      readonly ratio: number;
    }
  | {
      readonly id: number;
      readonly kind: "analyzed";
      readonly track: ChiptuneTrack;
    }
  | {
      readonly id: number;
      readonly kind: "rendered";
      readonly left: Float32Array;
      readonly right: Float32Array;
      readonly sampleRate: number;
    }
  | {
      readonly id: number;
      readonly kind: "error";
      readonly message: string;
    };

interface WorkerScope {
  postMessage(message: WorkerResponse, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
}

const workerSelf = self as unknown as WorkerScope;

let cachedMono: Float32Array | null = null;
let cachedSampleRate = 44100;

function post(msg: WorkerResponse, transfer: Transferable[] = []): void {
  workerSelf.postMessage(msg, transfer);
}

workerSelf.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.kind === "set-source") {
      cachedMono = req.mono;
      cachedSampleRate = req.sampleRate;
      post({ id: req.id, kind: "ack" });
      return;
    }

    if (req.kind === "clear-source") {
      cachedMono = null;
      cachedSampleRate = 44100;
      post({ id: req.id, kind: "ack" });
      return;
    }

    if (req.kind === "analyze") {
      if (!cachedMono) {
        post({ id: req.id, kind: "error", message: "Nenhuma faixa carregada no worker." });
        return;
      }
      const track = analyzeAudioToChiptune(
        cachedMono,
        cachedSampleRate,
        req.title,
        req.scaleMode,
        (progress) => {
          post({
            id: req.id,
            kind: "progress",
            phase: progress.phase,
            ratio: progress.ratio,
          });
        },
      );
      post({ id: req.id, kind: "analyzed", track });
      return;
    }

    const rendered = renderChiptunePcm(
      req.track,
      req.params,
      req.useOriginalGhost ? cachedMono : null,
      cachedSampleRate,
      (ratio) => {
        post({ id: req.id, kind: "progress", phase: "synth", ratio });
      },
    );
    post(
      {
        id: req.id,
        kind: "rendered",
        left: rendered.left,
        right: rendered.right,
        sampleRate: rendered.sampleRate,
      },
      [rendered.left.buffer, rendered.right.buffer],
    );
  } catch (err) {
    post({
      id: req.id,
      kind: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
