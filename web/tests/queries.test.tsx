import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { keys, useUpdateRole } from '../src/hooks/queries';

describe('useUpdateRole', () => {
  it('al cambiar un rol refresca usuarios, reportes y estadísticas', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(JSON.stringify({ id: 'u1', name: 'Op', email: 'o@t.local', role: 'CITIZEN', createdAt: '' }), { status: 200 })));

    const qc = new QueryClient();
    // Datos ya en caché: un reporte asignado y las stats con 0 sin asignar.
    qc.setQueryData(keys.report('r1'), { id: 'r1', assignee: { id: 'u1', name: 'Op' } });
    qc.setQueryData([...keys.stats, 'status'], { total: 1, unassigned: 0 });
    qc.setQueryData([...keys.users, 'staff'], [{ id: 'u1' }]);
    qc.setQueryData(keys.categories, []);

    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useUpdateRole(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'u1', role: 'CITIZEN' }));

    const stale = (key: readonly unknown[]) => qc.getQueryState(key)?.isInvalidated;
    expect(stale(keys.report('r1'))).toBe(true);
    expect(stale([...keys.stats, 'status'])).toBe(true);
    expect(stale([...keys.users, 'staff'])).toBe(true);
    expect(stale(keys.categories)).toBe(false); // lo que no cambia no se vuelve a pedir
  });
});
