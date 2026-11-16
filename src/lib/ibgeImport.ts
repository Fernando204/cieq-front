import { readSheet } from "read-excel-file/browser";
import { UF_SIGLA } from "./data";

/* Planilha do IBGE, Tabela 3939 (efetivo de rebanhos). Cada linha de município vira um TotalHorsesRequestDTO por ano. */
export interface ImportRow { uf: string; sigla: string; mu: string; year: number; total: number }
export interface ParsedIbge { years: number[]; rows: ImportRow[]; municipios: number }

const NOT_IBGE = "Planilha não reconhecida. Envie a Tabela 3939 do IBGE (colunas Nível, Cód., Unidade da Federação e Município, e um ano por coluna).";
const YEAR = /^\d{4}$/;
const SUFFIX = /\s*\(([A-Za-z]{2})\)\s*$/; // "Ariquemes (RO)"

function cellTotal(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  if (typeof v === "string") {
    const s = v.trim();
    if (s === "-") return 0; // IBGE: zero absoluto
    if (/^\d+$/.test(s)) return Number(s);
  }
  return null; // "...", "..", "X" e vazios: sem dado, não geram registro
}

export function parseIbgeRows(data: unknown[][]): ParsedIbge {
  const head = data.findIndex((r) => YEAR.test(String(r?.[3] ?? "").trim()));
  if (head < 0) throw new Error(NOT_IBGE);
  const cols: { idx: number; year: number }[] = [];
  data[head].forEach((v, idx) => { if (idx >= 3 && YEAR.test(String(v ?? "").trim())) cols.push({ idx, year: Number(v) }); });

  const body = data.slice(head + 1);
  const ufName = new Map<string, string>();
  for (const r of body) if (r[0] === "UF") ufName.set(String(r[1]).trim(), String(r[2]).trim());

  const rows: ImportRow[] = [];
  let municipios = 0;
  for (const r of body) {
    if (r[0] !== "MU") continue;
    const code = String(r[1]).trim();
    const raw = String(r[2] ?? "").trim();
    const mu = raw.replace(SUFFIX, "").trim();
    if (!code || !mu) continue;
    const ufCode = code.slice(0, 2);
    const sigla = UF_SIGLA[Number(ufCode)] ?? raw.match(SUFFIX)?.[1]?.toUpperCase() ?? "";
    const uf = ufName.get(ufCode) ?? sigla;
    municipios++;
    for (const c of cols) {
      const total = cellTotal(r[c.idx]);
      if (total !== null) rows.push({ uf, sigla: sigla || uf, mu, year: c.year, total });
    }
  }
  if (!municipios) throw new Error(NOT_IBGE);
  return { years: cols.map((c) => c.year), rows, municipios };
}

export async function readIbgeFile(file: File): Promise<ParsedIbge> {
  let data: unknown[][];
  try {
    data = (await readSheet(file)) as unknown[][];
  } catch {
    throw new Error("Não foi possível ler o arquivo. Envie uma planilha .xlsx.");
  }
  return parseIbgeRows(data);
}
