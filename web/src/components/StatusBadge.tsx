import type { ReportStatus } from '@cityfix/shared';
import { STATUS_LABEL } from '../lib/format';

export const StatusBadge = ({ status }: { status: ReportStatus }) => (
  <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
);
