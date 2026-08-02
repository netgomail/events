type Bucket = { count: number; resetAt: number };

const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;

/**
 * Счётчик попыток входа в памяти процесса. Приложение разворачивается
 * одним контейнером, поэтому внешнего хранилища не требуется; при переходе
 * на несколько реплик это место нужно будет заменить на Redis.
 */
const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  bucket.count += 1;
  if (bucket.count > MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
