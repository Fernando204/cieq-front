export const API_BASE_URL = "http://localhost:8080";

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  document: string;
  phone?: string;
  status: string;
  plan?: string | null;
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

const SESSION_KEY = "cieq.auth.session";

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

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetchApi(path, init);

  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<T>;
}

async function request(path: string, init: RequestInit = {}) {
  const response = await fetchApi(path, init);

  if (!response.ok) throw await responseError(response);
  return response;
}

export function getStoredSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function persistSession(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // The server cookie remains the source of authentication when storage is unavailable.
  }
}

export function clearSession() {
  persistSession(null);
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
