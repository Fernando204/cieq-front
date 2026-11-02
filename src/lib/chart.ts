import { useEffect, type DependencyList, type RefObject } from "react";
import { Chart, registerables, type ChartConfiguration } from "chart.js";
import { RM } from "./format";

Chart.register(...registerables);

export const C = { green: "#2ba36e", navy: "#163a63", gold: "#c9a24f", steel: "#6f93a8", terra: "#b0603a", deep: "#0e5536", mist: "#9fb0bf" };
export const CATC = [C.green, C.navy, C.gold, C.steel, C.terra, C.deep, C.mist];

/* Chart.js com a tipografia e as cores CIEQ */
Chart.defaults.font.family = '"Archivo", "Helvetica Neue", Arial, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = "#5c6e80";
Chart.defaults.plugins.legend.labels.boxWidth = 10;
Chart.defaults.plugins.legend.labels.boxHeight = 10;
Chart.defaults.plugins.tooltip.backgroundColor = "#0c2038";
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.maintainAspectRatio = false;
if (RM) Chart.defaults.animation = false;

/* eslint-disable @typescript-eslint/no-explicit-any */
function style(cfg: any, dark?: boolean) {
  const grid = dark ? "rgba(195,207,217,0.12)" : "rgba(12,32,56,0.08)";
  const tick = dark ? "#93a6b6" : "#5c6e80";
  cfg.options = cfg.options || {};
  const sc = cfg.options.scales || {};
  for (const ax of Object.values<any>(sc)) {
    ax.grid = { color: grid, drawTicks: false, ...(ax.grid || {}) };
    ax.ticks = { color: tick, padding: 6, ...(ax.ticks || {}) };
    ax.border = { display: false };
  }
  cfg.options.plugins = { ...(cfg.options.plugins || {}), legend: { labels: { color: dark ? "#c3cfd9" : "#3a4e63" }, ...(cfg.options.plugins?.legend || {}) } };
  return cfg as ChartConfiguration;
}

/** Cria o gráfico no canvas e o destrói ao refazer. `deps` diz quando redesenhar. */
export function useChart(canvas: RefObject<HTMLCanvasElement | null>, build: () => any, deps: DependencyList, dark = false) {
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const c = new Chart(el, style(build(), dark));
    return () => c.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
