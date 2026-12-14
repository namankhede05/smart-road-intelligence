export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(message: string, status = 0, detail = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail || message;
  }
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function extractErrorDetail(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await response.json()) as { detail?: string; message?: string };
      return payload.detail || payload.message || `Server returned status ${response.status}.`;
    }
    const text = await response.text();
    return text || `Server returned status ${response.status}.`;
  } catch {
    return `Server returned status ${response.status}.`;
  }
}

export async function requestJson<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<{ data: T; latencyMs: number }> {
  const { timeoutMs = 15000, signal, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  const start = performance.now();
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - start);

    if (!response.ok) {
      const detail = await extractErrorDetail(response);
      throw new ApiError(detail, response.status, detail);
    }

    const data = (await response.json()) as T;
    return { data, latencyMs };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (signal?.aborted) {
        throw new ApiError('Request was cancelled.', 0, 'cancelled');
      }
      throw new ApiError('Request timed out while waiting for the server.', 408, 'timeout');
    }
    throw new ApiError(
      'Unable to connect to the server. Confirm the FastAPI service is running and reachable.',
      0,
      err instanceof Error ? err.message : 'Network error'
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function requestBlob(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<{ blob: Blob; latencyMs: number }> {
  const { timeoutMs = 60000, signal, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  const start = performance.now();
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - start);

    if (!response.ok) {
      const detail = await extractErrorDetail(response);
      throw new ApiError(detail, response.status, detail);
    }

    const blob = await response.blob();
    return { blob, latencyMs };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (signal?.aborted) {
        throw new ApiError('Request was cancelled.', 0, 'cancelled');
      }
      throw new ApiError('Image annotation timed out while waiting for the server.', 408, 'timeout');
    }
    throw new ApiError(
      'Unable to connect to the server. Confirm the FastAPI service is running and reachable.',
      0,
      err instanceof Error ? err.message : 'Network error'
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
