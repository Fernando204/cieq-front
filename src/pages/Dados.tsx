import { useRef, useState } from "react";
import { ANOS, SEED } from "../lib/data";
import { DEFAULT, KEY, getAuthUser, getState, getUserPlan, mutate, useAppState } from "../lib/store";
import { copyText, openModal, toast } from "../lib/ui";
import { useInds } from "../lib/useInds";
import { Page, PageHeader } from "../components/PageHeader";

function JsonBody({ text }: { text: string }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <p className="body">Use este JSON para levar os dados ao backend quando ele existir.</p>
      <textarea ref={ta} readOnly value={text} />
      <div><button className="btn btn--primary btn--sm" type="button" onClick={() => copyText(text, ta.current)}>Copiar JSON</button></div>
    </>
  );
}

export function Dados() {
  const st = useAppState();
  const { inds } = useInds();
  const body = useRef<HTMLTableSectionElement>(null);
  const [ver, setVer] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout>>();

  let ok = true;
  try { localStorage.setItem(KEY + ".t", "1"); localStorage.removeItem(KEY + ".t"); } catch { ok = false; }

  const save = () => {
    let n = 0;
    const series = { ...getState().series };
    body.current!.querySelectorAll<HTMLInputElement>("[data-ed]").forEach((inp) => {
      const id = inp.dataset.ed as string, k = +(inp.dataset.k as string), v = parseFloat(inp.value);
      if (!isFinite(v)) return;
      const base = series[id] ? series[id].slice() : (SEED.indicadores.find((i) => i.id === id)!.serie.slice());
      if (base[k] !== v) { base[k] = v; series[id] = base; n++; }
    });
    mutate((s) => ({ ...s, series }));
    setVer((x) => x + 1);
    toast(n ? `${n} valor(es) salvo(s). Todas as telas já usam os novos números.` : "Nenhuma alteração para salvar");
  };

  const reset = () => {
    if (!confirm) {
      setConfirm(true);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirm(false), 4000);
      return;
    }
    const keepLeads = getState().leads;
    const keepUser = getAuthUser();
    mutate(() => ({ ...DEFAULT(), leads: keepLeads, authUser: keepUser, authStatus: getState().authStatus, dbSeries: getState().dbSeries }));
    setConfirm(false);
    setVer((x) => x + 1);
    toast("Dados de exemplo restaurados");
  };

  const json = () => {
    const j = JSON.stringify({ series: Object.fromEntries(inds.map((i) => [i.id, i.serie])), leads: st.leads, fav: st.fav, alertas: st.alertas }, null, 2);
    openModal("Dados em JSON", <JsonBody text={j} />);
  };

  const estado: [string, string | number][] = [["Plano da conta", getUserPlan()], ["Indicadores no meu painel", st.fav.length], ["Alertas", st.alertas.length], ["Visitas", st.visitas], ["Última página", st.ultimaPagina]];

  return (
    <Page id="dados" group="Sistema" title="Dados locais">
      <PageHeader title="Dados locais" desc="Sem backend, os indicadores, pedidos, alertas e painéis ficam neste navegador. Edite um valor e todas as telas se atualizam."
        actions={<>
          <button className="btn btn--primary btn--sm" type="button" onClick={save}>Salvar alterações</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={json}>Ver JSON</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={reset}>{confirm ? "Confirmar restauração" : "Restaurar exemplo"}</button>
        </>} />
      <div className="panel"><p className="panel__title">Séries anuais dos indicadores</p>
        <div className="tablebox">
          <table className="dtable">
            <thead><tr><th>Indicador</th>{ANOS.map((a) => <th key={a}>{a}</th>)}</tr></thead>
            <tbody ref={body} key={ver}>
              {inds.map((i) => (
                <tr key={i.id}>
                  <td>{i.nome}<br /><span className="note">{i.un}</span></td>
                  {i.serie.map((v, k) => (
                    <td key={k}><input type="number" step="any" id={`ed-${i.id}-${k}`} data-ed={i.id} data-k={k} defaultValue={v} aria-label={`${i.nome} em ${ANOS[k]}`} onInput={(e) => e.currentTarget.classList.add("is-dirty")} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">{ok ? `Salvo no localStorage deste navegador (chave “${KEY}”). ${Object.keys(st.series).length} série(s) editada(s).` : "Este navegador bloqueou o armazenamento local: as edições valem só até fechar a página."}</p>
      </div>
      <div className="grid2" style={{ marginTop: 18 }}>
        <div className="panel"><p className="panel__title">Pedidos recebidos</p>
          <div className="store">
            {st.leads.length
              ? st.leads.slice().reverse().map((l, k) => (
                  <div key={k} className="store__row"><div><b>{l.tipo === "pesquisa" ? "Proposta de pesquisa" : "Índice sob demanda"}</b><br />{l.nome} · {l.org}<br /><span>{l.pergunta || l.objetivo || ""}</span></div><span>{new Date(l.em).toLocaleDateString("pt-BR")}</span></div>
                ))
              : <p className="empty">Nenhum pedido ainda. Os formulários de Pesquisa e Índices salvam aqui.</p>}
          </div>
        </div>
        <div className="panel"><p className="panel__title">Estado salvo</p>
          <div className="store">{estado.map((r) => <div key={r[0]} className="store__row"><b>{r[0]}</b><span>{r[1]}</span></div>)}</div>
        </div>
      </div>
    </Page>
  );
}
