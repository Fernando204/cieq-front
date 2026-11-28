import { useRef } from "react";
import { ANOS, SEED, UFNAME, UFS, fmt, ufValue, ufValues } from "../lib/data";
import { C, useChart } from "../lib/chart";
import { delta, last, nf, pct } from "../lib/format";
import { isPro, setUi, useUi } from "../lib/store";
import { copyText, openModal, toast } from "../lib/ui";
import { useInds } from "../lib/useInds";
import { BrMap } from "../components/BrMap";
import { Page, PageHeader } from "../components/PageHeader";
import { ProLock } from "../components/ProLock";
import { Seg } from "../components/Seg";
import type { Indicador } from "../lib/types";

function CopyModalBody({ intro, text, label }: { intro: string; text: string; label: string }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <p className="body">{intro}</p>
      <textarea ref={ta} readOnly value={text} />
      <div><button className="btn btn--primary btn--sm" type="button" onClick={() => copyText(text, ta.current)}>{label}</button></div>
    </>
  );
}
export { CopyModalBody };

function exportar(kind: string, ind: Indicador, ini: number, fim: number, a: string, b: string) {
  if (!isPro()) { toast("Exportação disponível na Plataforma PRO"); return; }
  const years = ANOS.slice(ini, fim + 1);
  if (kind === "csv") {
    const rows: (string | number)[][] = [["Ano", "Brasil", UFNAME[a], UFNAME[b]], ...years.map((y, k) => [y, ind.serie[ini + k], ufValue(ind, a, ini + k).toFixed(1), ufValue(ind, b, ini + k).toFixed(1)])];
    const csv = `# ${ind.nome} (${ind.un}) · dados de demonstração CIEQ\n` + rows.map((r) => r.join(";")).join("\n");
    openModal("Exportar para Excel", <CopyModalBody intro="No produto final, este botão baixa uma planilha .xlsx. No protótipo, copie o CSV abaixo e cole no Excel." text={csv} label="Copiar CSV" />);
  } else if (kind === "pdf") {
    const d = delta(ind.serie);
    openModal("Relatório automático", (
      <>
        <p className="kicker">Prévia do PDF · {SEED.atualizado}</p><h3 className="h3">{ind.nome}</h3>
        <p className="body">Em {last(years)}, o indicador ficou em {fmt(ind, ind.serie[fim])} {ind.un}, {d >= 0 ? "alta" : "queda"} de {pct(Math.abs(d)).replace("+", "")} sobre o ano anterior. {UFNAME[a]} responde por {nf((ufValue(ind, a, fim) / ind.serie[fim]) * 100, 1)}% do total nacional e {UFNAME[b]} por {nf((ufValue(ind, b, fim) / ind.serie[fim]) * 100, 1)}%.</p>
        <p className="body">{ind.porque}</p>
        <p className="note">No produto final, o relatório é gerado em PDF e enviado por e-mail na periodicidade escolhida.</p>
      </>
    ));
  } else {
    const code = `GET https://api.cieq.com.br/v1/indicadores/${ind.id}?uf=${a},${b}&de=${years[0]}&ate=${last(years)}\nAuthorization: Bearer <sua-chave>\n\n{\n  "indicador": "${ind.id}",\n  "unidade": "${ind.un}",\n  "serie": [\n${years.map((y, k) => `    { "ano": ${y}, "BR": ${ind.serie[ini + k]}, "${a}": ${ufValue(ind, a, ini + k).toFixed(1)}, "${b}": ${ufValue(ind, b, ini + k).toFixed(1)} }`).join(",\n")}\n  ]\n}`;
    openModal("API de dados", <><p className="body">Exemplo de chamada e resposta. O endereço é ilustrativo: a API ainda não existe.</p><pre className="code">{code}</pre></>);
  }
}

