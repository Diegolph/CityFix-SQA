import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useBoundaries } from '../../hooks/useBoundaries';
import { useMunicipalities } from '../../hooks/queries';
import { OAXACA } from '../../lib/mapData';
import { MapOverlay } from './MapOverlay';
import { addBaseLayers, drawBoundaries, keepSized, pinIcon } from './leafletSetup';

export interface PointMapProps {
  point: [number, number] | null;
  /** Si se pasa, el mapa es para elegir el lugar (clic o arrastrar el pin). */
  onChange?: (lat: number, lng: number) => void;
  color?: string;
  /** Qué significa el color del pin. */
  legend?: string;
  label?: string;
}

export function PointMap({ point, onChange, color = '#1f6feb', label = 'Mapa de ubicación', legend = 'Lugar del reporte' }: PointMapProps) {
  const [boundaries, setBoundaries] = useBoundaries();
  const geo = useMunicipalities(boundaries);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const m = L.map(el.current!, { center: OAXACA, zoom: 13, scrollWheelZoom: false, zoomControl: false });
    L.control.zoom({ position: 'bottomleft' }).addTo(m);
    addBaseLayers(m);
    // al alejar, un clic en otra copia del mundo daría longitudes fuera de rango: wrap() las normaliza
    m.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng.wrap();
      change.current?.(lat, lng);
    });
    map.current = m;
    const stop = keepSized(m, el.current!);
    return () => {
      stop();
      m.stop();
      Object.assign(m, { _animatingZoom: false });
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  const lat = point?.[0];
  const lng = point?.[1];
  useEffect(() => {
    const m = map.current!;
    marker.current?.remove();
    marker.current = null;
    if (lat === undefined || lng === undefined) return;
    const draggable = Boolean(change.current);
    // un pin fijo no es un control: sin foco ni rol de botón
    marker.current = L.marker([lat, lng], { icon: pinIcon(color), draggable, interactive: draggable, keyboard: draggable }).addTo(m);
    if (draggable) marker.current.getElement()?.setAttribute('aria-label', 'Ubicación elegida: arrástrala para ajustar');
    marker.current.on('dragend', () => {
      const p = marker.current!.getLatLng().wrap();
      change.current?.(p.lat, p.lng);
    });
    m.setView([lat, lng], Math.max(m.getZoom(), 16), { animate: false });
  }, [lat, lng, color]);

  useEffect(() => {
    if (!geo.data || !boundaries) return;
    const drawn = drawBoundaries(map.current!, geo.data.features);
    return () => drawn.remove();
  }, [geo.data, boundaries]);

  return (
    <div className="map-frame map-small">
      <div ref={el} className="map" role="region" aria-label={label} />
      <MapOverlay boundaries={boundaries} onBoundaries={setBoundaries} failed={geo.isError}>
        <p className="map-key map-point-key"><i className="map-key-pin" style={{ background: color }} /> {legend}</p>
      </MapOverlay>
    </div>
  );
}
