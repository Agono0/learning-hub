/**
 * L5 upgrade behaviour: an install that already holds workspaces and has no owner session yet.
 * Pins what an existing user meets on the first launch of this build, with no bypass:
 *  - guarded routes answer 401 until someone pairs (nothing is created or adopted by itself);
 *  - the data is untouched by that refusal;
 *  - after the explicit pairing step the same data is readable with the new session.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-existing-')), 'existing.db')

type Modules = {
  workspaces: typeof import('../src/server/handlers/workspaces/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

function get(headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/workspaces', { headers })
}

describe('existing install, no session yet', () => {
  beforeAll(async () => {
    const db = await import('@learning-hub/db')
    await db.initDb({ path: process.env.LEARNING_HUB_DB })
    db.createPageWorkspace('Thesis notes')
    M = { workspaces: await import('../src/server/handlers/workspaces/route'), db }
  })

  it('answers 401 and creates no owner by itself', async () => {
    const res = await M.workspaces.GET(get())
    expect(res.status).toBe(401)
    expect(M.db.getOwnerActorId()).toBeNull()
  })

  it('keeps the existing workspace intact and readable after explicit pairing', async () => {
    const issued = M.db.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const r = M.db.redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'test' })
    if (!r.ok) throw new Error('pairing failed')
    const res = await M.workspaces.GET(
      get({
        cookie: `lh_session=${encodeURIComponent(r.token)}`,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { workspaces: { name: string }[] }
    expect(body.workspaces.map((w) => w.name)).toContain('Thesis notes')
  })
})
