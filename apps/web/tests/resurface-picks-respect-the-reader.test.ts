/**
 * The day's resurfaced notes are a list of titles on someone's home screen, so they are drawn only
 * from pages that person may open, and a pick whose page is no longer open to them is not handed out
 * even though the day's list was fixed earlier.
 *
 * Driven through the handler with a real member session, a deny row on one page, the install owner as
 * the control that the pages are eligible and the route works, and a trash after the list was fixed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  addPageWorkspaceMember,
  getDb,
  issueMemberSession,
  setPageGrant,
  workspacePages,
} from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-resurface-reader-')), 'db.sqlite')

const url = (p: string) => `http://localhost${p}`
const ownerReq = (p: string) => new Request(url(p), { headers: ownerHeaders() })

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  notes: typeof import('@/server/handlers/resurface/notes/route')
}

let H: Handlers
let W = ''
let openPage = ''
let deniedPage = ''

const memberReq = (token: string, p: string) =>
  new Request(url(p), {
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    notes: await import('@/server/handlers/resurface/notes/route'),
  }
  const created = await H.workspaces.POST(
    new Request(url('/api/workspaces'), {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'create', name: 'Resurface' }),
    }),
  )
  W = ((await created.json()) as { workspace: { id: string } }).workspace.id
  const make = async (title: string) => {
    const made = await H.pages.POST(
      new Request(url(`/api/pages?workspaceId=${W}`), {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ title, markdown: `body of ${title}` }),
      }),
    )
    return ((await made.json()) as { page: { id: string } }).page.id
  }
  openPage = await make('Open note')
  deniedPage = await make('Denied note')
  // A pick is drawn from notes untouched for a while (KNW-550), so both pages are aged past the gap.
  const long = Date.now() - 30 * 24 * 60 * 60 * 1000
  const db = getDb()
  for (const id of [openPage, deniedPage])
    db.update(workspacePages).set({ updatedAt: long }).where(eq(workspacePages.id, id)).run()
})

it('hands a member only the picks whose page they can open, and drops one whose page is gone', async () => {
  const actor = 'actor_resurface_reader'
  addPageWorkspaceMember({ workspaceId: W, principalId: actor, role: 'viewer' })
  setPageGrant({ pageId: deniedPage, principalId: actor, level: 'view', effect: 'deny' })
  const { token } = issueMemberSession({ workspaceId: W, principalId: actor })
  const path = `/api/resurface/notes?workspaceId=${W}&count=3`

  const first = await H.notes.GET(memberReq(token, path))
  expect(first.status).toBe(200)
  const day = (await first.json()) as {
    picks: { id: string; title: string }[]
    state: { picks: { id: string }[] }
  }
  expect(day.picks.map((pick) => pick.id)).toContain(openPage)
  expect(day.picks.map((pick) => pick.id)).not.toContain(deniedPage)
  expect(day.picks.map((pick) => pick.title)).not.toContain('Denied note')
  expect(day.state.picks.map((pick) => pick.id)).not.toContain(deniedPage)

  // The owner is not denied and is not the member, so the pages are eligible and the route works.
  const owner = (await (await H.notes.GET(ownerReq(path))).json()) as { picks: { id: string }[] }
  expect(owner.picks.map((pick) => pick.id)).toContain(deniedPage)

  // The day's list is fixed; a page trashed after it was fixed is still not a title to hand out.
  getDb()
    .update(workspacePages)
    .set({ deletedAt: Date.now() })
    .where(eq(workspacePages.id, openPage))
    .run()
  const second = (await (await H.notes.GET(memberReq(token, path))).json()) as {
    picks: { id: string }[]
    state: { picks: { id: string }[] }
  }
  expect(second.picks.map((pick) => pick.id)).not.toContain(openPage)
  expect(second.state.picks.map((pick) => pick.id)).not.toContain(openPage)
})
