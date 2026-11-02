export const nf = (v: number, d = 0) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

export const pct = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), 1) + "%";

export const RM = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const last = <T,>(a: T[]): T => a[a.length - 1];

export const delta = (s: number[]) => ((last(s) - s[s.length - 2]) / s[s.length - 2]) * 100;
