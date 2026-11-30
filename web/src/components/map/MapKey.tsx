import { useId, useState } from 'react';
import { REPORT_STATUSES } from '@cityfix/shared';
import { STATUS_LABEL } from '../../lib/format';
import { STATUS_COLOR } from '../../lib/mapData';
import { Icon } from '../Icon';
import { categoryPath } from './categoryIcons';

const MEANING = {
  OPEN: 'sin responsable todavía',
  ASSIGNED: 'tiene responsable, aún sin iniciar',
  IN_PROGRESS: 'ya se está trabajando',
  RESOLVED: 'problema solucionado',
  REJECTED: 'no procede',
} as const;

/** Qué significa cada color y símbolo. Va dentro del mapa para que se vea también en pantalla completa. */
export function MapKey({ categories }: { categories: string[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const names = [...new Set(categories)].sort((a, b) => a.localeCompare(b, 'es'));

  return (
    <div className="map-key" role="group" aria-label="Leyenda del mapa">
      {open && (
        <div id={id} className="map-key-body" tabIndex={0} role="region" aria-label="Detalle de la leyenda">
          <p className="map-key-title">Color del pin: estado</p>
          <ul>
            {REPORT_STATUSES.map((s) => (
              <li key={s}><span><b>{STATUS_LABEL[s]}</b>: {MEANING[s]}</span></li>
            ))}
          </ul>
          {names.length > 0 && (
            <>
              <p className="map-key-title">Símbolo del pin: categoría</p>
              <ul className="map-key-categories">
                {names.map((name) => {
                  const path = categoryPath(name);
                  return (
                    <li key={name}>
                      <i className="map-key-glyph">
                        {path ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg> : name.charAt(0)}
                      </i>
                      {name}
                    </li>
                  );
                })}
              </ul>
              <p className="muted">Las categorías sin símbolo propio muestran su inicial.</p>
            </>
          )}
          <p className="map-key-title">Grupos y calor</p>
          <ul>
            <li><i className="map-key-cluster">8</i><span>Círculo con número: reportes cercanos agrupados; acerca el mapa para separarlos.</span></li>
            <li><i className="map-key-heat" /><span>Mapa de calor: de azul (pocos) a rojo (muchos). Pesa más lo que sigue sin resolver y sin responsable.</span></li>
          </ul>
        </div>
      )}
      <div className="map-key-bar">
        <ul aria-label="Colores por estado">
          {REPORT_STATUSES.map((s) => (
            <li key={s}><i className="map-key-pin" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</li>
          ))}
        </ul>
        <button type="button" className="map-key-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <Icon name="info" /> Símbolos
        </button>
      </div>
    </div>
  );
}
