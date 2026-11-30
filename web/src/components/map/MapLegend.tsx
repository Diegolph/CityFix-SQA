import { REPORT_STATUSES, type ReportStatus } from '@cityfix/shared';
import { STATUS_LABEL } from '../../lib/format';
import { STATUS_COLOR } from '../../lib/mapData';

/** Leyenda que además filtra: clic en un estado para mostrar solo ese. */
export function MapLegend({ counts, active, onToggle }: {
  counts: Record<ReportStatus, number>;
  active?: ReportStatus;
  onToggle: (s: ReportStatus | undefined) => void;
}) {
  return (
    <div className="map-legend" role="group" aria-label="Filtrar por estado">
      {REPORT_STATUSES.map((s) => (
        <button key={s} type="button" className="chip" aria-pressed={active === s} onClick={() => onToggle(active === s ? undefined : s)}>
          <i style={{ background: STATUS_COLOR[s] }} />
          {STATUS_LABEL[s]} <b>{counts[s]}</b>
        </button>
      ))}
    </div>
  );
}
