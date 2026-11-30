/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // En desarrollo, /api y /uploads se reenvían al backend: no hace falta VITE_API_URL ni CORS.
    proxy: { '/api': apiTarget, '/uploads': apiTarget },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'], // e2e/ es de Playwright
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // el código que dibuja con Leaflet necesita un navegador real: lo cubren los E2E
      exclude: ['src/main.tsx', 'src/vite-env.d.ts', 'src/components/map/ReportsMap.tsx', 'src/components/map/PointMap.tsx', 'src/components/map/leafletSetup.ts'],
      reporter: ['text-summary', 'text', 'html', 'lcov'],
      // Mínimo que pide la rúbrica; `npm run test:coverage` falla si baja de aquí.
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
