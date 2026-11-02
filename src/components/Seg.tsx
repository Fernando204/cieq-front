import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/* seletor segmentado com indicador deslizante */
export function Seg({ className = "", label, children }: { className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const [has, setHas] = useState(false);
  const fresh = useRef(true);

  const sync = (animate: boolean) => {
    const seg = ref.current, ind = indRef.current;
    const b = seg?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (!seg || !ind || !b || !seg.offsetParent) return;
    const first = fresh.current;
    if (first || !animate) ind.style.transition = "none";
    ind.style.width = b.offsetWidth + "px";
    ind.style.height = b.offsetHeight + "px";
    ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    if (first || !animate) { ind.getBoundingClientRect(); ind.style.transition = ""; }
    if (first) { fresh.current = false; setHas(true); }
  };

  useLayoutEffect(() => { sync(true); });
  useEffect(() => {
    const onResize = () => sync(false);
    addEventListener("resize", onResize);
    document.fonts?.ready.then(() => sync(false));
    return () => removeEventListener("resize", onResize);
  }, []);

  return (
    <div ref={ref} className={`${className} seg${has ? " has-ind" : ""}`.trim()} role="group" aria-label={label}>
      <span ref={indRef} className="seg__ind" aria-hidden="true" />
      {children}
    </div>
  );
}
