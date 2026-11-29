import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../../components/Pagination';
import { StatusBadge } from '../../components/StatusBadge';
import { useReports } from '../../hooks/queries';
import { formatDate } from '../../lib/format';
import { useCurrentUser } from '../../lib/permissions';

export function MyReportsPage() {
  const user = useCurrentUser();
  const [page, setPage] = useState(1);
  const reports = useReports({ authorId: user?.id, sortBy: 'updatedAt', order: 'desc', page, limit: 10 });

  return (
    <>
      <header className="page-header">
        <h1>Mis reportes</h1>
        <Link className="btn btn-primary" to="/mis-reportes/nuevo">Nuevo reporte</Link>
      </header>
      {reports.isError && <p className="error">No se pudieron cargar tus reportes.</p>}
      {reports.isLoading && <p className="muted">Cargando…</p>}
      {reports.data?.data.length === 0 && (
        <div className="card empty">
          <p>Todavía no has hecho ningún reporte.</p>
          <Link to="/mis-reportes/nuevo">Reporta un problema en tu calle</Link>
        </div>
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
      {reports.data && <Pagination meta={reports.data.meta} onChange={setPage} />}
    </>
  );
}
