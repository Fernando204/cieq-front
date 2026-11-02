import { useEffect, useRef, useState } from "react";
import { CAT, IB, IBX, UF_SIGLA } from "../lib/data";
import { SearchIcon } from "../lib/icons";
import { PAGES } from "../lib/pages";
import { applySeries, setIb, useAppState } from "../lib/store";
import { openDrawer } from "../lib/ui";

interface Result { k: string; t: string; sub: string; go: () => void }

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* busca geral: telas, indicadores, estados e municípios */
export function GlobalSearch({ page }: { page: string }) {
  const st = useAppState();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [items, setItems] = useState<Result[]>([]);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);

  const gotoRebanho = () => { if (page !== "rebanho") location.hash = "rebanho"; };

  function results(q: string): Result[] {
    const n = norm(q), out: Result[] = [];
    for (const p of PAGES) if (norm(p.title + " " + p.group).includes(n)) out.push({ k: "Tela", t: p.title, sub: p.group, go: () => { location.hash = p.id; } });
    for (const i of applySeries(st.series)) if (norm(i.nome).includes(n)) out.push({ k: "Indicador", t: i.nome, sub: CAT[i.cat].nome, go: () => openDrawer(i.id) });
    for (const u of IB.uf) if (u[0] !== 34 && norm(u[1]).includes(n)) out.push({ k: "Estado", t: u[1], sub: "Rebanho IBGE", go: () => { setIb({ uf: u[0], mu: 0 }); gotoRebanho(); } });
    if (n.length >= 3) {
      let c = 0;
      for (const m of IB.mu) {
        if (norm(m[1]).startsWith(n) || (n.length >= 4 && norm(m[1]).includes(n))) {
          const uf = Math.floor(m[0] / 100000);
          out.push({ k: "Município", t: m[1] + " (" + UF_SIGLA[uf] + ")", sub: "Rebanho IBGE", go: () => { setIb({ uf, mu: m[0] }); gotoRebanho(); } });
          if (++c >= 8) break;
        }
      }
    }
    return out.slice(0, 14);
  }
  void IBX;

  const pick = (k: number) => {
    const r = items[k];
    if (!r) return;
    setValue(""); setOpen(false); input.current?.blur(); r.go();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) { e.preventDefault(); input.current?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="gsearch">
      <SearchIcon />
      <input
        id="gsearch" ref={input} type="search" placeholder="Buscar indicador, estado, município ou tela" autoComplete="off"
        aria-label="Busca geral" aria-controls="gsearch-list" aria-expanded={open}
        aria-activedescendant={open && items.length ? "gs-" + sel : ""}
        value={value}
        onChange={(e) => {
          const v = e.target.value; setValue(v);
          const q = v.trim();
          if (!q) { setOpen(false); return; }
          setItems(results(q)); setSel(0); setOpen(true);
        }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setSel(Math.min(items.length - 1, sel + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel(Math.max(0, sel - 1)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(sel); }
          else if (e.key === "Escape") setOpen(false);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
      />
      <kbd>/</kbd>
      <ul className="gsearch__list" id="gsearch-list" role="listbox" hidden={!open}>
        {items.length
          ? items.map((r, k) => (
              <li key={k} role="option" id={`gs-${k}`} aria-selected={k === sel} onPointerDown={(e) => { e.preventDefault(); pick(k); }}>
                <span>{r.t}</span><small>{r.k}</small>
              </li>
            ))
          : <li className="empty-li">Nada encontrado. Tente o nome de um município, estado ou indicador.</li>}
      </ul>
    </div>
  );
}
