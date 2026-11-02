import { useEffect, useLayoutEffect, useState, type ReactElement } from "react";
import { GlobalSearch } from "./components/GlobalSearch";
import { Drawer } from "./components/Drawer";
import { ModalHost, Toast } from "./components/Overlays";
import { Sidebar } from "./components/Sidebar";
import { RM } from "./lib/format";
import { ALIAS, ANCHOR_PAGE, PAGES, PAGE_IDS } from "./lib/pages";
import { mutate } from "./lib/store";
import { closeDrawer, closeModal, drawerIsOpen, modalIsOpen } from "./lib/ui";
import { Data } from "./pages/Data";
import { Dados } from "./pages/Dados";
import { Educacao } from "./pages/Educacao";
import { Icc } from "./pages/Icc";
import { Conteudos } from "./pages/Conteudos";
import { Indicadores } from "./pages/Indicadores";
import { Inicio } from "./pages/Inicio";
import { Intelligence } from "./pages/Intelligence";
import { Proposta, SobDemanda } from "./pages/Formularios";
import { Meu } from "./pages/Meu";
import { Paineis } from "./pages/Paineis";
import { Pesquisa } from "./pages/Pesquisa";
import { Pro } from "./pages/Pro";
import { Rebanho } from "./pages/Rebanho";

const VIEWS: Record<string, () => ReactElement> = {
  inicio: Inicio, data: Data, rebanho: Rebanho, indicadores: Indicadores, icc: Icc, conteudos: Conteudos,
  pro: Pro, paineis: Paineis, meu: Meu, intelligence: Intelligence, "sob-demanda": SobDemanda,
  pesquisa: Pesquisa, proposta: Proposta, educacao: Educacao, dados: Dados,
};

/* roteamento por hash; endereços antigos continuam funcionando */
function parseHash() {
  let tok = (location.hash || "#inicio").slice(1) || "inicio";
  tok = ALIAS[tok] || tok;
  let page: string | null = PAGE_IDS.includes(tok) ? tok : null;
  let anchor: string | null = null;
  if (!page && ANCHOR_PAGE[tok]) { page = ANCHOR_PAGE[tok]; anchor = tok; }
  return { page: page || "inicio", anchor };
}

function Footer() {
  return (
    <footer className="foot">
      <p>Protótipo de front-end do ecossistema de produtos do CIEQ, Centro de Inteligência da Equideocultura. O efetivo de equinos (rebanho, municípios, estados) vem do IBGE, Tabela 3939. Os demais números são dados de demonstração e não devem ser usados para consulta.</p>
      <details>
        <summary>Créditos das imagens e dos dados</summary>
        <ul>
          <li>Red roan Quarter Horse, Betty Wills (Atsme), CC BY-SA 4.0, Wikimedia Commons</li>
          <li>WM Nafis, Arabian horse, OliverSeitz, domínio público, Wikimedia Commons</li>
          <li>Foal and mare, Opittman, CC0, Wikimedia Commons</li>
          <li>Mangalarga Marchador, Fábio Vidigal, CC BY-SA 2.5, Wikimedia Commons</li>
          <li>Demais fotos: acervo do Rally Equestre e do Portal de Pesquisas CNA (Wikimedia Commons, licenças CC; créditos completos nessas páginas).</li>
          <li>Malha estadual: IBGE.</li>
          <li>Efetivo de equinos por estado e município: IBGE, Pesquisa da Pecuária Municipal, Tabela 3939 (1974 a 2025; 2025 preliminar).</li>
        </ul>
      </details>
    </footer>
  );
}

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [sideOpen, setSideOpen] = useState(false);
  const page = route.page;
  const meta = PAGES.find((p) => p.id === page)!;
  const View = VIEWS[page];

  useEffect(() => {
    const on = () => { setRoute(parseHash()); setSideOpen(false); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  /* ao entrar numa tela: título, última página, rolagem */
  useLayoutEffect(() => {
    document.title = meta.title + " · Plataforma CIEQ";
    mutate((s) => ({ ...s, ultimaPagina: page }));
    if (!route.anchor) window.scrollTo(0, 0);
  }, [page]);

  /* âncoras dentro de uma tela */
  useEffect(() => {
    if (!route.anchor) return;
    const raf = requestAnimationFrame(() => document.getElementById(route.anchor as string)?.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" }));
    return () => cancelAnimationFrame(raf);
  }, [route]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (modalIsOpen()) closeModal();
      else if (drawerIsOpen()) closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>
      <div className={`app${sideOpen ? " side-open" : ""}`}>
        <Sidebar page={page} />
        <button className="side__scrim" type="button" aria-label="Fechar menu" onClick={() => setSideOpen(false)}></button>
        <div className="main">
          <header className="bar">
            <button className="bar__menu" type="button" aria-label="Abrir menu" aria-expanded={sideOpen} onClick={() => setSideOpen(!sideOpen)}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <nav className="bar__crumb" aria-label="Você está em">
              <span>{meta.group}</span>
              <svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <b>{meta.title}</b>
            </nav>
            <GlobalSearch page={page} />
          </header>
          <main id="conteudo" className="content">
            <View key={page} />
            <Footer />
          </main>
        </div>
      </div>
      <Drawer />
      <Toast />
      <ModalHost />
    </>
  );
}
