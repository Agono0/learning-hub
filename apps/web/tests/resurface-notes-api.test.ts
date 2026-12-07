/**
 * /api/resurface/notes against an isolated database: the real handler, the real `requirePrincipal`,
 * and the learner's own record in `learner_study_state` (surface `resurface-notes`).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, seatOwnerIn, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-resurface-notes-')), 'api.db')

const WORKSPACE = '1a2b3c4d5e6f708192a3b4c5d6e7f809'

let handler: typeof import('@/server/handlers/resurface/notes/route')
let owner: TestOwner

beforeAll(async () => {
  handler = await import('@/server/handlers/resurface/notes/route')
  owner = await makeTestOwner()
  await seatOwnerIn(WORKSPACE)
})

const url = `/api/resurface/notes?workspaceId=${WORKSPACE}`
const get = async () => handler.GET(owner.request(url))
const put = async (json: unknown) => handler.PUT(owner.request(url, { method: 'PUT', json }))

interface Body {
  learnerId: string
  day: string | null
  picks: unknown[]
  excluded: string[]
  state: { answers: Record<string, { excluded: boolean; snoozedUntil: number | null }> }
  revision: number
}

describe('/api/resurface/notes', () => {
  it('reads an empty record before the first save, with the learner its own', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = (await res.json()) as Body
    expect(body.learnerId).toBe(owner.actorId)
    expect(body.day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(body.picks).toEqual([])
    expect(body.revision).toBe(1)
  })

  it('hides a note for a week on "later", excludes it on "never", and undo clears both', async () => {
    const before = (await (await get()).json()) as Body
    const later = await put({ baseRevision: before.revision, pageId: 'page-1', response: 'later' })
    expect(later.status).toBe(200)
    const afterLater = (await later.json()) as Body
    expect(afterLater.state.answers['page-1']?.excluded).toBe(false)
    expect(afterLater.state.answers['page-1']?.snoozedUntil).toBeGreaterThan(Date.now())
    expect(afterLater.excluded).toContain('page-1')

    const never = await put({
      baseRevision: afterLater.revision,
      pageId: 'page-2',
      response: 'never',
    })
    const afterNever = (await never.json()) as Body
    expect(afterNever.state.answers['page-2']?.excluded).toBe(true)
    expect(afterNever.excluded).toContain('page-2')

    const undo = await put({
      baseRevision: afterNever.revision,
      pageId: 'page-2',
      response: 'undo',
    })
    const afterUndo = (await undo.json()) as Body
    expect(afterUndo.state.answers['page-2']).toBeUndefined()
    expect(afterUndo.excluded).not.toContain('page-2')
  })

  it('refuses a write from a stale revision and hands back the stored record', async () => {
    const body = (await (await get()).json()) as Body
    const stale = await put({
      baseRevision: body.revision - 1,
      pageId: 'page-3',
      response: 'never',
    })
    expect(stale.status).toBe(409)
    const conflict = (await stale.json()) as { code?: string; detail?: { revision?: number } }
    expect(conflict.code).toBe('revision_conflict')
    expect(conflict.detail?.revision).toBe(body.revision)
  })

  it('keys the record by the learner, not by the workspace', async () => {
    const { getStudyState } = await import('@learning-hub/db')
    expect(getStudyState(owner.actorId, 'resurface-notes').revision).toBeGreaterThan(0)
    expect(getStudyState('actor-someone-else', 'resurface-notes').revision).toBe(0)
  })
})
