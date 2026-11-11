import type { ReactNode } from "react";
import { Lock } from "../lib/icons";
import { isPro, useAppState } from "../lib/store";

/* área bloqueada no acesso gratuito */
export function ProLock({ children }: { children: ReactNode }) {
  useAppState();
  const pro = isPro();
  return (
    <div className="lock">
      {children}
      {!pro && (
        <div className="lock__veil">
          <div>
            <span className="lock__icon"><Lock /></span>
            <h3 className="h3">Disponível na Plataforma PRO</h3>
            <p className="body">O acesso a este conteúdo depende do plano associado à sua conta.</p>
          </div>
        </div>
      )}
    </div>
  );
}
