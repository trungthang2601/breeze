import { type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { pruneMock, warnMock, executeMock, recordMock } = vi.hoisted(() => ({
  pruneMock: vi.fn(),
  warnMock: vi.fn(),
  executeMock: vi.fn(),
  recordMock: vi.fn(),
}));

vi.mock('../db', () => ({
  db: { execute: executeMock },
  runOutsideDbContext: vi.fn((fn: () => unknown) => fn()),
  withSystemDbAccessContext: vi.fn((fn: () => unknown) => fn()),
}));
vi.mock('../services/sentry', () => ({ captureException: vi.fn(), captureMessage: vi.fn() }));
vi.mock('../services/retentionMetrics', () => ({ recordRetentionRun: recordMock }));
vi.mock('./retentionBatch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./retentionBatch')>()),
  pruneInCtidBatches: pruneMock,
  warnOnRetentionBacklog: warnMock,
}));

import { withSystemDbAccessContext } from '../db';
import { __testOnly, runFilesystemScanRetention } from './filesystemScanRetention';

const render = (fragment: unknown) => new PgDialect().sqlToQuery(fragment as SQL);
const DAY = 86_400_000;

describe('filesystem scan retention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pruneMock.mockResolvedValue({ deleted: 0, batches: 1, hasMore: false });
    executeMock.mockReset().mockResolvedValue({ count: 0 });
  });

  it('prunes snapshots past 7 days only when a strictly newer one exists for the same volume', async () => {
    await runFilesystemScanRetention();
    const args = pruneMock.mock.calls[0]![0];
    expect(args.table).toBe('device_filesystem_snapshots');
    const { sql, params } = render(args.where);
    expect(Date.parse(params[0] as string)).toBeCloseTo(Date.now() - 7 * DAY, -3);
    expect(sql).toContain('EXISTS');
    expect(sql).toContain('newer.device_id = device_filesystem_snapshots.device_id');
    expect(sql).toContain('newer.scan_path = device_filesystem_snapshots.scan_path');
    expect(sql).toContain('newer.captured_at > device_filesystem_snapshots.captured_at');
  });

  it('erases only stdout, only from finished scan commands past the cutoff', async () => {
    await runFilesystemScanRetention();
    const { sql, params } = render(executeMock.mock.calls[0]![0]);
    expect(sql).toContain("result - 'stdout'::text");
    expect(sql).toContain("type = 'filesystem_analysis'");
    expect(sql).toContain("status NOT IN ('pending', 'sent')");
    expect(sql).not.toContain('DELETE');
    // An ISO string: postgres.js refuses a bare Date here.
    expect(typeof params[0]).toBe('string');
    expect(Date.parse(params[0] as string)).toBeCloseTo(Date.now() - 7 * DAY, -3);
    expect(params[1]).toBe(__testOnly.BATCH_SIZE);
  });

  it('stops on the first short batch and commits each batch separately', async () => {
    executeMock.mockResolvedValueOnce({ count: 2 }).mockResolvedValueOnce({ count: 1 });
    const result = await runFilesystemScanRetention({ batchSize: 2, maxBatches: 5 });
    expect(result).toMatchObject({ stdoutErased: 3, hasMore: false });
    expect(executeMock).toHaveBeenCalledTimes(2);
    expect(withSystemDbAccessContext).toHaveBeenCalledTimes(2);
  });

  it('reports a backlog when the batch cap is hit', async () => {
    executeMock.mockResolvedValue({ count: 2 });
    const result = await runFilesystemScanRetention({ batchSize: 2, maxBatches: 2 });
    expect(result).toMatchObject({ stdoutErased: 4, hasMore: true });
    expect(warnMock).toHaveBeenCalledWith(
      expect.any(String), 'device_commands', expect.objectContaining({ hasMore: true }),
    );
    expect(recordMock).toHaveBeenCalledWith('filesystem_scan_retention', { rowsDeleted: 0, incomplete: true });
  });

  it.each([0, -1, Number.NaN])('falls back to 7 days instead of erasing everything on %s', async (days) => {
    await runFilesystemScanRetention({ snapshotRetentionDays: days, stdoutRetentionDays: days });
    const snapshotCutoff = render(pruneMock.mock.calls[0]![0].where).params[0] as string;
    const stdoutCutoff = render(executeMock.mock.calls[0]![0]).params[0] as string;
    expect(Date.parse(snapshotCutoff)).toBeCloseTo(Date.now() - 7 * DAY, -3);
    expect(Date.parse(stdoutCutoff)).toBeCloseTo(Date.now() - 7 * DAY, -3);
  });
});
