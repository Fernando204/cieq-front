import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createSpring, finePointer, motionAllowed } from "../lib/spring";

/* Assinatura ESALQ | CIEQ, no mesmo desenho do workshop Mercado Equestre 2026.
 * tone="dark": versões das logos para fundo escuro (sobre as fotos). */
export function BrandSignature({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <div className={`lx-sig${dark ? " lx-sig--dark" : ""}`} data-sig>
      <div className="lx-sig__inner" data-sig-inner>
        <img className="lx-sig__esalq" src={dark ? "/assets/img/logos/esalq-oficial-escuro.png" : "/assets/img/logos/esalq-oficial-cor.png"} alt="ESALQ" width={1200} height={419} />
        <span className="lx-sig__rule" aria-hidden="true"></span>
        <div className="lx-sig__cieq">
          <img src={dark ? "/assets/img/logos/cieq-brasil.png" : "/assets/img/logos/cieq-brasil-navy.png"} alt="CIEQ Brasil" width={538} height={272} />
          <span className="lx-sig__line" aria-hidden="true"></span>
          <span className="lx-sig__name">Centro de Inteligência<br />da Equideocultura</span>
        </div>
      </div>
    </div>
  );
}

type Slide = { src: string; alt: string; tag: string; text: string; pos?: string };

const SLIDES: Slide[] = [
  { src: "/assets/img/hero/campo-1.webp", alt: "Cavaleiro conduzindo cavalo baio ao trote em pista de grama", tag: "CIEQ Data", text: "Dados e indicadores do mercado equestre em um só lugar.", pos: "62% 40%" },
  { src: "/assets/img/criacao-tropilha.webp", alt: "Tropilha de cavalos alazões no pasto", tag: "Rebanho", text: "Informações confiáveis para decisões estratégicas.", pos: "60% 60%" },
  { src: "/assets/img/hero/cavalo-trabalho-1.webp", alt: "Peões a cavalo conduzindo boiada em estrada de terra", tag: "Cadeia produtiva", text: "Inteligência de mercado baseada em dados e pesquisas.", pos: "60% 55%" },
  { src: "/assets/img/web/mangalarga.jpg", alt: "Cavalo tordilho ao passo junto à cerca", tag: "Raças e criação", text: "Rebanho, raças e criação acompanhados por região.", pos: "64% 50%" },
  { src: "/assets/img/web/egua-potro.jpg", alt: "Éguas e potro pastando no piquete", tag: "Pesquisa", text: "Conectar informações e revelar oportunidades em todo o setor.", pos: "60% 55%" },
];

const INTERVAL = 6500;

/* Palco de fotos em tela cheia: transição cruzada, zoom lento (Ken Burns), foto que
 * desliza com o mouse (mola), luz que segue o cursor, legenda animada, setas, barras
 * de progresso clicáveis, teclado e arrastar no toque. O conteúdo (children) fica por cima. */
export function AuthCarousel({ children }: { children?: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0, 1]));
  const [motion] = useState(motionAllowed);
  const rootRef = useRef<HTMLElement>(null);
  const dragX = useRef<number | null>(null);

  const go = useCallback((next: number) => {
    const n = (next + SLIDES.length) % SLIDES.length;
    setIndex(n);
    setSeen((prev) => {
      const after = (n + 1) % SLIDES.length;
      if (prev.has(n) && prev.has(after)) return prev;
      const copy = new Set(prev);
      copy.add(n);
      copy.add(after);
      return copy;
    });
  }, []);

  /* avanço automático: só com movimento liberado, fora de pausa e com a aba visível */
  useEffect(() => {
    if (!motion || paused) return;
    const id = window.setTimeout(() => {
      if (document.visibilityState === "visible") go(index + 1);
    }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [index, paused, motion, go]);

  /* a foto desliza no sentido oposto ao mouse, com inércia; a luz acompanha o cursor */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !motion || !finePointer()) return;
    const drift = createSpring((x, y) => {
      root.style.setProperty("--px", `${x * -34}px`);
      root.style.setProperty("--py", `${y * -22}px`);
      root.style.setProperty("--cx", `${x * 14}px`);
      root.style.setProperty("--cy", `${y * 10}px`);
    }, 60, 14);
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      drift.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      root.style.setProperty("--gx", `${e.clientX - r.left}px`);
      root.style.setProperty("--gy", `${e.clientY - r.top}px`);
    };
    const onLeave = () => drift.to(0, 0);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      drift.stop();
    };
  }, [motion]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
  }

  const slide = SLIDES[index];

  return (
    <section
      ref={rootRef}
      className={`lx-car${motion ? "" : " is-static"}${paused ? " is-paused" : ""}`}
      aria-roledescription="carrossel"
      aria-label="Apresentação da plataforma CIEQ"
      onKeyDown={onKey}
      onPointerDown={(e) => { if (e.pointerType !== "mouse") dragX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (dragX.current === null) return;
        const dx = e.clientX - dragX.current;
        dragX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
      onPointerCancel={() => { dragX.current = null; }}
    >
      <div className="lx-car__stage" aria-hidden="true">
        {SLIDES.map((s, i) => (
          <div key={s.src} className={`lx-car__slide${i === index ? " is-on" : ""}`}>
            {seen.has(i) ? <img src={s.src} alt="" style={{ objectPosition: s.pos }} decoding="async" draggable={false} /> : null}
          </div>
        ))}
      </div>
      <span className="lx-car__shade" aria-hidden="true"></span>
      <span className="lx-car__shine" aria-hidden="true"></span>

      <svg className="lx-car__viz" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="lx-vizfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3fd68b" stopOpacity=".22" />
            <stop offset="1" stopColor="#3fd68b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="lx-viz__area" d="M0 895 C 300 890, 500 880, 700 850 S 1100 740, 1440 520 L1440 900 L0 900 Z" fill="url(#lx-vizfill)" />
        <path className="lx-viz__line lx-viz__line--ghost" d="M0 898 C 320 896, 560 890, 780 875 S 1160 820, 1440 700" />
        <path className="lx-viz__line" pathLength={1} d="M0 895 C 300 890, 500 880, 700 850 S 1100 740, 1440 520" />
      </svg>

      <div className="lx-car__overlay">
        {children}

        <div
          className="lx-car__foot"
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setPaused(true); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setPaused(false); }}
          onFocus={() => setPaused(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false); }}
        >
          <div className="lx-car__row">
            <div className="lx-car__caption" key={index}>
              <span className="lx-car__tag">{slide.tag}</span>
              <p>{slide.text}</p>
              <span className="sr-only">{slide.alt}</span>
            </div>
            <div className="lx-car__nav">
              <button type="button" className="lx-car__arrow" onClick={() => go(index - 1)} aria-label="Foto anterior">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <span className="lx-car__count" aria-hidden="true">{String(index + 1).padStart(2, "0")}<i>/</i>{String(SLIDES.length).padStart(2, "0")}</span>
              <button type="button" className="lx-car__arrow" onClick={() => go(index + 1)} aria-label="Próxima foto">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>

          <div className="lx-car__bars" role="tablist" aria-label="Escolher foto">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${i + 1}: ${s.tag}`}
                className={`lx-car__bar${i === index ? " is-on" : ""}${i < index ? " is-done" : ""}`}
                onClick={() => go(i)}
              >
                <span key={i === index ? `on-${index}` : "off"} style={{ animationDuration: `${INTERVAL}ms` }}></span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
