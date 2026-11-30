import type { MunicipalityFeature, ReportDto } from '@cityfix/shared';
import { hasPoint, isOpen } from './mapData';

/** Anillos de cada polígono, en [lng, lat] como vienen en GeoJSON. */
export const polygonsOf = ({ geometry }: MunicipalityFeature): number[][][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

// Trazado de rayo: cuenta cuántas aristas cruza; los huecos salen solos con la regla par-impar.
function inRings(lng: number, lat: number, rings: number[][][]) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i] as [number, number];
      const [xj, yj] = ring[j] as [number, number];
      if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

export const contains = (feature: MunicipalityFeature, lat: number, lng: number) =>
  polygonsOf(feature).some((rings) => inRings(lng, lat, rings));

export const municipalityOf = (r: ReportDto, features: MunicipalityFeature[]) =>
  hasPoint(r) ? features.find((f) => contains(f, r.latitude, r.longitude))?.properties.name : undefined;

export function inMunicipality(reports: ReportDto[], features: MunicipalityFeature[], name: string | undefined) {
  if (!name) return reports;
  const feature = features.find((f) => f.properties.name === name);
  // sin límites cargados (o nombre desconocido) no hay nada que mostrar como "de ese municipio"
  if (!feature) return [];
  return reports.filter((r) => hasPoint(r) && contains(feature, r.latitude, r.longitude));
}

export const OUTSIDE = 'Fuera de estos municipios';

/** Reportes abiertos por municipio, de mayor a menor; solo los que tienen alguno. */
export function openByMunicipality(reports: ReportDto[], features: MunicipalityFeature[]) {
  const counts = new Map<string, number>();
  for (const r of reports) {
    if (!isOpen(r) || !hasPoint(r)) continue;
    const name = municipalityOf(r, features) ?? OUTSIDE;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
