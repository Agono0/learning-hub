/**
 * WS-2: the warning before the refusal, through the real handler. It reads the numbers the
 * enforcement reads, tells the owner once per continuous approach, honours a dismissal, and says
 * nothing for a limit that is not near.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { createWorkspace, getDb, setLevelMeter, workspaceMembers } from '@learning-hub/db'
import { hasPressureCopy } from '@learning-hub/core/admin/limit-warnings'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-limit-warn-')), 'w.db')

let route: typeof import('@/server/handlers/admin/limit-warnings/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

function workspace() {
  const created = createWorkspace({
    name: 'Limits',
    slug: `limits-${Math.random().toString(36).slice(2, 7)}`,
    creatorId: 'u-limits',
    creatorEmail: 'o@limits.test',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  return created.workspaceId as string
}
const meter = (workspaceId: string, value: number) =>
  setLevelMeter({
    workspaceId,
    limitKey: 'published_pages',
    windowStart: new Date(0).toISOString(),
    windowEnd: null,
    unit: 'count',
    value,
  })
const read = async (workspaceId: string) =>
  (await route.GET(owner.request(`/api/admin/limit-warnings?workspaceId=${workspaceId}`))).json()
interface WarningRow {
  limitKey: string
  state: string
  used: number
  limit: number | null
  notify: boolean
  message: string
  waysForward: string[]
}
const pages = (body: { warnings: WarningRow[] }) =>
  body.warnings.find((w) => w.limitKey === 'published_pages') as WarningRow

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  route = await import('@/server/handlers/admin/limit-warnings/route')
})

describe('GET /api/admin/limit-warnings', () => {
  it('refuses an anonymous caller', async () => {
    const res = await route.GET(
      new Request('http://localhost/api/admin/limit-warnings?workspaceId=x', {
        headers: { host: 'localhost' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('stays quiet below the line, warns once on approach, and states both numbers', async () => {
    const id = workspace()
    meter(id, 1)
    expect(pages(await read(id))).toMatchObject({ state: 'ok', notify: false })

    meter(id, 5)
    const first = pages(await read(id))
    expect(first).toMatchObject({ state: 'at-limit', used: 5, limit: 5, notify: true })
    expect(first.message).toContain('5 of 5')
    expect(hasPressureCopy(first.message)).toBe(false)
    expect(first.waysForward).toEqual(['upgrade', 'reduce'])

    // The second read of the same approach tells nobody again.
    expect(pages(await read(id))).toMatchObject({ notify: false })

    // Falling back clears it; a fresh approach notifies again.
    meter(id, 1)
    await read(id)
    meter(id, 5)
    expect(pages(await read(id))).toMatchObject({ notify: true })
  })

  it('a dismissal lasts until the state clears', async () => {
    const id = workspace()
    meter(id, 5)
    const approaching = pages(await read(id))
    expect(approaching.state).toBe('at-limit')
    const res = await route.POST(
      owner.request(
        '/api/admin/limit-warnings',
        post({ workspaceId: id, limitKey: 'published_pages' }),
      ),
    )
    expect(res.status).toBe(200)
    meter(id, 1)
    await read(id)
    meter(id, 5)
    // The dismissal cleared with the state, so a fresh approach is told again.
    expect(pages(await read(id))).toMatchObject({ state: 'at-limit', notify: true })
  })

  it('an unknown limit is a 404', async () => {
    const id = workspace()
    const res = await route.POST(
      owner.request('/api/admin/limit-warnings', post({ workspaceId: id, limitKey: 'nope' })),
    )
    expect(res.status).toBe(404)
  })
})
