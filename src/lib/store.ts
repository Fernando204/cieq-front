import { useSyncExternalStore } from "react";
import { SEED, IB } from "./data";
import type { Indicador } from "./types";

/* Estado e dados ficam no localStorage; tudo funciona também sem ele (cai na cópia em memória). */
export interface Alerta { id: string; lim: number }
export interface Lead { nome: string; org: string; tipo: "pesquisa" | "indice"; em: number; pergunta?: string; objetivo?: string; [k: string]: string | number | undefined }
export interface IbState { ini: number; fim: number; uf: number; mu: number }
export interface AppState {
  versao: number;
  plano: "free" | "pro";
  series: Record<string, number[]>;
  fav: string[];
  alertas: Alerta[];
  leads: Lead[];
  visitas: number;
  ultimaPagina: string;
  ibge?: IbState;
}

export const KEY = "cieq.prototipo.v1";

export const DEFAULT = (): AppState => ({
  versao: SEED.versao,
  plano: "free",
  series: {},
  fav: ["rebanho", "gta", "comex"],
  alertas: [{ id: "comex", lim: 5 }, { id: "frigorificos", lim: 10 }],
  leads: [],
  visitas: 0,
  ultimaPagina: "inicio",
});

function load(): AppState {
  let s: AppState | null = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { s = null; }
  if (!s || s.versao !== SEED.versao) s = DEFAULT();
  return s;
}
function persist(s: AppState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sem armazenamento: segue em memória */ }
}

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
export const isPro = () => state.plano === "pro";

export const setPlan = (p: "free" | "pro") => mutate((s) => ({ ...s, plano: p }));

/* indicadores com as edições locais aplicadas */
export const applySeries = (series: AppState["series"]): Indicador[] =>
  SEED.indicadores.map((i) => ({ ...i, serie: series[i.id] || i.serie }));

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
