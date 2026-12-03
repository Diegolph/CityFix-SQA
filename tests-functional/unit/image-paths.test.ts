import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import cfg from '../../metrics-static/reports/cfg/real-image.json';
import { isRealImage } from '../../backend/src/lib/files';

let temp: string;
let sequence = 0;
beforeAll(async () => { temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cityfix-sqa-images-')); });
afterEach(() => vi.restoreAllMocks());
afterAll(async () => { await fs.rm(temp, { recursive: true, force: true }); });
async function fixture(bytes: Uint8Array) {
  const filename = path.join(temp, `${sequence++}.bin`);
  await fs.writeFile(filename, bytes);
  return filename;
}
describe('isRealImage: archivos reales y rutas del CFG', () => {
  for (const item of cfg.cases) {
    it(`${item.id}: ${item.input.mime}, resultado=${item.expected}`, async () => {
      const filename = await fixture(Buffer.from(item.input.bytes));
      await expect(isRealImage(filename, item.input.mime)).resolves.toBe(item.expected);
    });
  }
  const boundaries = [
    {id:'IMG-B01',mime:'image/jpeg',bytes:[],expected:false},
    {id:'IMG-B02',mime:'image/jpeg',bytes:[255,216],expected:false},
    {id:'IMG-B03',mime:'image/jpeg',bytes:[255,216,255],expected:true},
    {id:'IMG-B04',mime:'image/png',bytes:[137,80,78,71,13,10,26],expected:false},
    {id:'IMG-B05',mime:'image/png',bytes:[137,80,78,71,13,10,26,10],expected:true},
    {id:'IMG-B06',mime:'image/webp',bytes:[...Buffer.from('RIFF0000WEB')],expected:false},
    {id:'IMG-B07',mime:'image/webp',bytes:[...Buffer.from('RIFF0000WEBP')],expected:true},
    {id:'IMG-B08',mime:'image/jpeg',bytes:[137,80,78,71,13,10,26,10],expected:false},
    {id:'IMG-B09',mime:'text/plain',bytes:[255,216,255],expected:false},
  ];
  for (const b of boundaries) {
    it(`${b.id}: frontera ${b.bytes.length} bytes / ${b.mime}; comportamiento actual`, async () => {
      await expect(isRealImage(await fixture(Buffer.from(b.bytes)), b.mime)).resolves.toBe(b.expected);
    });
  }
  it('IMG-VALID-01: PNG completo de 1×1 reconocido', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
    await expect(isRealImage(await fixture(png), 'image/png')).resolves.toBe(true);
  });
  it('IMG-IO01: archivo inexistente rechaza con ENOENT', async () => {
    await expect(isRealImage(path.join(temp,'missing.bin'),'image/png')).rejects.toMatchObject({code:'ENOENT'});
  });
  it('IMG-IO02: finally cierra el handle si read falla', async () => {
    const failure = new Error('read failed');
    const close = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(fs,'open').mockResolvedValue({read:vi.fn().mockRejectedValue(failure),close} as unknown as Awaited<ReturnType<typeof fs.open>>);
    await expect(isRealImage('unused','image/png')).rejects.toBe(failure);
    expect(close).toHaveBeenCalledOnce();
  });
  it('IMG-IO03: un fallo en close hace rechazar aunque el prefijo sea correcto', async () => {
    const filename = await fixture(Buffer.from([255,216,255]));
    const realOpen = fs.open.bind(fs);
    const failure = new Error('close failed');
    const close = vi.fn();
    vi.spyOn(fs,'open').mockImplementation(async (...args: Parameters<typeof fs.open>) => {
      const handle = await realOpen(...args);
      close.mockImplementation(async () => { await handle.close(); throw failure; });
      return {read:handle.read.bind(handle),close} as unknown as Awaited<ReturnType<typeof fs.open>>;
    });
    await expect(isRealImage(filename,'image/jpeg')).rejects.toBe(failure);
    expect(close).toHaveBeenCalledOnce();
  });
});
