export function applyPatch(prev: URLSearchParams, patch: Record<string, string | undefined>) {
  const next = new URLSearchParams(prev);
  for (const [k, v] of Object.entries(patch)) {
    if (v) next.set(k, v);
    else next.delete(k);
  }
  if (!('page' in patch)) next.delete('page'); // cualquier filtro nuevo vuelve a la página 1
  return next;
}

export function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function sanitizePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(1, Math.floor(n || 1)) : 1;
}
