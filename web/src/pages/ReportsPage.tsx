import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { REPORT_STATUSES, type ReportStatus } from '@cityfix/shared';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { useCategories, useReports, useStaff } from '../hooks/queries';
import { useDebounced } from '../hooks/useDebounced';
import { can, useCurrentUser } from '../lib/permissions';
import type { ReportFilters } from '../api/endpoints';
import { STATUS_LABEL, formatDate } from '../lib/format';

function applyPatch(prev: URLSearchParams, patch: Record<string, string | undefined>) {
  const next = new URLSearchParams(prev);
  for (const [k, v] of Object.entries(patch)) {
    if (v) next.set(k, v);
    else next.delete(k);
  }
  if (!('page' in patch)) next.delete('page'); // cualquier filtro nuevo vuelve a la página 1
  return next;
}

const SORTS = { createdAt: 'Fecha de creación', updatedAt: 'Última actualización', status: 'Estado' } as const;

export function ReportsPage() {
  // Los filtros viven en la URL: se pueden compartir y sobreviven al botón "atrás".
  const [params, setParams] = useSearchParams();
  const filters: ReportFilters = {
    status: (params.get('status') as ReportStatus | null) ?? undefined,
    categoryId: params.get('categoryId') ?? undefined,
    assigneeId: params.get('assigneeId') ?? undefined,
    q: params.get('q') ?? undefined,
    sortBy: (params.get('sortBy') as ReportFilters['sortBy']) ?? 'createdAt',
    order: (params.get('order') as ReportFilters['order']) ?? 'desc',
    page: Number(params.get('page') ?? 1),
    limit: 20,
  };
  const reports = useReports(filters);
  const categories = useCategories();
  const user = useCurrentUser();
  const staff = useStaff(can.manageCatalog(user));
  const [search, setSearch] = useState(filters.q ?? '');

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => applyPatch(prev, patch));

  // Búsqueda con debounce: la URL (y la petición) cambia 300 ms después de dejar de escribir.
  const debouncedSearch = useDebounced(search.trim());
  useEffect(() => {
    setParams((prev) =>
      (prev.get('q') ?? '') === debouncedSearch ? prev : applyPatch(prev, { q: debouncedSearch || undefined }),
    );
  }, [debouncedSearch, setParams]);

  return (
    <>
      <header className="page-header">
        <h1>Reportes</h1>
        {reports.data && <span className="muted">{reports.data.meta.total} resultados</span>}
      </header>

      <div className="filters card">
        <input type="search" placeholder="Buscar por título o descripción" aria-label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Estado" value={filters.status ?? ''} onChange={(e) => update({ status: e.target.value || undefined })}>
          <option value="">Todos los estados</option>
          {REPORT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select aria-label="Categoría" value={filters.categoryId ?? ''} onChange={(e) => update({ categoryId: e.target.value || undefined })}>
          <option value="">Todas las categorías</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Responsable" value={filters.assigneeId ?? ''} onChange={(e) => update({ assigneeId: e.target.value || undefined })}>
          <option value="">Cualquier responsable</option>
          <option value="none">Sin asignar</option>
          {user && <option value={user.id}>Asignados a mí</option>}
          {staff.data?.filter((u) => u.id !== user?.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select aria-label="Ordenar por" value={filters.sortBy} onChange={(e) => update({ sortBy: e.target.value })}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn" onClick={() => update({ order: filters.order === 'desc' ? 'asc' : 'desc' })} aria-label="Cambiar orden">
          {filters.order === 'desc' ? '↓ Desc' : '↑ Asc'}
        </button>
      </div>

      {reports.isError && <p className="error">No se pudieron cargar los reportes.</p>}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Título</th><th>Categoría</th><th>Estado</th><th>Responsable</th><th>Autor</th><th>Comentarios</th><th>Creado</th></tr>
          </thead>
          <tbody>
            {reports.isLoading && <tr><td colSpan={7} className="muted">Cargando…</td></tr>}
            {reports.data?.data.length === 0 && <tr><td colSpan={7} className="muted">Sin resultados con estos filtros.</td></tr>}
            {reports.data?.data.map((r) => (
              <tr key={r.id}>
                <td><Link to={`/reports/${r.id}`}>{r.title}</Link></td>
                <td>{r.category.name}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>{r.assignee?.name ?? <span className="muted">Sin asignar</span>}</td>
                <td>{r.author.name}</td>
                <td>{r.commentsCount}</td>
                <td className="nowrap">{formatDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reports.data && <Pagination meta={reports.data.meta} onChange={(p) => update({ page: String(p) })} />}
    </>
  );
}
