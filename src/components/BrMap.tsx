import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BR, UFNAME } from "../lib/data";
import { last } from "../lib/format";

const SCALE = ["#173a4f", "#1b5a52", "#1f7a55", "#2ba36e", "#5fd39a"];
const SCALE_GOLD = ["#3a3420", "#5d4d22", "#8a6f2c", "#c9a24f", "#ecd28f"];
const NO_LABEL = ["DF", "SE", "AL", "RN", "PB", "ES", "RJ"];

interface Props {
  vals: Record<string, number | null>;
  fmtv: (v: number) => string;
  unit: string;
  title: string;
  year: number | string;
  sel?: string | null;
  selB?: string | null;
  gold?: boolean;
  onPick?: (uf: string) => void;
}

/* mapa do Brasil por estado */
export function BrMap({ vals, fmtv, unit, title, year, sel, selB, gold, onPick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const [labels, setLabels] = useState<{ uf: string; x: number; y: number }[]>([]);
  const [tip, setTip] = useState<{ uf: string; x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(() => {
      const out: { uf: string; x: number; y: number }[] = [];
      gRef.current?.querySelectorAll<SVGPathElement>("path").forEach((p) => {
        const uf = p.dataset.uf as string;
        if (NO_LABEL.includes(uf)) return;
        const b = p.getBBox();
        out.push({ uf, x: b.x + b.width / 2, y: b.y + b.height / 2 + 5 });
      });
      setLabels(out);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const sorted = Object.values(vals).filter((v): v is number => v != null).sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.floor(p * (sorted.length - 1))];
  const brk = [q(0.2), q(0.4), q(0.6), q(0.8)];
  const pal = gold ? SCALE_GOLD : SCALE;
  const pick = (uf: string) => onPick?.(uf);
  const tv = tip ? vals[tip.uf] : null;

  const move = (e: React.PointerEvent) => {
    const p = (e.target as Element).closest("path[data-uf]") as SVGPathElement | null;
    if (!p) { setTip(null); return; }
    const r = host.current!.getBoundingClientRect();
    setTip({ uf: p.dataset.uf as string, x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <div className="bmap" ref={host} onPointerMove={move} onPointerLeave={() => setTip(null)}>
      <svg viewBox={BR.viewBox} role="img" aria-label="Mapa do Brasil por estado">
        <g ref={gRef}>
          {BR.ufs.map((u) => {
            const v = vals[u.uf];
            const k = brk.filter((b) => (v as number) > b).length;
            return (
              <path
                key={u.uf}
                d={u.d}
                data-uf={u.uf}
                tabIndex={0}
                role="button"
                aria-label={u.n}
                className={`${u.uf === sel ? "is-sel" : ""} ${u.uf === selB ? "is-b" : ""}`.trim() || undefined}
                style={{ fill: v == null ? "#2a3a4a" : pal[k] }}
                onClick={() => pick(u.uf)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(u.uf); } }}
              />
            );
          })}
        </g>
        <g>{labels.map((l) => <text key={l.uf} x={l.x} y={l.y} className="lbl">{l.uf}</text>)}</g>
      </svg>
      <div className="bmap__glass bmap__title"><b>{title}</b><span style={{ opacity: 0.7 }}>{year}</span></div>
      <div className="bmap__glass bmap__legend">
        <div className="scale">{pal.map((c) => <i key={c} style={{ background: c }} />)}</div>
        <div className="ends"><span>{fmtv(sorted[0])}</span><span>{fmtv(last(sorted))}</span></div>
      </div>
      <div className={`bmap__glass bmap__tip${tip ? " is-on" : ""}`} style={tip ? ({ left: tip.x + "px", top: tip.y + "px" } as CSSProperties) : undefined}>
        {tip && (<>{UFNAME[tip.uf]}<b>{tv == null ? "sem dado" : fmtv(tv)} <small style={{ fontSize: ".7rem", fontWeight: 400 }}>{unit}</small></b></>)}
      </div>
    </div>
  );
}
