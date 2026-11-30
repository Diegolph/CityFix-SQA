import { Icon } from '../Icon';
import type { ReactNode } from 'react';

/** Controles propios sobre el mapa: interruptor de límites y lo que se le añada (leyenda). */
export function MapOverlay({ boundaries, onBoundaries, failed, children }: {
  boundaries: boolean;
  onBoundaries: (value: boolean) => void;
  failed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="map-overlay">
      <label className="map-switch">
        <input type="checkbox" checked={boundaries} onChange={(e) => onBoundaries(e.target.checked)} />
        <Icon name="city" /> Límites municipales
      </label>
      {boundaries && failed && <p className="map-key-error" role="alert">No se pudieron cargar los límites.</p>}
      {children}
    </div>
  );
}
