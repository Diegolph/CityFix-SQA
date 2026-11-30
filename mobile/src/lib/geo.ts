// Geometría de los límites municipales. En GeoJSON las coordenadas van [lng, lat].
import type { MunicipalitiesDto, MunicipalityFeature } from '../types';

export interface LatLng { latitude: number; longitude: number }
export interface Area { outer: LatLng[]; holes: LatLng[][] }

const polygons = (f: MunicipalityFeature): number[][][][] =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;

const toLatLng = (ring: number[][]): LatLng[] => ring.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));

/** Polígonos listos para dibujar en react-native-maps. */
export const areas = (f: MunicipalityFeature): Area[] =>
  polygons(f).map(([outer, ...holes]) => ({ outer: toLatLng(outer), holes: holes.map(toLatLng) }));

// lanzamiento de rayo hacia el este
function inRing(lng: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export const contains = (f: MunicipalityFeature, p: LatLng) =>
  polygons(f).some(
    ([outer, ...holes]) =>
      inRing(p.longitude, p.latitude, outer) && !holes.some((h) => inRing(p.longitude, p.latitude, h)),
  );

export const municipalityOf = (geo: MunicipalitiesDto | null | undefined, p: LatLng): string | null =>
  geo?.features.find((f) => contains(f, p))?.properties.name ?? null;

/** Región que encuadra un municipio completo. */
export function regionOf(f: MunicipalityFeature) {
  const points = areas(f).flatMap((a) => a.outer);
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: (maxLat - minLat) * 1.15,
    longitudeDelta: (maxLng - minLng) * 1.15,
  };
}
