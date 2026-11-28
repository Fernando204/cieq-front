import { SEED } from "../lib/data";
import { Arrow } from "../lib/icons";
import { useReveal } from "../lib/hooks";
import { setUi, useUi } from "../lib/store";
import { Page, PageHeader } from "../components/PageHeader";
import { Seg } from "../components/Seg";

const STS = ["", "Publicado", "Em desenvolvimento", "Proposto"];

export function Intelligence() {
  const { idxF } = useUi();
  useReveal();
  const list = SEED.indices.filter((x) => !idxF || x.status === idxF);
  return (
    <Page id="intelligence" group="Inteligência" title="Índices CIEQ">
      <PageHeader img="/assets/img/foto/lida-1.webp" title="Índices CIEQ" desc="Índices que respondem perguntas de negócio: o que resolvem, como impactam o bolso e como impactam a criação."
        actions={<a className="btn btn--primary btn--sm" href="#sob-demanda"><span>Pedir um índice sob demanda</span></a>} />
      <div className="toolbar">
        <Seg label="Filtrar por estágio">
          {STS.map((s) => <button key={s} type="button" aria-pressed={s === idxF} onClick={() => setUi({ idxF: s })}>{s || "Todos"}</button>)}
        </Seg>
      </div>
      <div className="indices">
        {list.map((x) => (
          <article key={x.sigla} className="idx lift reveal">
            <div className="idx__img"><img src={x.img} alt="" loading="lazy" /><span className="idx__sigla">{x.sigla}</span></div>
            <div className="idx__body">
              <div className="panel__top"><div><p className="kicker">{x.cat}</p><h3 className="h3">{x.nome}</h3></div>
                <span className={`badge ${x.status === "Publicado" ? "" : x.status === "Proposto" ? "badge--line" : "badge--gold"}`.trim()}>{x.status}</span></div>
              <p className="body">{x.oque}</p>
              <div className="idx__q">
                <div><b>O que resolve</b><span>{x.resolve}</span></div>
                <div><b>Impacta no bolso</b><span>{x.bolso}</span></div>
                <div><b>Impacta a criação</b><span>{x.criacao}</span></div>
              </div>
              <ul className="pills">{x.itens.map((t) => <li key={t}>{t}</li>)}</ul>
              {x.sigla === "ICC" && <div><a className="btn btn--primary btn--sm" href="#icc"><span>Ver o ICC no CIEQ Data</span><Arrow /></a></div>}
            </div>
          </article>
        ))}
      </div>
      <div className="panel panel--night dark" style={{ marginTop: 18 }}>
        <div className="panel__top"><div><p className="panel__title">Índices privados de parceiros</p><p className="panel__sub">Empresas do setor publicam seus indicadores com o tratamento e a chancela do CIEQ.</p></div></div>
        <div className="partners">
          {SEED.parceiros.map((p) => (
            <div key={p.sigla} className="partner lift"><b>{p.sigla}</b><h3 className="h3" style={{ color: "#fff" }}>{p.nome}</h3><p className="body">{p.desc}</p><span className="badge badge--line" style={{ justifySelf: "start", color: "#c3cfd9" }}>{p.parceiro}</span></div>
          ))}
        </div>
      </div>
    </Page>
  );
}
