# Plataforma CIEQ · React + TypeScript

Port 1:1 do protótipo HTML/CSS/JS para **React 18 + TypeScript + Vite**. O CSS, as imagens, as fontes, os textos e os dados são os mesmos do original; só a camada de código mudou.

## Rotas do site

| Rota | Arquivo | O que é |
|---|---|---|
| `/` | `index.html` (+ `public/site/`) | Landing page do CIEQ |
| `/plataforma/` | `plataforma/index.html` (+ `src/`) | Plataforma React |
| `/workshop/` | `workshop/index.html` (+ `public/workshop/assets/`) | Página de inscrição do Workshop Mercado Equestre 2026 |
| `/inscricoes/` | `inscricoes/index.html` | Lista de inscrições do workshop, só para contas com `role: "ADM"` |

`/workshop`, `/plataforma`, `/inscricoes` e `/inscrições` sem a barra final são redirecionados para a versão com barra
(script no topo do `index.html` da raiz). O workshop e a lista de inscrições usam o back-end do CIEQ: o endereço
fica em `public/workshop/assets/js/config.js` (`API_URL`; no computador usa o mesmo host da página na porta 8083).

## Rodar

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # checa os tipos (tsc) e gera /dist
npm run preview  # serve o build
```

## Estrutura

```
public/assets/img/      imagens (mesmos caminhos do original)
src/assets/fonts/       Archivo e Overpass Mono
src/styles/app.css      CSS original, sem alterações (só o caminho das fontes)
src/data/               seed.ts (dados de demonstração), geo.json (malha IBGE), ibge.json (Tabela 3939)
src/lib/                store (localStorage), dados derivados, formatação, Chart.js, hooks
src/components/         Sidebar, GlobalSearch, BrMap, Drawer, Seg, Kpi, Spark, ProLock...
src/pages/              as 15 telas (Inicio, Data, Rebanho, Indicadores, Icc, Conteudos, Pro,
                        Paineis, Meu, Intelligence, SobDemanda/Proposta, Pesquisa, Educacao, Dados)
```

## O que foi preservado

- Roteamento por hash (`#rebanho`, `#pro`...), incluindo os endereços antigos (`#ibge`, `#painel`, `#pro-painel`...)
- Estado salvo em `localStorage` (chave `cieq.prototipo.v1`): plano Free/PRO, favoritos, alertas, séries editadas, pedidos, filtros do IBGE
- Gaveta do indicador com arrastar para fechar, busca geral (`/`), mapa do Brasil, seletores com indicador deslizante, contagem animada, revelar ao rolar, `prefers-reduced-motion`
