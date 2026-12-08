/**
 * /api/search/saved/run and the monthly cap (spec 09 COL-435, USE-001).
 *
 * The point of the second case is not that the 201st run is refused - it is that the refusal leaves
 * the counter where it was. A cap that refuses and counts is a cap that runs out twice as fast.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-saved-run-quota-')), 'db.sqlite')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
const json = { 'content-type': 'application/json' }

let saved: typeof import('@/server/handlers/search/saved/route')
let run: typeof import('@/server/handlers/search/saved/run/route')
let runsRepo: typeof import('@learning-hub/db/repos/saved-search-runs')
let db: typeof import('@learning-hub/db')
let workspaceId: string
const NAME = 'Fractions'

beforeAll(async () => {
  db = await import('@learning-hub/db')
  saved = await import('@/server/handlers/search/saved/route')
  run = await import('@/server/handlers/search/saved/run/route')
  runsRepo = await import('@learning-hub/db/repos/saved-search-runs')
  workspaceId = db.createPageWorkspace('Saved runs', db.db).id
  await saved.POST(
    authed('http://localhost/api/search/saved', {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ workspaceId, name: NAME, query: 'fractions', scope: 'all' }),
    }),
  )
})

const postRun = (name = NAME) =>
  run.POST(
    authed('http://localhost/api/search/saved/run', {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ workspaceId, name }),
    }),
  )

const count = () => runsRepo.countSavedSearchRunsSince(workspaceId, 0)

describe('the monthly saved-search run cap', () => {
  it('allows a run under the cap and counts it', async () => {
    const before = count()
    const res = await postRun()
    const body = (await res.json()) as { ok: boolean; remaining: number | null }
    expect(res.status).toBe(200)
    expect(body.ok).toBe(true)
    expect(count()).toBe(before + 1)
  })

  it('refuses at the cap and does not move the counter', async () => {
    const now = Date.now()
    while (count() < 200)
      runsRepo.recordSavedSearchRun({ workspaceId, actorId: 'owner', name: NAME, at: now })
    const atCap = count()
    expect(atCap).toBeGreaterThanOrEqual(200)

    const res = await postRun()
    const body = (await res.json()) as { ok: boolean; code: string; remaining: number }
    expect(res.status).toBe(429)
    expect(body.ok).toBe(false)
    expect(body.code).toBe('collab.search.saved.runsCap')
    expect(body.remaining).toBe(0)
    expect(count()).toBe(atCap)
  })

  it('answers 404 for a saved search that does not exist', async () => {
    expect((await postRun('Nothing here')).status).toBe(404)
  })
})
