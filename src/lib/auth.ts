/* Endereço do back-end do CIEQ.
 * - VITE_API_URL (arquivo .env ou variável no build) tem prioridade;
 * - no computador (localhost / 127.0.0.1) usa o mesmo nome da página na porta 8083,
 *   para o cookie de login ser do mesmo site;
 * - publicado, usa https://api.cieq.com.br (back-end na VPS). */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
export const API_BASE_URL: string = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "")
  || (LOCAL_HOST ? `${location.protocol}//${location.hostname}:8083` : "https://api.cieq.com.br");

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  document: string;
  phone?: string;
  status: string;
  plan?: string | null;
  role?: string | null;
}

export interface LoginRequestDTO {
  email: string;
  password: string;
}

export interface RegisterDTO {
  name: string;
  email: string;
  phone: string;
  document: string;
  password: string;
}

export interface ChangePasswordDTO {
  code: string;
  email: string;
  password: string;
}

const LEGACY_SESSION_KEY = "cieq.auth.session";

async function fetchApi(path: string, init: RequestInit = {}) {
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...init.headers,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Não foi possível conectar ao servidor CIEQ em ${API_BASE_URL}. Verifique se a API está ativa e se o CORS permite este endereço.`);
    }
    throw error;
  }
}

async function responseError(response: Response) {
  const body = await response.text();
  if (body) {
    try {
      const parsed = JSON.parse(body) as { message?: string; error?: string; detail?: string };
      if (parsed.message || parsed.error || parsed.detail) {
        return new Error(parsed.message || parsed.error || parsed.detail);
      }
    } catch {
      return new Error(body);
    }
  }
  return new Error(`A solicitação falhou (HTTP ${response.status}).`);
}

export async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetchApi(path, init);

  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<T>;
}

export async function request(path: string, init: RequestInit = {}) {
  const response = await fetchApi(path, init);

  if (!response.ok) throw await responseError(response);
  return response;
}

/** A sessão agora vive só no cookie HttpOnly do servidor; remove o resquício antigo do localStorage. */
export function clearLegacySession() {
  try {
    localStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {
    // sem armazenamento: nada a limpar
  }
}

/**
 * Consulta GET /auth/session com o cookie (credentials: "include").
 * Retorna o usuário logado, ou null se não houver sessão válida.
 * Lança erro apenas quando não foi possível saber (rede fora, 5xx).
 */
export async function fetchSession(): Promise<AuthUser | null> {
  const response = await fetchApi("/auth/session", { method: "GET" });
  if (response.status === 401 || response.status === 403 || response.status === 404) return null;
  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<AuthUser>;
}

/** POST /auth/logout: o servidor expira o cookie AUTH_TOKEN. */
export async function logoutRequest(): Promise<void> {
  await request("/auth/logout", { method: "POST" });
}

export function loginUser(email: string, password: string): Promise<AuthUser> {
  return requestJson<AuthUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password } satisfies LoginRequestDTO),
  });
}

export function registerUser(data: RegisterDTO): Promise<AuthUser> {
  return requestJson<AuthUser>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function requestPasswordRecovery(email: string): Promise<void> {
  await request("/auth/recover", {
    method: "POST",
    body: JSON.stringify(email),
  });
}

export async function confirmRecoveryCode(code: string): Promise<boolean> {
  await request("/auth/recover/confirm", {
    method: "POST",
    body: JSON.stringify(code),
  });
  return true;
}

export async function changePassword(data: ChangePasswordDTO): Promise<void> {
  await request("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function confirmEmailToken(token: string): Promise<"success" | "invalid" | "expired" | "error"> {
  try {
    const response = await fetchApi(`/auth/confirm-email?token=${encodeURIComponent(token)}`, {
      method: "GET",
    });
    if (response.ok) return "success";
    if (response.status === 410) return "expired";
    if (response.status === 400 || response.status === 404) return "invalid";
    return "error";
  } catch {
    return "error";
  }
}
