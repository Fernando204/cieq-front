import { useRef } from "react";
import { SEED } from "../lib/data";
import { C, CATC, useChart } from "../lib/chart";
import { last, nf, pct } from "../lib/format";
import { CountUp } from "../components/CountUp";
import { Page, PageHeader } from "../components/PageHeader";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function Icc() {
  const I = SEED.icc;
  const labels = I.serie.map((_, i) => MESES[i % 12] + "/" + String(24 + Math.floor(i / 12)));
  const lineRef = useRef<HTMLCanvasElement>(null);
  const compRef = useRef<HTMLCanvasElement>(null);

  useChart(lineRef, () => ({
    type: "line",
    data: { labels, datasets: [{ data: I.serie, borderColor: C.green, backgroundColor: "rgba(61,196,127,0.14)", fill: true, tension: 0.35, pointRadius: 0, pointHoverRadius: 5, borderWidth: 2.4, label: "ICC" }] },
    options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c: { raw: unknown }) => "ICC " + nf(c.raw as number, 1) } } }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } }, y: { ticks: { callback: (v: number | string) => nf(Number(v)) } } } },
  }), [], true);

  useChart(compRef, () => ({
    type: "doughnut",
    data: { labels: I.composicao.map((c) => c.item), datasets: [{ data: I.composicao.map((c) => c.v), backgroundColor: CATC, borderColor: "#081d34", borderWidth: 2 }] },
    options: { cutout: "62%", plugins: { legend: { position: "right", labels: { color: "#c3cfd9", font: { size: 11 } } }, tooltip: { callbacks: { label: (c: { label: string; raw: unknown }) => c.label + ": R$ " + nf(c.raw as number) } } } },
  }), [], true);

  return (
    <Page id="icc" group="CIEQ Data" title="Custo do Cavalo">
      <PageHeader title="Índice de Custo do Cavalo" desc={I.oque} actions={<span className="badge">Indicador exclusivo CIEQ</span>} />
      <div className="icc icc--app dark">
        <div className="panel panel--dark" style={{ alignContent: "start" }}>
          <div className="icc__big"><span className="note">Custo médio mensal de um cavalo adulto</span><CountUp to={I.custoMes} pre="R$ " /><span className="note">{I.representa}</span></div>
          <div className="grid2" style={{ gap: 10 }}>
            <div className="cmp__side" style={{ background: "rgba(255,255,255,0.05)" }}><span className="note">ICC atual</span><b style={{ color: "#fff" }}>{nf(last(I.serie), 1)}</b><span className="note">{last(labels)}</span></div>
            <div className="cmp__side" style={{ background: "rgba(255,255,255,0.05)" }}><span className="note">Em 12 meses</span><b style={{ color: "var(--green-hi)" }}>{pct((last(I.serie) / I.serie[I.serie.length - 13] - 1) * 100)}</b><span className="note">variação do índice</span></div>
          </div>
          <div className="icc__lists">
            <div><p className="kicker" style={{ marginBottom: 8 }}>O que está incluso</p><ul className="ticks">{I.incluso.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div><p className="kicker" style={{ marginBottom: 8 }}>O que não está</p><ul className="ticks ticks--no">{I.naoIncluso.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
          <p className="note">Atualização: {I.atualizacao}</p>
        </div>
        <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
          <div className="panel panel--dark">
            <div className="panel__top"><div><p className="panel__title">ICC mês a mês</p><p className="panel__sub">Base 100 = janeiro de 2024</p></div></div>
            <div className="canvas-box canvas-box--sm"><canvas ref={lineRef} role="img" aria-label="Evolução mensal do Índice de Custo do Cavalo"></canvas></div>
          </div>
          <div className="icc__sub">
            <div className="panel panel--dark"><p className="panel__title">Composição do custo</p><div className="canvas-box canvas-box--sm"><canvas ref={compRef} role="img" aria-label="Composição do custo mensal"></canvas></div></div>
            <div className="panel panel--dark"><p className="panel__title">Boletins</p>
              <div className="boletins">{I.boletins.map((b) => <div key={b.n} className="boletim"><i>Boletim nº {b.n} · {b.d.slice(5, 7)}/{b.d.slice(2, 4)}</i><span>{b.t}</span></div>)}</div>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
