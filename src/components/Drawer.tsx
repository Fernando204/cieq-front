import { useEffect, useRef } from "react";
import { ANOS, CAT, FREE, fmt } from "../lib/data";
import { C } from "../lib/chart";
import { useChart } from "../lib/chart";
import { delta, last, nf, pct } from "../lib/format";
import { Arrow, Close, Lock, Star } from "../lib/icons";
import { applySeries, mutate, setUi, useAppState } from "../lib/store";
import { closeDrawer, toast, useDrawer } from "../lib/ui";
import { activatePro } from "./ProLock";
import { cv } from "./Kpi";

void C;

function DrawerBody({ id }: { id: string }) {
  const st = useAppState();
  const ind = applySeries(st.series).find((i) => i.id === id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pro = st.plano === "pro";
  const lf = pro ? 0 : ANOS.indexOf(FREE[0]);

  useChart(canvas, () => ind && {
    type: "bar",
    data: {
      labels: ANOS,
      datasets: [
        { data: ind.serie.map((v, i) => (i < lf ? null : v)), backgroundColor: CAT[ind.cat].cor, borderRadius: 6, label: ind.un },
        { data: ind.serie.map((v, i) => (i < lf ? v : null)), backgroundColor: "rgba(156,122,44,0.18)", borderColor: "rgba(156,122,44,0.5)", borderWidth: 1, borderDash: [4, 4], borderRadius: 6, label: "Disponível no PRO" },
      ],
    },
    options: {
      plugins: {
        legend: { display: lf > 0, position: "bottom" },
        tooltip: { callbacks: { label: (c: { datasetIndex: number; raw: unknown }) => (c.datasetIndex === 1 ? "Disponível no PRO" : fmt(ind, c.raw as number) + " " + ind.un) } },
      },
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: false, beginAtZero: false, ticks: { callback: (v: number | string) => nf(Number(v)) } } },
    },
  }, [id, lf, st.series]);

  useEffect(() => {
    const t = setTimeout(() => document.querySelector<HTMLElement>(".drawer__panel .iconbtn.drawer__close")?.focus(), 50);
    return () => clearTimeout(t);
  }, [id]);

  if (!ind) return null;
  const cat = CAT[ind.cat];
  const fav = st.fav.includes(id);
  const d = delta(ind.serie);

  const toggleFav = () => {
    const i = st.fav.indexOf(id);
    mutate((s) => ({ ...s, fav: i >= 0 ? s.fav.filter((x) => x !== id) : [...s.fav, id] }));
    toast(i >= 0 ? "Removido do seu painel" : "Fixado no seu painel");
  };

  return (
    <>
      <button className="iconbtn drawer__close" type="button" aria-label="Fechar" onClick={closeDrawer}>
        <svg width="16" height="16" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      <div style={{ display: "grid", gap: "10px" }}>
        <span className="icard__cat" style={cv(cat.cor)}><i></i>{cat.nome}</span>
        <h2 id="dr-title" className="h2" style={{ fontSize: "clamp(1.7rem,3vw,2.4rem)" }}>{ind.nome}</h2>
        <p className="body">{ind.oque}</p>
      </div>
      <div className="kpis kpis--3">
        <div className="kpi" style={{ cursor: "default" }}><span className="kpi__label">Valor em {last(ANOS)}</span><span className="kpi__v">{fmt(ind, last(ind.serie))}</span><span className="kpi__u">{ind.un}</span></div>
        <div className="kpi" style={{ cursor: "default" }}><span className="kpi__label">Variação no ano</span><span className={`kpi__v ${d >= 0 ? "up" : "down"}`}>{pct(d)}</span><span className="kpi__u">{last(ANOS) - 1} para {last(ANOS)}</span></div>
        <div className="kpi" style={{ cursor: "default" }}>
          <span className="kpi__label">Desde {ANOS[0]}</span>
          <span className="kpi__v">{pro ? pct(((last(ind.serie) - ind.serie[0]) / ind.serie[0]) * 100) : <><Lock /> PRO</>}</span>
          <span className="kpi__u">{pro ? "série completa" : "disponível na Plataforma PRO"}</span>
        </div>
      </div>
      <div className="panel">
        <div className="panel__top">
          <div><p className="panel__title">Linha do tempo</p><p className="panel__sub">{pro ? "Série completa, " + ANOS[0] + " a " + last(ANOS) : "Gratuito: últimos 2 anos. Demais anos no PRO."}</p></div>
          <div className="years">{ANOS.map((a, i) => <span key={a} className={i < lf ? "is-lock" : ""}>{i < lf && <Lock />}{a}</span>)}</div>
        </div>
        <div className="canvas-box canvas-box--sm"><canvas ref={canvas} role="img" aria-label={`Série anual de ${ind.nome}`}></canvas></div>
      </div>
      <div className="why">
        <div><b>Por que eu preciso saber disso?</b><span>{ind.porque}</span></div>
        <div><b>Isso impacta no meu bolso</b><span>{ind.bolso}</span></div>
        <div><b>Isso impacta a criação</b><span>{ind.criacao}</span></div>
      </div>
      <p className="note">Fonte: {ind.fonte}. Dados de demonstração do protótipo.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
        <button className={`btn ${fav ? "btn--gold" : "btn--ghost"}`} type="button" onClick={toggleFav}><Star /><span>{fav ? "No meu painel" : "Fixar no meu painel"}</span></button>
        {pro
          ? <a className="btn btn--primary" href="#pro-painel" onClick={() => { setUi({ proInd: ind.id }); closeDrawer(); }}><span>Comparar estados</span><Arrow /></a>
          : <button className="btn btn--gold" type="button" onClick={activatePro}><span>Ver série completa no PRO</span></button>}
      </div>
    </>
  );
}

