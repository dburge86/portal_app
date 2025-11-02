export function truncate(s: string, max = 4000) {
  if (s.length <= max) return s;
  return s.slice(0, max);
}

export async function withRetries<T>(
  fn: () => Promise<T>,
  { retries = 2, baseDelayMs = 400 }: { retries?: number; baseDelayMs?: number } = {}
): Promise<T> {
  let attempt = 0;
  let lastErr: unknown;
  while (attempt <= retries) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === retries) break;
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      attempt++;
    }
  }
  throw lastErr;
}

let circuitOpenUntil = 0;

/** Simple circuit breaker to avoid storming a failing provider */
export function assertCircuitClosed() {
  const now = Date.now();
  if (now < circuitOpenUntil) {
    throw new Error("AI provider temporarily unavailable (circuit open).");
  }
}

export function openCircuit(ms = 15_000) {
  circuitOpenUntil = Date.now() + ms;
}

