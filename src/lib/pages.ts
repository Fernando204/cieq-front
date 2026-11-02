export interface PageMeta { id: string; group: string; title: string }

export const PAGES: PageMeta[] = [
  { id: "inicio", group: "CIEQ", title: "Visão geral" },
  { id: "data", group: "CIEQ Data", title: "Painel executivo" },
  { id: "rebanho", group: "CIEQ Data", title: "Rebanho · IBGE" },
  { id: "indicadores", group: "CIEQ Data", title: "Indicadores" },
  { id: "icc", group: "CIEQ Data", title: "Custo do Cavalo" },
  { id: "conteudos", group: "CIEQ Data", title: "Notícias e agenda" },
  { id: "pro", group: "Plataforma PRO", title: "Comparar estados" },
  { id: "paineis", group: "Plataforma PRO", title: "Painéis por segmento" },
  { id: "meu", group: "Plataforma PRO", title: "Meu painel e alertas" },
  { id: "intelligence", group: "Inteligência", title: "Índices CIEQ" },
  { id: "sob-demanda", group: "Inteligência", title: "Índice sob demanda" },
  { id: "pesquisa", group: "Pesquisa e educação", title: "CIEQ Pesquisa" },
  { id: "proposta", group: "Pesquisa e educação", title: "Solicitar proposta" },
  { id: "educacao", group: "Pesquisa e educação", title: "Cursos e Rally" },
  { id: "dados", group: "Sistema", title: "Dados locais" },
];
export const PAGE_IDS = PAGES.map((p) => p.id);

/* endereços antigos da versão em página única continuam funcionando */
export const ALIAS: Record<string, string> = { ibge: "rebanho", painel: "data", "pro-painel": "pro", processo: "pesquisa", ecossistema: "inicio" };

/* ids de elementos que vivem dentro de cada tela (âncoras) */
export const ANCHOR_PAGE: Record<string, string> = {
  ibge: "rebanho", "ib-ini": "rebanho", "ib-fim": "rebanho", "ib-uf": "rebanho", "ib-mu": "rebanho", "ib-busca": "rebanho",
  "busca-ind": "indicadores",
  "f-ind": "pro", "f-ini": "pro", "f-fim": "pro", "f-a": "pro", "f-b": "pro",
  "al-ind": "meu", "al-lim": "meu",
  "sd-nome": "sob-demanda", "sd-org": "sob-demanda", "sd-cat": "sob-demanda", "sd-q": "sob-demanda",
  "pq-nome": "proposta", "pq-org": "proposta", "pq-tipo": "proposta", "pq-prazo": "proposta", "pq-obj": "proposta",
  "dr-title": "",
};
for (const p of PAGES) ANCHOR_PAGE["p-" + p.id] = p.id;
