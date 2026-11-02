import { useEffect, useRef } from "react";
import { RM, nf } from "../lib/format";

export function CountUp({ to, pre = "", suf = "", dec = 0 }: { to: number; pre?: string; suf?: string; dec?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (RM || !isFinite(to)) { el.textContent = pre + nf(to, dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + nf(to * e, dec) + suf;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, pre, suf, dec]);
  return <b ref={ref}>{pre}{nf(to, dec)}{suf}</b>;
}
