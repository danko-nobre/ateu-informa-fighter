import type { WorkerRequest, WorkerResponse } from "./chiptune.worker";
import type { RenderedPcm } from "./synth";
import type { ChiptuneParams, ChiptuneTrack, ScaleMode } from "./types";

interface WorkerProgressEvent {
  readonly phase: "bpm" | "channels" | "quantize" | "synth";
  readonly ratio: number;
}

export interface ChiptuneWorkerClient {
  setSource(left: Float32Array, right: Float32Array | null, sampleRate: number): Promise<void>;
  clearSource(): Promise<void>;
  analyzeSource(
    title: string,
    scaleMode: ScaleMode,
    onProgress?: (event: WorkerProgressEvent) => void,
  ): Promise<ChiptuneTrack>;
  renderTrack(
    track: ChiptuneTrack,
    params: ChiptuneParams,
    useOriginalGhost: boolean,
    onProgress?: (ratio: number) => void,
  ): Promise<RenderedPcm>;
  dispose(): void;
}

interface PendingJob {
  readonly resolve: (value: WorkerResponse) => void;
  readonly reject: (reason: Error) => void;
  readonly onProgress?: (event: WorkerProgressEvent) => void;
}

export function createChiptuneWorkerClient(): ChiptuneWorkerClient {
  const worker = new Worker(new URL("./chiptune.worker.ts", import.meta.url), {
    type: "module",
  });
  const pending = new Map<number, PendingJob>();
  let nextId = 1;

  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const msg = event.data;
    const job = pending.get(msg.id);
    if (!job) return;
    if (msg.kind === "progress") {
      job.onProgress?.({ phase: msg.phase, ratio: msg.ratio });
      return;
    }
    pending.delete(msg.id);
    if (msg.kind === "error") {
      job.reject(new Error(msg.message));
      return;
    }
    job.resolve(msg);
  };

  worker.onerror = (event) => {
    const err = new Error(event.message || "Falha no Web Worker de áudio");
    for (const job of pending.values()) {
      job.reject(err);
    }
    pending.clear();
  };

  function send(
    request: WorkerRequest,
    transfer: Transferable[] = [],
    onProgress?: (event: WorkerProgressEvent) => void,
  ): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      pending.set(request.id, { resolve, reject, onProgress });
      worker.postMessage(request, transfer);
    });
  }

  return {
    async setSource(left, right, sampleRate) {
      const id = nextId++;
      const transfers: Transferable[] = [left.buffer];
      if (right) transfers.push(right.buffer);
      await send({ id, kind: "set-source", left, right, sampleRate }, transfers);
    },
    async clearSource() {
      const id = nextId++;
      await send({ id, kind: "clear-source" });
    },
    async analyzeSource(title, scaleMode, onProgress) {
      const id = nextId++;
      const res = await send({ id, kind: "analyze", title, scaleMode }, [], onProgress);
      if (res.kind !== "analyzed") {
        throw new Error("Resposta inesperada do worker na análise.");
      }
      return res.track;
    },
    async renderTrack(track, params, useOriginalGhost, onProgress) {
      const id = nextId++;
      const res = await send(
        { id, kind: "render", track, params, useOriginalGhost },
        [],
        (event) => {
          if (event.phase === "synth") {
            onProgress?.(event.ratio);
          }
        },
      );
      if (res.kind !== "rendered") {
        throw new Error("Resposta inesperada do worker na síntese.");
      }
      return {
        left: res.left,
        right: res.right,
        sampleRate: res.sampleRate,
      };
    },
    dispose() {
      worker.terminate();
      pending.clear();
    },
  };
}
