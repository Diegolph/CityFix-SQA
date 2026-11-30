import { useEffect, useRef, useState } from 'react';
import type { SetURLSearchParams } from 'react-router-dom';
import { applyPatch } from '../lib/urlParams';

/** Mantiene sincronizado un campo de búsqueda con `?q=` de la URL usando debounce sin pisar cambios externos. */
export function useSearchSync(q: string | undefined, setParams: SetURLSearchParams, delay = 300) {
  const [search, setSearch] = useState(q ?? '');
  const setParamsRef = useRef(setParams);
  setParamsRef.current = setParams;

  useEffect(() => {
    setSearch(q ?? '');
  }, [q]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === (q ?? '')) return;
    const t = setTimeout(() => {
      setParamsRef.current((prev) =>
        (prev.get('q') ?? '').trim() === trimmed ? prev : applyPatch(prev, { q: trimmed || undefined }),
      );
    }, delay);
    return () => clearTimeout(t);
  }, [search, q, delay]);

  return [search, setSearch] as const;
}
