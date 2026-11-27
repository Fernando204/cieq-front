import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Page, PageHeader } from "../components/PageHeader";
import { Seg } from "../components/Seg";
import { nf } from "../lib/format";
import { createHorse, deleteHorse, loadHorses, updateHorse, useHorses, type TotalHorses } from "../lib/horses";
import { closeModal, openModal, toast } from "../lib/ui";
import { openImport } from "./ImportHorses";

type SortKey = "year" | "uf" | "mu" | "total" | "updatedAt";
const SORTS: [SortKey, string][] = [["year", "Ano"], ["uf", "Estado"], ["mu", "Município"], ["total", "Total de cavalos"], ["updatedAt", "Última atualização"]];
const PAGE_SIZE = 25;

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/* um único Collator é muito mais rápido que localeCompare(…, "pt") ao ordenar dezenas de milhares de linhas */
const collator = new Intl.Collator("pt");
const pt = collator.compare;
const dateBr = (iso?: string) => (iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toLocaleDateString("pt-BR") : "–");
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Não foi possível concluir a operação.");

/* ---------- formulário (criar e editar) ---------- */
function HorseForm({ record }: { record?: TotalHorses }) {
  const { records } = useHorses();
  const [uf, setUf] = useState(record?.uf ?? "");
  const [mu, setMu] = useState(record?.mu ?? "");
  const [year, setYear] = useState(record ? String(record.year) : String(new Date().getFullYear()));
  const [total, setTotal] = useState(record ? String(record.total) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ufOptions = useMemo(() => [...new Set(records.map((r) => r.uf).filter(Boolean))].sort(pt), [records]);
  const muOptions = useMemo(
    () => [...new Set(records.filter((r) => !uf.trim() || norm(r.uf) === norm(uf)).map((r) => r.mu).filter(Boolean))].sort(pt).slice(0, 800),
    [records, uf],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const y = Number(year), t = Number(total);
    if (!uf.trim() || !mu.trim()) return setError("Informe o estado e o município.");
    if (!Number.isInteger(y) || y < 1900 || y > 2100) return setError("Informe um ano entre 1900 e 2100.");
    if (total.trim() === "" || !Number.isInteger(t) || t < 0) return setError("O total deve ser um número inteiro, zero ou maior.");
    const dup = records.find((r) => r.id !== record?.id && r.year === y && norm(r.uf) === norm(uf) && norm(r.mu) === norm(mu));
    if (dup) return setError("Já existe um registro deste município neste ano. Edite o registro existente.");

    setBusy(true);
    try {
      const input = { uf: uf.trim(), mu: mu.trim(), year: y, total: t };
      if (record) await updateHorse(record.id, input);
      else await createHorse(input);
      closeModal();
      toast(record ? "Registro atualizado" : "Registro criado");
    } catch (err) {
      setBusy(false);
      setError(errMsg(err));
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form__grid">
        <div className="field"><label htmlFor="th-uf">Estado (UF)</label>
          <input id="th-uf" list="th-uf-list" value={uf} onChange={(e) => setUf(e.target.value)} autoComplete="off" autoFocus />
          <datalist id="th-uf-list">{ufOptions.map((o) => <option key={o} value={o} />)}</datalist></div>
        <div className="field"><label htmlFor="th-mu">Município</label>
          <input id="th-mu" list="th-mu-list" value={mu} onChange={(e) => setMu(e.target.value)} autoComplete="off" />
          <datalist id="th-mu-list">{muOptions.map((o) => <option key={o} value={o} />)}</datalist></div>
        <div className="field"><label htmlFor="th-year">Ano</label>
          <input id="th-year" type="number" inputMode="numeric" min={1900} max={2100} value={year} onChange={(e) => setYear(e.target.value)} /></div>
        <div className="field"><label htmlFor="th-total">Total de cavalos</label>
          <input id="th-total" type="number" inputMode="numeric" min={0} step={1} value={total} onChange={(e) => setTotal(e.target.value)} /></div>
      </div>
      {error ? <p className="auth-status auth-status--error" role="alert">{error}</p> : null}
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={closeModal}>Cancelar</button>
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>{busy ? "Salvando..." : record ? "Salvar alterações" : "Criar registro"}</button>
      </div>
    </form>
  );
}

function DeleteBody({ record }: { record: TotalHorses }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteHorse(record.id);
      closeModal();
      toast("Registro excluído");
    } catch (err) {
      setBusy(false);
      setError(errMsg(err));
    }
  }
  return (
    <>
      <p className="body">Excluir o registro de <b>{record.mu}</b> ({record.uf}) em <b>{record.year}</b>, com {nf(record.total)} cavalos?</p>
      {error ? <p className="auth-status auth-status--error" role="alert">{error}</p> : null}
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost btn--sm" autoFocus disabled={busy} onClick={closeModal}>Cancelar</button>
        <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={confirm}>{busy ? "Excluindo..." : "Excluir"}</button>
      </div>
    </>
  );
}

const openCreate = () => openModal("Novo registro", <HorseForm />);
const openEdit = (r: TotalHorses) => openModal("Editar registro", <HorseForm record={r} />);
const openDelete = (r: TotalHorses) => openModal("Excluir registro?", <DeleteBody record={r} />);

