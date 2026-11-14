import { useSyncExternalStore } from "react";
import { SEED, IB } from "./data";
import type { Indicador } from "./types";
import { clearLegacySession, type AuthUser } from "./auth";

/* Estado e dados ficam no localStorage; tudo funciona também sem ele (cai na cópia em memória). */
/* séries vindas do banco (GET /data/total-horses), alinhadas a SEED.anos; null = sem dado naquele ano */
export type DbSeries = Record<string, (number | null)[]>;
export type AuthStatus = "checking" | "authenticated" | "unauthenticated";
export interface Alerta { id: string; lim: number }
export interface Lead { nome: string; org: string; tipo: "pesquisa" | "indice"; em: number; pergunta?: string; objetivo?: string; [k: string]: string | number | undefined }
export interface IbState { ini: number; fim: number; uf: number; mu: number }
export interface AppState {
  versao: number;
  series: Record<string, number[]>;
  fav: string[];
  alertas: Alerta[];
  leads: Lead[];
  visitas: number;
  ultimaPagina: string;
  authUser: AuthUser | null;
  authStatus: AuthStatus;
  dbSeries: DbSeries;
  ibge?: IbState;
}

export const KEY = "cieq.prototipo.v1";

export const DEFAULT = (): AppState => ({
  versao: SEED.versao,
  series: {},
  fav: ["rebanho", "gta", "comex"],
  alertas: [{ id: "comex", lim: 5 }, { id: "frigorificos", lim: 10 }],
  leads: [],
  visitas: 0,
  ultimaPagina: "inicio",
  authUser: null,
  authStatus: "checking",
  dbSeries: {},
});

function load(): AppState {
  let saved: (AppState & { plano?: unknown }) | null = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { saved = null; }
  if (!saved || saved.versao !== SEED.versao) return DEFAULT();
  /* login nunca vem do armazenamento local: quem decide é o servidor (/auth/session) */
  const { plano: _legacyPlan, authUser: _savedUser, authStatus: _savedStatus, dbSeries: _savedDb, ...state } = saved;
  return { ...state, authUser: null, authStatus: "checking", dbSeries: {} };
}
function persist(s: AppState) {
  const { authUser: _u, authStatus: _st, dbSeries: _db, ...rest } = s; /* sessão e dados do servidor não são gravados */
  try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* sem armazenamento: segue em memória */ }
}

clearLegacySession();
let state: AppState = load();
state = { ...state, visitas: (state.visitas || 0) + 1 };
persist(state);

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getState = () => state;
export function mutate(fn: (s: AppState) => AppState) {
  state = fn(state);
  persist(state);
  listeners.forEach((l) => l());
}
export const useAppState = () => useSyncExternalStore(subscribe, getState);
export const getAuthUser = () => state.authUser ?? null;
export const getAuthStatus = () => state.authStatus;
export const getUserPlan = () => getAuthUser()?.plan?.trim().toUpperCase() || "FREE";
export const isPro = () => getUserPlan() === "PRO";
/* o servidor devolve o enum UserRole (USER | ADM); a checagem aqui só esconde a interface, quem protege é o backend */
export const isAdmin = () => getAuthUser()?.role?.trim().toUpperCase().replace(/^ROLE_/, "") === "ADM";
export const isAuthenticated = () => state.authStatus === "authenticated" && Boolean(state.authUser);
export const setAuthUser = (user: AuthUser | null) =>
  mutate((s) => ({ ...s, authUser: user, authStatus: user ? "authenticated" : "unauthenticated" }));
export const setAuthStatus = (authStatus: AuthStatus) => mutate((s) => ({ ...s, authStatus }));
/** Limpa a sessão só no front; o cookie é expirado por POST /auth/logout (ver LogoutConfirm). */
export const logoutUser = () => setAuthUser(null);
export const useAuthStatus = () => useSyncExternalStore(subscribe, getAuthStatus);
export const useAuthUser = () => useSyncExternalStore(subscribe, getAuthUser);

export const setDbSeries = (dbSeries: DbSeries) => mutate((s) => ({ ...s, dbSeries }));

/* indicadores com as edições locais aplicadas; no plano FREE, rebanho e municípios vêm do banco quando há dado do ano */
export const applySeries = (series: AppState["series"]): Indicador[] => {
  const db = isPro() ? null : state.dbSeries;
  return SEED.indicadores.map((i) => {
    const base = series[i.id] || i.serie;
    const o = db?.[i.id];
    if (!o || !o.some((v) => v != null)) return { ...i, serie: base };
    return { ...i, serie: base.map((v, k) => o[k] ?? v), fonte: "Banco de dados CIEQ: registros de total de cavalos por município e ano" };
  });
};

/* ---------- estado de interface que sobrevive à troca de tela (como as variáveis do módulo original) ---------- */
export interface Ui {
  proInd: string; proIni: number; proFim: number; proA: string; proB: string;
  proScale: "abs" | "idx"; proPainel: string; pickNext: "a" | "b";
  dataCat: string; dataQ: string;
  ib: IbState; ibBusca: string;
  etapa: number; idxF: string; curF: string; contentTab: string;
}
let ui: Ui = {
  proInd: "rebanho", proIni: 0, proFim: SEED.anos.length - 1, proA: "SP", proB: "MG",
  proScale: "abs", proPainel: "economico", pickNext: "a",
  dataCat: "", dataQ: "",
  ib: Object.assign({ ini: 2015, fim: IB.ano1, uf: 0, mu: 0 }, state.ibge || {}),
  ibBusca: "",
  etapa: 0, idxF: "", curF: "", contentTab: "noticias",
};
const uiListeners = new Set<() => void>();
const uiSubscribe = (fn: () => void) => { uiListeners.add(fn); return () => { uiListeners.delete(fn); }; };
export const getUi = () => ui;
export function setUi(patch: Partial<Ui>) {
  ui = { ...ui, ...patch };
  uiListeners.forEach((l) => l());
}
export const useUi = () => useSyncExternalStore(uiSubscribe, getUi);

export function setIb(patch: Partial<IbState>, extra: Partial<Ui> = {}) {
  const ib = { ...ui.ib, ...patch };
  setUi({ ib, ...extra });
  mutate((s) => ({ ...s, ibge: { ini: ib.ini, fim: ib.fim, uf: ib.uf, mu: ib.mu } }));
}
