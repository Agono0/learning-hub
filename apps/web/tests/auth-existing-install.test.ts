/**
 * L5 upgrade behaviour: an install that already holds workspaces and has no owner session yet.
 * Pins what an existing user meets on the first launch of this build, with no bypass:
 *  - guarded routes answer 401 until the first-run step; nothing is created or adopted by itself;
 *  - a network client cannot run the first-run step, only the app itself (in-process) can;
 *  - one confirmed step pairs the user without a CLI, keeps the existing actor, and their data
 *    stays readable; a second first-run is refused.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// The hub worker marks its own requests; a plain test process cannot, so the mark is simulated by a
// test-only header here. The app never reads a header for this (see in-process-mark.ts).
vi.mock('@/lib/in-process-mark', () => ({
  isInProcess: (req: Request) => req.headers.get('x-test-in-process') === '1',
  markInProcess: (req: Request) => req,
}))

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

  it('a network client cannot run the first-run step', async () => {
    const setup = await import('../src/server/handlers/auth/setup/route')
    const res = await setup.POST(
      new Request('http://localhost/api/auth/setup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ adoptActorId: 'local' }),
      }),
    )
    expect(res.status).toBe(403)
    expect(M.db.getOwnerActorId()).toBeNull()
  })

  it('first-run reports the existing data, and one confirmed step pairs the user without a CLI', async () => {
    const setup = await import('../src/server/handlers/auth/setup/route')
    const inProcess = { 'x-test-in-process': '1' }
    const status = await setup.GET(
      new Request('http://localhost/api/auth/setup', { headers: inProcess }),
    )
    expect(await status.json()).toMatchObject({
      ownerInitialized: false,
      hasExistingData: true,
      preAuthActorId: 'local',
    })
    const done = await setup.POST(
      new Request('http://localhost/api/auth/setup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...inProcess },
        body: JSON.stringify({ adoptActorId: 'local' }),
      }),
    )
    expect(done.status).toBe(201)
    // The owner is the existing actor, not a new one: filed rows keep belonging to them.
    expect(M.db.getOwnerActorId()).toBe('local')
    // The same data is readable, with no cookie and no CLI, from the in-process app.
    const res = await M.workspaces.GET(get(inProcess))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { workspaces: { name: string }[] }
    expect(body.workspaces.map((w) => w.name)).toContain('Thesis notes')
    // A second first-run is refused for good.
    const again = await setup.POST(
      new Request('http://localhost/api/auth/setup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...inProcess },
        body: '{}',
      }),
    )
    expect(again.status).toBe(409)
  })

  it('the browser path stays closed: no session, still 401, even after an owner exists', async () => {
    expect((await M.workspaces.GET(get())).status).toBe(401)
  })
})
