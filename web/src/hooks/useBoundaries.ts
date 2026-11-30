import { useState } from 'react';
import { useCurrentUser } from '../lib/permissions';

/** Preferencia "ver límites municipales", recordada por usuario en este navegador. */
export function useBoundaries() {
  const key = `cityfix.limites.${useCurrentUser()?.id ?? 'anon'}`;
  const [show, setShow] = useState(() => read(key));
  const toggle = (value: boolean) => {
    setShow(value);
    try {
      localStorage.setItem(key, value ? '1' : '0');
    } catch {
      // sin almacenamiento (modo privado): la preferencia dura lo que la vista
    }
  };
  return [show, toggle] as const;
}

function read(key: string) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
