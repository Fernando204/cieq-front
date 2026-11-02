import { useRef, useState, type ReactNode } from "react";
import { mutate, type Lead } from "../lib/store";
import { toast } from "../lib/ui";

type Status = { text: string; error: boolean } | null;

/* formulário que salva o pedido no navegador */
export function LeadForm({ kind, submitLabel, children }: { kind: "pesquisa" | "indice"; submitLabel: string; children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const f = form.current!;
    const missing = [...f.querySelectorAll<HTMLInputElement>("[required]")].filter((x) => !x.value.trim());
    if (missing.length) {
      setStatus({ error: true, text: "Preencha " + missing.map((x) => f.querySelector(`label[for="${x.id}"]`)!.textContent!.toLowerCase()).join(", ") + "." });
      missing[0].focus();
      return;
    }
    const data = Object.fromEntries(new FormData(f).entries()) as unknown as Lead;
    data.tipo = kind;
    data.em = Date.now();
    mutate((s) => ({ ...s, leads: [...s.leads, data] }));
    f.reset();
    setStatus({ error: false, text: "Pedido registrado neste navegador. Veja na tela Dados." });
    toast("Pedido salvo");
  };

  return (
    <form className="form" ref={form} noValidate onSubmit={submit}>
      {children}
      <div><button className="btn btn--primary" type="submit">{submitLabel}</button></div>
      <div className="status" role="status" aria-live="polite" hidden={!status} style={status?.error ? { background: "#f8e6dc", color: "#7a3a1c" } : undefined}>{status?.text}</div>
    </form>
  );
}
