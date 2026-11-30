import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { errorMessage } from '../lib/format';

/** Carga al enfocar la pantalla. Solo aplica la respuesta más reciente. */
export function useLoad<T>(load: () => Promise<{ data: T; stale: boolean }>) {
  const [state, setState] = useState<{ data?: T; stale: boolean; error: string; loading: boolean }>(
    { stale: false, error: '', loading: true },
  );
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const { data, stale } = await load();
      if (turn === latest.current) setState({ data, stale, error: '', loading: false });
    } catch (e) {
      if (turn === latest.current) setState((s) => ({ ...s, error: errorMessage(e), loading: false }));
    }
  }, [load]);

  useFocusEffect(useCallback(() => { void reload(); }, [reload]));

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  return { ...state, reload, refresh, refreshing };
}

export const STALE_TEXT = 'Sin conexión: mostrando la última copia guardada.';
