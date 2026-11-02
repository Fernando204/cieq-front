import { SEED as RAW } from "../data/seed";
import ibgeRaw from "../data/ibge.json";
import geoRaw from "../data/geo.json";
import type { BrGeo, Ibge, IbgeRow, Indicador } from "./types";

export const SEED = RAW;
export const BR = geoRaw as BrGeo;
export const IB = ibgeRaw as unknown as Ibge;

/* IBGE, Tabela 3939: códigos de UF, índices e totais */
export const UF_SIGLA: Record<number, string> = { 11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO", 21: "MA", 22: "PI", 23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA", 31: "MG", 32: "ES", 33: "RJ", 34: "GB", 35: "SP", 41: "PR", 42: "SC", 43: "RS", 50: "MS", 51: "MT", 52: "GO", 53: "DF" };
export const SIGLA_CODE: Record<string, number> = Object.fromEntries(Object.entries(UF_SIGLA).map(([c, s]) => [s, +c]));

const anos: number[] = [];
for (let a = IB.ano0; a <= IB.ano1; a++) anos.push(a);
const muByUf: Record<number, IbgeRow[]> = {};
for (const m of IB.mu) {
  const uf = Math.floor(m[0] / 100000);
  (muByUf[uf] = muByUf[uf] || []).push(m);
}
for (const k in muByUf) muByUf[k].sort((a, b) => a[1].localeCompare(b[1], "pt"));

export const IBX = {
  anos,
  brasil: anos.map((_, i) => IB.uf.reduce((s, u) => s + (u[2][i] || 0), 0)),
  muByUf,
  comEquinos: anos.map((_, i) => IB.mu.reduce((s, m) => s + ((m[2][i] ?? 0) > 0 ? 1 : 0), 0)),
  ufByCode: Object.fromEntries(IB.uf.map((u) => [u[0], u])) as Record<number, IbgeRow>,
  muByCode: Object.fromEntries(IB.mu.map((m) => [m[0], m])) as Record<number, IbgeRow>,
};

/* o rebanho e os municípios com equinos do CIEQ Data passam a usar os números do IBGE */
{
  const yi = (a: number) => IBX.anos.indexOf(a);
  const reb = SEED.indicadores.find((i) => i.id === "rebanho") as Indicador;
  const mun = SEED.indicadores.find((i) => i.id === "municipios") as Indicador;
  reb.serie = SEED.anos.map((a) => Math.round(IBX.brasil[yi(a)] / 1000));
  reb.fonte = "IBGE, Pesquisa da Pecuária Municipal, Tabela 3939 (efetivo em 31/12; 2025 preliminar)";
  mun.serie = SEED.anos.map((a) => IBX.comEquinos[yi(a)]);
  mun.fonte = "IBGE, Pesquisa da Pecuária Municipal, Tabela 3939: municípios com efetivo de equinos maior que zero";
  for (const u of IB.uf) {
    const s = UF_SIGLA[u[0]];
    const v = u[2][yi(2025)];
    if (s !== "GB" && v != null) SEED.ufBase[s] = v / 1000;
  }
}

export const ANOS = SEED.anos;
export const FREE = SEED.anosFree;
export const CAT = Object.fromEntries(SEED.categorias.map((c) => [c.id, c]));

/* distribuição por estado: participação no rebanho com um viés estável por indicador e por ano */
export const UFS = BR.ufs.map((u) => u.uf);
export const UFNAME: Record<string, string> = Object.fromEntries(BR.ufs.map((u) => [u.uf, u.n]));

function hash(str: string) {
  let x = 2166136261;
  for (const c of str) {
    x ^= c.charCodeAt(0);
    x = Math.imul(x, 16777619);
  }
  return ((x >>> 0) % 10000) / 10000;
}

const ufCache: Record<string, Record<string, number>> = {};
function ufWeights(ind: Indicador, yi: number) {
  const k = ind.id + ":" + yi + ":" + ind.serie[ind.serie.length - 1];
  if (ufCache[k]) return ufCache[k];
  const raw: Record<string, number> = {};
  let sum = 0;
  for (const uf of UFS) {
    const base = SEED.ufBase[uf] || 10;
    const bias = ind.id === "rebanho" ? 1 : 0.7 + hash(uf + ind.id) * 0.6;
    const drift = 1 + (hash(uf + ind.id + "g") - 0.5) * 0.02 * (ANOS.length - 1 - yi);
    raw[uf] = base * bias * drift;
    sum += raw[uf];
  }
  for (const uf of UFS) raw[uf] /= sum;
  return (ufCache[k] = raw);
}
export const ufValue = (ind: Indicador, uf: string, yi: number) => ind.serie[yi] * ufWeights(ind, yi)[uf];
export const ufValues = (ind: Indicador, yi: number) => Object.fromEntries(UFS.map((uf) => [uf, ufValue(ind, uf, yi)])) as Record<string, number | null>;
export const fmt = (ind: Indicador, v: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: ind.dec || 0, maximumFractionDigits: ind.dec || 0 }).format(v);
