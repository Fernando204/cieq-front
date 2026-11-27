import { useEffect, useMemo, useRef, useState } from "react";
import {
  changePassword,
  confirmEmailToken,
  confirmRecoveryCode,
  loginUser,
  registerUser,
  requestPasswordRecovery,
  type ChangePasswordDTO,
  type RegisterDTO,
} from "../lib/auth";
import { getAuthUser, setAuthUser } from "../lib/store";
import { createSpring, finePointer, motionAllowed, type Spring } from "../lib/spring";
import { AuthCarousel, BrandSignature } from "./AuthShowcase";

type ViewMode = "login" | "register" | "recover" | "confirm-email";

type AuthScreenProps = {
  mode: ViewMode;
  query?: string;
};

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatDocument(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function passwordStrength(value: string) {
  let score = 0;
  if (!value) return 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(score, 4);
}

/* Rótulo dos botões principais: texto, seta que avança no hover e indicador de carregamento. */
function BtnLabel({ loading, busy, idle }: { loading: boolean; busy: string; idle: string }) {
  return (
    <>
      {loading ? <span className="lx-spinner" aria-hidden="true"></span> : null}
      <span>{loading ? busy : idle}</span>
      {loading ? null : (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      )}
    </>
  );
}

/* Efeitos de mouse da tela de acesso: cavalo do fundo com inércia, assinatura que inclina,
 * brilho que acompanha o cursor no cartão e botões magnéticos. Desligados em "reduzir movimento". */
function useAuthMotion(shellRef: React.RefObject<HTMLDivElement>, cardRef: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const shell = shellRef.current;
    const card = cardRef.current;
    if (!shell || !card || !motionAllowed() || !finePointer()) return;

    const ghost = shell.querySelector<HTMLElement>("[data-ghost] img");
    const sig = shell.querySelector<HTMLElement>("[data-sig-inner]");
    const springs: Spring[] = [];
    const drift = createSpring((x, y) => { if (ghost) ghost.style.translate = `${x}px ${y}px`; }, 50, 14);
    const sigTilt = createSpring((x, y) => {
      if (sig) sig.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${y * -8}deg)`;
    }, 120, 16);
    springs.push(drift, sigTilt);

    const onShellMove = (e: PointerEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      drift.to(dx * -46, dy * -30);
      sigTilt.to(dx, dy);
    };
    const onShellLeave = () => { drift.to(0, 0); sigTilt.to(0, 0); };

    const magnets = new WeakMap<HTMLElement, Spring>();
    let current: HTMLElement | null = null;
    const magnetFor = (btn: HTMLElement) => {
      let m = magnets.get(btn);
      if (!m) {
        m = createSpring((x, y) => { btn.style.translate = `${x}px ${y}px`; }, 260, 20);
        magnets.set(btn, m);
        springs.push(m);
      }
      return m;
    };
    const onCardMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--gx", `${e.clientX - r.left}px`);
      card.style.setProperty("--gy", `${e.clientY - r.top}px`);
      const btn = (e.target as Element).closest<HTMLElement>("[data-magnetic]");
      if (current && current !== btn) magnetFor(current).to(0, 0);
      current = btn;
      if (btn && !btn.hasAttribute("disabled")) {
        const b = btn.getBoundingClientRect();
        magnetFor(btn).to((e.clientX - b.left - b.width / 2) * 0.12, (e.clientY - b.top - b.height / 2) * 0.3);
      }
    };
    const onCardLeave = () => { if (current) magnetFor(current).to(0, 0); current = null; };

    shell.addEventListener("pointermove", onShellMove);
    shell.addEventListener("pointerleave", onShellLeave);
    card.addEventListener("pointermove", onCardMove);
    card.addEventListener("pointerleave", onCardLeave);
    return () => {
      shell.removeEventListener("pointermove", onShellMove);
      shell.removeEventListener("pointerleave", onShellLeave);
      card.removeEventListener("pointermove", onCardMove);
      card.removeEventListener("pointerleave", onCardLeave);
      springs.forEach((sp) => sp.stop());
    };
  }, [shellRef, cardRef]);
}

export function AuthScreen({ mode, query = "" }: AuthScreenProps) {
  const [screen, setScreen] = useState<ViewMode>(mode);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({ name: "", email: "", phone: "", document: "", password: "", confirmPassword: "" });
  const [recovery, setRecovery] = useState({ email: "", code: "", password: "", confirmPassword: "" });
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1);
  const [confirmResult, setConfirmResult] = useState<"success" | "invalid" | "expired" | "error" | null>(null);

  const shellRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  useAuthMotion(shellRef, cardRef);

  useEffect(() => setScreen(mode), [mode]);

  const token = useMemo(() => {
    const params = new URLSearchParams((query || "").startsWith("?") ? query.slice(1) : query);
    return params.get("token") ?? "";
  }, [query]);

  useEffect(() => {
    if (screen !== "confirm-email") return;

    let active = true;
    confirmEmailToken(token).then((result) => {
      if (active) setConfirmResult(result);
    });
    return () => {
      active = false;
    };
  }, [screen, token]);

  const strength = passwordStrength(registerForm.password);
  const strengthIndex = strength === 0 ? 0 : strength === 1 ? 1 : strength === 2 ? 2 : strength === 3 ? 3 : 4;
  const strengthLabel = ["", "fraca", "média", "boa", "forte"][strengthIndex] || "";

  function goToHash(next: ViewMode) {
    const hash = next === "login" ? "#login" : next === "register" ? "#register" : next === "recover" ? "#recover" : "#confirm-email";
    location.hash = hash;
    setScreen(next);
  }

  function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    if (!loginForm.email.trim() || !loginForm.password.trim()) {
      setStatus({ kind: "error", text: "Informe o e-mail e a senha para continuar." });
      return;
    }

    setLoading(true);
    loginUser(loginForm.email, loginForm.password)
      .then((user) => {
        setAuthUser(user);
        location.hash = "#inicio";
      })
      .catch((error: Error) => {
        setStatus({ kind: "error", text: error.message || "Credenciais inválidas." });
      })
      .finally(() => setLoading(false));
  }

  function handleRegisterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    if (!registerForm.name.trim() || !registerForm.email.trim() || !registerForm.phone.trim() || !registerForm.document.trim() || !registerForm.password || !registerForm.confirmPassword) {
      setStatus({ kind: "error", text: "Preencha todos os campos para concluir o cadastro." });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
      setStatus({ kind: "error", text: "Informe um e-mail válido." });
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      setStatus({ kind: "error", text: "A confirmação de senha não confere." });
      return;
    }

    if (registerForm.password.length < 8) {
      setStatus({ kind: "error", text: "A senha deve conter pelo menos 8 caracteres." });
      return;
    }

    const payload: RegisterDTO = {
      name: registerForm.name,
      email: registerForm.email,
      phone: registerForm.phone,
      document: registerForm.document,
      password: registerForm.password,
    };

    setLoading(true);
    registerUser(payload)
      .then(() => {
        setStatus({ kind: "success", text: "Cadastro realizado com sucesso. Verifique o e-mail para confirmar sua conta." });
        setRegisterForm({ name: "", email: "", phone: "", document: "", password: "", confirmPassword: "" });
        window.setTimeout(() => goToHash("login"), 1300);
      })
      .catch((error: Error) => {
        setStatus({ kind: "error", text: error.message || "Não foi possível concluir o cadastro." });
      })
      .finally(() => setLoading(false));
  }

  function handleRequestRecovery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    if (!recovery.email.trim()) {
      setStatus({ kind: "error", text: "Informe o e-mail da sua conta." });
      return;
    }

    setLoading(true);
    requestPasswordRecovery(recovery.email)
      .then(() => {
        setRecoveryStep(2);
        setStatus({ kind: "success", text: "Se a conta estiver cadastrada, você receberá as instruções de recuperação por e-mail." });
      })
      .catch((error: Error) => {
        setStatus({ kind: "error", text: error.message || "Não foi possível enviar o código." });
      })
      .finally(() => setLoading(false));
  }

  function handleRecoveryCodeSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    if (!recovery.code.trim()) {
      setStatus({ kind: "error", text: "Informe o código recebido por e-mail." });
      return;
    }

    setLoading(true);
    confirmRecoveryCode(recovery.code)
      .then((isValid) => {
        if (!isValid) {
          setStatus({ kind: "error", text: "Código inválido ou expirado. Solicite um novo envio." });
          setLoading(false);
          return;
        }
        setRecoveryStep(3);
        setStatus({ kind: "success", text: "Código confirmado. Defina a nova senha." });
      })
      .catch(() => {
        setStatus({ kind: "error", text: "Não foi possível validar o código." });
      })
      .finally(() => setLoading(false));
  }

  function handleChangePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    if (!recovery.password || !recovery.confirmPassword) {
      setStatus({ kind: "error", text: "Defina a nova senha e confirme a mesma." });
      return;
    }

    if (recovery.password !== recovery.confirmPassword) {
      setStatus({ kind: "error", text: "As senhas devem coincidir." });
      return;
    }

    if (recovery.password.length < 8) {
      setStatus({ kind: "error", text: "A nova senha deve ter pelo menos 8 caracteres." });
      return;
    }

    const payload: ChangePasswordDTO = {
      code: recovery.code,
      email: recovery.email,
      password: recovery.password,
    };

    setLoading(true);
    changePassword(payload)
      .then(() => {
        setStatus({ kind: "success", text: "Senha alterada com sucesso. Você já pode entrar novamente." });
        setRecovery({ email: "", code: "", password: "", confirmPassword: "" });
        setRecoveryStep(1);
        window.setTimeout(() => goToHash("login"), 1500);
      })
      .catch((error: Error) => {
        setStatus({ kind: "error", text: error.message || "Não foi possível redefinir a senha." });
      })
      .finally(() => setLoading(false));
  }

  const userName = getAuthUser()?.name;
  const confirmMessage = confirmResult === "success"
    ? "E-mail confirmado com sucesso. Agora você pode acessar sua conta."
    : confirmResult === "invalid"
      ? "O token de confirmação é inválido. Solicite uma nova validação."
      : confirmResult === "expired"
        ? "O token de confirmação expirou. Solicite uma nova confirmação de e-mail."
        : confirmResult === "error"
          ? "Não foi possível confirmar o e-mail. Tente novamente mais tarde."
          : "Validando seu token de confirmação...";

  function renderLogin() {
    return (
      <form className="auth-form" onSubmit={handleLoginSubmit}>
        <div className="auth-form__field">
          <label htmlFor="login-email">E-mail</label>
          <input id="login-email" type="email" value={loginForm.email} onChange={(event) => setLoginForm({ ...loginForm, email: event.target.value })} placeholder="nome@cieq.com.br" autoComplete="email" />
        </div>
        <div className="auth-form__field">
          <label htmlFor="login-password">Senha</label>
          <div className="auth-form__password">
            <input id="login-password" type={showPassword ? "text" : "password"} value={loginForm.password} onChange={(event) => setLoginForm({ ...loginForm, password: event.target.value })} placeholder="Sua senha" autoComplete="current-password" />
            <button type="button" className="auth-form__toggle" onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>
        <div className="auth-actions auth-actions--stack">
          <button type="submit" className="btn btn--primary btn--lg" disabled={loading} aria-busy={loading} data-magnetic>
              <BtnLabel loading={loading} busy="Entrando..." idle="Entrar" />
            </button>
        </div>
        <div className="auth-links">
          <button type="button" className="text-button" onClick={() => goToHash("recover")}>Esqueceu sua senha?</button>
          <button type="button" className="text-button" onClick={() => goToHash("register")}>Criar conta</button>
        </div>
      </form>
    );
  }

  function renderRegister() {
    return (
      <form className="auth-form" onSubmit={handleRegisterSubmit}>
        <div className="auth-form__field">
          <label htmlFor="register-name">Nome completo</label>
          <input id="register-name" type="text" value={registerForm.name} onChange={(event) => setRegisterForm({ ...registerForm, name: event.target.value })} placeholder="Seu nome completo" autoComplete="name" />
        </div>
        <div className="auth-form__grid">
          <div className="auth-form__field">
            <label htmlFor="register-email">E-mail</label>
            <input id="register-email" type="email" value={registerForm.email} onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value })} placeholder="nome@cieq.com.br" autoComplete="email" />
          </div>
          <div className="auth-form__field">
            <label htmlFor="register-phone">Telefone</label>
            <input id="register-phone" type="tel" value={registerForm.phone} onChange={(event) => setRegisterForm({ ...registerForm, phone: formatPhone(event.target.value) })} placeholder="(11) 99999-9999" autoComplete="tel" />
          </div>
        </div>
        <div className="auth-form__field">
          <label htmlFor="register-document">CPF</label>
          <input id="register-document" type="text" value={registerForm.document} onChange={(event) => setRegisterForm({ ...registerForm, document: formatDocument(event.target.value) })} placeholder="000.000.000-00" autoComplete="off" />
        </div>
        <div className="auth-form__field">
          <label htmlFor="register-password">Senha</label>
          <div className="auth-form__password">
            <input id="register-password" type={showPassword ? "text" : "password"} value={registerForm.password} onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })} placeholder="Crie sua senha" autoComplete="new-password" />
            <button type="button" className="auth-form__toggle" onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>
        <div className="auth-form__field">
          <label htmlFor="register-confirm-password">Confirmar senha</label>
          <div className="auth-form__password">
            <input id="register-confirm-password" type={showConfirmPassword ? "text" : "password"} value={registerForm.confirmPassword} onChange={(event) => setRegisterForm({ ...registerForm, confirmPassword: event.target.value })} placeholder="Repita sua senha" autoComplete="new-password" />
            <button type="button" className="auth-form__toggle" onClick={() => setShowConfirmPassword((value) => !value)}>
              {showConfirmPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>

        {registerForm.password ? (
          <div className="auth-strength" aria-live="polite">
            <div className="auth-strength__bar">
              {Array.from({ length: 4 }).map((_, idx) => (
                <span key={idx} className={idx < strength ? "is-on" : ""}></span>
              ))}
            </div>
            <small>{strengthLabel ? `Força da senha: ${strengthLabel}` : "Força da senha: indefinida"}</small>
          </div>
        ) : null}

        <div className="auth-actions auth-actions--stack">
          <button type="submit" className="btn btn--primary btn--lg" disabled={loading} aria-busy={loading} data-magnetic>
              <BtnLabel loading={loading} busy="Cadastrando..." idle="Criar conta" />
            </button>
        </div>
        <div className="auth-links auth-links--center">
          <button type="button" className="text-button" onClick={() => goToHash("login")}>Já tenho conta</button>
        </div>
      </form>
    );
  }

  function renderRecover() {
    if (recoveryStep === 1) {
      return (
        <form className="auth-form" onSubmit={handleRequestRecovery}>
          <div className="auth-form__field">
            <label htmlFor="recover-email">E-mail</label>
            <input id="recover-email" type="email" value={recovery.email} onChange={(event) => setRecovery({ ...recovery, email: event.target.value })} placeholder="nome@cieq.com.br" autoComplete="email" />
          </div>
          <div className="auth-actions auth-actions--stack">
            <button type="submit" className="btn btn--primary btn--lg" disabled={loading} aria-busy={loading} data-magnetic>
              <BtnLabel loading={loading} busy="Enviando..." idle="Enviar código" />
            </button>
          </div>
          <div className="auth-links auth-links--center">
            <button type="button" className="text-button" onClick={() => goToHash("login")}>Voltar ao login</button>
          </div>
        </form>
      );
    }

    if (recoveryStep === 2) {
      return (
        <form className="auth-form" onSubmit={handleRecoveryCodeSubmit}>
          <div className="auth-form__field">
            <label htmlFor="recover-code">Código de confirmação</label>
            <input id="recover-code" type="text" value={recovery.code} onChange={(event) => setRecovery({ ...recovery, code: event.target.value })} placeholder="Código recebido por e-mail" autoComplete="one-time-code" inputMode="numeric" />
          </div>
          <div className="auth-actions auth-actions--stack">
            <button type="submit" className="btn btn--primary btn--lg" disabled={loading} aria-busy={loading} data-magnetic>
              <BtnLabel loading={loading} busy="Validando..." idle="Continuar" />
            </button>
          </div>
        </form>
      );
    }

    return (
      <form className="auth-form" onSubmit={handleChangePasswordSubmit}>
        <div className="auth-form__field">
          <label htmlFor="new-password">Nova senha</label>
          <div className="auth-form__password">
            <input id="new-password" type={showPassword ? "text" : "password"} value={recovery.password} onChange={(event) => setRecovery({ ...recovery, password: event.target.value })} placeholder="Digite sua nova senha" autoComplete="new-password" />
            <button type="button" className="auth-form__toggle" onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>
        <div className="auth-form__field">
          <label htmlFor="new-password-confirm">Confirmar nova senha</label>
          <div className="auth-form__password">
            <input id="new-password-confirm" type={showConfirmPassword ? "text" : "password"} value={recovery.confirmPassword} onChange={(event) => setRecovery({ ...recovery, confirmPassword: event.target.value })} placeholder="Repita sua nova senha" autoComplete="new-password" />
            <button type="button" className="auth-form__toggle" onClick={() => setShowConfirmPassword((value) => !value)}>
              {showConfirmPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>
        <div className="auth-actions auth-actions--stack">
          <button type="submit" className="btn btn--primary btn--lg" disabled={loading} aria-busy={loading} data-magnetic>
              <BtnLabel loading={loading} busy="Salvando..." idle="Salvar senha" />
            </button>
        </div>
      </form>
    );
  }

  const isTabbed = screen === "login" || screen === "register";

  return (
    <div className="lx" ref={shellRef}>
      <AuthCarousel>
        <BrandSignature tone="dark" />
        <div className="lx__copy">
          <p className="lx__kicker"><span aria-hidden="true"></span>Plataforma de inteligência equina</p>
          <h1>Metodologia validada com <em>inteligência aplicada.</em></h1>
          <p className="lx__sub">Uma nova forma de enxergar os dados do mercado equestre.</p>
        </div>
      </AuthCarousel>

      <aside className="lx-card" ref={cardRef} aria-label="Tela de autenticação CIEQ">
        <div className="lx-card__body">
          <span className="lx-card__shine" aria-hidden="true"></span>
          <div className="lx-card__brand">
            <img src="/assets/img/logos/cieq-brasil.png" alt="CIEQ Brasil" width={538} height={272} />
            <span>Acesso à plataforma</span>
          </div>

          {isTabbed ? (
            <div className={`lx-tabs${screen === "register" ? " is-register" : ""}`} role="group" aria-label="Escolher acesso">
              <span className="lx-tabs__pill" aria-hidden="true"></span>
              <button type="button" aria-pressed={screen === "login"} onClick={() => goToHash("login")}>Entrar</button>
              <button type="button" aria-pressed={screen === "register"} onClick={() => goToHash("register")}>Criar conta</button>
            </div>
          ) : screen === "recover" ? (
            <div className="lx-steps" aria-label={`Etapa ${recoveryStep} de 3`}>
              {[1, 2, 3].map((n) => (
                <span key={n} className={n <= recoveryStep ? "is-on" : ""}></span>
              ))}
              <small>Etapa {recoveryStep} de 3</small>
            </div>
          ) : null}

        <div className="auth-card__content" key={screen}>
          {screen === "login" ? (
            <>
              <div className="auth-card__head">
                <h2>Entrar na plataforma</h2>
                <p>Acesse seus dados, indicadores e relatórios do setor.</p>
              </div>
              {renderLogin()}
            </>
          ) : null}

          {screen === "register" ? (
            <>
              <div className="auth-card__head">
                <h2>Crie sua conta</h2>
                <p>Cadastre-se e acompanhe as tendências do mercado equino.</p>
              </div>
              {renderRegister()}
            </>
          ) : null}

          {screen === "recover" ? (
            <>
              <div className="auth-card__head">
                <h2>Recuperar senha</h2>
                <p>Defina uma nova senha em poucos passos.</p>
              </div>
              {renderRecover()}
            </>
          ) : null}

          {screen === "confirm-email" ? (
            <div className="auth-card__success">
              <h2>Confirmação de e-mail</h2>
              <p>{confirmMessage}</p>
              {confirmResult === "success" ? (
                <button type="button" className="btn btn--primary btn--lg" onClick={() => goToHash("login")} data-magnetic>
                  <BtnLabel loading={false} busy="" idle="Ir para o login" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {status ? <div className={`auth-status auth-status--${status.kind}`} role="alert">{status.text}</div> : null}

        {userName ? <div className="auth-welcome">Olá, {userName}</div> : null}
          <p className="lx-card__foot">Dados, indicadores e análises estratégicas do setor equino.</p>
        </div>
      </aside>
    </div>
  );
}
