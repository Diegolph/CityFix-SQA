import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapLegend } from '../../components/map/MapLegend';
import { ReportsMap } from '../../components/map/ReportsMap';
import { StatusBadge } from '../../components/StatusBadge';
import { useCategories, useMapReports } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { countByStatus, hasPoint, ageLabel } from '../../lib/mapData';
import { useCurrentUser } from '../../lib/permissions';
import type { ReportStatus } from '@cityfix/shared';

/** Lo que pasa en la ciudad: sirve para ver si un problema ya fue reportado antes de levantar otro. */
export function CityMapPage() {
  useDocumentTitle('Mapa de la ciudad');
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [categoryId, setCategoryId] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [status, setStatus] = useState<ReportStatus>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState(0);
  const categories = useCategories();
  const query = useMapReports({ categoryId: categoryId || undefined, authorId: onlyMine ? user?.id : undefined });

  const all = useMemo(() => query.data ?? [], [query.data]);
  const visible = useMemo(() => (status ? all.filter((r) => r.status === status) : all), [all, status]);
  const fitKey = query.isPlaceholderData ? undefined : JSON.stringify([categoryId, onlyMine, status]);
  const open = (id: string) => navigate(`/mis-reportes/${id}`);

  return (
    <div className="map-page">
      <header className="page-header">
        <div>
          <h1>Mapa de la ciudad</h1>
          <p className="muted small">Revisa si el problema ya está reportado y sigue su avance.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/mis-reportes/nuevo')}>Reportar un problema</button>
      </header>
      <div className="filters filters-citizen card">
        <select aria-label="Categoría" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Solo mis reportes
        </label>
      </div>
      <MapLegend counts={countByStatus(all)} active={status} onToggle={setStatus} />
      {query.isError && <p className="error">No se pudo cargar el mapa.</p>}
      <div className="map-layout">
        <ReportsMap reports={visible} selectedId={selectedId} focusKey={focusKey} fitKey={fitKey} onSelect={setSelectedId} onOpen={open} className="map-large" />
        <aside className="map-side card">
          <h2>Reportes ({visible.length})</h2>
          {query.data && visible.length === 0 && <p className="muted">No hay reportes con ubicación.</p>}
          <ul className="map-list">
            {visible.map((r) => (
              <li key={r.id}>
                <button type="button" aria-current={r.id === selectedId} disabled={!hasPoint(r)} onClick={() => { setSelectedId(r.id); setFocusKey((n) => n + 1); }}>
                  <strong>{r.title}</strong>
                  <StatusBadge status={r.status} />
                  <span className="muted small">
                    {r.category.name} · {ageLabel(r.createdAt)}{r.author.id === user?.id ? ' · tuyo' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
