export function detectIsMobileDevice(): boolean {
  const coarse = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const maxTouch = navigator.maxTouchPoints || 0;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  return coarse || uaMobile || (maxTouch > 0 && window.innerWidth < 1024);
}
