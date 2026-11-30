/** Trazos (viewBox 24x24) para las categorías del catálogo inicial; las demás usan su inicial. */
const PATHS: Record<string, string> = {
  bache: 'M3 17h4l2-3 3 5 3-7 2 5h4M5 9h14',
  alumbrado: 'M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.7.7-1 1.4-1 2.5H9c0-1.1-.3-1.8-1-2.5A6 6 0 0 1 12 3z',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  'agua / drenaje': 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  'señalización': 'M12 3 22 20H2L12 3zM12 10v4M12 17h.01',
  otro: 'M5 12h.01M12 12h.01M19 12h.01',
};

export const categoryPath = (name: string): string | undefined => PATHS[name.trim().toLocaleLowerCase('es')];
