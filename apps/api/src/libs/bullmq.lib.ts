import { type Worker } from 'bullmq';

import { LoggerLib } from './logger.lib';

export function createBullmqConnection(redisUrl: string) {
  return {
    url: redisUrl,
    maxRetriesPerRequest: null,
  };
}

export const BULLMQ_WORKER_OPTIONS = {
  lockDuration: 60_000,
  stalledInterval: 30_000,
  maxStalledCount: 2,
} as const;

export function isBullmqMissingLockError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { message?: unknown; code?: unknown };
  if (candidate.code === -2) return true;
  return typeof candidate.message === 'string' && /missing lock/i.test(candidate.message);
}

export function attachBullmqWorkerLogs(
  worker: Worker,
  logger: LoggerLib,
  context: string,
): void {
  worker.on('error', (error: Error) => {
    if (isBullmqMissingLockError(error)) {
      logger.warn(context, error.message);
      return;
    }
    logger.error(context, error.message, error.stack);
  });

  worker.on('stalled', (jobId: string) => {
    logger.warn(context, `Job ${jobId} stalled; lock expired and the job will be retried`);
  });
}
