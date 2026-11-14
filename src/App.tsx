import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { GlobalSearch } from "./components/GlobalSearch";
import { Drawer } from "./components/Drawer";
import { ModalHost, Toast } from "./components/Overlays";
import { Sidebar } from "./components/Sidebar";
import { RM } from "./lib/format";
import { ALIAS, ANCHOR_PAGE, PAGES, PAGE_IDS } from "./lib/pages";
import { mutate, getAuthUser, isAdmin, isAuthenticated, isPro, setAuthStatus, setAuthUser, useAuthStatus, useAuthUser } from "./lib/store";
import { fetchSession } from "./lib/auth";
import { loadHorses, resetHorses } from "./lib/horses";
import { AdminApp } from "./admin/AdminApp";
import { AuthScreen } from "./components/AuthScreen";
import { SessionSplash } from "./components/SessionSplash";
import { ProfileButton } from "./components/ProfileModal";
import { closeDrawer, closeModal, drawerIsOpen, modalIsOpen, toast } from "./lib/ui";
import { Close, Lock } from "./lib/icons";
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

const AUTH_PAGES = new Set(["login", "register", "recover", "confirm-email"]);
const PROTECTED_PAGES = new Set([
  "pro", "paineis", "meu",
  "intelligence", "sob-demanda",
  "pesquisa", "proposta", "educacao",
]);

const isAdminTok = (tok: string) => tok === "admin" || tok.startsWith("admin/");
/* #admin só abre para ADM; a interface esconde, o backend é quem protege os endpoints */
const adminDenied = () => isAdminTok(location.hash.slice(1).split("?")[0]) && !isAdmin();

/* roteamento por hash; endereços antigos continuam funcionando */
function parseHash() {
  let raw = (location.hash || "#inicio").slice(1) || "inicio";
  const [tok, query = ""] = raw.split("?");
  const pageTok = ALIAS[tok] || tok;

  if (!isAuthenticated()) {
    const page = AUTH_PAGES.has(pageTok) ? pageTok : "login";
    return { page, anchor: null, query: query ? `?${query}` : "" };
  }

  if (isAdminTok(tok)) return { page: isAdmin() ? "admin" : "inicio", anchor: null, query: query ? `?${query}` : "" };

  let page: string | null = PAGE_IDS.includes(pageTok) ? pageTok : null;
  let anchor: string | null = null;
  if (!page && ANCHOR_PAGE[tok]) { page = ANCHOR_PAGE[tok]; anchor = tok; }
  return { page: page || "inicio", anchor, query: query ? `?${query}` : "" };
}

