/** Límites municipales (GeoJSON). `center` es [latitud, longitud]; las coordenadas GeoJSON van [lng, lat]. */
export interface MunicipalityFeature {
  type: 'Feature';
  properties: { name: string; osmId: number; center: [number, number] };
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

export interface MunicipalitiesDto {
  type: 'FeatureCollection';
  attribution: string;
  features: MunicipalityFeature[];
}
