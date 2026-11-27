/* Mola simples para efeitos de mouse (mesma física das páginas CIEQ):
 * o ponteiro define o alvo e a mola leva até lá com inércia, sem saltos. */
export type Spring = { to: (x: number, y: number) => void; stop: () => void };

export function createSpring(apply: (x: number, y: number) => void, k = 170, damp = 22): Spring {
  let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0;

  function loop(t: number) {
    const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016);
    last = t;
    vx += (k * (tx - x) - damp * vx) * dt;
    vy += (k * (ty - y) - damp * vy) * dt;
    x += vx * dt;
    y += vy * dt;
    const moving = Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001 || Math.abs(vx) > 0.001 || Math.abs(vy) > 0.001;
    if (!moving) { x = tx; y = ty; vx = vy = 0; }
    apply(x, y);
    if (moving) raf = requestAnimationFrame(loop);
    else { raf = 0; last = 0; }
  }

  return {
    to(nx, ny) {
      tx = nx; ty = ny;
      if (!raf) raf = requestAnimationFrame(loop);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0;
    },
  };
}

export function motionAllowed() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}