/* gaveta do indicador. Arrastar para a direita fecha: acompanha o dedo 1:1, resiste para a esquerda
   e decide pela velocidade, não só pela distância. */
export function Drawer() {
  const { id, open } = useDrawer();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!open && panel.current) panel.current.style.transform = ""; }, [open]);

  useEffect(() => {
    const dpanel = panel.current;
    if (!dpanel) return;
    let x0 = 0, y0 = 0, dx = 0, pid: number | null = null, dragging = false;
    let hist: [number, number][] = [];
    const rubber = (o: number, d: number) => (o * d * 0.55) / (d + 0.55 * Math.abs(o));
    const isOpen = () => !!dpanel.closest(".drawer")?.classList.contains("is-open");
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || !isOpen() || (e.target as Element).closest("canvas, input, select, textarea")) return;
      if (pid !== null) return; // ignora um segundo dedo
      pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; dragging = false; hist = [[e.clientX, e.timeStamp]];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!dragging) {
        if (Math.abs(mx) < 10 || Math.abs(mx) < Math.abs(my)) { if (Math.abs(my) > 10) pid = null; return; }
        dragging = true; dpanel.setPointerCapture(pid as number); dpanel.classList.add("is-dragging"); x0 = e.clientX;
      }
      dx = e.clientX - x0;
      const w = dpanel.offsetWidth;
      dpanel.style.transform = `translateX(${dx >= 0 ? dx : rubber(dx, w)}px)`;
      hist.push([e.clientX, e.timeStamp]); if (hist.length > 5) hist.shift();
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      pid = null; if (!dragging) return;
      dragging = false; dpanel.classList.remove("is-dragging");
      const a = hist[0], b = hist[hist.length - 1], v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]); // px/ms
      if (dx > dpanel.offsetWidth * 0.35 || v > 0.11) closeDrawer();
      else dpanel.style.transform = "";
    };
    dpanel.addEventListener("pointerdown", down);
    dpanel.addEventListener("pointermove", move);
    dpanel.addEventListener("pointerup", end);
    dpanel.addEventListener("pointercancel", end);
    return () => {
      dpanel.removeEventListener("pointerdown", down);
      dpanel.removeEventListener("pointermove", move);
      dpanel.removeEventListener("pointerup", end);
      dpanel.removeEventListener("pointercancel", end);
    };
  }, []);

  return (
    <div className={`drawer${open ? " is-open" : ""}`} aria-hidden={!open}>
      <button className="drawer__back" type="button" aria-label="Fechar" onClick={closeDrawer}></button>
      <div className="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="dr-title" ref={panel}>
        {id && <DrawerBody id={id} />}
      </div>
    </div>
  );
}
