import { useMemo, useState } from "react";
import { Seg } from "../components/Seg";
import { nf } from "../lib/format";
import { importHorses, useHorses, type ImportResult, type TotalHorsesInput } from "../lib/horses";
import { readIbgeFile, type ParsedIbge } from "../lib/ibgeImport";
import { closeModal, openModal, toast } from "../lib/ui";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const LARGE = 20000;

function ImportBody() {
  const { records, status } = useHorses();
  const [parsed, setParsed] = useState<ParsedIbge | null>(null);
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  /* segue o formato de UF que já existe no banco; sem registros, usa sigla */
  const [ufMode, setUfMode] = useState<"sigla" | "nome">(() => (records[0] && records[0].uf.length > 2 ? "nome" : "sigla"));
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(0);
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup");
  const [submissionCount, setSubmissionCount] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setParsed(null);
    setFileName(file.name);
    setReading(true);
    try {
      const p = await readIbgeFile(file);
      setParsed(p);
      setFrom(p.years[Math.max(0, p.years.length - 2)]); // por padrão, os dois últimos anos (os do plano FREE)
      setTo(p.years[p.years.length - 1]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ler o arquivo.");
    } finally {
      setReading(false);
    }
  }

  /* o que será enviado: registros do período que ainda não existem no banco */
  const plan = useMemo(() => {
    if (!parsed || phase !== "setup") return null;
    const existing = new Set(records.map((r) => `${norm(r.uf)}|${norm(r.mu)}|${r.year}`));
    const toSend: TotalHorsesInput[] = [];
    let skipped = 0;
    for (const r of parsed.rows) {
      if (r.year < from || r.year > to) continue;
      const m = norm(r.mu);
      if (existing.has(`${norm(r.uf)}|${m}|${r.year}`) || existing.has(`${norm(r.sigla)}|${m}|${r.year}`)) { skipped++; continue; }
      toSend.push({ uf: ufMode === "sigla" ? r.sigla : r.uf, mu: r.mu, year: r.year, total: r.total });
    }
    return { toSend, skipped };
  }, [parsed, phase, records, from, to, ufMode]);

  function start(items: TotalHorsesInput[]) {
    setPhase("running");
    setResult(null);
    setSubmissionCount(items.length);
    void importHorses(items).then((res) => {
      setResult(res);
      setPhase("done");
      toast(res.failed ? `Falha na importação: ${nf(res.failed)} registros pendentes` : `Importação concluída: ${nf(res.ok)} registros criados`);
    });
  }

  const years = parsed?.years ?? [];
  const ready = status === "ready";

  if (phase === "running") {
    return (
      <div className="import-saving" role="status" aria-live="polite">
        <span className="session-splash__spin" aria-hidden="true" />
        <p className="body">Salvando informações...</p>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <>
        <p className={`auth-status ${result.failed ? "auth-status--error" : "auth-status--success"}`} role={result.failed ? "alert" : "status"}>
          {result.failed ? "Não foi possível salvar todos os registros." : "Informações salvas com sucesso."}{" "}
          {nf(result.ok)} de {nf(submissionCount)} registros salvos.
        </p>
        {result.error ? <p className="auth-status auth-status--error" role="alert">Erro: {result.error}</p> : null}
        <div className="modal__actions">
          {result.retry.length > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={() => start(result.retry)}>Tentar novamente com {nf(result.retry.length)} registros</button>}
          <button type="button" className="btn btn--primary btn--sm" onClick={closeModal}>Fechar</button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="body">Envie a planilha da Tabela 3939 do IBGE. Cada município e ano vira um registro; todos são enviados juntos em uma única requisição para <code>/data/total-horses/batch</code>. Linhas de estado e células sem dado são ignoradas.</p>
      <div className="field">
        <label htmlFor="imp-file">Planilha do IBGE (.xlsx)</label>
        <input id="imp-file" type="file" accept=".xlsx" disabled={reading} onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {reading && <p className="note" role="status">Lendo a planilha…</p>}
      {error ? <p className="auth-status auth-status--error" role="alert">{error}</p> : null}

      {parsed && plan && (
        <>
          <p className="note">{fileName}: {nf(parsed.municipios)} municípios, de {years[0]} a {years[years.length - 1]}.</p>
          <div className="form__grid">
            <div className="field"><label htmlFor="imp-from">Ano de</label>
              <select id="imp-from" value={from} onChange={(e) => { const v = +e.target.value; setFrom(v); if (to < v) setTo(v); }}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
            <div className="field"><label htmlFor="imp-to">até</label>
              <select id="imp-to" value={to} onChange={(e) => { const v = +e.target.value; setTo(v); if (from > v) setFrom(v); }}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
          </div>
          <div className="field">
            <label id="imp-uf-label">Formato do estado (UF)</label>
            <Seg label="Formato do estado">
              <button type="button" aria-pressed={ufMode === "sigla"} onClick={() => setUfMode("sigla")}>Sigla (SP)</button>
              <button type="button" aria-pressed={ufMode === "nome"} onClick={() => setUfMode("nome")}>Nome (São Paulo)</button>
            </Seg>
          </div>
          <p className="body">
            Serão enviados <b>{nf(plan.toSend.length)}</b> registros
            {plan.skipped ? <> ({nf(plan.skipped)} já existem no banco e serão ignorados)</> : null}.
          </p>
          {plan.toSend.length > LARGE && <p className="note">O envio de todos os registros em uma única requisição pode levar vários minutos. Mantenha esta janela aberta.</p>}
          {!ready && <p className="note" role="status">{status === "error" ? "Não foi possível carregar os registros existentes; feche e tente de novo." : "Carregando os registros existentes…"}</p>}
        </>
      )}
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost btn--sm" onClick={closeModal}>Cancelar</button>
        <button type="button" className="btn btn--primary btn--sm" disabled={!plan || !plan.toSend.length || !ready} onClick={() => plan && start(plan.toSend)}>
          {plan?.toSend.length ? `Importar ${nf(plan.toSend.length)} registros` : "Importar"}
        </button>
      </div>
    </>
  );
}

export const openImport = () => openModal("Importar planilha do IBGE", <ImportBody />);
