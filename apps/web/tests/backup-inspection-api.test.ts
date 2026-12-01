import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-inspect-')), 'test.db')
let route: typeof import('../src/server/handlers/backup/route')
let db: typeof import('@learning-hub/db')
let crypto: typeof import('@learning-hub/core')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  // Pair the owner first so the "no writes" snapshots below do not count its session rows.
  ownerHeaders()
  route = await import('../src/server/handlers/backup/route')
  crypto = await import('@learning-hub/core')
})
const request = (body: unknown, query = 'action=inspect') =>
  Req(`http://localhost/api/backup?${query}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
const payload = {
  version: 1,
  exportedAt: '2026-11-29',
  tables: { decks: [{ id: 1, name: 'private incoming content' }] },
}
// The caller's own session bookkeeping (last-seen stamp) is not backup data, so it is left out;
// every other table must stay byte-identical.
const SESSION_TABLES = new Set([
  'user_sessions',
  'owner_identity',
  'owner_pairings',
  'owner_pairing_failures',
])
const snapshot = () =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(db.backupAll().tables).filter(([name]) => !SESSION_TABLES.has(name)),
    ),
  )
describe('backup inspection endpoint', () => {
  it('inspects without either restore mode and returns count-only no-store metadata', async () => {
    const before = snapshot()
    const response = await route.POST(request(payload, 'action=inspect&mode=replace'))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const body = await response.json()
    expect(body.inspection.incomingRows).toBe(1)
    expect(JSON.stringify(body)).not.toContain('private incoming content')
    expect(snapshot()).toBe(before)
    const merge = await route.POST(request(payload, 'action=inspect&mode=merge'))
    expect(merge.status).toBe(200)
    expect(snapshot()).toBe(before)
  })
  it('decrypts for inspection, returning no plaintext rows and making no writes', async () => {
    const before = snapshot()
    const envelope = await crypto.encryptSyncPayload(JSON.stringify(payload), 'fixture passphrase')
    const response = await route.POST(request({ envelope, passphrase: 'fixture passphrase' }))
    expect(response.status).toBe(200)
    expect(JSON.stringify(await response.json())).not.toContain('private incoming content')
    expect(snapshot()).toBe(before)
    const wrong = await route.POST(request({ envelope, passphrase: 'wrong' }))
    expect(wrong.status).toBe(400)
    expect(wrong.headers.get('cache-control')).toBe('no-store')
    expect(snapshot()).toBe(before)
  })
  it.each([null, { ...payload, version: 99 }, { ...payload, tables: { unknown_secret_name: [] } }])(
    'rejects structural errors before any mutation: %j',
    async (input) => {
      const before = snapshot()
      const response = await route.POST(request(input))
      expect(response.status).toBe(400)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(await response.text()).not.toContain('unknown_secret_name')
      expect(snapshot()).toBe(before)
    },
  )
  it('uses the bounded parser for inspection too', async () => {
    const before = snapshot()
    const response = await route.createBackupPost(10)(request(payload))
    expect(response.status).toBe(413)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(snapshot()).toBe(before)
  })
})
