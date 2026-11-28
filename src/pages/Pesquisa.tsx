import { Arrow } from "../lib/icons";
import { setUi, useUi } from "../lib/store";
import { Page, PageHeader } from "../components/PageHeader";

const ETAPAS = [
  { t: "Plano metodológico", d: "Definimos com você o que medir e como.", itens: ["Objetivos", "Indicadores", "Amostra", "Público-alvo", "Metodologia da coleta", "Cronograma"] },
  { t: "Desenvolvimento", d: "O CIEQ desenvolve os instrumentos da pesquisa.", itens: ["Questionário", "Pesquisa de campo", "Roteiro de entrevistas", "Formulário", "Protocolo de coletas"] },
  { t: "Coleta de dados", d: "A coleta combina os caminhos que a pergunta exige.", itens: ["Pesquisa online", "Entrevistas", "Visitas técnicas", "Pesquisa de campo", "Bases públicas e privadas", "Parceiros institucionais"] },
  { t: "Tratamento e análise", d: "Os dados viram números confiáveis.", itens: ["Tratamento dos dados", "Estatísticas", "Construção de indicadores", "Análise"] },
  { t: "Inteligência", d: "A entrega é pensada para ser usada, não arquivada.", itens: ["Relatório executivo", "Relatório para divulgação", "Reunião executiva", "Palestra", "Dashboards personalizados"] },
];

export function Pesquisa() {
  const { etapa } = useUi();
  const e = ETAPAS[etapa];
  return (
    <Page id="pesquisa" group="Pesquisa e educação" title="CIEQ Pesquisa">
      <PageHeader img="/assets/img/hero/apartacao.webp" title="CIEQ Pesquisa"
        desc="Pesquisa sob medida para associações, empresas e governo, do plano metodológico à reunião executiva com os resultados. Contratação por projeto."
        actions={<a className="btn btn--primary btn--sm" href="#proposta"><span>Solicitar proposta</span></a>} />
      <div className="grid3">
        <div className="panel"><p className="panel__title">O que é</p><p className="body">Pesquisa aplicada ao setor equestre, com método científico e linguagem de negócio.</p></div>
        <div className="panel"><p className="panel__title">Objetivo</p><p className="body">Produzir dados primários confiáveis para quem precisa decidir, investir ou formular política pública.</p></div>
        <div className="panel"><p className="panel__title">O que resolvemos</p><p className="body">Falta de números sobre um segmento, uma raça, uma região ou um mercado específico.</p></div>
      </div>
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="panel__top"><div><p className="panel__title">Processo e entregáveis</p><p className="panel__sub">Escolha uma etapa para ver o que o CIEQ faz nela.</p></div></div>
        <div className="process">
          <ol className="process__steps">
            {ETAPAS.map((x, i) => <li key={x.t}><button type="button" aria-pressed={i === etapa} onClick={() => setUi({ etapa: i })}><span>{i + 1}</span><b>{x.t}</b></button></li>)}
          </ol>
          <div>
            <div className="process__card">
              <div className="process__meter"><i style={{ width: `${((etapa + 1) / ETAPAS.length) * 100}%` }} /></div>
              <p className="kicker">Etapa {etapa + 1} de {ETAPAS.length}</p>
              <h3 className="h2" style={{ fontSize: "clamp(1.6rem,2.6vw,2.2rem)" }}>{e.t}</h3>
              <p className="lede">{e.d}</p>
              <ul className="pills">{e.itens.map((t) => <li key={t}>{t}</li>)}</ul>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {etapa > 0 && <button className="btn btn--ghost btn--sm" type="button" onClick={() => setUi({ etapa: etapa - 1 })}>Etapa anterior</button>}
                {etapa < ETAPAS.length - 1
                  ? <button className="btn btn--primary btn--sm" type="button" onClick={() => setUi({ etapa: etapa + 1 })}><span>Próxima etapa</span><Arrow /></button>
                  : <a className="btn btn--primary btn--sm" href="#proposta"><span>Solicitar proposta</span><Arrow /></a>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid2" style={{ marginTop: 18 }}>
        <div className="panel">
          <p className="panel__title">Entregáveis por projeto</p>
          <ol className="deliv-list">
            <li><b>Relatório executivo</b><span>Digital e impresso.</span></li>
            <li><b>Relatório para divulgação</b><span>Versão pública para imprensa e associados.</span></li>
            <li><b>Reunião executiva</b><span>Apresentação dos dados para a diretoria.</span></li>
            <li><b>Palestra</b><span>Apresentação pública ou interna.</span></li>
            <li><b>Dashboards personalizados</b><span>Digitais, com landing page como extra.</span></li>
          </ol>
          <p className="note">Público-alvo: associações de raça, federações, indústria, instituições financeiras, governo e organizadores de eventos.</p>
        </div>
        <a className="case lift" href="https://claude.ai/artifact/75bKj6CeWhATekGmR39GWX" target="_blank" rel="noopener">
          <img src="/assets/img/capas/2016.jpg" alt="Capa do estudo do complexo do agronegócio do cavalo, 2016" />
          <div style={{ display: "grid", gap: 10 }}><p className="panel__title">Exemplo de entrega: Portal de Pesquisas CNA</p><p className="body">Os estudos de 2006 e 2016 viraram painéis com filtros e comparação entre edições. Abre em nova aba.</p></div>
        </a>
      </div>
    </Page>
  );
}
