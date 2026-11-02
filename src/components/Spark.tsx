import { last } from "../lib/format";

export function Spark({ values, lockFrom = 0, w = 200, h = 44 }: { values: number[]; lockFrom?: number; w?: number; h?: number }) {
  const min = Math.min(...values), max = Math.max(...values), pad = 4;
  const x = (i: number) => pad + (i / (values.length - 1)) * (w - pad * 2);
  const y = (v: number) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
  const pts = values.map((v, i) => [x(i), y(v)] as [number, number]);
  const line = (a: [number, number][]) => a.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
  const free = pts.slice(Math.max(0, lockFrom));
  const area = line(pts) + `L${last(pts)[0].toFixed(1)},${h}L${pts[0][0].toFixed(1)},${h}Z`;
  const e = last(pts);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {lockFrom > 0 && <path d={line(pts.slice(0, lockFrom + 1))} className="spark-line" style={{ opacity: 0.3, strokeDasharray: "3 4" }} />}
      <path d={area} className="spark-area" />
      <path d={line(free)} className="spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={e[0]} cy={e[1]} r="3.2" className="spark-dot" />
    </svg>
  );
}