export function Pro() {
  const { inds, byId } = useInds();
  const ui = useUi();
  const serieRef = useRef<HTMLCanvasElement>(null);
  const munRef = useRef<HTMLCanvasElement>(null);

  const ind = byId(ui.proInd);
  const ini = ui.proIni, fim = ui.proFim, A = ui.proA, B = ui.proB, scale = ui.proScale;
  const yi = fim, years = ANOS.slice(ini, fim + 1);
  const vals = ufValues(ind, yi) as Record<string, number>;
  const rank = Object.entries(vals).sort((a, b) => b[1] - a[1]);
  const pa = rank.findIndex((r) => r[0] === A) + 1, pb = rank.findIndex((r) => r[0] === B) + 1;
  const va = vals[A], vb = vals[B], diff = ((va - vb) / vb) * 100;
  const gA = (ufValue(ind, A, yi) / ufValue(ind, A, ini) - 1) * 100, gB = (ufValue(ind, B, yi) / ufValue(ind, B, ini) - 1) * 100;
  const mun = SEED.municipios[A];
  const abs = scale === "abs";
  const max = rank[0][1];

  const setIni = (v: number) => setUi(v > fim ? { proIni: fim, proFim: v } : { proIni: v });
  const setFim = (v: number) => setUi(ini > v ? { proIni: v, proFim: ini } : { proFim: v });

  useChart(serieRef, () => {
    const sA = years.map((_, k) => ufValue(ind, A, ini + k)), sB = years.map((_, k) => ufValue(ind, B, ini + k)), sBR = ind.serie.slice(ini, fim + 1);
    const idx = (s: number[]) => s.map((v) => (v / s[0]) * 100);
    return {
      type: "line",
      data: { labels: years, datasets: [
        { label: UFNAME[A], data: abs ? sA : idx(sA), borderColor: C.navy, backgroundColor: C.navy, tension: 0.3, borderWidth: 2.4, pointRadius: 3 },
        { label: UFNAME[B], data: abs ? sB : idx(sB), borderColor: C.gold, backgroundColor: C.gold, tension: 0.3, borderWidth: 2.4, pointRadius: 3 },
        { label: "Brasil" + (abs ? " (eixo direito)" : ""), data: abs ? sBR : idx(sBR), borderColor: C.green, backgroundColor: C.green, borderDash: [5, 4], tension: 0.3, borderWidth: 2, pointRadius: 0, yAxisID: abs ? "y1" : "y" },
      ] },
      options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom" }, tooltip: { callbacks: { label: (c: { dataset: { label?: string }; raw: unknown }) => c.dataset.label + ": " + (abs ? fmt(ind, c.raw as number) : nf(c.raw as number, 1)) } } },
        scales: { x: { grid: { display: false } }, y: { ticks: { callback: (v: number | string) => nf(Number(v)) } }, ...(abs ? { y1: { position: "right", grid: { display: false }, ticks: { callback: (v: number | string) => nf(Number(v)) } } } : {}) } },
    };
  }, [ind, ini, fim, A, B, scale]);

  useChart(munRef, () => ({
    type: "bar",
    data: { labels: mun ? mun.map((m) => m[0]) : [], datasets: [{ data: mun ? mun.map((m) => m[1]) : [], backgroundColor: C.navy, borderRadius: 6, label: "mil cabeças" }] },
    options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: (v: number | string) => nf(Number(v)) } }, y: { grid: { display: false } } } },
  }), [A]);

  const ufo = UFS.slice().sort((x, y) => UFNAME[x].localeCompare(UFNAME[y], "pt"));
  const exp = (k: string) => exportar(k, ind, ini, fim, A, B);

  return (
    <Page id="pro" group="Plataforma PRO" title="Comparar estados">
      <PageHeader img="/assets/img/hero/turfe.webp" pro title="Comparar estados"
        desc="Série completa de cada indicador, com dois estados lado a lado, ranking nacional e polos municipais."
        actions={<>
          <button className="btn btn--glass btn--sm" type="button" onClick={() => exp("csv")}>Exportar Excel</button>
          <button className="btn btn--glass btn--sm" type="button" onClick={() => exp("pdf")}>Relatório PDF</button>
          <button className="btn btn--glass btn--sm" type="button" onClick={() => exp("api")}>API</button>
        </>} />
      <ProLock>
        <div className="toolbar">
          <div className="filters">
            <label htmlFor="f-ind">Indicador<select className="select" id="f-ind" value={ui.proInd} onChange={(e) => setUi({ proInd: e.target.value })}>{inds.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
            <label htmlFor="f-ini">De<select className="select" id="f-ini" value={ini} onChange={(e) => setIni(+e.target.value)}>{ANOS.map((a, i) => <option key={a} value={i}>{a}</option>)}</select></label>
            <label htmlFor="f-fim">Até<select className="select" id="f-fim" value={fim} onChange={(e) => setFim(+e.target.value)}>{ANOS.map((a, i) => <option key={a} value={i}>{a}</option>)}</select></label>
            <label htmlFor="f-a">Estado A<select className="select" id="f-a" value={A} onChange={(e) => setUi({ proA: e.target.value })}>{ufo.map((u) => <option key={u} value={u}>{UFNAME[u]}</option>)}</select></label>
            <label htmlFor="f-b">Estado B<select className="select" id="f-b" value={B} onChange={(e) => setUi({ proB: e.target.value })}>{ufo.map((u) => <option key={u} value={u}>{UFNAME[u]}</option>)}</select></label>
          </div>
        </div>
        <div className="grid-map" style={{ marginBottom: 18 }}>
          <BrMap vals={vals} fmtv={(v) => fmt(ind, v)} unit={ind.un} title={ind.nome} year={ANOS[yi]} sel={A} selB={B} gold
            onPick={(uf) => setUi(ui.pickNext === "a" ? { proA: uf, pickNext: "b" } : { proB: uf, pickNext: "a" })} />
          <div className="panel">
            <div><p className="kicker">Comparação entre estados · {ANOS[yi]}</p><p className="panel__sub">Próximo toque no mapa define o estado {ui.pickNext.toUpperCase()}.</p></div>
            <div className="cmp">
              <div className="cmp__side cmp__side--a"><span className="note">A · {UFNAME[A]}</span><b>{fmt(ind, va)}</b><span className="note">{pa}º no ranking</span></div>
              <span className="cmp__vs">vs</span>
              <div className="cmp__side cmp__side--b"><span className="note">B · {UFNAME[B]}</span><b>{fmt(ind, vb)}</b><span className="note">{pb}º no ranking</span></div>
            </div>
            <div className="tablebox"><table className="cmp-table"><thead><tr><th>Medida</th><th>A</th><th>B</th></tr></thead><tbody>
              <tr><td>{ind.un}</td><td>{fmt(ind, va)}</td><td>{fmt(ind, vb)}</td></tr>
              <tr><td>Participação no Brasil</td><td>{nf((va / ind.serie[yi]) * 100, 1)}%</td><td>{nf((vb / ind.serie[yi]) * 100, 1)}%</td></tr>
              <tr><td>Crescimento {ANOS[ini]}–{ANOS[yi]}</td><td className={gA >= 0 ? "up" : "down"}>{pct(gA)}</td><td className={gB >= 0 ? "up" : "down"}>{pct(gB)}</td></tr>
              <tr><td>Diferença A sobre B</td><td colSpan={2} className={diff >= 0 ? "up" : "down"}>{pct(diff)}</td></tr>
            </tbody></table></div>
          </div>
        </div>
        <div className="grid2">
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">{ind.nome + " · " + years[0] + " a " + last(years)}</p><p className="panel__sub">Brasil, estado A e estado B, mesmo período.</p></div>
              <Seg label="Escala">
                <button type="button" aria-pressed={abs} onClick={() => setUi({ proScale: "abs" })}>Valores</button>
                <button type="button" aria-pressed={!abs} onClick={() => setUi({ proScale: "idx" })}>Base 100</button>
              </Seg></div>
            <div className="canvas-box"><canvas ref={serieRef} role="img" aria-label="Série histórica do indicador escolhido"></canvas></div>
          </div>
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Ranking dos estados</p><p className="panel__sub">{ind.nome + ", " + ANOS[yi] + " (" + ind.un + ")"}</p></div></div>
            <div className="tablebox" style={{ maxHeight: 340, overflowY: "auto" }}>
              <ol className="ufrank">
                {rank.map((r, i) => (
                  <li key={r[0]} className={r[0] === A || r[0] === B ? "is-sel" : ""} onClick={() => setUi({ proA: r[0] })}>
                    <span className="pos">{String(i + 1).padStart(2, "0")}</span>
                    <div><span>{UFNAME[r[0]]}</span><div className="bar"><i style={{ width: `${(r[1] / max) * 100}%`, ...(r[0] === B ? { background: "var(--gold)" } : r[0] === A ? { background: "var(--navy-700)" } : {}) }} /></div></div>
                    <span className="val">{fmt(ind, r[1])}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
        <div className="panel" style={{ marginTop: 18 }}>
          <div className="panel__top"><div><p className="panel__title">Comparação entre municípios</p><p className="panel__sub">Rebanho estimado nos maiores polos do estado A (mil cabeças).</p></div></div>
          <div className="canvas-box canvas-box--sm"><canvas ref={munRef} role="img" aria-label="Rebanho por município do estado A"></canvas></div>
          <p className="note">{mun ? "Polos de referência do estado A. Dados de demonstração." : "No protótipo, a comparação municipal está montada para São Paulo e Minas Gerais. Escolha um deles como estado A."}</p>
        </div>
      </ProLock>
    </Page>
  );
}
