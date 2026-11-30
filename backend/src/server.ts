import { app } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { authService } from './services/auth.service';

const CLEANUP_EVERY_MS = 60 * 60 * 1000;

async function cleanup() {
  try {
    const n = await authService.cleanupExpiredTokens();
    if (n) console.log(`Limpieza: ${n} refresh tokens expirados eliminados`);
  } catch (e) {
    console.error('Error en la limpieza de refresh tokens', e);
  }
}

const server = app.listen(env.PORT, () => console.log(`CityFix API en http://localhost:${env.PORT}/api`));
void cleanup();
const timer = setInterval(cleanup, CLEANUP_EVERY_MS);
timer.unref();

let shuttingDown = false;
function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Recibida señal ${signal}, cerrando servidor...`);
  clearInterval(timer);
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close((err) => {
    if (err) console.error('Error al cerrar servidor HTTP', err);
    void prisma
      .$disconnect()
      .catch((e) => console.error('Error al desconectar Prisma', e))
      .finally(() => process.exit(err ? 1 : 0));
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
