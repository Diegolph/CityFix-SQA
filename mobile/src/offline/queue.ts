// Cola de reportes pendientes de enviar. Sin dependencias nativas para probarla en Node.
import { ApiError, NetworkError } from '../services/apiClient';

export interface PendingReport {
  clientId: string; // clave de idempotencia: reintentar no duplica en el servidor
  userId: string;
  title: string;
  description: string;
  categoryId: string;
  latitude?: number;
  longitude?: number;
  photoUri?: string;
  createdAt: string;
  /** Rechazo definitivo del servidor; no se reintenta solo. */
  error?: string;
}

interface Deps {
  storage: { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> };
  send(item: PendingReport): Promise<unknown>;
  disposePhoto?(uri: string): Promise<void>;
  /** ¿Sigue siendo este usuario el de la sesión? El envío usa el token actual. */
  isActive?(userId: string): Promise<boolean>;
}

const KEY = 'pendingReports';

export function createQueue({ storage, send, disposePhoto, isActive }: Deps) {
  let lock: Promise<unknown> = Promise.resolve();
  let flushing: Promise<number> | null = null;
  const listeners = new Set<() => void>();

  const read = async (): Promise<PendingReport[]> => JSON.parse((await storage.getItem(KEY)) ?? '[]');

  // lectura y escritura serializadas para que no se pisen entre sí
  function mutate(fn: (items: PendingReport[]) => PendingReport[]) {
    const run = lock.then(async () => {
      await storage.setItem(KEY, JSON.stringify(fn(await read())));
      listeners.forEach((l) => l());
    });
    lock = run.catch(() => {});
    return run;
  }

  const list = async (userId: string) => (await read()).filter((i) => i.userId === userId);

  async function remove(clientId: string) {
    const item = (await read()).find((i) => i.clientId === clientId);
    await mutate((items) => items.filter((i) => i.clientId !== clientId));
    if (item?.photoUri) await disposePhoto?.(item.photoUri).catch(() => {});
  }

  async function run(userId: string) {
    let sent = 0;
    for (const { clientId } of await list(userId)) {
      // se relee en cada vuelta: pudo descartarse o cerrarse la sesión mientras se enviaba el anterior
      const item = (await list(userId)).find((i) => i.clientId === clientId);
      if (!item || item.error) continue;
      if (isActive && !(await isActive(userId))) break;
      try {
        await send(item);
      } catch (e) {
        const temporary =
          e instanceof NetworkError || (e instanceof ApiError && ([401, 408, 409, 429].includes(e.status) || e.status >= 500));
        if (temporary) break;
        const message = e instanceof Error ? e.message : 'No se pudo enviar';
        await mutate((items) => items.map((i) => (i.clientId === item.clientId ? { ...i, error: message } : i)));
        continue;
      }
      await remove(item.clientId);
      sent++;
    }
    return sent;
  }

  return {
    list,
    remove,
    add: (item: PendingReport) => mutate((items) => [...items, item]),
    retry: (clientId: string) =>
      mutate((items) => items.map((i) => (i.clientId === clientId ? { ...i, error: undefined } : i))),
    /** Envía lo pendiente del usuario; llamadas simultáneas comparten la misma pasada. */
    async flush(userId: string): Promise<number> {
      if (flushing) await flushing; // por si se agregó algo después de que empezó la pasada anterior
      flushing ??= run(userId).finally(() => { flushing = null; });
      return flushing;
    },
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}
