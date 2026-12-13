import { createApp } from './app';
import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { logger } from './config/logger';

/**
 * Server initialization: load config -> connect MongoDB -> start HTTP listener.
 * Fails fast (non-zero exit) if the database is unreachable — the API never
 * serves from an unconnected state (NFR-REL-05 posture).
 */
async function bootstrap(): Promise<void> {
  await connectDatabase();
  logger.info('database connected');

  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info('server listening', { port: config.port, env: config.nodeEnv });
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info('shutting down', { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('failed to start', { error: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
