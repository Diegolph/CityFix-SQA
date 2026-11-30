import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import type { ReportDto } from '@cityfix/shared';
import { useBoundaries } from '../../hooks/useBoundaries';
import { useMunicipalities } from '../../hooks/queries';
import { STATUS_LABEL } from '../../lib/format';
import { MapKey } from './MapKey';
import { MapOverlay } from './MapOverlay';
import { OAXACA, STATUS_COLOR, hasPoint, heatPoints } from '../../lib/mapData';
import { buildPopup } from './popup';
import { addBaseLayers, addControls, drawBoundaries, keepSized, pinIcon } from './leafletSetup';

export interface ReportsMapProps {
  reports: ReportDto[];
  selectedId?: string | null;
  /** Cambia en cada clic de la lista, para volver a enfocar el mismo reporte. */
  focusKey?: number;
  /** El mapa se reencuadra solo cuando cambia (p. ej. al filtrar). `undefined` mientras llegan datos nuevos. */
  fitKey?: string;
  onSelect?: (id: string) => void;
  onOpen: (id: string) => void;
  /** Muestra responsable, autor y antigüedad en el globo. */
  staff?: boolean;
  heat?: boolean;
  /** Municipio filtrado: se resalta y se encuadra aunque los límites estén ocultos. */
  municipality?: string;
  className?: string;
  label?: string;
}

export function ReportsMap(props: ReportsMapProps) {
  const { reports, selectedId, focusKey = 0, fitKey = '', staff = false, heat = false, className = '', label = 'Mapa de reportes', municipality } = props;
  const el = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [boundaries, setBoundaries] = useBoundaries();
  const geo = useMunicipalities(boundaries || Boolean(municipality));
  const map = useRef<L.Map | null>(null);
  const cluster = useRef<L.MarkerClusterGroup | null>(null);
  const heatLayer = useRef<L.Layer | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const fitted = useRef<string | null>(null);
  const openId = useRef<string | null>(null);
  // los manejadores de Leaflet viven fuera de React: se leen siempre los más recientes
  const handlers = useRef(props);
  handlers.current = props;

  useEffect(() => {
    const m = L.map(el.current!, { center: OAXACA, zoom: 13, zoomControl: false });
    addBaseLayers(m);
    addControls(m, frame.current!); // pantalla completa con leyenda incluida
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
      // si se sale durante un zoom, el temporizador de Leaflet fallaría sobre un mapa ya destruido
      m.stop();
      Object.assign(m, { _animatingZoom: false });
      m.remove();
      map.current = null;
      fitted.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current!;
    const group = cluster.current!;
    const points = reports.filter(hasPoint);
    const reopen = openId.current; // clearLayers cierra el globo
    group.clearLayers();
    markers.current.clear();
    for (const r of points) {
      const marker = L.marker([r.latitude, r.longitude], {
        icon: pinIcon(STATUS_COLOR[r.status], r.category.name),
        title: r.title,
        alt: r.title,
      });
      marker.bindPopup(() => buildPopup(r, { staff, onOpen: () => handlers.current.onOpen(r.id) }), { minWidth: 230, autoPanPaddingTopLeft: [20, 70] });
      marker.on('click', () => handlers.current.onSelect?.(r.id));
      marker.on('popupopen', () => { openId.current = r.id; });
      marker.on('popupclose', () => { openId.current = null; });
      // la agrupación crea el elemento de nuevo cada vez que lo muestra
      marker.on('add', () => marker.getElement()?.setAttribute('aria-label', `${r.title}, ${STATUS_LABEL[r.status]}`));
      markers.current.set(r.id, marker);
      group.addLayer(marker);
    }
    const again = reopen ? markers.current.get(reopen) : undefined;
    // se reabre sin mover el mapa, y solo si el pin sigue a la vista
    if (again && group.getVisibleParent(again) === again) again.openPopup();
    if (fitKey !== undefined && fitKey !== fitted.current && points.length) {
      m.fitBounds(L.latLngBounds(points.map((r) => [r.latitude, r.longitude])), { padding: [40, 40], maxZoom: 16, animate: false });
      fitted.current = fitKey;
    }
  }, [reports, staff, fitKey]);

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
    if (!marker || heat) return;
    // en pantallas angostas la lista está debajo del mapa
    if (focusKey && window.innerWidth <= 1000) el.current!.scrollIntoView({ block: 'start' });
    cluster.current!.zoomToShowLayer(marker, () => marker.openPopup());
    // sin `reports`: un refetch no debe devolver al usuario al reporte seleccionado
  }, [selectedId, focusKey, heat]);

  // después de encuadrar los reportes, para que el municipio elegido tenga la última palabra
  useEffect(() => {
    if (!geo.data || !(boundaries || municipality)) return;
    const shown = boundaries ? geo.data.features : geo.data.features.filter((f) => f.properties.name === municipality);
    const drawn = drawBoundaries(map.current!, shown, municipality);
    if (drawn.focus) map.current!.fitBounds(drawn.focus, { padding: [20, 20], animate: false });
    return () => drawn.remove();
  }, [geo.data, boundaries, municipality]);

  return (
    <div ref={frame} className={`map-frame ${className}`}>
      <div ref={el} className="map" role="region" aria-label={label} />
      <MapOverlay boundaries={boundaries} onBoundaries={setBoundaries} failed={geo.isError}>
        <MapKey categories={reports.map((r) => r.category.name)} />
      </MapOverlay>
    </div>
  );
}
