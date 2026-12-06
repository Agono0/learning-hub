/**
 * The backup route asks for its capability before it reads a byte (#3196 row 4).
 *
 * `POST /api/backup` restores a whole database and asks for `backup.restore`; `GET` exports it and
 * asks for `backup.read`. Nothing proved either line: the only suite that mounted this handler
 * asserted the anonymous 401 and that the owner is not refused, so a dropped capability call would
 * have left the export and the restore open to any key with any scope.
 *
 * Both refusals are driven with a real `mintRestrictedKey` credential. The owner's session is the
 * negative control, so a route that refuses everybody cannot pass by accident.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-cap-')), 'r.db')

let backup: typeof import('../src/server/handlers/backup/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  // The widest key a person can mint that is not an admin one: content read and write, no backup.
  key = mintRestrictedKey(owner, { scopes: ['page:write'] })
  backup = await import('../src/server/handlers/backup/route')
})

const errorCode = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json().catch(() => ({}))) as { code?: string; error?: { code?: string } }
  return body.code ?? body.error?.code
}

describe('GET /api/backup', () => {
  it('refuses a key that does not hold backup.read', async () => {
    const res = await backup.GET(
      new Request('http://localhost:3000/api/backup', { headers: key.headers }),
    )
    expect(res.status).toBe(403)
    expect(await errorCode(res)).toBe('capability_missing')
  })

  it('still answers the owner’s session', async () => {
    const res = await backup.GET(owner.request('/api/backup', { method: 'GET' }))
    expect(res.status).toBe(200)
  })
})

describe('POST /api/backup', () => {
  // The exported POST uses the 64 MiB policy; a small limit keeps the fixture honest and the
  // refusal is asserted before any body is read anyway.
  const post = (init: RequestInit) =>
    backup.createBackupPost(1024)(new Request('http://localhost:3000/api/backup', init))

  it('refuses a key that does not hold backup.restore, before it reads the body', async () => {
    const res = await post({
      method: 'POST',
      headers: { ...key.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ tables: {} }),
    })
    expect(res.status).toBe(403)
    expect(await errorCode(res)).toBe('capability_missing')
  })

  it('does not refuse the owner’s session the same way', async () => {
    const res = await post(owner.request('/api/backup', { method: 'POST', json: { tables: {} } }))
    expect(await errorCode(res)).not.toBe('capability_missing')
  })
})
