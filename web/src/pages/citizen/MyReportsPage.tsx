import { Link, useSearchParams } from 'react-router-dom';
import { REPORT_STATUSES } from '@cityfix/shared';
import { Pagination } from '../../components/Pagination';
import { Loading } from '../../components/States';
import { StatusBadge } from '../../components/StatusBadge';
import { useReports } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useSearchSync } from '../../hooks/useSearchSync';
import { STATUS_LABEL, formatDate } from '../../lib/format';
import { can, useCurrentUser } from '../../lib/permissions';
import { applyPatch, oneOf, sanitizePage } from '../../lib/urlParams';

export function MyReportsPage() {
  useDocumentTitle('Mis reportes');
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const status = oneOf(params.get('status'), REPORT_STATUSES);
  const q = params.get('q')?.trim() || undefined;
  const page = sanitizePage(params.get('page'));
  const [search, setSearch] = useSearchSync(q, setParams);

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => applyPatch(prev, patch));

  const hasFilters = Boolean(status || q);
  const clearFilters = () => {
    setSearch('');
    update({ status: undefined, q: undefined, page: undefined });
  };

  const reports = useReports({ authorId: user?.id, status, q, sortBy: 'updatedAt', order: 'desc', page, limit: 10 });

  return (
    <>
      <header className="page-header">
        <h1>Mis reportes</h1>
        {can.createReport(user) && <Link className="btn btn-primary" to="/mis-reportes/nuevo">Nuevo reporte</Link>}
      </header>

      <div className="filters filters-citizen card">
        <input
          type="search"
          placeholder="Buscar por título o descripción"
          aria-label="Buscar en mis reportes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Estado" value={status ?? ''} onChange={(e) => update({ status: e.target.value || undefined })}>
          <option value="">Todos los estados</option>
          {REPORT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        {hasFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Limpiar filtros
          </button>
        )}
      </div>

      {reports.isError && <p className="error">No se pudieron cargar tus reportes.</p>}
      {reports.isLoading && <Loading />}
      {reports.data?.data.length === 0 && (
        hasFilters ? (
          <div className="card empty">
            <p>Sin resultados con estos filtros.</p>
          </div>
        ) : (
          <div className="card empty">
            <p>Todavía no has hecho ningún reporte.</p>
            {can.createReport(user) && <Link to="/mis-reportes/nuevo">Reporta un problema en tu calle</Link>}
          </div>
        )
      )}
      <ul className="report-cards">
        {reports.data?.data.map((r) => (
          <li key={r.id} className="card">
            <div className="report-card-head">
              <Link to={`/mis-reportes/${r.id}`}><strong>{r.title}</strong></Link>
              <StatusBadge status={r.status} />
            </div>
            <span className="muted small">
              {r.category.name} · actualizado {formatDate(r.updatedAt)} · {r.commentsCount} comentario{r.commentsCount === 1 ? '' : 's'}
            </span>
          </li>
        ))}
      </ul>
      {reports.data && <Pagination meta={reports.data.meta} onChange={(p) => update({ page: String(p) })} />}
    </>
  );
}
