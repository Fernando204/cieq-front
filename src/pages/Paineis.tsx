import { useRef } from "react";
import { ANOS, SEED } from "../lib/data";
import { CATC, useChart } from "../lib/chart";
import { nf } from "../lib/format";
import { useReveal } from "../lib/hooks";
import { setUi, useUi } from "../lib/store";
import { useInds } from "../lib/useInds";
import { Kpi } from "../components/Kpi";
import { Page, PageHeader } from "../components/PageHeader";
import { ProLock } from "../components/ProLock";
import { Seg } from "../components/Seg";

export function Paineis() {
  const { byId, inds } = useInds();
  const { proPainel } = useUi();
  const ref = useRef<HTMLCanvasElement>(null);
  useReveal();
  const p = SEED.paineis.find((x) => x.id === proPainel)!;
  const list = p.ind.map(byId);

  useChart(ref, () => ({
    type: "line",
    data: { labels: ANOS, datasets: list.map((i, k) => ({ label: i.nome, data: i.serie.map((v) => (v / i.serie[0]) * 100), borderColor: CATC[k], backgroundColor: CATC[k], tension: 0.3, borderWidth: 2.2, pointRadius: 2 })) },
    options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom" }, tooltip: { callbacks: { label: (c: { dataset: { label?: string }; raw: unknown }) => c.dataset.label + ": " + nf(c.raw as number, 1) } } }, scales: { x: { grid: { display: false } }, y: { ticks: { callback: (v: number | string) => nf(Number(v)) } } } },
  }), [proPainel, inds]);

  return (
    <Page id="paineis" group="Plataforma PRO" title="Painéis por segmento">
      <PageHeader title="Painéis por segmento" desc="Econômico, sanitário, esportivo, genética, eventos e financeiro. Cada painel junta os indicadores que importam para aquela decisão." />
      <ProLock>
        <Seg className="tabs" label="Painéis">
          {SEED.paineis.map((x) => <button key={x.id} type="button" aria-pressed={x.id === proPainel} onClick={() => setUi({ proPainel: x.id })}>{x.nome}</button>)}
        </Seg>
        <div>
          <p className="lede" style={{ marginBottom: 18 }}>{p.txt}</p>
          <div className="kpis" style={{ marginBottom: 18 }}>{list.slice(0, 4).map((i) => <Kpi key={i.id} ind={i} lf={0} />)}</div>
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Evolução comparada</p><p className="panel__sub">Base 100 em {ANOS[0]}, para ler indicadores de escalas diferentes juntos.</p></div></div>
            <div className="canvas-box"><canvas ref={ref} role="img" aria-label={`Evolução comparada dos indicadores do painel ${p.nome}`}></canvas></div>
          </div>
        </div>
      </ProLock>
    </Page>
  );
}
