import { useEffect, useRef } from "react";
import { RM } from "./format";

/* revelar ao rolar */
let io: IntersectionObserver | null = null;
if (typeof IntersectionObserver !== "undefined" && !RM) {
  io = new IntersectionObserver(
    (es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-seen"); io?.unobserve(en.target); } }),
    { rootMargin: "0px 0px -8% 0px" },
  );
} else {
  document.documentElement.classList.add("no-io");
}
export function observe() {
  if (!io) return;
  document.querySelectorAll(".reveal:not(.is-seen)").forEach((el) => io!.observe(el));
}
/** Observa os elementos .reveal depois de cada renderização. */
export function useReveal() {
  useEffect(() => { observe(); });
}

/** Mantém o valor mais recente acessível em callbacks de longa duração. */
export function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}
