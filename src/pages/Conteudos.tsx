import { SEED } from "../lib/data";
import { setUi, useUi } from "../lib/store";
import { Page, PageHeader } from "../components/PageHeader";
import { Seg } from "../components/Seg";

const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dm = (d: string) => { const [y, m, dd] = d.split("-"); return { d: dd, m: MES[+m - 1], y }; };

const TABS: [string, string][] = [["noticias", "Notícias do setor"], ["calendario", "Calendário nacional"], ["glossario", "Glossário"], ["biblioteca", "Biblioteca de estudos"]];

export function Conteudos() {
  const { contentTab: tab } = useUi();
  return (
    <Page id="conteudos" group="CIEQ Data" title="Notícias e agenda">
      <PageHeader title="Notícias, calendário, glossário e biblioteca" desc="O que acompanhar no setor, os termos dos indicadores e os estudos de referência." />
      <Seg className="tabs" label="Conteúdos">
        {TABS.map(([k, t]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setUi({ contentTab: k })}>{t}</button>)}
      </Seg>
      <div>
        {tab === "noticias" && (
          <div className="news">
            {SEED.noticias.map((n) => (
              <article key={n.t} className="newsc lift"><img src={n.img} alt="" loading="lazy" /><div><small>{n.c} · {dm(n.d).d} {dm(n.d).m}</small><h3>{n.t}</h3></div></article>
            ))}
          </div>
        )}
        {tab === "calendario" && (
          <div className="cal">
            {SEED.calendario.map((c) => (
              <div key={c.d + c.t} className="cal__row"><div className="cal__date">{dm(c.d).d}<small>{dm(c.d).m} {dm(c.d).y}</small></div><div><b>{c.t}</b><span>{c.l}</span></div><span className="badge badge--line">{c.tipo}</span></div>
            ))}
          </div>
        )}
        {tab === "glossario" && <div className="gloss">{SEED.glossario.map((g) => <div key={g[0]}><b>{g[0]}</b><span>{g[1]}</span></div>)}</div>}
        {tab === "biblioteca" && (
          <div className="lib">
            {SEED.biblioteca.map((l) => (
              <div key={l.t} className="libc"><div className="libc__cover">{l.img ? <img src={l.img} alt="" loading="lazy" /> : l.ano}</div><div><b>{l.t}</b><span>{l.org} · {l.ano}</span></div></div>
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
