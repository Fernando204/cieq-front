export interface Categoria { id: string; nome: string; cor: string }

export interface Indicador {
  id: string;
  nome: string;
  cat: string;
  un: string;
  dec?: number;
  destaque?: boolean;
  raca?: string;
  img?: string;
  fonte: string;
  serie: number[];
  oque: string;
  porque: string;
  bolso: string;
  criacao: string;
}

export interface Icc {
  nome: string;
  sigla: string;
  oque: string;
  representa: string;
  incluso: string[];
  naoIncluso: string[];
  atualizacao: string;
  custoMes: number;
  composicao: { item: string; v: number }[];
  serie: number[];
  regioes: { r: string; v: number }[];
  boletins: { n: number; t: string; d: string }[];
}

export interface Indice {
  sigla: string;
  nome: string;
  cat: string;
  status: string;
  img: string;
  oque: string;
  resolve: string;
  bolso: string;
  criacao: string;
  itens: string[];
}

export interface Parceiro { sigla: string; nome: string; desc: string; parceiro: string }
export interface Painel { id: string; nome: string; ind: string[]; txt: string }
export interface Noticia { t: string; c: string; d: string; img: string }
export interface Evento { d: string; t: string; l: string; tipo: string }
export interface Estudo { t: string; ano: number; org: string; img: string }
export interface Curso { t: string; f: string; p: string; h: string }

export interface Seed {
  versao: number;
  atualizado: string;
  anos: number[];
  anosFree: number[];
  ufBase: Record<string, number>;
  categorias: Categoria[];
  indicadores: Indicador[];
  icc: Icc;
  indices: Indice[];
  parceiros: Parceiro[];
  paineis: Painel[];
  municipios: Record<string, [string, number][]>;
  noticias: Noticia[];
  calendario: Evento[];
  glossario: [string, string][];
  biblioteca: Estudo[];
  cursos: Curso[];
}

/* IBGE, Tabela 3939. Linhas: [código, nome, [valor por ano]] (null = sem dado) */
export type IbgeRow = [number, string, (number | null)[]];
export interface Ibge {
  fonte: string;
  variavel: string;
  ano0: number;
  ano1: number;
  preliminar: number;
  uf: IbgeRow[];
  mu: IbgeRow[];
}

export interface BrGeo {
  viewBox: string;
  ufs: { uf: string; n: string; d: string }[];
}
