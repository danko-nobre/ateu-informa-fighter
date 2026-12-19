import { detectIsMobileDevice } from "./input/device";

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const PSEUDO_CLASS = "pseudo-fullscreen";

export function isFullscreenActive(): boolean {
  const doc = document as FullscreenDocument;
  return Boolean(
    doc.fullscreenElement ||
    doc.webkitFullscreenElement ||
    document.body.classList.contains(PSEUDO_CLASS),
  );
}

export async function toggleElementFullscreen(target: HTMLElement): Promise<boolean> {
  const doc = document as FullscreenDocument;
  const el = target as FullscreenElement;
  const orientation = screen.orientation;

  if (isFullscreenActive()) {
    document.body.classList.remove(PSEUDO_CLASS);
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen().catch(() => undefined);
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await Promise.resolve(doc.webkitExitFullscreen()).catch(() => undefined);
    }
    try {
      orientation?.unlock?.();
    } catch {
      return false;
    }
    return false;
  }

  let enteredNative = false;
  if (el.requestFullscreen) {
    try {
      await el.requestFullscreen();
      enteredNative = true;
    } catch {
      enteredNative = false;
    }
  } else if (el.webkitRequestFullscreen) {
    try {
      await Promise.resolve(el.webkitRequestFullscreen());
      enteredNative = true;
    } catch {
      enteredNative = false;
    }
  }

  if (!enteredNative) {
    document.body.classList.add(PSEUDO_CLASS);
  }

  if (detectIsMobileDevice() && typeof orientation?.lock === "function") {
    orientation.lock("landscape").catch(() => undefined);
  }

  return isFullscreenActive();
}

export function subscribeFullscreenChange(onChange: (active: boolean) => void): () => void {
  const handler = () => onChange(isFullscreenActive());
  document.addEventListener("fullscreenchange", handler);
  document.addEventListener("webkitfullscreenchange", handler);
  return () => {
    document.removeEventListener("fullscreenchange", handler);
    document.removeEventListener("webkitfullscreenchange", handler);
  };
}
