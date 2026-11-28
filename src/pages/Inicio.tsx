import { useEffect, useState } from "react";
import { ANOS } from "../lib/data";
import { SEED } from "../lib/data";
import { RM, delta, last, nf, pct } from "../lib/format";
import { Arrow } from "../lib/icons";
import { useInds } from "../lib/useInds";
import { Kpi, cv } from "../components/Kpi";
import { Page, PageHeader } from "../components/PageHeader";
import { useReveal } from "../lib/hooks";
import { HorsesSource } from "../components/HorsesSource";

interface Produto { id?: string; n?: string; nome: string; tag: string; sub?: string; img?: string; href: string; txt: string; itens: string[]; publico: string }

const PRODUTOS: (Produto & { id: string; n: string })[] = [
  { id: "data", n: "Produto 1", nome: "CIEQ Data", tag: "Free", sub: "acesso gratuito", img: "/assets/img/hero/campo-2.webp", href: "#data",
    txt: "Sistema gratuito de dados da equideocultura, com dashboards executivos e os últimos dois anos de cada indicador.",
    itens: ["Indicadores públicos dos últimos 2 anos", "Indicadores exclusivos, como o Índice de Custo do Cavalo", "Notícias, calendário, glossário e biblioteca", "Objetivo: audiência, autoridade, leads e confiança"],
    publico: "Profissionais, estudantes, empresas, associações, imprensa e investidores." },
  { id: "pro", n: "Produto 2", nome: "Plataforma PRO", tag: "PRO", sub: "assinatura", img: "/assets/img/hero/turfe.webp", href: "#pro",
    txt: "Dashboard premium com todos os indicadores e anos, filtros, comparações, alertas e exportação.",
    itens: ["Séries históricas completas", "Comparação entre estados e municípios", "Painéis por segmento e personalizados", "Excel, PDF e API"],
    publico: "Empresas, associações, bancos, seguradoras e investidores." },
  { id: "pesquisa", n: "Produto 3", nome: "CIEQ Pesquisa", tag: "Projeto", sub: "sob contratação", img: "/assets/img/hero/apartacao.webp", href: "#pesquisa",
    txt: "Pesquisa aplicada sob medida, do plano metodológico aos relatórios e dashboards.",
    itens: ["Plano metodológico", "Questionários, roteiros e protocolos", "Coleta online, em campo e em bases", "Relatório, reunião executiva e palestra"],
    publico: "Associações, federações, indústria e governo." },
  { id: "intelligence", n: "Produto 4", nome: "CIEQ Intelligence", tag: "Índices", sub: "inteligência", img: "/assets/img/foto/lida-1.webp", href: "#intelligence",
    txt: "Índices próprios que respondem perguntas de negócio, mais índices sob demanda e de parceiros.",
    itens: ["Índice de Custo do Cavalo", "Valor, esporte, sanidade e genética", "Índice sob demanda", "Índices privados: Horse e MF"],
    publico: "Quem precisa precificar, investir ou planejar." },
];
const ORBIT = [
  ...PRODUTOS.map((p) => ({ id: p.id, label: p.nome.replace("CIEQ ", "").replace("Plataforma ", ""), sub: p.n.toUpperCase() })),
  { id: "educacao", label: "Educação", sub: "CURSOS" },
  { id: "rally", label: "Rally", sub: "CAMPO" },
];
const EXTRA: Record<string, Produto> = {
  educacao: { nome: "CIEQ Educação", tag: "Cursos", txt: "Cursos presenciais e online, capacitação de gestores, associações e órgãos públicos.", itens: ["Cursos presenciais", "Cursos online", "Capacitação de gestores e associações", "Capacitação de órgãos públicos"], href: "#educacao", publico: "Profissionais, estudantes, associações e governo." },
  rally: { nome: "Rally Equestre", tag: "Campo", txt: "Expedição de inteligência de mercado em parceria com a ESALQ, que alimenta o data center com dados primários.", itens: ["8 rotas em São Paulo", "300+ estabelecimentos", "100+ agentes econômicos", "Metodologia ESALQ"], href: "#educacao", publico: "Patrocinadores, setor e governo." },
};
const find = (id: string): Produto => PRODUTOS.find((x) => x.id === id) || EXTRA[id];

