import { useRef } from "react";
import { IB, IBX, SIGLA_CODE, UF_SIGLA } from "../lib/data";
import { C, useChart } from "../lib/chart";
import { nf, pct } from "../lib/format";
import { SearchIcon } from "../lib/icons";
import { setIb, setUi, useUi } from "../lib/store";
import { BrMap } from "../components/BrMap";
import { Page, PageHeader } from "../components/PageHeader";
import { Seg } from "../components/Seg";

const cab = (v: number | null | undefined) => (v == null ? "sem dado" : nf(v));

interface Row { code: number; kind: "uf" | "mu"; n: string; a: number | null; b: number | null }

export function Rebanho() {
  const { ib, ibBusca } = useUi();
  const serieRef = useRef<HTMLCanvasElement>(null);
  const rankRef = useRef<HTMLCanvasElement>(null);
  const ibQ = ibBusca.trim();

  const A = IBX.anos, i0 = A.indexOf(ib.ini), i1 = A.indexOf(ib.fim);
  const s: (number | null)[] = ib.mu ? IBX.muByCode[ib.mu][2] : ib.uf ? IBX.ufByCode[ib.uf][2] : IBX.brasil;
  const name = ib.mu ? IBX.muByCode[ib.mu][1] + " (" + UF_SIGLA[ib.uf] + ")" : ib.uf ? IBX.ufByCode[ib.uf][1] : "Brasil";

  // indicadores do período
  const v0 = s[i0], v1 = s[i1], br1 = IBX.brasil[i1];
  const vals = s.slice(i0, i1 + 1).filter((v): v is number => v != null);
  const media = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const varp = v0 && v1 != null ? ((v1 - v0) / v0) * 100 : null;
  const peak = vals.length ? Math.max(...vals) : null;
  const peakYear = peak != null ? A[i0 + s.slice(i0, i1 + 1).indexOf(peak)] : null;
  let quarto: [string, string];
  if (ib.mu) {
    const list = IBX.muByUf[ib.uf].filter((m) => m[2][i1] != null).sort((a, b) => (b[2][i1] as number) - (a[2][i1] as number));
    const pos = list.findIndex((m) => m[0] === ib.mu) + 1;
    quarto = [pos ? pos + "º" : "–", `no ranking de ${list.length} municípios de ${UF_SIGLA[ib.uf]} em ${ib.fim}`];
  } else if (ib.uf) {
    const n = IBX.muByUf[ib.uf].filter((m) => (m[2][i1] ?? 0) > 0).length;
    quarto = [nf(n), `municípios com equinos em ${ib.fim}, de ${IBX.muByUf[ib.uf].length} listados`];
  } else quarto = [nf(IBX.comEquinos[i1]), `municípios com equinos em ${ib.fim}`];
  const share = ib.uf || ib.mu ? (v1 != null && br1 ? nf((v1 / br1) * 100, 2) + "%" : "–") : "100%";
  const prelim = ib.fim === IB.preliminar;

  // mapa por estado no ano final
  const ufVals: Record<string, number | null> = {};
  for (const u of IB.uf) { const sg = UF_SIGLA[u[0]]; if (sg !== "GB") ufVals[sg] = u[2][i1]; }

  // ranking: estados (Brasil) ou municípios (estado / município)
  const rows: Row[] = !ib.uf
    ? IB.uf.filter((u) => u[0] !== 34).map((u) => ({ code: u[0], kind: "uf" as const, n: u[1], a: u[2][i0], b: u[2][i1] }))
    : IBX.muByUf[ib.uf].map((m) => ({ code: m[0], kind: "mu" as const, n: m[1], a: m[2][i0], b: m[2][i1] }));
  rows.sort((x, y) => (y.b ?? -1) - (x.b ?? -1));
  const top = rows.filter((r) => r.b != null).slice(0, 15);
  if (ib.mu && !top.some((r) => r.code === ib.mu)) { const me = rows.find((r) => r.code === ib.mu); if (me && me.b != null) top.push(me); }

  const labels = A.slice(i0, i1 + 1), data = s.slice(i0, i1 + 1);

  useChart(serieRef, () => ({
    type: "line",
    data: { labels, datasets: [{ label: "Cabeças", data, borderColor: C.green, backgroundColor: "rgba(43,163,110,0.14)", fill: true, tension: 0.25, borderWidth: 2.4, spanGaps: true,
      pointRadius: labels.length > 25 ? 0 : 3, pointHoverRadius: 5, segment: { borderDash: (c: { p1DataIndex: number }) => (labels[c.p1DataIndex] === IB.preliminar ? [5, 4] : undefined) } }] },
    options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c: { raw: unknown; dataIndex: number }) => cab(c.raw as number | null) + " cabeças" + (labels[c.dataIndex] === IB.preliminar ? " (preliminar)" : "") } } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 12 } }, y: { ticks: { callback: (v: number | string) => nf(Number(v)) } } } },
  }), [ib.ini, ib.fim, ib.uf, ib.mu]);

  useChart(rankRef, () => ({
    type: "bar",
    data: { labels: top.map((r) => r.n), datasets: [{ data: top.map((r) => r.b), label: "Cabeças", borderRadius: 4,
      backgroundColor: top.map((r) => (r.code === ib.mu || (r.kind === "uf" && r.code === ib.uf) ? C.gold : C.navy)) }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c: { raw: unknown }) => nf(c.raw as number) + " cabeças" } } },
      scales: { x: { ticks: { callback: (v: number | string) => nf(Number(v)) } }, y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } } },
      onClick: (_: unknown, els: { index: number }[]) => { if (!els.length) return; const r = top[els[0].index]; if (r.kind === "uf") setIb({ uf: r.code, mu: 0 }); else setIb({ mu: r.code }); } },
  }), [ib.ini, ib.fim, ib.uf, ib.mu]);

  const q = ibQ.toLowerCase();
  const list = rows.filter((r) => !q || r.n.toLowerCase().includes(q));
  const tot = ib.uf ? IBX.ufByCode[ib.uf][2][i1] : br1;

  const pickRow = (r: Row) => {
    if (r.kind === "uf") setIb({ uf: r.code, mu: 0 }, { ibBusca: "" });
    else setIb({ mu: ib.mu === r.code ? 0 : r.code }, { ibBusca: "" });
  };
  const span = ib.fim - ib.ini + 1;
  const quick: [string, string][] = [["2", "2 anos"], ["10", "10 anos"], ["20", "20 anos"], ["all", "Desde 1974"]];

  const kpis: [string, string, React.ReactNode][] = [
    [cab(v1), `cabeças em ${name}, ${ib.fim}${prelim ? " (preliminar)" : ""}`, varp == null ? "" : <span className={`kpi__delta ${varp >= 0 ? "up" : "down"}`}>{pct(varp)} desde {ib.ini}</span>],
    [media == null ? "–" : nf(Math.round(media)), `cabeças por ano, em média, de ${ib.ini} a ${ib.fim}`, peak != null ? <span className="kpi__delta">pico: {nf(peak)} em {peakYear}</span> : ""],
    [share, `do efetivo nacional em ${ib.fim}`, <span className="kpi__delta">Brasil: {nf(br1)} cabeças</span>],
    [quarto[0], quarto[1], ""],
  ];

  return (
    <Page id="rebanho" group="CIEQ Data" title="Rebanho · IBGE">
      <PageHeader title="Rebanho de equinos por estado e município"
        desc="Cabeças de equinos em 31 de dezembro, de 1974 a 2025. Escolha o período e o local; mapa, gráficos e tabela acompanham."
        actions={<span className="badge badge--line">Fonte: IBGE · Tabela 3939</span>} />
      <div id="ibge">
        <div className="toolbar ibge-bar">
          <div className="filters">
            <label htmlFor="ib-ini">De
              <select className="select" id="ib-ini" value={ib.ini} onChange={(e) => { const v = +e.target.value; setIb({ ini: v, fim: ib.fim < v ? v : ib.fim }); }}>
                {A.map((a) => <option key={a} value={a}>{a}</option>)}
              </select></label>
            <label htmlFor="ib-fim">Até
              <select className="select" id="ib-fim" value={ib.fim} onChange={(e) => { const v = +e.target.value; setIb({ fim: v, ini: ib.ini > v ? v : ib.ini }); }}>
                {A.map((a) => <option key={a} value={a}>{a + (a === IB.preliminar ? " (preliminar)" : "")}</option>)}
              </select></label>
            <label htmlFor="ib-uf">Estado
              <select className="select" id="ib-uf" value={ib.uf} onChange={(e) => setIb({ uf: +e.target.value, mu: 0 }, { ibBusca: "" })}>
                <option value={0}>Brasil (todos)</option>
                {IB.uf.filter((u) => u[0] !== 34).slice().sort((a, b) => a[1].localeCompare(b[1], "pt")).map((u) => <option key={u[0]} value={u[0]}>{u[1]}</option>)}
              </select></label>
            <label htmlFor="ib-mu">Município
              <select className="select" id="ib-mu" value={ib.mu} disabled={!ib.uf} onChange={(e) => setIb({ mu: +e.target.value })}>
                {ib.uf
                  ? <><option value={0}>Todos os municípios</option>{IBX.muByUf[ib.uf].map((m) => <option key={m[0]} value={m[0]}>{m[1]}</option>)}</>
                  : <option value={0}>Escolha um estado primeiro</option>}
              </select></label>
          </div>
          <Seg label="Atalhos de período">
            {quick.map(([k, t]) => (
              <button key={k} type="button" aria-pressed={ib.fim === IB.ano1 && (k === "all" ? ib.ini === IB.ano0 : span === +k)}
                onClick={() => setIb({ fim: IB.ano1, ini: k === "all" ? IB.ano0 : IB.ano1 - +k + 1 })}>{t}</button>
            ))}
          </Seg>
        </div>
        <div className="kpis ibge-kpis">
          {kpis.map((k, i) => <div key={i} className="kpi" style={{ cursor: "default" }}><span className="kpi__v">{k[0]}</span><span className="kpi__label">{k[1]}</span>{k[2]}</div>)}
        </div>
        <div className="grid-map" style={{ marginTop: 18 }}>
          <BrMap vals={ufVals} fmtv={(v) => nf(v)} unit="cabeças" title="Efetivo de equinos" year={ib.fim} sel={ib.uf ? UF_SIGLA[ib.uf] : null}
            onPick={(sg) => { const c = SIGLA_CODE[sg]; setIb({ uf: ib.uf === c ? 0 : c, mu: 0 }, { ibBusca: "" }); }} />
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">{name}: cabeças de equinos</p><p className="panel__sub">{ib.ini} a {ib.fim}, efetivo em 31/12{prelim ? "; " + IB.preliminar + " preliminar" : ""}</p></div></div>
            <div className="canvas-box canvas-box--lg"><canvas ref={serieRef} role="img" aria-label="Série histórica do efetivo de equinos no local escolhido"></canvas></div>
          </div>
        </div>
        <div className="grid2" style={{ marginTop: 18 }}>
          <div className="panel">
            <div className="panel__top"><div>
              <p className="panel__title">{ib.uf ? `Municípios com mais equinos · ${UF_SIGLA[ib.uf]}` : "Estados com mais equinos"}</p>
              <p className="panel__sub">Cabeças em {ib.fim}. {ib.uf ? "Os 15 maiores" + (ib.mu ? ", com o município escolhido em dourado" : "") : "Todas as UFs"}.</p>
            </div></div>
            <div className="canvas-box ib-rank-box"><canvas ref={rankRef} role="img" aria-label="Ranking por cabeças de equinos"></canvas></div>
          </div>
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">{ib.uf ? `${IBX.muByUf[ib.uf].length} municípios de ${IBX.ufByCode[ib.uf][1]}` : "Estados"}</p><p className="panel__sub">Clique numa linha para filtrar por ela.</p></div>
              <label className="search" style={{ flex: "0 1 220px", margin: 0 }}><span className="sr-only">Buscar na tabela</span><SearchIcon />
                <input id="ib-busca" type="search" placeholder="Buscar" value={ibBusca} onChange={(e) => setUi({ ibBusca: e.target.value })} /></label></div>
            <div className="tablebox ib-table">
              <table className="cmp-table">
                <thead><tr><th>{ib.uf ? "Município" : "Estado"}</th><th>{ib.ini}</th><th>{ib.fim}</th><th>Variação</th><th>% do {ib.uf ? "estado" : "Brasil"}</th></tr></thead>
                <tbody>
                  {list.map((r) => {
                    const d = r.a && r.b != null ? ((r.b - r.a) / r.a) * 100 : null;
                    const on = r.code === ib.mu || (r.kind === "uf" && r.code === ib.uf);
                    return (
                      <tr key={r.kind + r.code} className={`ib-row${on ? " is-sel" : ""}`} tabIndex={0} onClick={() => pickRow(r)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickRow(r); } }}>
                        <td>{r.n}</td><td>{cab(r.a)}</td><td>{cab(r.b)}</td>
                        <td className={d == null ? "" : d >= 0 ? "up" : "down"}>{d == null ? "–" : pct(d)}</td>
                        <td>{r.b != null && tot ? nf((r.b / tot) * 100, 2) + "%" : "–"}</td>
                      </tr>
                    );
                  })}
                  {!list.length && <tr><td colSpan={5}>Nada encontrado para “{ibQ}”.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <p className="note" style={{ marginTop: 14 }}>Fonte: {IB.fonte}. {IB.variavel}; {IB.preliminar} é resultado preliminar e pode mudar. “Sem dado” indica valor não disponível no IBGE (em geral, município que ainda não existia no ano).</p>
      </div>
    </Page>
  );
}
