import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { OAXACA } from '../../lib/mapData';
import { addBaseLayers, keepSized, pinIcon } from './leafletSetup';

export interface PointMapProps {
  point: [number, number] | null;
  /** Si se pasa, el mapa es para elegir el lugar (clic o arrastrar el pin). */
  onChange?: (lat: number, lng: number) => void;
  color?: string;
  label?: string;
}

export function PointMap({ point, onChange, color = '#1f6feb', label = 'Mapa de ubicación' }: PointMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const m = L.map(el.current!, { center: OAXACA, zoom: 13, scrollWheelZoom: false });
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
      (m as L.Map & { _animatingZoom?: boolean })._animatingZoom = false;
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
    marker.current = L.marker([lat, lng], { icon: pinIcon(color), draggable: Boolean(change.current), alt: 'Ubicación' }).addTo(m);
    marker.current.on('dragend', () => {
      const p = marker.current!.getLatLng().wrap();
      change.current?.(p.lat, p.lng);
    });
    m.setView([lat, lng], Math.max(m.getZoom(), 16), { animate: false });
  }, [lat, lng, color]);

  return <div ref={el} className="map map-small" role="region" aria-label={label} />;
}
