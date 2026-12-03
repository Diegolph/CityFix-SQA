import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import cfg from '../../metrics-static/reports/cfg/error-handler.json';

const mocks = vi.hoisted(() => ({ removeUpload: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../../backend/src/lib/files', () => mocks);
import { errorHandler } from '../../backend/src/middlewares/error';
import { AppError } from '../../backend/src/lib/AppError';
import { env } from '../../backend/src/config/env';

function invoke(err: unknown, file = false) {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  const next = vi.fn();
  errorHandler(err, { ...(file ? { file: { filename: 'fixture.png' } } : {}) } as Request,
    res as unknown as Response, next as NextFunction);
  return { res, next };
}
function makeError(input: { kind: string; code?: string }) {
  switch (input.kind) {
    case 'app': return new AppError(418, 'test', 'APP_TEST', { campo: 'valor' });
    case 'prisma': return new Prisma.PrismaClientKnownRequestError('PRIVATE_DATABASE_DETAIL', { code: input.code!, clientVersion: Prisma.prismaVersion.client });
    case 'multer': return { name: 'MulterError', code: input.code, message: 'campo inesperado' };
    case 'parse': return { type: 'entity.parse.failed' };
    case 'nullish': return null;
    default: return new Error('PRIVATE_DATABASE_DETAIL');
  }
}
const previous = env.NODE_ENV;
beforeEach(() => { vi.clearAllMocks(); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { env.NODE_ENV = previous; vi.restoreAllMocks(); });

describe('errorHandler: casos del CFG sobre el middleware real', () => {
  for (const item of cfg.cases) {
    it(`${item.id}: ${item.input.kind}, archivo=${item.input.file}, entorno=${item.input.environment}`, () => {
      env.NODE_ENV = item.input.environment as typeof env.NODE_ENV;
      const err = makeError(item.input);
      const { res, next } = invoke(err, item.input.file);
      const [status, code] = String(item.expected).split(' ');
      expect(res.status).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(Number(status));
      expect(res.json).toHaveBeenCalledOnce();
      expect(res.json.mock.calls[0][0].error.code).toBe(code);
      expect(next).not.toHaveBeenCalled();
      if (item.input.kind === 'app') {
        expect(res.json.mock.calls[0][0]).toEqual({ error: { code: 'APP_TEST', message: 'test', details: { campo: 'valor' } } });
      } else {
        expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('PRIVATE_DATABASE_DETAIL');
      }
      if (item.input.kind === 'multer') {
        expect(res.json.mock.calls[0][0].error.message).toBe(item.input.code === 'LIMIT_FILE_SIZE' ? 'La imagen excede 5 MB' : 'campo inesperado');
      }
      if (item.input.file) {
        expect(mocks.removeUpload).toHaveBeenCalledOnce();
        expect(mocks.removeUpload).toHaveBeenCalledWith('fixture.png');
      }
      else expect(mocks.removeUpload).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledTimes(Number(status) === 500 && env.NODE_ENV !== 'test' ? 1 : 0);
    });
  }
  it('EH-EXTRA-01: undefined es entrada defensiva directa, no un next(undefined) HTTP', () => {
    env.NODE_ENV = 'test';
    const { res } = invoke(undefined);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'INTERNAL', message: 'Error interno del servidor' } });
  });
  it('EH-EXTRA-02: la respuesta no espera a que termine la limpieza del archivo', async () => {
    let finish!: () => void;
    const pending = new Promise<void>(resolve => { finish = resolve; });
    mocks.removeUpload.mockReturnValueOnce(pending);
    const { res } = invoke(AppError.badRequest('bad'), true);
    expect(res.json).toHaveBeenCalledOnce();
    finish();
    await pending;
  });
});
