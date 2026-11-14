import { confirmLogout } from "./LogoutConfirm";
import { fetchSession } from "../lib/auth";
import { getAuthUser, setAuthUser, useAuthUser } from "../lib/store";
import { closeModal, openModal } from "../lib/ui";

const ROLES: Record<string, string> = { ADM: "Administrador", USER: "Usuário" };

function ProfileBody() {
  const user = useAuthUser();
  const role = user?.role?.trim().toUpperCase().replace(/^ROLE_/, "");
  const rows: [string, string][] = [
    ["Nome", user?.name || "–"],
    ["E-mail", user?.email || "–"],
    ["Telefone", user?.phone || "–"],
    ["Perfil", role ? ROLES[role] ?? role : "–"],
    ["Plano", user?.plan?.trim().toUpperCase() || "FREE"],
  ];
  return (
    <>
      <dl className="profile-list">
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost btn--sm" autoFocus onClick={closeModal}>Fechar</button>
        <button type="button" className="btn btn--primary btn--sm" onClick={confirmLogout}>Sair</button>
      </div>
    </>
  );
}

/* ao abrir, busca os dados atuais em /auth/session (a sessão em memória pode estar desatualizada) */
export function openProfile() {
  openModal("Meu perfil", <ProfileBody />);
  fetchSession()
    .then((u) => { if (u && JSON.stringify(u) !== JSON.stringify(getAuthUser())) setAuthUser(u); })
    .catch(() => { /* mantém o que já está na tela */ });
}

/** Botão da barra superior que abre o perfil. */
export function ProfileButton() {
  const user = useAuthUser();
  const name = user?.name?.trim() || "Conta";
  return (
    <button type="button" className="profile-btn" aria-haspopup="dialog" onClick={openProfile}>
      <span className="profile-btn__av" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
      <span>{name}</span>
    </button>
  );
}
