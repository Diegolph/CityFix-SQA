import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { errorMessage } from '../lib/format';
import type { Paginated, Report } from '../types';

/** Lista paginada con desplazamiento infinito. Solo aplica la respuesta más reciente. */
export function usePaged(fetchPage: (page: number) => Promise<{ data: Paginated<Report>; stale: boolean }>) {
  const [state, setState] = useState({ items: [] as Report[], page: 1, totalPages: 1, stale: false, error: '', loading: true });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);
  const busy = useRef(false);

  const load = useCallback(async (page: number) => {
    const turn = ++latest.current;
    busy.current = true;
    try {
      const { data, stale } = await fetchPage(page);
      if (turn !== latest.current) return;
      setState((s) => ({
        items: page === 1 ? data.data : [...s.items, ...data.data],
        page: data.meta.page, totalPages: data.meta.totalPages, stale, error: '', loading: false,
      }));
    } catch (e) {
      if (turn === latest.current) setState((s) => ({ ...s, error: errorMessage(e), loading: false }));
    } finally {
      if (turn === latest.current) busy.current = false;
    }
  }, [fetchPage]);

  useFocusEffect(useCallback(() => { void load(1); }, [load]));

  const more = useCallback(() => {
    if (!busy.current && state.page < state.totalPages) void load(state.page + 1);
  }, [load, state.page, state.totalPages]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(1);
    setRefreshing(false);
  }, [load]);

  const reload = useCallback(() => load(1), [load]);

  return { ...state, refreshing, more, refresh, reload };
}
