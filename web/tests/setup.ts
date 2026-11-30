import { vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// Leaflet necesita un navegador real (tamaños, canvas): en jsdom se sustituye. Se prueba en e2e.
vi.mock('../src/components/map/ReportsMap', () => ({ ReportsMap: () => null }));
vi.mock('../src/components/map/PointMap', () => ({ PointMap: () => null }));
