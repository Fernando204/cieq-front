import { useState } from "react";
import { logoutRequest } from "../lib/auth";
import { logoutUser } from "../lib/store";
import { closeModal, openModal } from "../lib/ui";

function LogoutConfirmBody() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await logoutRequest(); // POST /auth/logout (credentials: include) expira o cookie no servidor
      closeModal();
      logoutUser();
      location.hash = "#login";
    } catch (e) {
      setBusy(false);
      setError(e instanceof Error ? e.message : "Não foi possível sair. Tente novamente.");
    }
  }

  return (
    <>
      <p className="body">Você será desconectado da Plataforma CIEQ neste navegador e precisará entrar novamente para voltar.</p>
      {error ? <p className="auth-status auth-status--error" role="alert">{error}</p> : null}
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost btn--sm" autoFocus disabled={busy} onClick={closeModal}>Cancelar</button>
        <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={confirm}>{busy ? "Saindo..." : "Sair"}</button>
      </div>
    </>
  );
}

export const confirmLogout = () => openModal("Sair da conta?", <LogoutConfirmBody />);
