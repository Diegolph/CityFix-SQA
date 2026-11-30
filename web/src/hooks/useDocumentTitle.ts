import { useEffect } from 'react';

/** Actualiza el título de la pestaña con el formato estándar de la app. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · CityFix` : 'CityFix';
  }, [title]);
}
