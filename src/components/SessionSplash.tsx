/** Tela exibida enquanto /auth/session é consultado. */
export function SessionSplash() {
  return (
    <div className="session-splash" role="status" aria-live="polite">
      <div className="session-splash__card">
        <span className="session-splash__spin" aria-hidden="true" />
        <p className="body">Verificando sua sessão…</p>
      </div>
    </div>
  );
}
