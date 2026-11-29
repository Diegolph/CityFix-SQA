import { useEffect, useState } from 'react';

/** Devuelve `value` cuando deja de cambiar durante `delay` ms (búsquedas mientras se escribe). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
