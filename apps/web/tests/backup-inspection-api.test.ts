import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request, ownerHeaders } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-inspect-')), 'test.db')
let route: typeof import('../src/server/handlers/backup/route')
let db: typeof import('@learning-hub/db')
let crypto: typeof import('@learning-hub/core')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/backup/route')
  crypto = await import('@learning-hub/core')
  ownerHeaders() // pair up front: pairing writes rows, and these tests assert inspection writes none
})
const request = (body: unknown, query = 'action=inspect') =>
  new Request(`http://localhost/api/backup?${query}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
const payload = {
  version: 1,
  exportedAt: '2026-11-29',
  tables: { decks: [{ id: 1, name: 'private incoming content' }] },
}
// Every signed-in request notes activity on its own session row (`user_sessions.last_seen_at`).
// That is session bookkeeping, not backup content, so it is left out; every other table, and the
// number of writes outside it, must stay exactly as it was.
const snapshot = () => {
  const { user_sessions: _sessions, ...tables } = db.backupAll().tables as Record<string, unknown>
  return JSON.stringify({ tables })
}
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
