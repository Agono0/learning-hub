/**
 * /api/sync?view=diagnostics (HIS-049) and the status recording around POST /api/sync
 * (HIS-033): the report shape carries counts, timings, error codes and revisions only,
 * and every sync attempt leaves a device-local trace.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-sync-diag-test-')), 'sync.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  sync: typeof import('../src/server/handlers/sync/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules

beforeAll(async () => {
  const dbMod = await import('@learning-hub/db')
  const syncMod = await import('../src/server/handlers/sync/route')
  M = { sync: syncMod, db: dbMod }
})

async function getDiagnostics() {
  const res = await M.sync.GET(new Request('http://localhost/api/sync?view=diagnostics'))
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('no-store')
  const data = (await res.json()) as { ok: boolean; diagnostics: Record<string, unknown> }
  expect(data.ok).toBe(true)
  return data.diagnostics
}

describe('GET /api/sync?view=diagnostics', () => {
  it('returns the pinned report shape, available before any sync ran', async () => {
    const d = await getDiagnostics()
    expect(Object.keys(d).sort()).toEqual(
      [
        'generatedAt',
        'provider',
        'encryptionEnabled',
        'keyVersion',
        'revision',
        'lastSyncedAt',
        'status',
        'pendingChanges',
        'lastPush',
        'lastMerge',
        'mergeTotals',
        'recentConflicts',
      ].sort(),
    )
    const status = d['status'] as Record<string, unknown>
    expect(Object.keys(status).sort()).toEqual(
      [
        'state',
        'lastAttemptAt',
        'lastAttemptAction',
        'lastSuccessAt',
        'lastError',
        'keyVersion',
        'encryptionEnabled',
        'provider',
        'recentErrors',
      ].sort(),
    )
    expect(status['state']).toBeDefined()
    expect(d['mergeTotals']).toEqual({
      reports: expect.any(Number),
      failures: expect.any(Number),
      conflicts: expect.any(Number),
    })
  })

  it('never includes configured secrets or row content', async () => {
    M.db.saveSyncConfig({
      provider: 'dropbox',
      config: { accessToken: 'secret-token-PI7JGD' },
      passphrase: 'secret-passphrase-QM38F',
    })
    const d = await getDiagnostics()
    const json = JSON.stringify(d)
    expect(json).not.toContain('secret-token-PI7JGD')
    expect(json).not.toContain('secret-passphrase-QM38F')
  })
})

describe('status recording around POST /api/sync (HIS-033)', () => {
  it('a refused sync records a classified standing error and keeps it visible', async () => {
    const res = await M.sync.POST(
      new Request('http://localhost/api/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'sync', override: { provider: 'none' } }),
      }),
    )
    expect(res.status).toBe(400)

    const d = await getDiagnostics()
    const status = d['status'] as {
      state: string
      lastAttemptAction: string | null
      lastSuccessAt: string | null
      lastError: { code: string; message: string } | null
      recentErrors: { code: string }[]
    }
    expect(status.state).toBe('error')
    expect(status.lastAttemptAction).toBe('sync')
    expect(status.lastError?.code).toBe('no_provider')
    // "Never synced" and "failed" look different: no success time, but an error with a time.
    expect(status.lastSuccessAt).toBeNull()
    expect(status.recentErrors.some((e) => e.code === 'no_provider')).toBe(true)
  })
})
