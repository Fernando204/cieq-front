import type { ReactNode } from "react";
import { Lock } from "../lib/icons";
import { isPro, setPlan, useAppState } from "../lib/store";
import { toast } from "../lib/ui";

export function activatePro() {
  const was = isPro();
  setPlan("pro");
  toast(was ? "A demonstração PRO já está ativa" : "Demonstração PRO ativada");
}

/* área bloqueada no acesso gratuito */
export function ProLock({ children }: { children: ReactNode }) {
  const pro = useAppState().plano === "pro";
  return (
    <div className="lock">
      {children}
      {!pro && (
        <div className="lock__veil">
          <div>
            <span className="lock__icon"><Lock /></span>
            <h3 className="h3">Disponível na Plataforma PRO</h3>
            <p className="body">Este protótipo simula o acesso. Ative a demonstração para navegar pelo painel completo.</p>
            <button className="btn btn--gold" type="button" onClick={activatePro}>Ativar demonstração PRO</button>
          </div>
        </div>
      )}
    </div>
  );
}
