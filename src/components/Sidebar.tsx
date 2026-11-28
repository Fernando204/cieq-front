import { Fragment, type ReactNode } from "react";
import { getUserPlan, isAdmin, useAppState } from "../lib/store";
import { delta } from "../lib/format";
import { applySeries } from "../lib/store";

const Ic = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 20 20" aria-hidden="true">{children}</svg>;

interface Item { id: string; label: string; icon: ReactNode; count?: "alerts" | "leads" }
const GROUPS: { title?: string; tag?: ReactNode; items: Item[] }[] = [
  { items: [{ id: "inicio", label: "Visão geral", icon: <path d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z" /> }] },
  { title: "CIEQ Data", tag: <span className="tag-free">Free</span>, items: [
    { id: "data", label: "Painel executivo", icon: <path d="M3 3h6v6H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 11h6v6H3z" /> },
    { id: "rebanho", label: "Rebanho · IBGE", icon: <path d="M3 5l4.5-2 5 2L17 3v12l-4.5 2-5-2L3 17z M7.5 3v12 M12.5 5v12" /> },
    { id: "indicadores", label: "Indicadores", icon: <path d="M3 17h14M5 14V9m4 5V5m4 9v-3m4 3V7" /> },
    { id: "icc", label: "Custo do Cavalo", icon: <><circle cx="10" cy="10" r="7" /><path d="M12.2 7.5c-.4-.9-1.3-1.3-2.3-1.3-1.3 0-2.2.7-2.2 1.7 0 2.4 4.8 1.2 4.8 3.8 0 1.1-1 1.9-2.5 1.9-1.1 0-2-.5-2.4-1.4M10 5v1.2m0 7.6V15" /></> },
    { id: "conteudos", label: "Notícias e agenda", icon: <path d="M4 3h9l3 3v11H4zM7 8h6M7 11h6M7 14h4" /> },
  ] },
  { title: "Plataforma PRO", tag: <span className="tag-pro">PRO</span>, items: [
    { id: "pro", label: "Comparar estados", icon: <path d="M3 15l4-5 3 3 3-6 4 8M3 17h14" /> },
    { id: "paineis", label: "Painéis por segmento", icon: <><rect x="3" y="3" width="14" height="14" rx="2" /><path d="M3 8h14M8 8v9" /></> },
    { id: "meu", label: "Meu painel e alertas", count: "alerts", icon: <path d="m10 3 2.1 4.4 4.9.7-3.5 3.4.8 4.8L10 14l-4.3 2.3.8-4.8L3 8.1l4.9-.7z" /> },
  ] },
  { title: "Inteligência", items: [
    { id: "intelligence", label: "Índices CIEQ", icon: <path d="M10 3a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9zM8 17h4" /> },
    { id: "sob-demanda", label: "Índice sob demanda", icon: <path d="M10 4v12M4 10h12" /> },
  ] },
  { title: "Pesquisa e educação", items: [
    { id: "pesquisa", label: "CIEQ Pesquisa", icon: <><circle cx="9" cy="9" r="5" /><path d="m13 13 4 4" /></> },
    { id: "proposta", label: "Solicitar proposta", icon: <path d="M4 4h12v9H8l-4 3z" /> },
    { id: "educacao", label: "Cursos e Rally", icon: <path d="M2 8l8-4 8 4-8 4zM5 9.5V14c1.5 1.5 8.5 1.5 10 0V9.5" /> },
  ] },
  { title: "Sistema", items: [
    { id: "dados", label: "Dados locais", count: "leads", icon: <><ellipse cx="10" cy="5" rx="6" ry="2.5" /><path d="M4 5v10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5M4 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" /></> },
  ] },
];

export function Sidebar({ page }: { page: string }) {
  const st = useAppState();
  const plan = getUserPlan();
  const pro = plan === "PRO";
  const hits = st.alertas.filter((a) => {
    const i = applySeries(st.series).find((x) => x.id === a.id);
    return i && Math.abs(delta(i.serie)) >= a.lim;
  }).length;

  return (
    <aside className="side" aria-label="Navegação principal">
      <a className="side__brand" href="#inicio" aria-label="CIEQ, Plataforma de Inteligência. Visão geral">
        <img src="/assets/img/logos/cieq-brasil.png" alt="CIEQ Brasil" width="538" height="272" />
        <span>Plataforma de<br />Inteligência</span>
      </a>
      <nav className="side__nav">
        {GROUPS.map((g, gi) => (
          <Fragment key={gi}>
            {g.title && <p className="side__group">{g.title} {g.tag}</p>}
            {g.items.map((it) => (
              <a key={it.id} href={`#${it.id}`} aria-current={page === it.id ? "page" : undefined}>
                <Ic>{it.icon}</Ic>{it.label}
                {it.count === "alerts" && <span className={`side__count${hits > 0 ? " is-hot" : ""}`} title={hits ? hits + " alerta(s) disparado(s)" : ""}>{hits ? String(hits) : ""}</span>}
                {it.count === "leads" && <span className="side__count">{st.leads.length ? String(st.leads.length) : ""}</span>}
              </a>
            ))}
          </Fragment>
        ))}
        {isAdmin() && (
          <>
            <p className="side__group">Administração</p>
            <a href="#admin" aria-current={page === "admin" ? "page" : undefined}>
              <Ic><path d="M10 3l6 2v5c0 4-2.6 6.4-6 7-3.4-.6-6-3-6-7V5z" /></Ic>Painel administrativo
            </a>
          </>
        )}
      </nav>
      <div className={`side__plan${pro ? " is-pro" : ""}`}>
        <div><span>Seu plano</span><b>{plan}</b></div>
      </div>
    </aside>
  );
}
