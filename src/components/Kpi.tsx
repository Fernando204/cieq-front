import type { CSSProperties } from "react";
import { ANOS, CAT, fmt } from "../lib/data";
import { delta, last, pct } from "../lib/format";
import type { Indicador } from "../lib/types";
import { openDrawer } from "../lib/ui";
import { Spark } from "./Spark";

export const cv = (c: string) => ({ "--c": c }) as CSSProperties;

export function Kpi({ ind, lf }: { ind: Indicador; lf: number }) {
  const d = delta(ind.serie);
  return (
    <button className="kpi lift reveal" type="button" style={cv(CAT[ind.cat].cor)} onClick={() => openDrawer(ind.id)}>
      <span className="kpi__label">{ind.nome}</span>
      <span className="kpi__v">{fmt(ind, last(ind.serie))}</span>
      <span className="kpi__u">{ind.un} · {last(ANOS)}</span>
      <span className={`kpi__delta ${d >= 0 ? "up" : "down"}`}>{pct(d)} sobre {last(ANOS) - 1}</span>
      <Spark values={ind.serie} lockFrom={lf} />
    </button>
  );
}
