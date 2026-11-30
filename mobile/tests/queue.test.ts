import { describe, expect, it, vi } from 'vitest';
import { createQueue, type PendingReport } from '../src/offline/queue';
import { ApiError, NetworkError } from '../src/services/apiClient';

function setup(send: (i: PendingReport) => Promise<unknown>) {
  const data = new Map<string, string>();
  const storage = { getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => { data.set(k, v); } };
  const disposePhoto = vi.fn(async () => {});
  return { queue: createQueue({ storage, send, disposePhoto }), disposePhoto };
}

const item = (clientId: string, userId = 'u1'): PendingReport => ({
  clientId, userId, title: 't', description: 'd', categoryId: 'c', photoUri: `file://${clientId}`, createdAt: '',
});

describe('cola sin conexión', () => {
  it('sin red conserva todo y al volver lo envía y borra la foto', async () => {
    let online = false;
    const send = vi.fn(async () => { if (!online) throw new NetworkError(); });
    const { queue, disposePhoto } = setup(send);
    await queue.add(item('1'));
    await queue.add(item('2'));
    expect(await queue.flush('u1')).toBe(0);
    expect(await queue.list('u1')).toHaveLength(2);
    online = true;
    expect(await queue.flush('u1')).toBe(2);
    expect(await queue.list('u1')).toHaveLength(0);
    expect(disposePhoto).toHaveBeenCalledTimes(2);
  });

  it('marca el rechazo definitivo sin bloquear a los demás, y permite reintentar', async () => {
    const send = vi.fn(async (i: PendingReport) => {
      if (i.clientId === '1') throw new ApiError(400, 'BAD_REQUEST', 'La categoría no existe');
    });
    const { queue } = setup(send);
    await queue.add(item('1'));
    await queue.add(item('2'));
    expect(await queue.flush('u1')).toBe(1);
    expect((await queue.list('u1'))[0].error).toBe('La categoría no existe');
    await queue.flush('u1'); // no reintenta solo
    expect(send).toHaveBeenCalledTimes(2);
    await queue.retry('1');
    await queue.flush('u1');
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('no envía lo de otro usuario ni duplica con dos vaciados a la vez', async () => {
    const send = vi.fn(async () => { await new Promise((r) => setTimeout(r, 5)); });
    const { queue } = setup(send);
    await queue.add(item('1'));
    await queue.add(item('9', 'otro'));
    await Promise.all([queue.flush('u1'), queue.flush('u1')]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await queue.list('otro')).toHaveLength(1);
  });

  it('un 500 o 429 deja el reporte para después', async () => {
    const { queue } = setup(async () => { throw new ApiError(500, 'INTERNAL', 'x'); });
    await queue.add(item('1'));
    await queue.flush('u1');
    expect((await queue.list('u1'))[0].error).toBeUndefined();
  });
});

describe('cola: cambios mientras se envía', () => {
  it('no envía lo descartado ni lo que quedó tras cambiar de sesión', async () => {
    let active = 'u1';
    const sent: string[] = [];
    const data = new Map<string, string>();
    const queue = createQueue({
      storage: { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); } },
      send: async (i) => {
        sent.push(i.clientId);
        if (i.clientId === '1') await queue.remove('2'); // el usuario descarta el segundo
        if (i.clientId === '3') active = 'u2'; // cierra sesión y entra otra persona
      },
      isActive: async (id) => id === active,
    });
    for (const id of ['1', '2', '3', '4']) await queue.add(item(id));
    await queue.flush('u1');
    expect(sent).toEqual(['1', '3']);
    expect((await queue.list('u1')).map((i) => i.clientId)).toEqual(['4']);
  });
});
