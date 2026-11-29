import { describe, expect, it, vi } from 'vitest';

import {
  attachBullmqWorkerLogs,
  createBullmqConnection,
  isBullmqMissingLockError,
} from '../src/libs/bullmq.lib';
import { LoggerLib } from '../src/libs/logger.lib';

describe('BullMQ helpers', () => {
  it('requires maxRetriesPerRequest null for worker connections', () => {
    expect(createBullmqConnection('redis://localhost:6379')).toEqual({
      url: 'redis://localhost:6379',
      maxRetriesPerRequest: null,
    });
  });

  it('detects missing-lock errors after a stalled job', () => {
    expect(
      isBullmqMissingLockError(
        Object.assign(new Error('Missing lock for job 5359. moveToFinished'), { code: -2 }),
      ),
    ).toBe(true);
    expect(isBullmqMissingLockError(new Error('Missing lock for job 5359. moveToDelayed'))).toBe(
      true,
    );
    expect(isBullmqMissingLockError(new Error('Redis connection lost'))).toBe(false);
    expect(isBullmqMissingLockError(null)).toBe(false);
  });

  it('logs missing-lock worker errors as warnings instead of crashing', () => {
    const logger = new LoggerLib();
    const warn = vi.spyOn(logger, 'warn');
    const error = vi.spyOn(logger, 'error');
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const worker = {
      on(event: string, handler: (...args: unknown[]) => void) {
        listeners.set(event, handler);
        return worker;
      },
    };

    attachBullmqWorkerLogs(worker as never, logger, 'JobQueueService');

    listeners.get('error')?.(
      Object.assign(new Error('Missing lock for job 5359. moveToFinished'), { code: -2 }),
    );
    listeners.get('stalled')?.('5359');
    listeners.get('error')?.(new Error('ECONNRESET'));

    expect(warn).toHaveBeenCalledWith(
      'JobQueueService',
      'Missing lock for job 5359. moveToFinished',
    );
    expect(warn).toHaveBeenCalledWith(
      'JobQueueService',
      'Job 5359 stalled; lock expired and the job will be retried',
    );
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]?.[1]).toBe('ECONNRESET');
  });
});
