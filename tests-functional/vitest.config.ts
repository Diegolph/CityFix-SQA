import { defineConfig } from 'vitest/config';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
export default defineConfig({
  root,
  test: {
    environment: 'node',
    include: ['tests-functional/unit/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      // Los repositorios están simulados. Esta suite no accede a ninguna BD.
      DATABASE_URL: 'postgresql://unused:unused@127.0.0.1:1/not_used_sqa',
      JWT_ACCESS_SECRET: 'sqa-test-only-secret-not-for-production-123456',
    },
    reporters: ['default', ['json', { outputFile: 'tests-functional/reports/unit-results.json' }], ['junit', { outputFile: 'tests-functional/reports/junit-unit.xml' }]],
    coverage: {
      provider: 'v8',
      include: ['backend/src/middlewares/error.ts', 'backend/src/services/report.service.ts', 'backend/src/lib/files.ts'],
      reportsDirectory: 'tests-functional/reports/coverage',
      reporter: ['text', 'json', 'json-summary', 'html'],
      // Sin umbral global engañoso: los archivos incluyen funciones fuera del top-3.
    },
  },
});