/* ---------- aba "Total de cavalos" ---------- */
export function TotalHorsesAdmin() {
  const { status, records, error, loaded, expected } = useHorses();
  const loading = status === "loading";
  const [uf, setUf] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(0);
  const [sort, setSort] = useState<SortKey>("year");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  useEffect(() => { void loadHorses(true); }, []);

  const ufs = useMemo(() => [...new Set(records.map((r) => r.uf).filter(Boolean))].sort(pt), [records]);
  const years = useMemo(() => [...new Set(records.map((r) => r.year))].sort((a, b) => a - b), [records]);

  /* município normalizado calculado uma vez por lista, não a cada tecla digitada na busca */
  const muKeys = useMemo(() => new Map(records.map((r) => [r, norm(r.mu)])), [records]);

  const rows = useMemo(() => {
    const nq = norm(q);
    const list = records.filter((r) =>
      (!uf || r.uf === uf) && (!from || r.year >= from) && (!to || r.year <= to) && (!nq || (muKeys.get(r) ?? "").includes(nq)));
    const sign = dir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      let r = 0;
      if (sort === "year") r = a.year - b.year;
      else if (sort === "total") r = a.total - b.total;
      else if (sort === "uf") r = pt(a.uf, b.uf);
      else if (sort === "mu") r = pt(a.mu, b.mu);
      else r = (a.updatedAt ?? "").localeCompare(b.updatedAt ?? "");
      if (r !== 0) return r * sign;
      return pt(a.uf, b.uf) || pt(a.mu, b.mu) || a.year - b.year;
    });
  }, [records, muKeys, uf, q, from, to, sort, dir]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const visible = rows.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const sum = rows.reduce((s, r) => s + r.total, 0);
  const filtered = Boolean(uf || q || from || to);
  const clear = () => { setUf(""); setQ(""); setFrom(0); setTo(0); setPage(1); };
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <Page id="admin-total-cavalos" group="Administração" title="Total de cavalos">
      <PageHeader title="Total de cavalos"
        desc="Registros de quantidade de cavalos por município e ano, salvos no banco de dados. Filtre, ordene, edite ou crie novos registros."
        actions={<>
          <button className="btn btn--primary btn--sm" type="button" onClick={openCreate}>Novo registro</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={openImport}>Importar planilha</button>
          <button className="btn btn--ghost btn--sm" type="button" disabled={loading} onClick={() => void loadHorses(true)}>{loading ? "Atualizando..." : "Atualizar"}</button>
        </>} />

      <div className="toolbar">
        <div className="filters">
          <label htmlFor="ad-from">Ano de
            <select className="select" id="ad-from" value={from} onChange={(e) => { const v = +e.target.value; setFrom(v); if (v && to && to < v) setTo(v); setPage(1); }}>
              <option value={0}>Todos</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select></label>
          <label htmlFor="ad-to">até
            <select className="select" id="ad-to" value={to} onChange={(e) => { const v = +e.target.value; setTo(v); if (v && from && from > v) setFrom(v); setPage(1); }}>
              <option value={0}>Todos</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select></label>
          <label htmlFor="ad-uf">Estado
            <select className="select" id="ad-uf" value={uf} onChange={(e) => reset(setUf)(e.target.value)}>
              <option value="">Todos</option>{ufs.map((u) => <option key={u} value={u}>{u}</option>)}
            </select></label>
          <label htmlFor="ad-mu">Município
            <input className="input-pill" id="ad-mu" type="search" placeholder="Buscar município" value={q} onChange={(e) => reset(setQ)(e.target.value)} /></label>
          <label htmlFor="ad-sort">Ordenar por
            <select className="select" id="ad-sort" value={sort} onChange={(e) => reset(setSort)(e.target.value as SortKey)}>
              {SORTS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select></label>
        </div>
        <Seg label="Sentido da ordem">
          <button type="button" aria-pressed={dir === "asc"} onClick={() => reset(setDir)("asc")}>Crescente</button>
          <button type="button" aria-pressed={dir === "desc"} onClick={() => reset(setDir)("desc")}>Decrescente</button>
        </Seg>
        {filtered && <button type="button" className="text-button" onClick={clear}>Limpar filtros</button>}
      </div>

      {status === "error" && (
        <p className="auth-status auth-status--error" role="alert">
          Não foi possível carregar os registros ({error}).{" "}
          <button type="button" className="text-button" onClick={() => void loadHorses(true)}>Tentar novamente</button>
        </p>
      )}

      <div className="panel">
        <div className="panel__top">
          <p className="panel__sub" role="status">
            {loading && !records.length
              ? "Carregando registros…"
              : `${nf(rows.length)} de ${nf(records.length)} registros · soma dos filtrados: ${nf(sum)} cabeças`}
            {loading && (records.length > 0 || loaded > 0) && (
              <> · <b>carregando {nf(loaded)}{expected ? ` de ${nf(expected)}` : ""}{expected ? ` (${Math.min(100, Math.floor((loaded / expected) * 100))}%)` : ""}</b>
                {records.length > 0 && " — os totais ainda são parciais"}</>
            )}
          </p>
        </div>
        <div className="tablebox">
          <table className="cmp-table admin-table">
            <thead><tr><th>Estado</th><th>Município</th><th>Ano</th><th>Total de cavalos</th><th>Atualizado em</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td>{r.uf}</td><td>{r.mu || "–"}</td><td>{r.year}</td><td>{nf(r.total)}</td><td>{dateBr(r.updatedAt)}</td>
                  <td className="admin-actions">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(r)}>Editar</button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => openDelete(r)}>Excluir</button>
                  </td>
                </tr>
              ))}
              {!visible.length && !loading && (
                <tr><td colSpan={6}>{records.length ? "Nenhum registro encontrado com esses filtros." : "Nenhum registro ainda. Use “Novo registro” para criar o primeiro."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="admin-pager">
            <button type="button" className="btn btn--ghost btn--sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Anterior</button>
            <span className="note">Página {cur} de {pages}</span>
            <button type="button" className="btn btn--ghost btn--sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Próxima</button>
          </div>
        )}
      </div>
    </Page>
  );
}
