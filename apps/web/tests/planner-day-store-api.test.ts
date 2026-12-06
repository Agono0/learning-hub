/**
 * The planner day store endpoint (spec 08.05): the three documents the day surfaces mirror to the
 * server, read back parsed, and the keys the client actually maps.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-day-store-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let route: typeof import('../src/server/handlers/planner/day-store/route')

const get = () => route.GET(new Request('http://x/api/planner/day-store'))
const put = (body: unknown) =>
  route.PUT(
    new Request('http://x/api/planner/day-store', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  route = await import('../src/server/handlers/planner/day-store/route')
})

describe('the planner day store', () => {
  it('starts empty rather than with invented defaults', async () => {
    const body = (await (await get()).json()) as { entries: unknown[] }
    expect(body.entries).toEqual([])
  })

  it('reads back exactly the document that was written', async () => {
    const prefs = { enabled: true, from: '22:00', to: '06:00' }
    const written = await put({ key: 'guard', value: prefs })
    expect(written.status).toBe(200)
    const body = (await (await get()).json()) as {
      entries: { key: string; value: unknown; updatedAt?: string }[]
    }
    // The entry also carries `updatedAt`, which the route returns on purpose and
    // `planner-day.ts` compares with its own write before letting the server copy win, so this
    // asserts the document by key rather than demanding the entry have only two properties.
    const guard = body.entries.find((entry) => entry.key === 'guard')
    expect(guard?.value).toEqual(prefs)
    expect(typeof guard?.updatedAt).toBe('string')
  })

  it('writes the same key again instead of adding a second row', async () => {
    await put({ key: 'windows', value: [{ from: '09:00', to: '11:00' }] })
    await put({ key: 'windows', value: [{ from: '10:00', to: '12:00' }] })
    const body = (await (await get()).json()) as { entries: { key: string; value: unknown }[] }
    const windows = body.entries.filter((entry) => entry.key === 'windows')
    expect(windows).toHaveLength(1)
    expect(windows[0].value).toEqual([{ from: '10:00', to: '12:00' }])
  })

  it('refuses a key the client would silently ignore', async () => {
    const res = await put({ key: 'somethingElse', value: 1 })
    expect(res.status).toBe(400)
  })
})
