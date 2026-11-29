import type { PageMeta } from '@cityfix/shared';

export function Pagination({ meta, onChange }: { meta: PageMeta; onChange: (page: number) => void }) {
  if (meta.totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Paginación">
      <button className="btn" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>Anterior</button>
      <span>Página {meta.page} de {meta.totalPages}</span>
      <button className="btn" disabled={meta.page >= meta.totalPages} onClick={() => onChange(meta.page + 1)}>Siguiente</button>
    </nav>
  );
}