/* rota inicial/atual já com o bloqueio das telas PRO aplicado */
function resolveRoute() {
  const next = parseHash();
  const blocked = PROTECTED_PAGES.has(next.page) && !isPro();
  return {
    route: blocked ? { ...next, page: "inicio", anchor: null } : next,
    unavailable: blocked ? next.page : null,
  };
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
  const authStatus = useAuthStatus();
  const authUser = useAuthUser();
  const [route, setRoute] = useState(() => resolveRoute().route);
  const [sideOpen, setSideOpen] = useState(false);
  const [sideCollapsed, setSideCollapsed] = useState(false);
  const [unavailablePage, setUnavailablePage] = useState<string | null>(() => resolveRoute().unavailable);
  const currentRoute = useRef(route);
  currentRoute.current = route;
  const isLoggedIn = authStatus === "authenticated";
  const page = route.page;
  const meta = PAGES.find((p) => p.id === page);
  const View = VIEWS[page];

  /* 1) ao abrir o app, pergunta ao servidor quem está logado (cookie via credentials: include) */
  const verifySession = useCallback(() => {
    setAuthStatus("checking");
    fetchSession().then(setAuthUser).catch(() => setAuthUser(null)); /* qualquer erro em /auth/session: segue para o login */
  }, []);
  useEffect(() => { verifySession(); }, [verifySession]);

  /* 2) quando o resultado chega (ou o usuário sai), leva para a tela certa */
  useLayoutEffect(() => {
    if (authStatus === "checking") return;
    const tok = location.hash.slice(1).split("?")[0] || "inicio";
    const onAuthPage = AUTH_PAGES.has(ALIAS[tok] || tok);
    if (isAuthenticated() && onAuthPage) { location.hash = "#inicio"; return; }
    if (!isAuthenticated() && !onAuthPage) { location.hash = "#login"; return; }
    if (adminDenied()) { toast("Acesso restrito a administradores."); location.hash = "#inicio"; return; }
    const next = resolveRoute();
    setRoute(next.route);
    setUnavailablePage(next.unavailable);
  }, [authStatus]);

  /* carrega os totais de cavalos do banco (GET /data/total-horses) para os números do plano FREE */
  const plan = authUser?.plan;
  useEffect(() => {
    if (!isLoggedIn) { resetHorses(); return; }
    if (!isPro()) void loadHorses();
  }, [isLoggedIn, plan]);

  /* 3) ao voltar para a aba, confere se a sessão continua válida */
  useEffect(() => {
    if (!isLoggedIn) return;
    let busy = false;
    const recheck = () => {
      if (document.visibilityState !== "visible" || busy) return;
      busy = true;
      fetchSession()
        .then((user) => {
          if (!user) {
            toast("Sua sessão expirou. Entre novamente.");
            setAuthUser(null);
          } else if (JSON.stringify(user) !== JSON.stringify(getAuthUser())) {
            setAuthUser(user);
          }
        })
        .catch(() => { /* sem rede: mantém a tela atual */ })
        .finally(() => { busy = false; });
    };
    document.addEventListener("visibilitychange", recheck);
    return () => document.removeEventListener("visibilitychange", recheck);
  }, [isLoggedIn]);

  useEffect(() => {
    if (unavailablePage && location.hash.slice(1) !== page) {
      history.replaceState(null, "", `${location.pathname}${location.search}#${page}`);
    }
  }, [unavailablePage, page]);

  useEffect(() => {
    const on = () => {
      if (adminDenied()) {
        toast("Acesso restrito a administradores.");
        history.replaceState(null, "", `${location.pathname}${location.search}#${currentRoute.current.page}`);
        return;
      }
      const next = parseHash();
      if (PROTECTED_PAGES.has(next.page) && !isPro()) {
        setUnavailablePage(next.page);
        setSideOpen(false);
        history.replaceState(null, "", `${location.pathname}${location.search}#${currentRoute.current.page}`);
        return;
      }
      setUnavailablePage(null);
      setRoute(next);
      setSideOpen(false);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  /* ao entrar numa tela: título, última página, rolagem */
  useLayoutEffect(() => {
    if (!isLoggedIn) {
      document.title = "CIEQ · Acesso";
      return;
    }
    if (!meta) return;
    document.title = meta.title + " · Plataforma CIEQ";
    mutate((s) => ({ ...s, ultimaPagina: page }));
    if (!route.anchor) window.scrollTo(0, 0);
  }, [page, isLoggedIn]);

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

  useEffect(() => {
    if (!unavailablePage) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUnavailablePage(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [unavailablePage]);

  if (authStatus === "checking") return <SessionSplash />;

  if (!isLoggedIn) {
    const mode = (AUTH_PAGES.has(page) ? page : "login") as "login" | "register" | "recover" | "confirm-email";
    return (
      <>
        <AuthScreen mode={mode} query={route.query} />
        <Toast />
      </>
    );
  }

  if (page === "admin") {
    return <AdminApp section={location.hash.slice(1).split("?")[0].split("/")[1] || "total-cavalos"} />;
  }

  /* logado, mas a rota ainda aponta para uma tela de acesso: aguarda o redirecionamento */
  if (!View || !meta) return <SessionSplash />;

  return (
    <>
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>
      <div className={`app${sideOpen ? " side-open" : ""}${sideCollapsed ? " side-collapsed" : ""}`}>
        <Sidebar page={page} />
        <button className="side__scrim" type="button" aria-label="Fechar menu" onClick={() => setSideOpen(false)}></button>
        <div className="main">
          <header className="bar">
            <button className="bar__menu" type="button" aria-label="Alternar menu de navegação"
              aria-expanded={window.matchMedia("(max-width: 980px)").matches ? sideOpen : !sideCollapsed}
              onClick={() => {
                if (window.matchMedia("(max-width: 980px)").matches) setSideOpen((open) => !open);
                else setSideCollapsed((collapsed) => !collapsed);
              }}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <nav className="bar__crumb" aria-label="Você está em">
              <span>{meta.group}</span>
              <svg width="12" height="12" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <b>{meta.title}</b>
            </nav>
            <GlobalSearch page={page} />
            <div className="bar__user"><ProfileButton /></div>
          </header>
          <main id="conteudo" className="content">
            <View key={page} />
            <Footer />
          </main>
        </div>
        {unavailablePage && (
          <div className="pro-access__backdrop" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setUnavailablePage(null);
          }}>
            <section className="pro-access" role="dialog" aria-modal="true" aria-labelledby="pro-access-title">
              <button className="pro-access__close" type="button" aria-label="Fechar aviso" onClick={() => setUnavailablePage(null)}><Close /></button>
              <span className="pro-access__icon"><Lock /></span>
              <p className="kicker">Plataforma CIEQ</p>
              <h2 id="pro-access-title">{PAGES.find((item) => item.id === unavailablePage)?.title ?? "Conteúdo"} disponível na Plataforma PRO</h2>
              <p className="body">A página que você selecionou não está incluída no plano associado à sua conta. Feche este aviso para continuar navegando.</p>
            </section>
          </div>
        )}
      </div>
      <Drawer />
      <Toast />
      <ModalHost />
    </>
  );
}
