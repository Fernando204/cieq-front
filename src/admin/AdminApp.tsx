import { useEffect, useState, type ReactNode } from "react";
import { ModalHost, Toast } from "../components/Overlays";
import { confirmLogout } from "../components/LogoutConfirm";
import { useAuthUser } from "../lib/store";
import { TotalHorsesAdmin } from "./TotalHorsesAdmin";

const Ic = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 20 20" aria-hidden="true">{children}</svg>;

interface Section { id: string; label: string; icon: ReactNode; view: () => ReactNode }
/* novas abas do admin entram aqui */
const SECTIONS: Section[] = [
  { id: "total-cavalos", label: "Total de cavalos", icon: <path d="M4 5h12M4 10h12M4 15h12" />, view: () => <TotalHorsesAdmin /> },
];

export function AdminApp({ section }: { section: string }) {
  const user = useAuthUser();
  const [sideOpen, setSideOpen] = useState(false);
  const [sideCollapsed, setSideCollapsed] = useState(false);
  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  useEffect(() => { document.title = `${current.label} · Administração · CIEQ`; }, [current]);
  useEffect(() => { setSideOpen(false); window.scrollTo(0, 0); }, [current.id]);

  return (
    <>
      <div className={`app admin${sideOpen ? " side-open" : ""}${sideCollapsed ? " side-collapsed" : ""}`}>
        <aside className="side" aria-label="Navegação da administração">
          <a className="side__brand" href="#admin" aria-label="CIEQ, Administração">
            <img src="/assets/img/logos/cieq-brasil.png" alt="CIEQ Brasil" width="538" height="272" />
            <span>Administração</span>
          </a>
          <nav className="side__nav">
            <p className="side__group">Dados</p>
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#admin/${s.id}`} aria-current={s.id === current.id ? "page" : undefined}>
                <Ic>{s.icon}</Ic>{s.label}
              </a>
            ))}
            <p className="side__group">Plataforma</p>
            <a href="#inicio"><Ic><path d="M12 4l-6 6 6 6M6 10h11" /></Ic>Voltar à plataforma</a>
          </nav>
        </aside>
        <button className="side__scrim" type="button" aria-label="Fechar menu" onClick={() => setSideOpen(false)}></button>
        <div className="main">
          <header className="bar">
            <button className="bar__menu" type="button" aria-label="Alternar menu de navegação"
              aria-expanded={window.matchMedia("(max-width: 980px)").matches ? sideOpen : !sideCollapsed}
              onClick={() => {
                if (window.matchMedia("(max-width: 980px)").matches) setSideOpen((o) => !o);
                else setSideCollapsed((c) => !c);
              }}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <nav className="bar__crumb" aria-label="Você está em">
              <span>Administração</span>
              <svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <b>{current.label}</b>
            </nav>
            <div className="bar__user">
              <span>{user?.name || "Conta"}</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={confirmLogout}>Sair</button>
            </div>
          </header>
          <main id="conteudo" className="content">{current.view()}</main>
        </div>
      </div>
      <Toast />
      <ModalHost />
    </>
  );
}
