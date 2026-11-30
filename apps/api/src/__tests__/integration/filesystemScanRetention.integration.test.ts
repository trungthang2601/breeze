import './setup';

import { randomUUID } from 'crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import { db, withSystemDbAccessContext } from '../../db';
import { deviceCommands, deviceFilesystemSnapshots, devices } from '../../db/schema';
import { runFilesystemScanRetention } from '../../jobs/filesystemScanRetention';
import { createOrganization, createPartner, createSite } from './db-utils';
import { getTestDb } from './setup';

let deviceId: string;
let orgId: string;
let siteId: string;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

async function createDevice() {
  const [device] = await getTestDb().insert(devices).values({
    orgId,
    siteId,
    agentId: `scan-retention-${randomUUID()}`,
    hostname: 'scan-retention-test',
    osType: 'windows',
    osVersion: 'test',
    architecture: 'amd64',
    agentVersion: 'test',
  }).returning({ id: devices.id });
  return device!.id;
}

function snapshot(device: string, scanPath: string, age: number) {
  return withSystemDbAccessContext(async () => {
    const [row] = await db.insert(deviceFilesystemSnapshots)
      .values({ deviceId: device, orgId, scanPath, capturedAt: daysAgo(age) })
      .returning({ id: deviceFilesystemSnapshots.id });
    return row!.id;
  });
}

function command(type: string, status: string, age: number | null) {
  return withSystemDbAccessContext(async () => {
    const [row] = await db.insert(deviceCommands).values({
      deviceId,
      type,
      status,
      completedAt: age === null ? null : daysAgo(age),
      result: { status: 'completed', exitCode: 0, stdout: '{"path":"/"}' },
    }).returning({ id: deviceCommands.id });
    return row!.id;
  });
}

function readResult(id: string) {
  return withSystemDbAccessContext(async () => {
    const [row] = await db.select({ result: deviceCommands.result })
      .from(deviceCommands).where(eq(deviceCommands.id, id));
    return row!.result as Record<string, unknown>;
  });
}

describe('filesystem scan retention (real Postgres)', () => {
  beforeEach(async () => {
    const partner = await createPartner();
    orgId = (await createOrganization({ partnerId: partner.id })).id;
    siteId = (await createSite({ orgId })).id;
    deviceId = await createDevice();
  });

  it('keeps the newest snapshot of every device and volume, however old', async () => {
    const other = await createDevice();
    const expected = [
      await snapshot(deviceId, 'C:\\', 1),
      await snapshot(deviceId, 'C:\\', 6),
      await snapshot(deviceId, 'D:\\', 40),
      await snapshot(other, 'C:\\', 60),
    ];
    await snapshot(deviceId, 'C:\\', 8);
    await snapshot(deviceId, 'C:\\', 30);
    await snapshot(deviceId, 'D:\\', 41);

    // batchSize 1 also proves a partially drained volume keeps its newest row.
    const result = await runFilesystemScanRetention({ batchSize: 1 });

    expect(result.snapshotsDeleted).toBe(3);
    const rows = await withSystemDbAccessContext(() =>
      db.select({ id: deviceFilesystemSnapshots.id }).from(deviceFilesystemSnapshots));
    expect(rows.map((row) => row.id).sort()).toEqual([...expected].sort());
  });

  it('keeps both rows when the newest capture time is tied', async () => {
    await withSystemDbAccessContext(() => db.execute(sql`
      INSERT INTO device_filesystem_snapshots (device_id, org_id, scan_path, captured_at)
      SELECT ${deviceId}::uuid, ${orgId}::uuid, 'C:', '2026-01-01 00:00:00'::timestamp
      FROM generate_series(1, 2)
    `));
    expect((await runFilesystemScanRetention()).snapshotsDeleted).toBe(0);
  });

  it('erases only the stdout of old, finished scan commands', async () => {
    const old = await command('filesystem_analysis', 'completed', 8);
    const untouched = [
      await command('filesystem_analysis', 'completed', 6),
      await command('filesystem_analysis', 'sent', 8),
      await command('filesystem_analysis', 'completed', null),
      await command('script', 'completed', 8),
    ];

    expect((await runFilesystemScanRetention()).stdoutErased).toBe(1);
    expect(await readResult(old)).toEqual({ status: 'completed', exitCode: 0, stdoutErased: true });
    for (const id of untouched) expect(await readResult(id)).toHaveProperty('stdout');
    // Idempotent: an erased row is not eligible again.
    expect((await runFilesystemScanRetention()).stdoutErased).toBe(0);
  });
});
