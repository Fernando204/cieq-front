import { useEffect, useRef } from "react";
import { Close } from "../lib/icons";
import { closeModal, useModal, useToast } from "../lib/ui";

export function Toast() {
  const t = useToast();
  return <div className={`toast${t.on ? " is-on" : ""}`} role="status" aria-live="polite">{t.msg}</div>;
}

export function ModalHost() {
  const m = useModal();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector("textarea")?.focus(); }, [m]);
  if (!m) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={m.title} onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className="modal__box" ref={box}>
        <div className="panel__top">
          <h2 className="h3">{m.title}</h2>
          <button className="iconbtn" type="button" aria-label="Fechar" onClick={closeModal}><Close /></button>
        </div>
        {m.body}
      </div>
    </div>
  );
}
