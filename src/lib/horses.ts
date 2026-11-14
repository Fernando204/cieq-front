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
export interface HorsesState { status: "idle" | "loading" | "ready" | "error"; records: TotalHorses[]; error: string }
const IDLE: HorsesState = { status: "idle", records: [], error: "" };
let hs: HorsesState = IDLE;
const subs = new Set<() => void>();
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const useHorses = () => useSyncExternalStore(subscribe, () => hs);

function set(next: Partial<HorsesState>) {
  const recordsChanged = next.records !== undefined && next.records !== hs.records;
  hs = { ...hs, ...next };
  if (recordsChanged) setDbSeries(buildSeries(hs.records));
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

/** GET /data/total-horses. Sem force, não repete a chamada se já carregou. */
export function loadHorses(force = false): Promise<void> {
  if (inflight) return inflight;
  if (!force && hs.status === "ready") return Promise.resolve();
  set({ status: "loading", error: "" });
  inflight = requestJson<Raw[]>(BASE)
    .then((list) => set({ status: "ready", records: list.map(normalize).filter((r): r is TotalHorses => r !== null) }))
    .catch((e: unknown) => set({ status: "error", error: e instanceof Error ? e.message : "Falha ao carregar." }))
    .finally(() => { inflight = null; });
  return inflight;
}

export function resetHorses() {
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

export async function createHorse(input: TotalHorsesInput): Promise<TotalHorses> {
  const rec = must(await requestJson<Raw>(BASE, { method: "POST", body: JSON.stringify(toPayload(input)) }));
  set({ records: [rec, ...hs.records] });
  return rec;
}

export async function updateHorse(id: string, input: TotalHorsesInput): Promise<TotalHorses> {
  const rec = must(await requestJson<Raw>(`${BASE}/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(toPayload(input)) }));
  set({ records: hs.records.map((r) => (r.id === id ? rec : r)) });
  return rec;
}

export async function deleteHorse(id: string): Promise<void> {
  await request(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
  set({ records: hs.records.filter((r) => r.id !== id) });
}
