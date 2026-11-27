import { useSyncExternalStore } from "react";
import { request, requestJson } from "./auth";
import { SEED } from "./data";
import { setDbSeries, type DbSeries } from "./store";

/* Registro de TotalHorses: total de cavalos de um município (MU) de um estado (UF) em um ano. */
export interface TotalHorses {
  id: string;
  uf: string;
  mu: string;
  year: number;
  total: number;
  createdAt?: string;
  updatedAt?: string;
}
export type TotalHorsesInput = Pick<TotalHorses, "uf" | "mu" | "year" | "total">;

const BASE = "/data/total-horses";

type Raw = Record<string, unknown>;
type SpringPage<T> = { content: T[]; totalPages: number; totalElements?: number };
/* tamanho de cada página pedida ao backend e quantas páginas buscar ao mesmo tempo */
const PAGE_SIZE = 1000;
const CONCURRENCY = 4;
/* intervalo mínimo entre atualizações da tela durante o carregamento (evita re-ordenar a tabela a cada página) */
const FLUSH_MS = 250;

const iso = (v: unknown): string | undefined =>
  v == null ? undefined : typeof v === "number" ? new Date(v < 1e11 ? v * 1000 : v).toISOString() : String(v);

/* Year vem como número ou como texto ("2025") conforme a configuração do Jackson; UF/MU como "uf"/"mu" (getters) ou "UF"/"MU" */
function normalize(r: Raw): TotalHorses | null {
  if (r.deletedAt) return null;
  const year = Number(r.year);
  if (!Number.isFinite(year)) return null;
  return {
    id: String(r.id ?? ""),
    uf: String(r.uf ?? r.UF ?? "").trim(),
    mu: String(r.mu ?? r.MU ?? "").trim(),
    year,
    total: Number(r.total ?? 0) || 0,
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
  };
}

/* o record TotalHorsesRequestDTO espera UF/MU; os minúsculos cobrem a outra convenção de nome do Jackson */
const toPayload = (i: TotalHorsesInput) => ({ UF: i.uf, MU: i.mu, uf: i.uf, mu: i.mu, year: i.year, total: i.total });

/* ---------- estado compartilhado (admin e página inicial) ---------- */
export interface HorsesState {
  status: "idle" | "loading" | "ready" | "error";
  records: TotalHorses[];
  error: string;
  /** registros recebidos até agora e total informado pelo backend (0 = ainda desconhecido) */
  loaded: number;
  expected: number;
}
const IDLE: HorsesState = { status: "idle", records: [], error: "", loaded: 0, expected: 0 };
let hs: HorsesState = IDLE;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const useHorses = () => useSyncExternalStore(subscribe, () => hs);

function set(next: Partial<HorsesState>) {
  const recordsChanged = next.records !== undefined && next.records !== hs.records;
  hs = { ...hs, ...next };
  /* durante o carregamento progressivo os dados são parciais: a série só é recalculada com tudo carregado */
  if ((recordsChanged || next.status === "ready") && hs.status !== "loading") setDbSeries(buildSeries(hs.records));
  subs.forEach((l) => l());
}

/* rebanho (mil cabeças) e municípios com equinos, por ano, somando os registros municipais */
function buildSeries(records: TotalHorses[]): DbSeries {
  const hasMu = records.some((r) => r.mu);
  const byYear = new Map<number, { sum: number; mus: Set<string> }>();
  for (const r of records) {
    if (hasMu && !r.mu) continue; // linha de estado (sem município) não entra na soma municipal
    const y = byYear.get(r.year) ?? { sum: 0, mus: new Set<string>() };
    y.sum += r.total;
    if (r.mu && r.total > 0) y.mus.add(r.uf + "|" + r.mu);
    byYear.set(r.year, y);
  }
  const out: DbSeries = {};
  out.rebanho = SEED.anos.map((a) => (byYear.has(a) ? Math.round(byYear.get(a)!.sum / 1000) : null));
  if (hasMu) out.municipios = SEED.anos.map((a) => (byYear.has(a) ? byYear.get(a)!.mus.size : null));
  return out;
}

let inflight: Promise<void> | null = null;
/* geração do carregamento atual: respostas de um carregamento antigo (ou após logout) são descartadas */
let generation = 0;
/* alterações locais (criar/editar/excluir) feitas enquanto as páginas ainda chegam; null = excluído */
let pendingLocal: Map<string, TotalHorses | null> | null = null;

async function getHorsesPage(page: number): Promise<SpringPage<Raw>> {
  const result = await requestJson<Partial<SpringPage<Raw>> & { page?: { totalPages?: number; totalElements?: number } }>(
    `${BASE}?page=${page}&size=${PAGE_SIZE}&sort=id,asc`,
  );
  /* aceita o formato direto do Spring (totalPages na raiz) e o formato VIA_DTO ({ content, page: { ... } }) */
  const totalPages = result.totalPages ?? result.page?.totalPages;
  const totalElements = result.totalElements ?? result.page?.totalElements;
  if (!Array.isArray(result.content) || typeof totalPages !== "number" || !Number.isInteger(totalPages) || totalPages < 0) {
    throw new Error("Resposta inesperada ao carregar os registros de cavalos.");
  }
  return { content: result.content, totalPages, totalElements: typeof totalElements === "number" ? totalElements : undefined };
}

const normalizeAll = (list: Raw[]) => list.map(normalize).filter((r): r is TotalHorses => r !== null);

