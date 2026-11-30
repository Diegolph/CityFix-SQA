import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MAP_REPORTS_LIMIT, REPORT_STATUSES, type ReportDto, } from '@cityfix/shared';
import { MapLegend } from '../components/map/MapLegend';
import { ReportsMap } from '../components/map/ReportsMap';
import { StatusBadge } from '../components/StatusBadge';
import { useAssign, useCategories, useChangeStatus, useMapReports, useMunicipalities, useStaff } from '../hooks/queries';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSearchSync } from '../hooks/useSearchSync';
import { STATUS_LABEL, errorMessage } from '../lib/format';
import { OUTSIDE, inMunicipality, openByMunicipality } from '../lib/geo';
import { Empty, Loading } from '../components/States';
import { ageLabel, countByStatus, hasPoint, isOpen, summarize, withinDays } from '../lib/mapData';
import { can, statusBlocked, useCurrentUser } from '../lib/permissions';
import { applyPatch, oneOf } from '../lib/urlParams';

const PERIODS = ['7', '30', '90'] as const;

/** Mapa operativo del municipio: dónde están los problemas, quién los atiende y cuánto llevan abiertos. */
export function MapPage() {
  useDocumentTitle('Mapa');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = oneOf(params.get('status'), REPORT_STATUSES);
  const period = oneOf(params.get('dias'), PERIODS);
  const categoryId = params.get('categoryId') || undefined;
  const assigneeId = params.get('assigneeId') || undefined;
  const q = params.get('q')?.trim() || undefined;
  const municipality = params.get('municipio') || undefined;
  const [search, setSearch] = useSearchSync(q, setParams);
  const [heat, setHeat] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState(0);

  const user = useCurrentUser();
  const isAdmin = can.manageCatalog(user);
  const categories = useCategories();
  const staff = useStaff(isAdmin);
  // el estado se filtra en el cliente para que la leyenda conserve los conteos
  const query = useMapReports({ categoryId, assigneeId, q });

  const geo = useMunicipalities();
  const features = useMemo(() => geo.data?.features ?? [], [geo.data]);
  const periodReports = useMemo(() => withinDays(query.data ?? [], period ? Number(period) : undefined), [query.data, period]);
  const inPeriod = useMemo(() => inMunicipality(periodReports, features, municipality), [periodReports, features, municipality]);
  // el resumen ignora el municipio elegido para poder comparar y cambiar de uno a otro
  const byMunicipality = useMemo(() => (features.length ? openByMunicipality(periodReports, features) : []), [periodReports, features]);
  const visible = useMemo(() => (status ? inPeriod.filter((r) => r.status === status) : inPeriod), [inPeriod, status]);
  const summary = query.data ? summarize(visible) : undefined;
  const truncated = (query.data?.length ?? 0) >= MAP_REPORTS_LIMIT;
  const fitKey = query.isPlaceholderData ? undefined : JSON.stringify([categoryId, assigneeId, q, status, period, municipality]);
  const selected = visible.find((r) => r.id === selectedId);
  // primero lo abierto más antiguo
  const ordered = useMemo(() => {
    // el orden del catálogo de estados ya va de lo menos a lo más avanzado
    const rank = (r: ReportDto) => (isOpen(r) ? REPORT_STATUSES.indexOf(r.status) : REPORT_STATUSES.length);
    return [...visible].sort((a, b) => rank(a) - rank(b) || a.createdAt.localeCompare(b.createdAt));
  }, [visible]);

  const update = (patch: Record<string, string | undefined>) => setParams((prev) => applyPatch(prev, patch));

  return (
    <div className="map-page">
      <header className="page-header">
        <div>
          <h1>Mapa operativo</h1>
          <p className="page-subtitle">Dónde están los problemas, quién los atiende y cuánto llevan abiertos.</p>
        </div>
        <label className="check">
          <input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Mapa de calor
        </label>
      </header>

      <section className="kpis" aria-label="Resumen de lo visible">
        <Kpi label="En el mapa" value={summary?.total} />
        <Kpi label="Sin resolver" value={summary?.open} />
        <Kpi label="Sin resolver y sin asignar" value={summary?.unassigned} alert={Boolean(summary?.unassigned)} />
        <Kpi label="Sin resolver +7 días" value={summary?.stale} alert={Boolean(summary?.stale)} />
        <Kpi label="Antigüedad media (días)" value={summary?.avgOpenDays} />
      </section>

      <div className="filters card map-filters">
        <input type="search" aria-label="Buscar en el mapa" placeholder="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Categoría" value={categoryId ?? ''} onChange={(e) => update({ categoryId: e.target.value || undefined })}>
          <option value="">Todas las categorías</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Responsable" value={assigneeId ?? ''} onChange={(e) => update({ assigneeId: e.target.value || undefined })}>
          <option value="">Cualquier responsable</option>
          <option value="none">Sin asignar</option>
          {user && <option value={user.id}>Asignados a mí</option>}
          {staff.data?.filter((u) => u.id !== user?.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select aria-label="Municipio" value={municipality ?? ''} onChange={(e) => update({ municipio: e.target.value || undefined })}>
          <option value="">Todos los municipios</option>
          {features.map((f) => <option key={f.properties.name} value={f.properties.name}>{f.properties.name}</option>)}
        </select>
        <select aria-label="Periodo" value={period ?? ''} onChange={(e) => update({ dias: e.target.value || undefined })}>
          <option value="">Todo el historial</option>
          {PERIODS.map((d) => <option key={d} value={d}>Últimos {d} días</option>)}
        </select>
      </div>

      <MapLegend counts={countByStatus(inPeriod)} active={status} onToggle={(s) => update({ status: s })} />
      {query.isError && <p className="error">No se pudieron cargar los reportes del mapa.</p>}

      {truncated && <p className="muted small" role="status">Se muestran {MAP_REPORTS_LIMIT} reportes, primero los abiertos. Usa los filtros para ver el resto.</p>}

      <div className="map-layout">
        <ReportsMap
          reports={visible}
          selectedId={selectedId}
          focusKey={focusKey}
          fitKey={fitKey}
          onSelect={setSelectedId}
          onOpen={(id) => navigate(`/reports/${id}`)}
          heat={heat}
          municipality={municipality}
          staff
          className="map-large"
        />
        <aside className="map-side card">
          {selected && <QuickActions key={selected.id} report={selected} />}
          <h2>Reportes ({ordered.length})</h2>
          {query.isLoading && <Loading />}
          {query.data && ordered.length === 0 && <Empty><p>Sin reportes con estos filtros.</p></Empty>}
          <ul className="map-list">
            {ordered.map((r) => (
              <li key={r.id}>
                <button type="button" aria-current={r.id === selectedId} onClick={() => { setHeat(false); setSelectedId(r.id); setFocusKey((n) => n + 1); }} disabled={!hasPoint(r)}>
                  <strong>{r.title}</strong>
                  <StatusBadge status={r.status} />
                  <span className="muted small">
                    {r.category.name} · {r.assignee?.name ?? 'Sin asignar'} · {ageLabel(r.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {geo.isError && <p className="error">No se pudieron cargar los límites municipales.</p>}
      {byMunicipality.length > 0 && (
        <section className="card" aria-label="Sin resolver por municipio">
          <h2>Sin resolver por municipio</h2>
          <div className="muni-grid">
            {byMunicipality.map(({ name, count }) => (
              <button
                key={name}
                type="button"
                className="muni"
                disabled={name === OUTSIDE}
                aria-pressed={municipality === name}
                onClick={() => update({ municipio: municipality === name ? undefined : name })}
              >
                <span className="muni-name">{name}</span>
                <b>{count}</b>
                <span className="muni-bar" aria-hidden="true"><i style={{ width: `${(count / byMunicipality[0]!.count) * 100}%` }} /></span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Kpi({ label, value, alert }: { label: string; value?: number; alert?: boolean }) {
  return (
    <div className={`card kpi${alert ? ' kpi-alert' : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value ?? '–'}</span>
    </div>
  );
}

/** Atender el reporte sin salir del mapa. */
function QuickActions({ report }: { report: ReportDto }) {
  const user = useCurrentUser();
  const isAdmin = can.manageCatalog(user);
  const staff = useStaff(isAdmin);
  const assign = useAssign(report.id);
  const changeStatus = useChangeStatus(report.id);
  const error = assign.error ?? changeStatus.error;

  return (
    <section className="quick-actions" aria-label="Reporte seleccionado">
      <Link to={`/reports/${report.id}`}><strong>{report.title}</strong></Link>
      <p className="muted small">{report.description}</p>
      <label>
        Estado
        <select value={report.status} disabled={changeStatus.isPending || !can.changeStatus(user, report)} onChange={(e) => { const next = oneOf(e.target.value, REPORT_STATUSES); if (next) changeStatus.mutate(next); }}>
          {REPORT_STATUSES.map((s) => <option key={s} value={s} disabled={statusBlocked(report, s)}>{STATUS_LABEL[s]}</option>)}
        </select>
      </label>
      {isAdmin && (
        <label>
          Asignar a
          <select value={report.assignee?.id ?? ''} disabled={assign.isPending || staff.isLoading} onChange={(e) => assign.mutate(e.target.value || null)}>
            <option value="">Sin asignar</option>
            {report.assignee && !staff.data?.some((u) => u.id === report.assignee!.id) && <option value={report.assignee.id}>{report.assignee.name}</option>}
            {staff.data?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
      )}
      {error && <p className="error small" role="alert">{errorMessage(error)}</p>}
    </section>
  );
}
