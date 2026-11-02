import { LeadForm } from "../components/LeadForm";
import { Page, PageHeader } from "../components/PageHeader";

export function SobDemanda() {
  return (
    <Page id="sob-demanda" group="Inteligência" title="Índice sob demanda">
      <PageHeader title="Índice sob demanda" desc="Descreva a pergunta que você quer responder. O CIEQ desenha os indicadores, a fonte e a periodicidade, e entrega o índice no seu painel." />
      <div className="grid-form">
        <LeadForm kind="indice" submitLabel="Enviar pedido">
          <div className="form__grid">
            <div className="field"><label htmlFor="sd-nome">Nome</label><input id="sd-nome" name="nome" required autoComplete="name" /></div>
            <div className="field"><label htmlFor="sd-org">Empresa ou instituição</label><input id="sd-org" name="org" required autoComplete="organization" /></div>
            <div className="field field--full"><label htmlFor="sd-cat">Tema</label>
              <select id="sd-cat" name="tema"><option>Custo</option><option>Mercado e preços</option><option>Esporte e eventos</option><option>Sanidade</option><option>Genética</option><option>Outro</option></select></div>
            <div className="field field--full"><label htmlFor="sd-q">Que pergunta o índice deve responder?</label>
              <textarea id="sd-q" name="pergunta" required placeholder="Ex.: quanto custa preparar um potro para a primeira prova de três tambores?"></textarea></div>
          </div>
        </LeadForm>
        <aside className="panel">
          <p className="panel__title">Como funciona</p>
          <ol className="feedlist">
            <li><b>Pergunta</b><span>Você descreve a decisão que precisa tomar.</span></li>
            <li><b>Desenho</b><span>O CIEQ define indicadores, fontes e periodicidade.</span></li>
            <li><b>Entrega</b><span>O índice entra no seu painel, com boletins.</span></li>
          </ol>
          <p className="note">Protótipo: o pedido fica salvo neste navegador e aparece em Dados locais.</p>
        </aside>
      </div>
    </Page>
  );
}

export function Proposta() {
  return (
    <Page id="proposta" group="Pesquisa e educação" title="Solicitar proposta">
      <PageHeader title="Solicitar proposta de pesquisa" desc="Conte o que você precisa descobrir. A equipe do CIEQ responde com plano metodológico, prazo e investimento." />
      <div className="grid-form">
        <LeadForm kind="pesquisa" submitLabel="Enviar solicitação">
          <div className="form__grid">
            <div className="field"><label htmlFor="pq-nome">Nome</label><input id="pq-nome" name="nome" required autoComplete="name" /></div>
            <div className="field"><label htmlFor="pq-org">Instituição</label><input id="pq-org" name="org" required autoComplete="organization" /></div>
            <div className="field"><label htmlFor="pq-tipo">Tipo de instituição</label>
              <select id="pq-tipo" name="tipo_inst"><option>Associação</option><option>Empresa</option><option>Governo</option><option>Federação</option><option>Outro</option></select></div>
            <div className="field"><label htmlFor="pq-prazo">Prazo desejado</label>
              <select id="pq-prazo" name="prazo"><option>Até 3 meses</option><option>3 a 6 meses</option><option>Mais de 6 meses</option></select></div>
            <div className="field field--full"><label htmlFor="pq-obj">Objetivo da pesquisa</label><textarea id="pq-obj" name="objetivo" required></textarea></div>
          </div>
        </LeadForm>
        <aside className="panel">
          <p className="panel__title">Próximos passos</p>
          <ol className="feedlist">
            <li><b>Conversa inicial</b><span>Entendemos a pergunta e o público.</span></li>
            <li><b>Plano metodológico</b><span>Objetivos, indicadores, amostra e cronograma.</span></li>
            <li><b>Proposta</b><span>Prazo, entregáveis e investimento.</span></li>
          </ol>
          <p className="note">Protótipo: a solicitação fica salva neste navegador e aparece em Dados locais.</p>
        </aside>
      </div>
    </Page>
  );
}
