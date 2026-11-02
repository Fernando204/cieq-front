import { useRef } from "react";
import { ANOS, CAT, fmt } from "../lib/data";
import { delta, last, nf, pct } from "../lib/format";
import { useReveal } from "../lib/hooks";
import { Close } from "../lib/icons";
import { mutate } from "../lib/store";
import { openDrawer, toast } from "../lib/ui";
import { useInds } from "../lib/useInds";
import { cv } from "../components/Kpi";
import { Page, PageHeader } from "../components/PageHeader";
import { ProLock } from "../components/ProLock";
import { Spark } from "../components/Spark";

export function Meu() {
  const { st, inds, byId } = useInds();
  const sel = useRef<HTMLSelectElement>(null);
  const lim = useRef<HTMLInputElement>(null);
  useReveal();

  const insights = inds.map((i) => ({ i, d: delta(i.serie) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 3);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = sel.current!.value, l = parseFloat(lim.current!.value);
    if (!isFinite(l) || l <= 0) { toast("Informe um limite maior que zero"); return; }
    mutate((s) => ({ ...s, alertas: [...s.alertas, { id, lim: l }] }));
    toast("Alerta criado");
  };

  return (
    <Page id="meu" group="Plataforma PRO" title="Meu painel e alertas">
      <PageHeader title="Meu painel e alertas" desc="Fixe indicadores com a estrela e crie alertas de variação. Tudo fica salvo neste navegador." />
      <ProLock>
        <div className="grid2">
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Meu painel</p><p className="panel__sub">Indicadores fixados por você.</p></div></div>
            <div className="mine">
              {st.fav.length
                ? st.fav.map(byId).filter(Boolean).map((i) => (
                    <div key={i.id} className="kpi" style={{ ...cv(CAT[i.cat].cor), cursor: "default" }}>
                      <div className="icard__top">
                        <span className="kpi__label">{i.nome}</span>
                        <button className="iconbtn" type="button" aria-label={`Remover ${i.nome} do painel`}
                          onClick={() => { mutate((s) => ({ ...s, fav: s.fav.filter((x) => x !== i.id) })); toast("Removido do seu painel"); }}><Close /></button>
                      </div>
                      <span className="kpi__v">{fmt(i, last(i.serie))}</span>
                      <span className={`kpi__delta ${delta(i.serie) >= 0 ? "up" : "down"}`}>{pct(delta(i.serie))}</span>
                      <Spark values={i.serie} />
                    </div>
                  ))
                : <p className="empty" style={{ gridColumn: "1/-1" }}>Seu painel está vazio. Abra qualquer indicador e toque em “Fixar no meu painel”.</p>}
            </div>
          </div>
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Alertas</p><p className="panel__sub">Avisa quando a variação anual passar do limite.</p></div></div>
            <form className="form-row" onSubmit={submit}>
              <label className="field" style={{ flex: "1 1 200px" }}><span className="sr-only">Indicador do alerta</span>
                <select className="select" id="al-ind" ref={sel}>{inds.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
              <label className="field" style={{ flex: "0 1 120px" }}><span className="sr-only">Limite de variação em %</span>
                <input className="input" id="al-lim" ref={lim} type="number" step="0.5" defaultValue={3} min="0" aria-label="Limite em %" /></label>
              <button className="btn btn--primary btn--sm" type="submit">Criar alerta</button>
            </form>
            <div className="alerts">
              {st.alertas.length
                ? st.alertas.map((a, k) => {
                    const i = byId(a.id); if (!i) return null;
                    const d = delta(i.serie), hit = Math.abs(d) >= a.lim;
                    return (
                      <div key={k} className={`alert${hit ? " is-hit" : ""}`}>
                        <span className="alert__icon"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3a5 5 0 0 0-5 5v3l-1.5 3h13L15 11V8a5 5 0 0 0-5-5zM8 16a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg></span>
                        <div><b>{i.nome}</b><span>{hit ? "Disparado: variou " + pct(d) + " em " + last(ANOS) : "Monitorando: avisa acima de ±" + nf(a.lim, 1) + "% (hoje " + pct(d) + ")"}</span></div>
                        <button className="iconbtn" type="button" aria-label="Excluir alerta" onClick={() => { mutate((s) => ({ ...s, alertas: s.alertas.filter((_, x) => x !== k) })); toast("Alerta excluído"); }}><Close /></button>
                      </div>
                    );
                  })
                : <p className="empty">Nenhum alerta. Crie o primeiro acima.</p>}
            </div>
          </div>
        </div>
        <div className="panel" style={{ marginTop: 18 }}>
          <div className="panel__top"><div><p className="panel__title">Insights automáticos</p><p className="panel__sub">Leituras geradas a partir das maiores variações de 2025.</p></div></div>
          <div className="cards">
            {insights.map(({ i, d }) => (
              <button key={i.id} className="icard lift" type="button" style={cv(CAT[i.cat].cor)} onClick={() => openDrawer(i.id)}>
                <span className="icard__cat"><i></i>{CAT[i.cat].nome}</span>
                <h3>{i.nome} {d >= 0 ? "acelera" : "recua"} {pct(d)}</h3>
                <p className="body" style={{ fontSize: ".92rem" }}>{d >= 0 ? i.bolso : i.porque}</p>
                <div className="icard__foot"><span>{last(ANOS) - 1} → {last(ANOS)}</span><span className="open">Ver indicador</span></div>
              </button>
            ))}
          </div>
        </div>
      </ProLock>
    </Page>
  );
}
