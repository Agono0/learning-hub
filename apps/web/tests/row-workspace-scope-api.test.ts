/**
 * An id in the request names a row in the caller's workspace, or it names nothing (#7089).
 *
 * Nine handlers load a row by its id and check only the capability: `PATCH`/`DELETE /api/goals/[id]`,
 * `GET /api/goals/[id]/quotes` (and its `POST`/`DELETE`), `PATCH`/`DELETE /api/habits/[id]`,
 * `POST /api/habits/[id]/entries`, `GET /api/habits/[id]/insights`, `PUT`/`DELETE /api/quotes/[id]`,
 * `GET`/`PATCH`/`DELETE /api/ideas/[id]`, `GET /api/images/[id]` and
 * `GET`/`PATCH`/`DELETE /api/palace/[id]`. The capability check passes because the caller really does
 * hold `content.edit` - just in a different workspace, or with no workspace at all while the row
 * names one. The row's own `workspaceId` is what was missing from the decision.
 *
 * The caller in most of these tests is the install owner, whose workspace is `null`. That is the
 * sharp case: the row in `ws-somebody-else` is refused because it names another workspace, and the
 * row with a null workspace is served because a null workspace is the install's own content. The
 * second half matters as much as the first - `sameDeckWorkspace` (`src/server/deck-scope.ts`) says
 * why: `eq(column, null)` compiles and never matches, which is the quiet way to lose a row.
 *
 * These tests were written with the change and have never been run: the lane that produced them runs
 * no vitest. `npx vitest run apps/web/tests/row-workspace-scope-api.test.ts` is the proof.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { images } from '@learning-hub/db/schema/01-content'
import { palaces } from '@learning-hub/db/schema/02-memory-systems'
import { goals, habits, quotes } from '@learning-hub/db/schema/05-human-systems'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-row-workspace-')), 't.db')

const OTHER = 'ws-somebody-else'

let owner: TestOwner
let installGoal: number
let otherGoal: number
let otherHabit: number
let otherQuote: number
let otherImage: number
let installPalace: number
let otherPalace: number

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = getDb()
  const addGoal = (workspaceId: string | null) =>
    db.insert(goals).values({ workspaceId, wish: 'w' }).returning().all()[0]!.id
  const addHabit = (workspaceId: string | null) =>
    db.insert(habits).values({ workspaceId, name: 'h' }).returning().all()[0]!.id
  const addQuote = (workspaceId: string | null) =>
    db
      .insert(quotes)
      .values({ workspaceId, text: 'q', author: 'a', isUserAdded: true })
      .returning()
      .all()[0]!.id
  const addImage = (workspaceId: string | null) =>
    db
      .insert(images)
      .values({ workspaceId, filename: 'f.png', mime: 'image/png' })
      .returning()
      .all()[0]!.id
  const addPalace = (workspaceId: string | null) =>
    db.insert(palaces).values({ workspaceId, name: 'p' }).returning().all()[0]!.id

  installGoal = addGoal(null)
  otherGoal = addGoal(OTHER)
  otherHabit = addHabit(OTHER)
  otherQuote = addQuote(OTHER)
  otherImage = addImage(OTHER)
  installPalace = addPalace(null)
  otherPalace = addPalace(OTHER)
})

const code = async (res: Response) => ((await res.json()) as { code?: string }).code ?? ''

describe('requireRowInCallerWorkspace', () => {
  it('serves a null row to a caller inside a workspace', () => {
    expect(() => requireRowInCallerWorkspace(null, 'ws-a')).not.toThrow()
  })

  it('serves a null row to the install caller', () => {
    expect(() => requireRowInCallerWorkspace(null, null)).not.toThrow()
  })

  it('serves a row in the caller workspace', () => {
    expect(() => requireRowInCallerWorkspace('ws-a', 'ws-a')).not.toThrow()
  })

  it('refuses a row in another workspace', () => {
    expect(() => requireRowInCallerWorkspace(OTHER, 'ws-a')).toThrow()
  })

  it('refuses a workspace row to the install caller, which is what the deck guard does', () => {
    expect(() => requireRowInCallerWorkspace(OTHER, null)).toThrow()
  })
})

describe('PATCH /api/goals/[id]', () => {
  it('refuses a goal in another workspace before it reads the body', async () => {
    const H = await import('@/server/handlers/goals/[id]/route')
    const res = await H.PATCH(owner.request(`/api/goals/${otherGoal}`, { method: 'PATCH', json: {} }))
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('row_not_in_workspace')
  })

  it('edits the install goal, which is the control', async () => {
    const H = await import('@/server/handlers/goals/[id]/route')
    const res = await H.PATCH(
      owner.request(`/api/goals/${installGoal}`, { method: 'PATCH', json: { wish: 'w2' } }),
    )
    expect(res.status).toBe(200)
  })
})

describe('DELETE /api/goals/[id]', () => {
  it('deletes nothing in another workspace', async () => {
    const H = await import('@/server/handlers/goals/[id]/route')
    const res = await H.DELETE(owner.request(`/api/goals/${otherGoal}`, { method: 'DELETE' }))
    expect(res.status).toBe(403)
    expect(getDb().select().from(goals).all().some((r) => r.id === otherGoal)).toBe(true)
  })
})

describe('GET /api/goals/[id]/quotes', () => {
  it('refuses the pins of a goal in another workspace', async () => {
    const H = await import('@/server/handlers/goals/[id]/quotes/route')
    const res = await H.GET(owner.request(`/api/goals/${otherGoal}/quotes`))
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('row_not_in_workspace')
  })
})

describe('GET /api/habits/[id]/insights', () => {
  it('refuses the insights of a habit in another workspace', async () => {
    const H = await import('@/server/handlers/habits/[id]/insights/route')
    const res = await H.GET(owner.request(`/api/habits/${otherHabit}/insights?tzOffset=0`))
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('row_not_in_workspace')
  })
})

describe('PUT /api/quotes/[id]', () => {
  it('refuses a quote in another workspace', async () => {
    const H = await import('@/server/handlers/quotes/[id]/route')
    const res = await H.PUT(
      owner.request(`/api/quotes/${otherQuote}`, { method: 'PUT', json: { hidden: true } }),
    )
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('row_not_in_workspace')
  })
})

describe('GET /api/images/[id]', () => {
  it('refuses an image in another workspace before it touches the store', async () => {
    const H = await import('@/server/handlers/images/[id]/route')
    const res = await H.GET(owner.request(`/api/images/${otherImage}`))
    expect(res.status).toBe(403)
  })
})

describe('GET /api/palace/[id]', () => {
  it('refuses a palace in another workspace', async () => {
    const H = await import('@/server/handlers/palace/[id]/route')
    const res = await H.GET(owner.request(`/api/palace/${otherPalace}`))
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('row_not_in_workspace')
  })

  it('reads the install palace, which is the control', async () => {
    const H = await import('@/server/handlers/palace/[id]/route')
    const res = await H.GET(owner.request(`/api/palace/${installPalace}`))
    expect(res.status).toBe(200)
  })
})
