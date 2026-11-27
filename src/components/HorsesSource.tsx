import { isPro } from "../lib/store";
import { loadHorses, useHorses } from "../lib/horses";

/** Plano FREE: mostra de onde vêm os números de rebanho e municípios (banco de dados ou demonstração). */
export function HorsesSource() {
  const h = useHorses();
  if (isPro()) return null;

  if (h.status === "error") {
    return (
      <p className="note" style={{ marginTop: 12 }} role="status">
        Não foi possível carregar os dados do servidor ({h.error}). Exibindo dados de demonstração.{" "}
        <button type="button" className="text-button" onClick={() => void loadHorses(true)}>Tentar novamente</button>
      </p>
    );
  }
  if (h.status !== "ready") {
    const pct = h.expected ? ` (${Math.min(100, Math.floor((h.loaded / h.expected) * 100))}%)` : "";
    return <p className="note" style={{ marginTop: 12 }} role="status">Carregando dados do banco CIEQ…{pct}</p>;
  }
  if (!h.records.length) return <p className="note" style={{ marginTop: 12 }}>O banco ainda não tem registros de total de cavalos. Exibindo dados de demonstração.</p>;

  const lastYear = h.records.reduce((m, r) => Math.max(m, r.year), 0); // Math.max(...lista) estoura a pilha com muitos registros
  return (
    <p className="note" style={{ marginTop: 12 }}>
      Rebanho e municípios com equinos carregados do banco de dados CIEQ ({h.records.length.toLocaleString("pt-BR")} registros, até {lastYear}).
    </p>
  );
}
