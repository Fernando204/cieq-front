import type { Seed } from "../lib/types";

/* Dados de demonstração do protótipo CIEQ.
   Todos os números são ilustrativos: servem para desenhar telas e fluxos, não para consulta.
   Na primeira visita são copiados para o localStorage do navegador e podem ser editados na tela "Dados". */
export const SEED: Seed = {
  versao: 3,
  atualizado: "Outubro de 2026",
  anos: [2019, 2020, 2021, 2022, 2023, 2024, 2025],
  anosFree: [2024, 2025],

  /* participação de cada UF no rebanho (mil cabeças, 2025) */
  ufBase: { MG: 862, RS: 512, BA: 498, GO: 410, MS: 372, MT: 360, PA: 352, SP: 341, PR: 318, TO: 236, MA: 230, PI: 182, CE: 165, PE: 150, RO: 140, SC: 120, RJ: 110, PB: 95, RN: 80, ES: 70, AL: 60, SE: 52, AC: 48, AM: 46, RR: 40, DF: 13, AP: 12 },

  categorias: [
    { id: "rebanho", nome: "Rebanho e território", cor: "#2ba36e" },
    { id: "genetica", nome: "Raças e genética", cor: "#d4b15f" },
    { id: "sanidade", nome: "Sanidade e trânsito", cor: "#6f93a8" },
    { id: "mercado", nome: "Mercado e comércio", cor: "#b0603a" },
    { id: "estrutura", nome: "Estrutura do setor", cor: "#163a63" }
  ],

  indicadores: [
    { id: "rebanho", nome: "Rebanho nacional de equinos", cat: "rebanho", un: "mil cabeças", dec: 0, destaque: true,
      fonte: "Base pública (pesquisa pecuária municipal) tratada pelo CIEQ",
      serie: [5850, 5960, 5962, 5835, 5770, 5812, 5874],
      oque: "Quantidade estimada de equinos no país, somando todas as finalidades: trabalho, esporte, lazer e criação.",
      porque: "É a medida do tamanho do setor. Toda conta de mercado começa por aqui: quantos animais existem para alimentar, tratar, ferrar, transportar e segurar.",
      bolso: "Rebanho maior em uma região significa mais demanda por ração, medicamento e serviço. Ajuda a decidir onde abrir uma revenda ou concentrar uma equipe comercial.",
      criacao: "Mostra se a sua região está ganhando ou perdendo animais, o que afeta preço de reposição e oferta de serviços técnicos." },
    { id: "municipios", nome: "Municípios com equinos", cat: "rebanho", un: "municípios", dec: 0, destaque: true,
      fonte: "Base pública municipal tratada pelo CIEQ",
      serie: [5512, 5518, 5521, 5519, 5523, 5526, 5528],
      oque: "Número de municípios brasileiros com pelo menos um equino registrado no levantamento anual, de um total de 5.570.",
      porque: "Mostra a capilaridade do cavalo no país. Quase todo município tem equinos, e isso muda a forma de pensar distribuição e atendimento.",
      bolso: "Indica o alcance real de um produto ou serviço: o mercado não está só nos grandes polos.",
      criacao: "Ajuda associações e técnicos a planejar atendimento fora dos centros tradicionais." },
    { id: "registro", nome: "Registro genealógico", cat: "genetica", un: "animais registrados no ano", dec: 0, destaque: true,
      fonte: "Associações de raça, consolidado CIEQ",
      serie: [61200, 63800, 67100, 69400, 70250, 72900, 74600],
      oque: "Animais que receberam registro genealógico no ano, somando as principais associações de raça.",
      porque: "O registro é o termômetro da criação organizada: mais registros indicam mais investimento em genética.",
      bolso: "Animal registrado vale mais na venda e tem acesso a leilões e competições oficiais.",
      criacao: "Acompanha a evolução das raças e ajuda a planejar coberturas e seleção." },
    { id: "raca-bh", nome: "Brasileiro de Hipismo (BH)", cat: "genetica", un: "registros no ano", dec: 0, raca: "BH", img: "/assets/img/hero/salto.webp",
      fonte: "Associação de raça, consolidado CIEQ",
      serie: [2350, 2410, 2520, 2600, 2580, 2690, 2760],
      oque: "Novos registros de cavalos Brasileiro de Hipismo, raça desenvolvida para salto, adestramento e CCE.",
      porque: "Mostra a força da base de esporte olímpico no país.",
      bolso: "Orienta preço de potros e demanda por centros de treinamento de hipismo.",
      criacao: "Ajuda criadores a dimensionar o mercado comprador de potros de esporte." },
    { id: "raca-qm", nome: "Quarto de Milha", cat: "genetica", un: "registros no ano", dec: 0, raca: "QM", img: "/assets/img/web/quarto-de-milha.jpg",
      fonte: "Associação de raça, consolidado CIEQ",
      serie: [21400, 22800, 24600, 25900, 26300, 27450, 28100],
      oque: "Novos registros de cavalos Quarto de Milha, raça usada em trabalho com gado, corrida e provas de velocidade.",
      porque: "É uma das maiores raças do país e puxa o calendário de provas western.",
      bolso: "Movimenta leilões, provas e serviços de reprodução em escala.",
      criacao: "Sinaliza o ritmo de reposição e a procura por linhagens de prova." },
    { id: "raca-arabe", nome: "Árabe", cat: "genetica", un: "registros no ano", dec: 0, raca: "Árabe", img: "/assets/img/web/arabe.jpg",
      fonte: "Associação de raça, consolidado CIEQ",
      serie: [1180, 1150, 1210, 1240, 1195, 1230, 1260],
      oque: "Novos registros de cavalos Árabe, raça de enduro, morfologia e exportação de genética.",
      porque: "Raça com forte ligação ao mercado internacional.",
      bolso: "Indica oportunidades de exportação de sêmen, embriões e animais.",
      criacao: "Mostra a estabilidade da base de criação de uma raça de nicho." },
    { id: "reproducao", nome: "Reprodução assistida", cat: "genetica", un: "procedimentos no ano", dec: 0, img: "/assets/img/web/egua-potro.jpg",
      fonte: "Centrais de reprodução, amostra CIEQ",
      serie: [38200, 40100, 43900, 46200, 47800, 50300, 52900],
      oque: "Inseminações e transferências de embrião registradas pelas centrais acompanhadas pelo CIEQ.",
      porque: "Reprodução é onde a genética vira negócio. É o primeiro elo da cadeia a reagir a mudanças de mercado.",
      bolso: "Cada procedimento movimenta veterinário, sêmen, transporte e hospedagem da égua.",
      criacao: "Ajuda a escolher período de cobertura e central com base em volume e sazonalidade." },
    { id: "gta", nome: "GTA emitidas para equídeos", cat: "sanidade", un: "mil guias", dec: 0, destaque: true,
      fonte: "Defesas agropecuárias estaduais, consolidado CIEQ",
      serie: [1310, 1120, 1260, 1395, 1440, 1488, 1532],
      oque: "Guias de Trânsito Animal emitidas para movimentar equídeos entre propriedades, eventos e abate.",
      porque: "A GTA é o retrato do movimento: cada guia é um animal indo para prova, leilão, venda ou tratamento.",
      bolso: "Volume de trânsito puxa demanda por transporte, exames e documentação.",
      criacao: "Exames de AIE e mormo são exigidos para emitir a guia, então o indicador também mede custo sanitário." },
    { id: "laboratorios", nome: "Laboratórios credenciados", cat: "sanidade", un: "laboratórios", dec: 0,
      fonte: "Lista pública de credenciamento, consolidado CIEQ",
      serie: [212, 218, 226, 231, 236, 241, 247],
      oque: "Laboratórios credenciados para diagnóstico de anemia infecciosa equina (AIE) e mormo.",
      porque: "Sem laboratório próximo, o exame demora e o animal não viaja.",
      bolso: "Prazo e preço do exame entram no custo de cada deslocamento.",
      criacao: "Mostra onde a rede de diagnóstico ainda é escassa." },
    { id: "frigorificos", nome: "Frigoríficos habilitados", cat: "mercado", un: "plantas", dec: 0,
      fonte: "Serviço de inspeção federal, consolidado CIEQ",
      serie: [6, 6, 5, 5, 5, 4, 4],
      oque: "Plantas habilitadas para abate de equídeos, em geral voltadas à exportação de carne.",
      porque: "Define o destino de animais de descarte e influencia o preço mínimo do animal de trabalho.",
      bolso: "Afeta o valor residual do animal no fim da vida útil.",
      criacao: "Ajuda a entender o fluxo de descarte em regiões de pecuária." },
    { id: "comex", nome: "Comércio exterior de equinos", cat: "mercado", un: "US$ milhões", dec: 1, destaque: true,
      fonte: "Base pública de comércio exterior, tratada pelo CIEQ",
      serie: [21.4, 17.9, 24.6, 27.2, 25.8, 29.3, 31.7],
      oque: "Valor exportado de equinos vivos, sêmen e embriões, em milhões de dólares.",
      porque: "Mostra quanto a genética brasileira vale lá fora.",
      bolso: "Câmbio e destino das vendas mexem no preço dos melhores animais aqui dentro.",
      criacao: "Indica quais raças e linhagens têm procura internacional." },
    { id: "haras", nome: "Haras mapeados", cat: "estrutura", un: "estabelecimentos", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [8900, 9150, 9420, 9610, 9800, 10050, 10320],
      oque: "Propriedades dedicadas à criação de equinos identificadas pelo mapeamento do CIEQ.",
      porque: "Haras concentram genética, empregos e compra de insumos.",
      bolso: "Base para dimensionar mercado de nutrição, instalações e serviços.",
      criacao: "Permite comparar sua estrutura com a de outras regiões." },
    { id: "centrais", nome: "Centrais de reprodução", cat: "estrutura", un: "centrais", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [380, 395, 412, 428, 441, 455, 470],
      oque: "Centrais que oferecem coleta de sêmen, inseminação e transferência de embrião.",
      porque: "São a infraestrutura da melhoria genética.",
      bolso: "Proximidade de uma central reduz custo de transporte e hospedagem da égua.",
      criacao: "Mostra onde há oferta de reprodução e onde falta." },
    { id: "cts", nome: "Centros de treinamento", cat: "estrutura", un: "centros", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [2650, 2710, 2840, 2950, 3020, 3110, 3190],
      oque: "Centros de treinamento e hípicas que recebem animais para doma, preparo e competição.",
      porque: "Medem o tamanho da economia de serviços em torno do cavalo de esporte.",
      bolso: "Indicam a demanda por treinadores, tratadores, ferradores e veterinários.",
      criacao: "Ajudam a escolher onde treinar e quanto custa manter um animal em preparo." },
    { id: "csae", nome: "Centros de Serviços Assistidos com Equinos", cat: "estrutura", un: "centros", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [310, 325, 342, 360, 378, 396, 415],
      oque: "Centros de equoterapia e outras atividades assistidas com equinos.",
      porque: "Um segmento que cresce e mostra o cavalo na saúde e na educação.",
      bolso: "Abre mercado para animais mansos, instrutores e parcerias com o poder público.",
      criacao: "Valoriza animais de temperamento dócil e treinamento específico." },
    { id: "associacoes", nome: "Associações mapeadas", cat: "estrutura", un: "entidades", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [96, 98, 101, 104, 106, 109, 112],
      oque: "Associações de raça, de criadores e de modalidades identificadas pelo CIEQ.",
      porque: "As entidades organizam registro, calendário e representação do setor.",
      bolso: "Indicam onde há mercado organizado para parcerias e patrocínio.",
      criacao: "Ajudam o criador a encontrar a entidade da sua raça ou modalidade." },
    { id: "federacoes", nome: "Federações esportivas", cat: "estrutura", un: "federações", dec: 0,
      fonte: "Mapeamento CIEQ",
      serie: [41, 42, 42, 43, 44, 45, 46],
      oque: "Federações estaduais e nacionais das modalidades equestres.",
      porque: "Federações regulam provas, rankings e calendário oficial.",
      bolso: "Mostram onde há competição regular, e portanto demanda por serviços.",
      criacao: "Orientam a escolha de provas e o planejamento da temporada." }
  ],

  /* Índice de Custo do Cavalo: indicador exclusivo CIEQ */
  icc: {
    nome: "Índice de Custo do Cavalo",
    sigla: "ICC",
    oque: "Quanto custa, em média, manter um cavalo adulto por mês no Brasil. O índice parte de uma cesta fixa de itens e acompanha o preço de cada um, mês a mês.",
    representa: "Base 100 em janeiro de 2024. Um ICC de 112 significa que manter o mesmo cavalo, com os mesmos cuidados, ficou 12% mais caro desde então.",
    incluso: ["Volumoso (feno, pré-secado ou capineira)", "Concentrado e suplemento mineral", "Ferrageamento ou casqueamento", "Vacinas, vermífugo e exames obrigatórios (AIE e mormo)", "Visita veterinária de rotina", "Mão de obra de trato", "Cama e manutenção de baia"],
    naoIncluso: ["Compra do animal", "Treinamento e inscrição em provas", "Transporte e GTA", "Cirurgias e tratamentos de emergência", "Seguro", "Reprodução"],
    atualizacao: "Mensal, sempre no dia 15, com dados do mês anterior.",
    custoMes: 1486,
    composicao: [
      { item: "Volumoso", v: 410 }, { item: "Concentrado e minerais", v: 318 }, { item: "Mão de obra", v: 296 },
      { item: "Cama e baia", v: 142 }, { item: "Ferrageamento", v: 128 }, { item: "Sanidade e exames", v: 112 }, { item: "Veterinário de rotina", v: 80 }
    ],
    serie: [100, 100.6, 101.1, 101.9, 102.4, 103.6, 104.1, 104.0, 104.8, 105.5, 106.2, 106.9,
            107.4, 107.9, 108.8, 109.6, 110.1, 110.7, 111.9, 112.4, 112.2, 113.0, 113.8, 114.6],
    regioes: [ { r: "Sudeste", v: 1612 }, { r: "Sul", v: 1538 }, { r: "Centro-Oeste", v: 1455 }, { r: "Nordeste", v: 1284 }, { r: "Norte", v: 1312 } ],
    boletins: [
      { n: 22, t: "Feno sobe 4% na entressafra e puxa o ICC de outubro", d: "2025-10-15" },
      { n: 21, t: "Concentrado estável, mão de obra pressiona o custo no Sudeste", d: "2025-09-15" },
      { n: 20, t: "Exames de AIE e mormo: preço médio cai com novos laboratórios", d: "2025-08-15" }
    ]
  },

  /* índices que o CIEQ pode criar */
  indices: [
    { sigla: "ICC", nome: "Índice de Custo do Cavalo", cat: "Custo", status: "Publicado", img: "/assets/img/cadeia-ferrageamento.webp",
      oque: "Custo mensal de manutenção de um cavalo adulto, por região.",
      resolve: "Responde quanto custa manter um animal e quanto esse custo mudou.",
      bolso: "Base para precificar baia, pensão, serviço e reajuste de contrato.",
      criacao: "Ajuda a planejar o orçamento do plantel ao longo do ano.",
      itens: ["Volumoso", "Concentrado", "Ferrageamento", "Sanidade", "Mão de obra"] },
    { sigla: "IVE", nome: "Índice de Valor do Equino", cat: "Mercado", status: "Em desenvolvimento", img: "/assets/img/foto/hero-1.webp",
      oque: "Preço médio de animais negociados em leilões e vendas registradas, por raça e categoria.",
      resolve: "Responde quanto vale um animal hoje e se o mercado está aquecido.",
      bolso: "Referência para compra, venda, garantia de crédito e seguro.",
      criacao: "Mostra quais categorias valorizam mais e orienta a seleção.",
      itens: ["Leilões", "Vendas registradas", "Raça", "Idade", "Sexo"] },
    { sigla: "IAE", nome: "Índice de Atividade Esportiva", cat: "Esporte", status: "Em desenvolvimento", img: "/assets/img/hero/tres-tambores.webp",
      oque: "Volume de provas, inscrições e premiação por modalidade e estado.",
      resolve: "Responde onde o esporte equestre está crescendo.",
      bolso: "Orienta patrocínio, calendário comercial e investimento em CTs.",
      criacao: "Ajuda a escolher modalidade e região para formar e vender animais.",
      itens: ["Provas", "Inscrições", "Premiação", "Modalidade"] },
    { sigla: "ISE", nome: "Índice Sanitário Equestre", cat: "Sanidade", status: "Proposto", img: "/assets/img/publicos/veterinario.webp",
      oque: "Combina exames, focos notificados e cobertura vacinal por região.",
      resolve: "Responde quão segura é uma região para levar ou receber animais.",
      bolso: "Reduz risco de perda de animal e de cancelamento de evento.",
      criacao: "Orienta calendário vacinal e cuidados no trânsito.",
      itens: ["AIE", "Mormo", "Vacinação", "Notificações"] },
    { sigla: "IGR", nome: "Índice de Genética e Registro", cat: "Genética", status: "Proposto", img: "/assets/img/criacao-tropilha.webp",
      oque: "Evolução de registros, coberturas e nascimentos por raça.",
      resolve: "Responde se uma raça está crescendo e onde.",
      bolso: "Orienta investimento em garanhões, matrizes e centrais.",
      criacao: "Ajuda a planejar coberturas e a ler a concorrência.",
      itens: ["Registros", "Coberturas", "Nascimentos", "Raça"] }
  ],

  /* índices privados de parceiros */
  parceiros: [
    { sigla: "Horse", nome: "Indicador de Eventos", desc: "Movimento de eventos equestres: provas, leilões e exposições, com público e inscrições.", parceiro: "Parceiro Horse" },
    { sigla: "MF", nome: "Indicador de Consumo Animal", desc: "Consumo de nutrição e suplementação equina por região e categoria de animal.", parceiro: "Parceiro MF" }
  ],

  /* painéis PRO */
  paineis: [
    { id: "economico", nome: "Econômico", ind: ["rebanho", "comex", "haras", "frigorificos"], txt: "Tamanho do mercado, estabelecimentos e fluxo de comércio exterior." },
    { id: "sanitario", nome: "Sanitário", ind: ["gta", "laboratorios"], txt: "Trânsito de animais e rede de diagnóstico." },
    { id: "esportivo", nome: "Esportivo", ind: ["cts", "federacoes", "raca-bh"], txt: "Estrutura de treinamento, federações e base de esporte." },
    { id: "genetica", nome: "Genética", ind: ["registro", "raca-qm", "raca-arabe", "reproducao", "centrais"], txt: "Registros por raça, reprodução e centrais." },
    { id: "eventos", nome: "Eventos", ind: ["gta", "cts", "associacoes"], txt: "Movimento de animais e entidades que organizam o calendário." },
    { id: "financeiro", nome: "Financeiro", ind: ["comex", "reproducao", "registro"], txt: "Indicadores que ajudam a precificar risco, crédito e seguro." }
  ],

  municipios: {
    SP: [["Sorocaba", 18.4], ["Avaré", 14.2], ["Ribeirão Preto", 12.9], ["Campinas", 11.7], ["Presidente Prudente", 10.8], ["São José do Rio Preto", 10.1], ["Bragança Paulista", 8.9], ["Itu", 7.6]],
    MG: [["Uberaba", 24.1], ["Montes Claros", 21.3], ["Uberlândia", 18.7], ["Patos de Minas", 15.2], ["Governador Valadares", 13.9], ["Juiz de Fora", 9.4]]
  },

  noticias: [
    { t: "Exportação de sêmen equino bate recorde no primeiro semestre", c: "Mercado", d: "2026-10-21", img: "/assets/img/publicos/embarque-aviao.webp" },
    { t: "Novos laboratórios credenciados reduzem prazo de exame de AIE no Centro-Oeste", c: "Sanidade", d: "2026-10-14", img: "/assets/img/publicos/veterinario.webp" },
    { t: "Rally Equestre apresenta rotas da primeira edição em São Paulo", c: "CIEQ", d: "2026-10-08", img: "/assets/img/foto/lida-2.webp" },
    { t: "Registros de Quarto de Milha crescem 2,4% em 2025", c: "Genética", d: "2026-09-30", img: "/assets/img/web/quarto-de-milha.jpg" }
  ],

  calendario: [
    { d: "2026-11-06", t: "Leilão de potros de esporte", l: "Itu, SP", tipo: "Leilão" },
    { d: "2026-11-14", t: "Etapa do campeonato de três tambores", l: "Goiânia, GO", tipo: "Prova" },
    { d: "2026-11-21", t: "Exposição nacional de raça", l: "Belo Horizonte, MG", tipo: "Exposição" },
    { d: "2026-12-05", t: "Final do circuito de salto", l: "Porto Alegre, RS", tipo: "Prova" },
    { d: "2027-01-23", t: "Seminário de sanidade equina", l: "Campinas, SP", tipo: "Evento técnico" }
  ],

  glossario: [
    ["AIE", "Anemia infecciosa equina. Doença viral sem cura; o exame negativo é obrigatório para transitar com o animal."],
    ["GTA", "Guia de Trânsito Animal. Documento sanitário exigido para mover animais entre propriedades e eventos."],
    ["Mormo", "Doença bacteriana de notificação obrigatória; também exige exame para trânsito."],
    ["Registro genealógico", "Documento da associação de raça que comprova a origem e a pureza do animal."],
    ["Índice base 100", "Forma de comparar preços no tempo: o mês de partida vale 100 e os demais mostram a variação percentual."],
    ["Série histórica", "Sequência de valores de um indicador ao longo dos anos, usada para ver tendência."],
    ["Equideocultura", "Criação e uso econômico de equinos, asininos e muares."]
  ],

  biblioteca: [
    { t: "Estudo do complexo do agronegócio do cavalo", ano: 2006, org: "CNA · ESALQ/USP", img: "/assets/img/capas/2006.jpg" },
    { t: "Revisão do estudo do complexo do agronegócio do cavalo", ano: 2016, org: "CNA · ESALQ/USP", img: "/assets/img/capas/2016.jpg" },
    { t: "Pesquisa da Pecuária Municipal: efetivo de equinos", ano: 2025, org: "Base pública", img: "" }
  ],

  cursos: [
    { t: "Gestão de haras e centros equestres", f: "Online", p: "Gestores", h: "24 h" },
    { t: "Indicadores para associações de raça", f: "Presencial", p: "Associações", h: "16 h" },
    { t: "Economia da equideocultura para gestores públicos", f: "Presencial", p: "Órgãos públicos", h: "12 h" },
    { t: "Custo de produção do cavalo: como calcular", f: "Online", p: "Profissionais", h: "8 h" },
    { t: "Leitura de dados e dashboards do setor", f: "Online", p: "Estudantes", h: "10 h" },
    { t: "Capacitação de técnicos de campo do Rally Equestre", f: "Presencial", p: "Gestores", h: "20 h" }
  ]
};
