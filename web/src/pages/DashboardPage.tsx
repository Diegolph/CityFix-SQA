import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { REPORT_STATUSES, type ReportDto } from '@cityfix/shared';
import { ReportsMap } from '../components/map/ReportsMap';
import { Empty, Loading } from '../components/States';
import { StatusBadge } from '../components/StatusBadge';
import { useCategoryStats, useMapReports, useReports, useStatusStats } from '../hooks/queries';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { STATUS_LABEL, formatDate } from '../lib/format';
import { isOpen } from '../lib/mapData';
import { useCurrentUser } from '../lib/permissions';

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const user = useCurrentUser();
  const status = useStatusStats();
  const categories = useCategoryStats();
  const recent = useReports({ limit: 5, sortBy: 'createdAt', order: 'desc' });
  const mine = useReports({ limit: 5, assigneeId: user?.id, sortBy: 'updatedAt', order: 'desc' });
  const navigate = useNavigate();
  const mapData = useMapReports({});
  const openReports = useMemo(() => (mapData.data ?? []).filter(isOpen), [mapData.data]);
  const maxCat = Math.max(1, ...(categories.data ?? []).map((c) => c.count));
  const s = status.data;

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Resumen de las incidencias reportadas en la zona metropolitana.</p>
        </div>
        <Link className="btn btn-primary" to="/mapa">Abrir mapa operativo</Link>
      </header>
      {(status.isError || categories.isError) && <p className="error">No se pudieron cargar las estadísticas.</p>}
      {mapData.isError && <p className="error">No se pudieron cargar los reportes del mapa.</p>}

      <section className="stat-grid" aria-busy={status.isLoading}>
        <div className="card stat"><span className="stat-label">Total</span><span className="stat-value">{s?.total ?? '–'}</span></div>
        {REPORT_STATUSES.map((st) => (
          <Link key={st} to={`/reports?status=${st}`} className={`card stat stat-${st.toLowerCase()}`}>
            <span className="stat-label">{STATUS_LABEL[st]}</span>
            <span className="stat-value">{s?.byStatus[st] ?? '–'}</span>
          </Link>
        ))}
        <Link to="/reports?assigneeId=none" className="card stat stat-unassigned">
          <span className="stat-label">Sin asignar</span>
          <span className="stat-value">{s?.unassigned ?? '–'}</span>
        </Link>
      </section>

      <section className="card">
        <h2><Link to="/mapa">Sin resolver en el mapa</Link></h2>
        <ReportsMap reports={openReports} onOpen={(id) => navigate(`/reports/${id}`)} staff className="map-medium" label="Reportes sin resolver" />
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Por categoría</h2>
          {categories.isLoading && <Loading />}
          <ul className="bars">
            {categories.data?.map((c) => (
              <li key={c.id}>
                <Link to={`/reports?categoryId=${c.id}`}>{c.name}</Link>
                <div className="bar"><div style={{ width: `${(c.count / maxCat) * 100}%` }} /></div>
                <span className="bar-num">{c.count}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="stack">
          <ReportList title="Asignados a mí" link={`/reports?assigneeId=${user?.id ?? ''}`} empty="No tienes reportes asignados." data={mine.data?.data} />
          <ReportList title="Reportes recientes" link="/reports" empty="Todavía no hay reportes." data={recent.data?.data} />
        </div>
      </div>
    </>
  );
}

function ReportList({ title, link, empty, data }: {
  title: string; link: string; empty: string; data?: ReportDto[];
}) {
  return (
    <section className="card">
      <h2><Link to={link}>{title}</Link></h2>
      {!data && <Loading />}
      {data?.length === 0 && <Empty><p className="muted">{empty}</p></Empty>}
      <ul className="recent">
        {data?.map((r) => (
          <li key={r.id}>
            <Link to={`/reports/${r.id}`}>{r.title}</Link>
            <StatusBadge status={r.status} />
            <span className="muted small">{r.category.name} · {formatDate(r.createdAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
