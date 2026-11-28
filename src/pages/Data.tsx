import { ANOS, fmt } from "../lib/data";
import { delta, last, pct } from "../lib/format";
import { useReveal } from "../lib/hooks";
import { openDrawer } from "../lib/ui";
import { useInds } from "../lib/useInds";
import { Kpi } from "../components/Kpi";
import { Page, PageHeader } from "../components/PageHeader";
import { Spark } from "../components/Spark";
import { HorsesSource } from "../components/HorsesSource";

export function Data() {
  const { byId, lf } = useInds();
  useReveal();
  return (
    <Page id="data" group="CIEQ Data" title="Painel executivo">
      <PageHeader img="/assets/img/hero/campo-2.webp" title="Painel executivo"
        desc="Os números principais do setor em 2025, com a linha do tempo de cada um. No acesso gratuito, as séries mostram 2024 e 2025."
        actions={<a className="btn btn--glass" href="#indicadores"><span>Ver todos os indicadores</span></a>} />
      <div className="kpis">{["rebanho", "municipios", "gta", "comex"].map((id) => <Kpi key={id} ind={byId(id)} lf={lf} />)}</div>
      <HorsesSource />
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="panel__top"><div><p className="panel__title">Registros por raça em 2025</p><p className="panel__sub">Brasileiro de Hipismo, Quarto de Milha e Árabe. Toque em uma raça para abrir a série.</p></div></div>
        <div className="breeds">
          {["raca-bh", "raca-qm", "raca-arabe"].map((id) => {
            const i = byId(id);
            return (
              <button key={id} className="breed" type="button" onClick={() => openDrawer(id)}>
                <img src={i.img} alt="" loading="lazy" />
                <div className="breed__body">
                  <span className="badge" style={{ justifySelf: "start" }}>{i.raca}</span>
                  <h3>{i.nome}</h3><b>{fmt(i, last(i.serie))}</b>
                  <span>{i.un} em {last(ANOS)} · {pct(delta(i.serie))}</span>
                  <Spark values={i.serie} lockFrom={lf} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Page>
  );
}