/* junta as páginas recebidas (na ordem) com as alterações locais feitas durante o carregamento */
function merge(pages: (TotalHorses[] | undefined)[]): TotalHorses[] {
  const loaded = pages.flatMap((p) => p ?? []);
  if (!pendingLocal?.size) return loaded;
  const local = pendingLocal;
  const added = [...local.values()].filter((r): r is TotalHorses => r !== null);
  return [...added, ...loaded.filter((r) => !local.has(r.id))];
}

/**
 * Lê a primeira página (que informa o total de páginas) e depois busca as demais em paralelo.
 * progressive: publica os registros conforme chegam (primeira carga). Sem ele, mantém os dados atuais
 * na tela e troca tudo de uma vez no fim (botão "Atualizar" com dados já carregados).
 */
async function getAllHorses(gen: number, progressive: boolean): Promise<TotalHorses[]> {
  const pages: (TotalHorses[] | undefined)[] = [];
  let loaded = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    timer = null;
    if (gen !== generation) return;
    if (progressive) set({ records: merge(pages), loaded });
    else set({ loaded });
  };
  const schedule = () => { if (!timer) timer = setTimeout(flush, FLUSH_MS); };

  const first = await getHorsesPage(0);
  if (gen !== generation) return [];
  pages[0] = normalizeAll(first.content);
  loaded = first.content.length;
  const totalPages = first.totalPages;
  set({ expected: first.totalElements ?? 0 });
  flush(); // mostra a primeira página imediatamente

  let next = 1;
  let failed = false;
  const worker = async () => {
    while (next < totalPages && gen === generation && !failed) {
      const page = next++;
      let result: SpringPage<Raw>;
      try {
        result = await getHorsesPage(page);
      } catch (e) {
        failed = true; // interrompe os outros workers
        throw e;
      }
      pages[page] = normalizeAll(result.content);
      loaded += result.content.length;
      schedule();
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(0, totalPages - 1)) }, worker));
  } finally {
    if (timer) clearTimeout(timer);
  }
  return merge(pages);
}

/** GET /data/total-horses. Lê todas as páginas, exibindo-as conforme chegam; sem force, não repete se já carregou. */
export function loadHorses(force = false): Promise<void> {
  if (inflight) return inflight;
  if (!force && hs.status === "ready") return Promise.resolve();
  const gen = ++generation;
  const progressive = hs.status !== "ready" || !hs.records.length;
  pendingLocal = new Map();
  set(progressive ? { status: "loading", error: "", records: [], loaded: 0, expected: 0 } : { status: "loading", error: "", loaded: 0 });
  const run = getAllHorses(gen, progressive)
    .then((records) => { if (gen === generation) set({ status: "ready", records, loaded: records.length }); })
    .catch((e: unknown) => { if (gen === generation) set({ status: "error", error: e instanceof Error ? e.message : "Falha ao carregar." }); })
    .finally(() => {
      if (gen === generation) pendingLocal = null;
      if (inflight === run) inflight = null;
    });
  inflight = run;
  return run;
}

/* registra uma alteração local para não ser sobrescrita pelas páginas que ainda vão chegar */
function remember(id: string, rec: TotalHorses | null) {
  if (hs.status === "loading" && pendingLocal) pendingLocal.set(id, rec);
}

export function resetHorses() {
  generation++; // descarta qualquer carregamento em andamento
  inflight = null;
  pendingLocal = null;
  hs = IDLE;
  setDbSeries({});
  subs.forEach((l) => l());
}

/* ---------- escrita (somente ADM no backend) ---------- */
function must(raw: Raw): TotalHorses {
  const rec = normalize(raw);
  if (!rec) throw new Error("Resposta inesperada do servidor.");
  return rec;
}

async function postHorse(input: TotalHorsesInput): Promise<TotalHorses> {
  return must(await requestJson<Raw>(BASE, { method: "POST", body: JSON.stringify(toPayload(input)) }));
}

async function postHorses(items: TotalHorsesInput[]): Promise<TotalHorses[]> {
  const result = await requestJson<Raw[]>(`${BASE}/batch`, { method: "POST", body: JSON.stringify(items.map(toPayload)) });
  if (!Array.isArray(result)) throw new Error("Resposta inesperada ao importar os registros.");
  return result.map(must);
}

export async function createHorse(input: TotalHorsesInput): Promise<TotalHorses> {
  const rec = await postHorse(input);
  remember(rec.id, rec);
  set({ records: [rec, ...hs.records] });
  return rec;
}

/* ---------- importação em lote ---------- */
export interface ImportResult {
  ok: number;
  failed: number;
  /** registros que podem ser reenviados após falha */
  retry: TotalHorsesInput[];
  error: string;
}

export async function importHorses(items: TotalHorsesInput[]): Promise<ImportResult> {
  try {
    const created = await postHorses(items);
    created.forEach((r) => remember(r.id, r));
    set({ records: [...created, ...hs.records] });
    const failed = Math.max(0, items.length - created.length);
    return {
      ok: created.length,
      failed,
      retry: [],
      error: failed ? `O servidor confirmou ${created.length} de ${items.length} registros.` : "",
    };
  } catch (e) {
    return {
      ok: 0,
      failed: items.length,
      retry: items,
      error: e instanceof Error ? e.message : "Falha ao enviar.",
    };
  }
}

export async function updateHorse(id: string, input: TotalHorsesInput): Promise<TotalHorses> {
  const rec = must(await requestJson<Raw>(`${BASE}/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(toPayload(input)) }));
  remember(id, rec);
  set({ records: hs.records.map((r) => (r.id === id ? rec : r)) });
  return rec;
}

export async function deleteHorse(id: string): Promise<void> {
  await request(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
  remember(id, null);
  set({ records: hs.records.filter((r) => r.id !== id) });
}