/* a rotação automática para de vez quando a pessoa interage, mesmo ao sair e voltar da tela */
let ecoActive = "data";
let ecoAuto = true;

function Ecossistema() {
  const [active, setActive] = useState(ecoActive);
  const show = (id: string, user?: boolean) => { ecoActive = id; setActive(id); if (user) ecoAuto = false; };

  useEffect(() => {
    if (RM) return;
    let autoI = ORBIT.findIndex((o) => o.id === ecoActive);
    const t = setInterval(() => {
      if (!ecoAuto) return;
      autoI = (autoI + 1) % ORBIT.length;
      show(ORBIT[autoI].id);
    }, 4200);
    return () => clearInterval(t);
  }, []);

  const cx = 280, cy = 280, R = 205;
  const pts = ORBIT.map((o, i) => { const a = -Math.PI / 2 + (i / ORBIT.length) * Math.PI * 2; return { ...o, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }; });
  const p = find(active);

  return (
    <div className="eco">
      <div className="orbit">
        <svg viewBox="0 0 560 560" role="group" aria-label="Ecossistema de produtos CIEQ">
          <defs><radialGradient id="coreGrad"><stop offset="0" stopColor="#1d7a52" /><stop offset="1" stopColor="#0b2238" /></radialGradient></defs>
          <circle className="orbit__ring" cx={cx} cy={cy} r={R} /><circle className="orbit__ring" cx={cx} cy={cy} r={R - 70} />
          {pts.map((q) => <path key={q.id} id={`ln-${q.id}`} className={`orbit__link${q.id === active ? " is-on" : ""}`} d={`M${q.x.toFixed(1)},${q.y.toFixed(1)} L${cx},${cy}`} />)}
          {!RM && pts.map((q, i) => (
            <circle key={q.id} r="3.5" className="orbit__pulse">
              <animateMotion dur={`${2.4 + (i % 3) * 0.5}s`} repeatCount="indefinite" begin={`${i * 0.35}s`}><mpath href={`#ln-${q.id}`} /></animateMotion>
            </circle>
          ))}
          <g className="orbit__core"><circle cx={cx} cy={cy} r="74" /><text x={cx} y={cy + 6}>CIEQ</text><text className="sub" x={cx} y={cy + 28}>DATA CENTER</text></g>
          {pts.map((q) => (
            <g
              key={q.id} className={`orbit__node${q.id === "pro" ? " orbit__node--pro" : ""}${q.id === active ? " is-on" : ""}`}
              tabIndex={0} role="button" aria-label={q.label}
              onPointerOver={() => show(q.id, true)}
              onClick={() => { location.hash = find(q.id).href; }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(q.id, true); } }}
            >
              <circle cx={q.x} cy={q.y} r="50" /><text x={q.x} y={q.y + 2}>{q.label}</text><text className="sub" x={q.x} y={q.y + 20}>{q.sub}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="eco__detail" aria-live="polite">
        <div className="eco__tabs" role="group" aria-label="Produtos">
          {ORBIT.map((o) => <button key={o.id} type="button" aria-pressed={o.id === active} onClick={() => show(o.id, true)}>{o.label}</button>)}
        </div>
        <div>
          <div className="eco__card">
            <div className="row"><h3 className="h3">{p.nome}</h3><span className={`badge ${p.tag === "PRO" ? "badge--gold" : ""}`.trim()}>{p.tag}</span></div>
            <p className="body">{p.txt}</p>
            <ul>{p.itens.map((i) => <li key={i}>{i}</li>)}</ul>
            <p className="note">Público: {p.publico}</p>
            <div><a className="btn btn--primary btn--sm" href={p.href}><span>Abrir {p.nome}</span><Arrow /></a></div>
          </div>
        </div>
      </div>
    </div>
  );
}

const ATALHOS: [string, string, string, string][] = [
  ["#rebanho", "/assets/img/hero/campo-1.webp", "Rebanho por município", "IBGE, 1974 a 2025"],
  ["#icc", "/assets/img/cadeia-ferrageamento.webp", "Custo do Cavalo", "ICC mensal"],
  ["#pro", "/assets/img/hero/turfe.webp", "Comparar estados", "Plataforma PRO"],
  ["#intelligence", "/assets/img/foto/lida-1.webp", "Índices CIEQ", "Inteligência"],
  ["#pesquisa", "/assets/img/hero/apartacao.webp", "CIEQ Pesquisa", "Por projeto"],
  ["#educacao", "/assets/img/hero/adestramento.webp", "Cursos e Rally", "Educação"],
];

export function Inicio() {
  const { st, byId, pro, lf } = useInds();
  useReveal();
  const I = SEED.icc;
  const hits = st.alertas.filter((a) => { const i = byId(a.id); return i && Math.abs(delta(i.serie)) >= a.lim; }).length;
  return (
    <Page id="inicio" group="CIEQ" title="Visão geral">
      <PageHeader img="/assets/img/foto/hero-1.webp" title="Toda a economia do cavalo, em dados para decidir."
        desc="Bases públicas, pesquisa de campo e índices próprios do CIEQ num só lugar. Comece pelo painel ou escolha um módulo no menu."
        actions={<><a className="btn btn--primary" href="#data"><span>Abrir painel executivo</span></a><a className="btn btn--glass" href="#rebanho"><span>Rebanho por município</span></a></>} />
      <div className="kpis">
        <Kpi ind={byId("rebanho")} lf={lf} />
        <Kpi ind={byId("municipios")} lf={lf} />
        <a className="kpi lift" href="#icc" style={{ ...cv("var(--gold)"), textDecoration: "none", color: "inherit" }}>
          <span className="kpi__label">Custo médio mensal de um cavalo</span><span className="kpi__v">R$ {nf(I.custoMes)}</span>
          <span className="kpi__u">ICC {nf(last(I.serie), 1)} · base 100 em jan/2024</span>
          <span className="kpi__delta up">{pct((last(I.serie) / I.serie[I.serie.length - 13] - 1) * 100)} em 12 meses</span>
        </a>
        <a className="kpi lift" href="#meu" style={{ ...cv("var(--steel-hi)"), textDecoration: "none", color: "inherit" }}>
          <span className="kpi__label">Seus alertas</span><span className="kpi__v">{st.alertas.length}</span>
          <span className="kpi__u">{hits} disparado(s) em {last(ANOS)}</span><span className="kpi__delta">{pro ? "Plataforma PRO ativa" : "Disponível no PRO"}</span>
        </a>
      </div>
      <HorsesSource />
      <div className="grid-home">
        <div className="panel panel--night dark">
          <div className="panel__top"><div><p className="panel__title">Ecossistema de produtos</p><p className="panel__sub">Quatro produtos sobre a mesma base de dados. Passe o mouse ou toque para ver o que cada um entrega.</p></div></div>
          <Ecossistema />
        </div>
        <div className="stack">
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Como o CIEQ é alimentado</p><p className="panel__sub">Quatro entradas, uma saída comparável.</p></div></div>
            <ol className="feedlist">
              <li><b>Bases públicas</b><span>IBGE, comércio exterior, defesa sanitária e cadastros oficiais.</span></li>
              <li><b>Pesquisa e campo</b><span>CIEQ Pesquisa e Rally Equestre levantam dados primários.</span></li>
              <li><b>Parceiros</b><span>Associações, federações e índices privados como Horse e MF.</span></li>
              <li><b>Data center CIEQ</b><span>Tratamento, padronização e publicação em painéis e boletins.</span></li>
            </ol>
          </div>
          <div className="panel">
            <div className="panel__top"><div><p className="panel__title">Atalhos</p></div></div>
            <div className="shortcuts">
              {ATALHOS.map((a) => <a key={a[0]} className="shortcut" href={a[0]}><img src={a[1]} alt="" loading="lazy" /><div><b>{a[2]}</b><span>{a[3]}</span></div></a>)}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
