import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  keys,
  useAddComment,
  useCategoryMutations,
  useDeleteComment,
  useUpdateReport,
  useUpdateRole,
} from '../src/hooks/queries';
import { report } from './utils';

const makeWrapper = (qc: QueryClient) =>
  ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;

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

    const { result } = renderHook(() => useUpdateRole(), { wrapper: makeWrapper(qc) });
    await act(() => result.current.mutateAsync({ id: 'u1', role: 'CITIZEN' }));

    const stale = (key: readonly unknown[]) => qc.getQueryState(key)?.isInvalidated;
    expect(stale(keys.report('r1'))).toBe(true);
    expect(stale([...keys.stats, 'status'])).toBe(true);
    expect(stale([...keys.users, 'staff'])).toBe(true);
    expect(stale(keys.categories)).toBe(false); // lo que no cambia no se vuelve a pedir
  });
});

describe('useCategoryMutations', () => {
  it('al renombrar una categoría invalida categorías, estadísticas y reportes', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(JSON.stringify({ id: 'c1', name: 'Baches' }), { status: 200 })));

    const qc = new QueryClient();
    qc.setQueryData(keys.categories, [{ id: 'c1', name: 'Bache' }]);
    qc.setQueryData([...keys.stats, 'category'], [{ id: 'c1', name: 'Bache', count: 2 }]);
    qc.setQueryData(keys.reportList({}), { data: [report()], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } });
    qc.setQueryData(keys.report('r1'), report());

    const { result } = renderHook(() => useCategoryMutations(), { wrapper: makeWrapper(qc) });
    await act(() => result.current.update.mutateAsync({ id: 'c1', name: 'Baches' }));

    const stale = (key: readonly unknown[]) => qc.getQueryState(key)?.isInvalidated;
    expect(stale(keys.categories)).toBe(true);
    expect(stale([...keys.stats, 'category'])).toBe(true);
    expect(stale(keys.reportList({}))).toBe(true);
    expect(stale(keys.report('r1'))).toBe(true);
  });
});

describe('comentarios y edición de reporte en caché', () => {
  it('agregar o borrar comentario invalida todas las páginas de comentarios, detalle y listas', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_u, init) =>
      new Response(init?.method === 'DELETE' ? null : JSON.stringify({ id: 'k1' }), { status: init?.method === 'DELETE' ? 204 : 201 })));

    const qc = new QueryClient();
    qc.setQueryData(keys.comments('r1', 1), { data: [], meta: { page: 1, limit: 50, total: 0, totalPages: 1 } });
    qc.setQueryData(keys.comments('r1', 2), { data: [], meta: { page: 2, limit: 50, total: 0, totalPages: 2 } });
    qc.setQueryData(keys.report('r1'), report());
    qc.setQueryData(keys.reportList({ page: 1 }), { data: [report()], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } });
    qc.setQueryData(keys.categories, []);

    const { result: addRes } = renderHook(() => useAddComment('r1'), { wrapper: makeWrapper(qc) });
    await act(() => addRes.current.mutateAsync('Hola'));

    const stale = (key: readonly unknown[]) => qc.getQueryState(key)?.isInvalidated;
    expect(stale(keys.comments('r1', 1))).toBe(true);
    expect(stale(keys.comments('r1', 2))).toBe(true);
    expect(stale(keys.report('r1'))).toBe(true);
    expect(stale(keys.reportList({ page: 1 }))).toBe(true);
    expect(stale(keys.categories)).toBe(false);

    // Reset de marcas de invalidación para verificar useDeleteComment
    qc.setQueryData(keys.comments('r1', 1), { data: [], meta: { page: 1, limit: 50, total: 0, totalPages: 1 } });
    qc.setQueryData(keys.comments('r1', 2), { data: [], meta: { page: 2, limit: 50, total: 0, totalPages: 2 } });
    qc.setQueryData(keys.report('r1'), report());
    qc.setQueryData(keys.reportList({ page: 1 }), { data: [report()], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } });

    const { result: delRes } = renderHook(() => useDeleteComment('r1'), { wrapper: makeWrapper(qc) });
    await act(() => delRes.current.mutateAsync('k1'));

    expect(stale(keys.comments('r1', 1))).toBe(true);
    expect(stale(keys.comments('r1', 2))).toBe(true);
    expect(stale(keys.report('r1'))).toBe(true);
    expect(stale(keys.reportList({ page: 1 }))).toBe(true);
  });

  it('useUpdateReport actualiza el detalle en caché e invalida listas', async () => {
    const updated = report({ title: 'Título nuevo' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(updated), { status: 200 })));

    const qc = new QueryClient();
    qc.setQueryData(keys.report('r1'), report());
    qc.setQueryData(keys.reportList({}), { data: [report()], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } });

    const { result } = renderHook(() => useUpdateReport('r1'), { wrapper: makeWrapper(qc) });
    await act(() => result.current.mutateAsync({ title: 'Título nuevo' }));

    expect(qc.getQueryData<ReturnType<typeof report>>(keys.report('r1'))?.title).toBe('Título nuevo');
    expect(qc.getQueryState(keys.reportList({}))?.isInvalidated).toBe(true);
  });
});
