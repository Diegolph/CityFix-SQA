import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapLegend } from '../../components/map/MapLegend';
import { ReportsMap } from '../../components/map/ReportsMap';
import { StatusBadge } from '../../components/StatusBadge';
import { useCategories, useMapReports, useMunicipalities } from '../../hooks/queries';
import { Empty, Loading } from '../../components/States';
import { inMunicipality } from '../../lib/geo';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { countByStatus, hasPoint, ageLabel } from '../../lib/mapData';
import { can, useCurrentUser } from '../../lib/permissions';
import type { ReportStatus } from '@cityfix/shared';

/** Lo que pasa en la ciudad: sirve para ver si un problema ya fue reportado antes de levantar otro. */
export function CityMapPage() {
  useDocumentTitle('Mapa de la ciudad');
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [categoryId, setCategoryId] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [status, setStatus] = useState<ReportStatus>();
  const [municipality, setMunicipality] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState(0);
  const categories = useCategories();
  const query = useMapReports({ categoryId: categoryId || undefined, authorId: onlyMine ? user?.id : undefined });

  const geo = useMunicipalities();
  const features = useMemo(() => geo.data?.features ?? [], [geo.data]);
  const all = useMemo(() => inMunicipality(query.data ?? [], features, municipality || undefined), [query.data, features, municipality]);
  const visible = useMemo(() => (status ? all.filter((r) => r.status === status) : all), [all, status]);
  const fitKey = query.isPlaceholderData ? undefined : JSON.stringify([categoryId, onlyMine, status, municipality]);
  const open = (id: string) => navigate(`/mis-reportes/${id}`);

  return (
    <div className="map-page">
      <header className="page-header">
        <div>
          <h1>Mapa de la ciudad</h1>
          <p className="muted small">Revisa si el problema ya está reportado y sigue su avance.</p>
        </div>
        {can.createReport(user) && <button type="button" className="btn btn-primary" onClick={() => navigate('/mis-reportes/nuevo')}>Reportar un problema</button>}
      </header>
      <div className="filters filters-citizen card">
        <select aria-label="Categoría" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Municipio" value={municipality} onChange={(e) => setMunicipality(e.target.value)}>
          <option value="">Todos los municipios</option>
          {features.map((f) => <option key={f.properties.name} value={f.properties.name}>{f.properties.name}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Solo mis reportes
        </label>
      </div>
      <MapLegend counts={countByStatus(all)} active={status} onToggle={setStatus} />
      {query.isError && <p className="error">No se pudo cargar el mapa.</p>}
      {geo.isError && <p className="error">No se pudieron cargar los límites municipales.</p>}
      <div className="map-layout">
        <ReportsMap reports={visible} selectedId={selectedId} focusKey={focusKey} fitKey={fitKey} municipality={municipality || undefined} onSelect={setSelectedId} onOpen={open} className="map-large" />
        <aside className="map-side card">
          <h2>Reportes ({visible.length})</h2>
          {query.isLoading && <Loading />}
          {query.data && visible.length === 0 && <Empty><p>No hay reportes con ubicación.</p></Empty>}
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
