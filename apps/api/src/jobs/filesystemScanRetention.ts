/**
 * Filesystem scan retention. A disk at or above the scan threshold is rescanned
 * as often as every cooldown period, and each result is stored twice: parsed
 * into `device_filesystem_snapshots` and verbatim in `device_commands.result`.
 * Neither copy was ever removed.
 *
 *   1. DELETE snapshots past the window, except the newest one of each
 *      (device, scan path). Every reader wants only that one, however old.
 *   2. ERASE `stdout` from finished `filesystem_analysis` commands past the
 *      window. The row, status, error and timing stay as command history.
 *
 * Called from filesystemCleanupRunRetention. Every batch commits in its own
 * transaction, so callers must not wrap this in a context (see retentionBatch.ts).
 */
import { sql } from 'drizzle-orm';

import { db, runOutsideDbContext, withSystemDbAccessContext } from '../db';
import { extractRowCount } from '../db/rowCount';
import { recordRetentionRun } from '../services/retentionMetrics';
import { pruneInCtidBatches, resolveRetentionDays, warnOnRetentionBacklog } from './retentionBatch';

const LOG_PREFIX = '[FilesystemScanRetention]';
const MAX_RETENTION_DAYS = 365;

const SNAPSHOT_RETENTION_DAYS = resolveRetentionDays(
  process.env.FILESYSTEM_SNAPSHOT_RETENTION_DAYS, 7, MAX_RETENTION_DAYS, LOG_PREFIX,
);
const STDOUT_RETENTION_DAYS = resolveRetentionDays(
  process.env.FILESYSTEM_SCAN_STDOUT_RETENTION_DAYS, 7, MAX_RETENTION_DAYS, LOG_PREFIX,
);
/** Small on purpose: each row carries a large out-of-line jsonb document. */
const BATCH_SIZE = 200;
const MAX_BATCHES = 100;

export interface FilesystemScanRetentionOptions {
  snapshotRetentionDays?: number;
  stdoutRetentionDays?: number;
  batchSize?: number;
  maxBatches?: number;
}

export async function runFilesystemScanRetention(
  options: FilesystemScanRetentionOptions = {},
): Promise<{ snapshotsDeleted: number; stdoutErased: number; hasMore: boolean }> {
  const snapshotDays = resolveRetentionDays(options.snapshotRetentionDays, SNAPSHOT_RETENTION_DAYS, MAX_RETENTION_DAYS);
  const stdoutDays = resolveRetentionDays(options.stdoutRetentionDays, STDOUT_RETENTION_DAYS, MAX_RETENTION_DAYS);
  const batchSize = options.batchSize ?? BATCH_SIZE;
  const maxBatches = options.maxBatches ?? MAX_BATCHES;

  // postgres-js does not coerce a JS Date in a template-literal param.
  const snapshotCutoff = new Date(Date.now() - snapshotDays * 86_400_000).toISOString();
  const stdoutCutoff = new Date(Date.now() - stdoutDays * 86_400_000).toISOString();

  // Strictly newer: on a captured_at tie neither row is deleted, so the last
  // snapshot of a volume can never be removed.
  const snapshots = await pruneInCtidBatches({
    table: 'device_filesystem_snapshots',
    where: sql`device_filesystem_snapshots.captured_at < ${snapshotCutoff}
      AND EXISTS (
        SELECT 1 FROM device_filesystem_snapshots newer
        WHERE newer.device_id = device_filesystem_snapshots.device_id
          AND newer.scan_path = device_filesystem_snapshots.scan_path
          AND newer.captured_at > device_filesystem_snapshots.captured_at
      )`,
    batchSize,
    maxBatches,
    label: 'filesystemScanRetention.pruneSnapshots',
  });

  let stdoutErased = 0;
  let stdoutBatches = 0;
  let lastErased = 0;
  while (stdoutBatches < maxBatches) {
    // `type` and `completed_at` come before the jsonb tests so recent results
    // are not detoasted just to be skipped. A NULL completed_at never matches.
    const result = await runOutsideDbContext(() => withSystemDbAccessContext(() => db.execute(sql`
      UPDATE device_commands
      SET result = (result - 'stdout'::text) || jsonb_build_object('stdoutErased', true)
      WHERE ctid IN (
        SELECT ctid FROM device_commands
        WHERE type = 'filesystem_analysis'
          AND status NOT IN ('pending', 'sent')
          AND completed_at < ${stdoutCutoff}
          AND jsonb_typeof(result) = 'object'
          AND result ? 'stdout'
        LIMIT ${batchSize}
      )
    `), 'filesystemScanRetention.eraseStdout'));
    lastErased = extractRowCount(result);
    stdoutErased += lastErased;
    stdoutBatches += 1;
    if (lastErased < batchSize) break;
  }

  const stdoutHasMore = stdoutBatches >= maxBatches && lastErased >= batchSize;
  const hasMore = snapshots.hasMore || stdoutHasMore;

  console.log(
    `${LOG_PREFIX} Deleted ${snapshots.deleted} superseded snapshots (>${snapshotDays}d), ` +
    `erased stdout of ${stdoutErased} scan commands (>${stdoutDays}d)`,
  );
  warnOnRetentionBacklog(LOG_PREFIX, 'device_filesystem_snapshots', snapshots);
  warnOnRetentionBacklog(LOG_PREFIX, 'device_commands', {
    deleted: stdoutErased, batches: stdoutBatches, hasMore: stdoutHasMore,
  });
  recordRetentionRun('filesystem_scan_retention', { rowsDeleted: snapshots.deleted, incomplete: hasMore });

  return { snapshotsDeleted: snapshots.deleted, stdoutErased, hasMore };
}

export const __testOnly = { BATCH_SIZE, MAX_BATCHES };
