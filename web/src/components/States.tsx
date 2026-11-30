import type { ReactNode } from 'react';
import { Icon } from './Icon';

export const Loading = ({ text = 'Cargando…' }: { text?: string }) => (
  <p className="loading muted"><span className="spinner" aria-hidden="true" />{text}</p>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="empty-state">
    <Icon name="inbox" />
    {children}
  </div>
);
