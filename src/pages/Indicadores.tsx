import { ANOS, CAT, FREE, SEED, fmt } from "../lib/data";
import { delta, last, pct } from "../lib/format";
import { useReveal } from "../lib/hooks";
import { Star, SearchIcon } from "../lib/icons";
import { setUi, useUi } from "../lib/store";
import { openDrawer } from "../lib/ui";
import { useInds } from "../lib/useInds";
import { cv } from "../components/Kpi";
import { Page, PageHeader } from "../components/PageHeader";
import { Spark } from "../components/Spark";

export function Indicadores() {
  const { st, inds, pro, lf } = useInds();
  const ui = useUi();
  useReveal();
  const q = ui.dataQ.trim().toLowerCase();
  const list = inds.filter((i) => (!ui.dataCat || i.cat === ui.dataCat) && (!q || (i.nome + " " + i.oque).toLowerCase().includes(q)));
  return (
    <Page id="indicadores" group="CIEQ Data" title="Indicadores">
      <PageHeader title="Indicadores públicos" desc="Divididos por categoria e explicados um a um: por que eu preciso saber disso, como impacta o bolso e como impacta a criação." />
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Categorias">
          <button className="chip" type="button" aria-pressed={!ui.dataCat} onClick={() => setUi({ dataCat: "" })}>Todos<span className="n">{inds.length}</span></button>
          {SEED.categorias.map((c) => (
            <button key={c.id} className="chip" type="button" aria-pressed={ui.dataCat === c.id} onClick={() => setUi({ dataCat: c.id })}>
              {c.nome}<span className="n">{inds.filter((i) => i.cat === c.id).length}</span>
            </button>
          ))}
        </div>
        <label className="search"><span className="sr-only">Buscar indicador</span><SearchIcon />
          <input id="busca-ind" type="search" placeholder="Buscar indicador" value={ui.dataQ} onChange={(e) => setUi({ dataQ: e.target.value })} />
        </label>
      </div>
      <div className="cards">
        {list.length ? list.map((i) => {
          const c = CAT[i.cat], d = delta(i.serie);
          return (
            <button key={i.id} className="icard lift" type="button" style={cv(c.cor)} onClick={() => openDrawer(i.id)}>
              <div className="icard__top"><span className="icard__cat"><i></i>{c.nome}</span>{st.fav.includes(i.id) && <span style={{ color: "var(--gold-lo)" }}><Star /></span>}</div>
              <h3>{i.nome}</h3>
              <div className="icard__v"><b>{fmt(i, last(i.serie))}</b><span>{i.un}</span><span className={`kpi__delta ${d >= 0 ? "up" : "down"}`}>{pct(d)}</span></div>
              <Spark values={i.serie} lockFrom={lf} />
              <div className="icard__foot"><span>{pro ? ANOS[0] + "–" + last(ANOS) : FREE.join(" e ")}</span><span className="open">Entender o indicador</span></div>
            </button>
          );
        }) : <p className="empty">Nenhum indicador encontrado para “{q}”. Tente outra palavra ou limpe o filtro.</p>}
      </div>
    </Page>
  );
}
