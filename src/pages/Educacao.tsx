import { SEED } from "../lib/data";
import { setUi, useUi } from "../lib/store";
import { Page, PageHeader } from "../components/PageHeader";
import { Seg } from "../components/Seg";

const FORMATOS: [string, string][] = [["", "Todos"], ["Online", "Online"], ["Presencial", "Presenciais"]];

export function Educacao() {
  const { curF } = useUi();
  return (
    <Page id="educacao" group="Pesquisa e educação" title="Cursos e Rally">
      <PageHeader img="/assets/img/hero/adestramento.webp" title="CIEQ Educação" desc="Cursos presenciais e online, capacitação de gestores, associações e órgãos públicos." />
      <div className="toolbar">
        <Seg label="Formato">{FORMATOS.map(([v, t]) => <button key={v} type="button" aria-pressed={curF === v} onClick={() => setUi({ curF: v })}>{t}</button>)}</Seg>
      </div>
      <div className="courses">
        {SEED.cursos.filter((c) => !curF || c.f === curF).map((c) => (
          <article key={c.t} className="course lift">
            <div className="course__meta"><span className={`badge ${c.f === "Online" ? "" : "badge--line"}`.trim()}>{c.f}</span><span className="badge badge--line">{c.h}</span></div>
            <h3>{c.t}</h3><p className="note">Para: {c.p}</p>
          </article>
        ))}
      </div>
      <div className="rally" style={{ marginTop: 18 }}>
        <img src="/assets/img/hero/cavalo-trabalho-1.webp" alt="" loading="lazy" />
        <h2 className="h3" style={{ color: "#fff" }}>Rally Equestre: a pesquisa que vai a campo</h2>
        <p>Iniciativa CIEQ em parceria com a ESALQ. Oito rotas em São Paulo, mais de 300 estabelecimentos e 100 agentes econômicos no escopo planejado da primeira edição. Os dados entram direto no data center do CIEQ.</p>
        <div><a className="btn btn--primary btn--sm" href="https://claude.ai/artifact/7SzS4Cg4mBMGb2qhRgELuP" target="_blank" rel="noopener"><span>Conhecer o Rally Equestre</span></a></div>
      </div>
    </Page>
  );
}
