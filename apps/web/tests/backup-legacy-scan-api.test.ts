import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { encryptSyncPayload } from '@learning-hub/core'
import { OwnerRequest as Request, ownerHeaders } from './helpers/principal'
// Isolated temp database: the migrations run for real when the db package initialises.
const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-legacy-scan-')), 'test.db')
process.env.LEARNING_HUB_DB = dbPath
let scan: typeof import('../src/server/handlers/backup/legacy-scan/route')
let db: typeof import('@learning-hub/db')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  scan = await import('../src/server/handlers/backup/legacy-scan/route')
  ownerHeaders()
})
const post = (body: unknown) =>
  new Request('http://localhost/api/backup/legacy-scan', {
    method: 'POST',
    body: JSON.stringify(body),
  })
const get = () => new Request('http://localhost/api/backup/legacy-scan')

describe('POST /api/backup/legacy-scan', () => {
  it('flags a file where the device-only tables hold rows, with counts only', async () => {
    const file = {
      version: 1,
      tables: {
        user_sessions: [{ id: 's1', token_hash: 'TOPSECRETVALUE' }, { id: 's2' }],
        api_keys: [{ id: 'k1', key_hash: 'ANOTHERSECRET' }],
        decks: [{ id: 1 }],
      },
    }
    const r = await scan.POST(post(file))
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const text = await r.text()
    expect(JSON.parse(text)).toEqual({
      scan: { status: 'flagged', flaggedTables: 2, flaggedRows: 3 },
    })
    expect(text).not.toContain('TOPSECRETVALUE')
    expect(text).not.toContain('ANOTHERSECRET')
    expect(text).not.toContain('user_sessions')
  })

  it('says clean for a file made after the fix (those tables empty)', async () => {
    const r = await scan.POST(
      post({ version: 1, tables: { user_sessions: [], api_keys: [], decks: [{ id: 1 }] } }),
    )
    expect((await r.json()).scan).toEqual({ status: 'clean', flaggedTables: 0, flaggedRows: 0 })
  })

  it('checks a real export from this install, which has the tables blanked', async () => {
    const { exportableBackup } = await import('../src/server/handlers/backup/export-filter')
    const r = await scan.POST(post(exportableBackup()))
    expect((await r.json()).scan.status).toBe('clean')
  })

  it("flags the unfiltered dump, which still carries this install's own sessions", async () => {
    const r = await scan.POST(post(db.backupAll()))
    const body = (await r.json()).scan
    expect(body.status).toBe('flagged')
    expect(body.flaggedTables).toBeGreaterThan(0)
  })

  it('does not call an encrypted file clean, and does not need its passphrase', async () => {
    const env = await encryptSyncPayload('{"tables":{}}', 'a long enough passphrase', {
      iterations: 10_000,
    })
    const r = await scan.POST(post(env))
    expect((await r.json()).scan.status).toBe('encrypted')
  })

  it('does not call a file it cannot read clean', async () => {
    for (const bad of [{ nope: 1 }, [], 'text', { tables: [] }]) {
      expect((await (await scan.POST(post(bad))).json()).scan.status).toBe('unreadable')
    }
  })

  it('answers 400 for a body that is not JSON', async () => {
    const r = await scan.POST(
      new Request('http://localhost/api/backup/legacy-scan', { method: 'POST', body: '{nope' }),
    )
    expect(r.status).toBe(400)
  })

  it('changes nothing: no rows, no files', async () => {
    const count = () =>
      (db.getRawDb().prepare('SELECT count(*) AS n FROM user_sessions').get() as { n: number }).n
    const before = count()
    const files = readdirSync(dirname(dbPath)).sort()
    await scan.POST(post({ tables: { user_sessions: [{ id: 'x' }] } }))
    expect(count()).toBe(before)
    expect(readdirSync(dirname(dbPath)).sort()).toEqual(files)
  })

  it('refuses a caller with no session', async () => {
    const r = await scan.POST(
      new globalThis.Request('http://localhost/api/backup/legacy-scan', {
        method: 'POST',
        body: '{}',
      }),
    )
    expect(r.status).toBe(401)
  })
})

describe('GET /api/backup/legacy-scan (cloud copy)', () => {
  it('walks every state', async () => {
    const state = async () => (await (await scan.GET(get())).json()).cloud.state
    expect(await state()).toBe('not_configured')
    db.saveSyncConfig({ provider: 'webdav', encryptionEnabled: false })
    expect(await state()).toBe('never_synced')
    db.saveSyncConfig({ lastSyncedAt: '2026-11-01T00:00:00.000Z' })
    const r = await scan.GET(get())
    expect(r.headers.get('cache-control')).toBe('no-store')
    const body = await r.json()
    expect(body.cloud).toEqual({
      state: 'treat_as_exposed',
      lastSyncedAt: '2026-11-01T00:00:00.000Z',
    })
    db.saveSyncConfig({ encryptionEnabled: true, passphrase: 'a long enough passphrase' })
    expect(await state()).toBe('protected')
  })

  it('never returns provider settings or the passphrase', async () => {
    db.saveSyncConfig({
      config: { url: 'https://example.invalid/dav', password: 'PROVIDERPASSWORD' },
    })
    const text = await (await scan.GET(get())).text()
    expect(text).not.toContain('PROVIDERPASSWORD')
    expect(text).not.toContain('a long enough passphrase')
    expect(text).not.toContain('example.invalid')
  })

  it('refuses a caller with no session', async () => {
    const r = await scan.GET(new globalThis.Request('http://localhost/api/backup/legacy-scan'))
    expect(r.status).toBe(401)
  })
})
