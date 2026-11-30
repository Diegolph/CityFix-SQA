// Cliente HTTP sin dependencias nativas, para poder probarlo en Node.

export class NetworkError extends Error {
  constructor(message = 'Sin conexión con el servidor') { super(message); this.name = 'NetworkError'; }
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); this.name = 'ApiError'; }
}

export interface TokenStore {
  getAccess(): Promise<string | null>;
  getRefresh(): Promise<string | null>;
  save(access: string, refresh: string): Promise<void>;
  clear(): Promise<void>;
}

export interface RequestOptions { method?: string; body?: unknown; auth?: boolean }

interface Deps {
  baseUrl: string;
  tokens: TokenStore;
  fetchFn?: typeof fetch;
  onSessionExpired?: () => void;
  timeoutMs?: number;
}

async function toError(res: Response): Promise<ApiError> {
  const json = await res.json().catch(() => null);
  const details = json?.error?.details as Record<string, string[]> | undefined;
  const first = details ? Object.values(details).flat()[0] : undefined;
  const message = first ?? json?.error?.message ?? `Error ${res.status}`;
  return new ApiError(res.status, json?.error?.code ?? 'ERROR', message);
}

export function createApiClient({ baseUrl, tokens, fetchFn, onSessionExpired, timeoutMs = 20_000 }: Deps) {
  let refreshing: Promise<void> | null = null;

  async function send(path: string, { method = 'GET', body }: RequestOptions, token: string | null) {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const headers: Record<string, string> = {};
    // con FormData el Content-Type (y su boundary) lo pone fetch
    if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    // subir una foto con datos móviles lentos tarda mucho más que una consulta
    const timer = setTimeout(() => controller.abort(), isForm ? timeoutMs * 6 : timeoutMs);
    try {
      return await (fetchFn ?? fetch)(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }
  }

  async function doRefresh() {
    const refreshToken = await tokens.getRefresh();
    if (refreshToken) {
      const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken } }, null);
      if (res.ok) {
        const pair = await res.json();
        await tokens.save(pair.accessToken, pair.refreshToken);
        return;
      }
      // 429 o 5xx no significan que la sesión sea inválida: se conservan los tokens
      if (res.status !== 401 && res.status !== 400) throw await toError(res);
    }
    await tokens.clear();
    onSessionExpired?.();
    throw new ApiError(401, 'UNAUTHORIZED', 'Tu sesión expiró, inicia sesión de nuevo');
  }

  /** Una sola renovación a la vez: el refresh token rota y reusarlo revoca la sesión. */
  function refresh() {
    refreshing ??= doRefresh().finally(() => { refreshing = null; });
    return refreshing;
  }

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const auth = options.auth ?? true;
    const used = auth ? await tokens.getAccess() : null;
    let res = await send(path, options, used);

    if (res.status === 401 && auth) {
      // si otra petición ya renovó mientras esta volaba, solo se reintenta
      if ((await tokens.getAccess()) === used) await refresh();
      res = await send(path, options, await tokens.getAccess());
    }
    if (!res.ok) throw await toError(res);
    if (res.status === 204) return undefined as T;
    try {
      return (await res.json()) as T;
    } catch {
      // cuerpo cortado o portal cautivo: es un problema de red, no un rechazo
      throw new NetworkError();
    }
  }

  return { request };
}
