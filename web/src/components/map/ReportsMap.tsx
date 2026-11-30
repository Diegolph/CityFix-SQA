import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import type { ReportDto } from '@cityfix/shared';
import { OAXACA, STATUS_COLOR, hasPoint, heatPoints, type MappedReport } from '../../lib/mapData';
import { buildPopup } from './popup';
import { addBaseLayers, addControls, keepSized, pinIcon } from './leafletSetup';

export interface ReportsMapProps {
  reports: ReportDto[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onOpen: (id: string) => void;
  /** Muestra responsable, autor y antigüedad en el globo. */
  staff?: boolean;
  heat?: boolean;
  className?: string;
  label?: string;
}

export function ReportsMap(props: ReportsMapProps) {
  const { reports, selectedId, staff = false, heat = false, className = '', label = 'Mapa de reportes' } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const cluster = useRef<L.MarkerClusterGroup | null>(null);
  const heatLayer = useRef<L.Layer | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const fitted = useRef('');
  // los manejadores de Leaflet viven fuera de React: se leen siempre los más recientes
  const handlers = useRef(props);
  handlers.current = props;

  useEffect(() => {
    const m = L.map(el.current!, { center: OAXACA, zoom: 13, zoomControl: false });
    addBaseLayers(m);
    addControls(m, el.current!);
    cluster.current = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 45,
      iconCreateFunction: (c) =>
        L.divIcon({ html: `<span>${c.getChildCount()}</span>`, className: 'map-cluster', iconSize: [40, 40] }),
    });
    m.addLayer(cluster.current);
    map.current = m;
    const stop = keepSized(m, el.current!);
    return () => {
      stop();
      m.remove();
      map.current = null;
      fitted.current = '';
    };
  }, []);

  useEffect(() => {
    const m = map.current!;
    const group = cluster.current!;
    const points = reports.filter(hasPoint) as MappedReport[];
    group.clearLayers();
    markers.current.clear();
    for (const r of points) {
      const marker = L.marker([r.latitude, r.longitude], {
        icon: pinIcon(STATUS_COLOR[r.status], r.category.name.charAt(0)),
        title: r.title,
        alt: r.title,
      });
      marker.bindPopup(() => buildPopup(r, { staff, onOpen: () => handlers.current.onOpen(r.id) }), { minWidth: 230 });
      marker.on('click', () => handlers.current.onSelect?.(r.id));
      markers.current.set(r.id, marker);
      group.addLayer(marker);
    }
    // solo reencuadrar cuando cambia qué reportes se ven, no al actualizar sus datos
    const key = points.map((r) => r.id).sort().join();
    if (key !== fitted.current && points.length) {
      m.fitBounds(L.latLngBounds(points.map((r) => [r.latitude, r.longitude])), { padding: [40, 40], maxZoom: 16, animate: false });
      fitted.current = key;
    }
  }, [reports, staff]);

  useEffect(() => {
    const m = map.current!;
    const group = cluster.current!;
    heatLayer.current?.remove();
    heatLayer.current = null;
    if (heat) {
      m.removeLayer(group);
      heatLayer.current = L.heatLayer(heatPoints(reports), { radius: 32, blur: 22, maxZoom: 16, minOpacity: 0.35 }).addTo(m);
    } else if (!m.hasLayer(group)) {
      m.addLayer(group);
    }
  }, [heat, reports]);

  useEffect(() => {
    const marker = selectedId ? markers.current.get(selectedId) : undefined;
    if (marker && !heat) cluster.current!.zoomToShowLayer(marker, () => marker.openPopup());
  }, [selectedId, reports, heat]);

  return <div ref={el} className={`map ${className}`} role="region" aria-label={label} />;
}
