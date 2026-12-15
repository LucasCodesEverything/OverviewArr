export class HttpError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

export function joinUrl(base: string, path: string): string {
  return base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
}

export async function request<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 10000, ...rest } = init;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, { ...rest, signal: ctrl.signal });
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new HttpError('Timed out reaching the server');
    throw new HttpError(`Could not reach the server (${e?.message ?? 'network error'})`);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 || res.status === 403) throw new HttpError('Wrong API key or login', res.status);
  if (!res.ok) throw new HttpError(`Server answered ${res.status}`, res.status);
  const text = await res.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export function basicAuth(user = '', pass = ''): string {
  const raw = `${user}:${pass}`;
  // btoa is available in Hermes and browsers.
  return 'Basic ' + globalThis.btoa(unescape(encodeURIComponent(raw)));
}
