/**
 * Note resurfacing routes (spec 05.42 KNW-550, KNW-551). Runs with the owner session and answers 401
 * without one; the day's list is fixed, zero turns it off, and a one tap answer sticks.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'resurface-')), 'db.sqlite')

const DAY = 24 * 60 * 60 * 1000

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  resurface: typeof import('@/server/handlers/resurface/route')
  respond: typeof import('@/server/handlers/resurface/respond/route')
  db: typeof import('@learning-hub/db')
}
const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    resurface: await import('@/server/handlers/resurface/route'),
    respond: await import('@/server/handlers/resurface/respond/route'),
    db: await import('@learning-hub/db'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string) =>
    (await (await H.pages.POST(req(`pages?${scope}`, 'POST', { title, markdown: 'Text' }))).json())
      .page as { id: string; title: string }
  // There is no open tracking in this build, so the pool reads `updated_at`: age the pages by hand.
  const age = (days: number) =>
    H.db
      .getDb()
      .run(
        sql`UPDATE workspace_pages SET updated_at = ${Date.now() - days * DAY} WHERE workspace_id = ${workspace.id}`,
      )
  return { scope, workspaceId: workspace.id as string, make, age }
}

it('401s without an owner session', async () => {
  const { scope, make, age } = await setup('Resurface auth')
  await make('Old one')
  age(60)
  const res = await H.resurface.GET(req(`resurface?${scope}`, 'GET', undefined, {}))
  expect(res.status).toBe(401)
})

it('400s for a count outside 0 to 10 and for an unknown response', async () => {
  const { scope } = await setup('Resurface bad input')
  expect((await H.resurface.GET(req(`resurface?${scope}&count=11`))).status).toBe(400)
  expect((await H.resurface.GET(req(`resurface?${scope}&count=abc`))).status).toBe(400)
  const bad = await H.respond.POST(
    req(`resurface/respond?${scope}`, 'POST', { pageId: 'x', response: 'maybe' }),
  )
  expect(bad.status).toBe(400)
})

it('picks only notes older than 30 days and keeps the same list for the day', async () => {
  const { scope, make, age } = await setup('Resurface picks')
  const fresh = await make('Fresh note')
  await make('Old A')
  await make('Old B')
  age(60)
  // A fresh page stays young even after the sweep, so it is never in the pool.
  await H.db
    .getDb()
    .run(sql`UPDATE workspace_pages SET updated_at = ${Date.now()} WHERE id = ${fresh.id}`)
  const first = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(first.picks).toHaveLength(2)
  expect(first.picks.map((p: { title: string }) => p.title).sort()).toEqual(['Old A', 'Old B'])
  expect(first.picks.map((p: { id: string }) => p.id)).not.toContain(fresh.id)
  const again = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(again.picks.map((p: { id: string }) => p.id)).toEqual(
    first.picks.map((p: { id: string }) => p.id),
  )
  expect(again.day).toBe(first.day)
})

it('keeps daily notes and done notes out by default', async () => {
  const { scope, make, age } = await setup('Resurface filters')
  const daily = await make('Daily 2026-12-01')
  const done = await make('Finished task')
  const plain = await make('Plain old note')
  await H.db
    .getDb()
    .run(
      sql`UPDATE workspace_pages SET properties = ${JSON.stringify({ daily: '2026-12-01' })} WHERE id = ${daily.id}`,
    )
  await H.db
    .getDb()
    .run(
      sql`UPDATE workspace_pages SET properties = ${JSON.stringify({ status: 'done' })} WHERE id = ${done.id}`,
    )
  age(60)
  const res = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  const ids = res.picks.map((p: { id: string }) => p.id)
  expect(ids).toContain(plain.id)
  expect(ids).not.toContain(daily.id)
  expect(ids).not.toContain(done.id)
  expect(res.empty).toBe(false)
})

it('turns resurfacing off at zero', async () => {
  const { scope, make, age } = await setup('Resurface off')
  await make('Old one')
  age(60)
  const off = await (await H.resurface.GET(req(`resurface?${scope}&count=0`))).json()
  expect(off.picks).toEqual([])
})

it('excludes a note on never again, lists it, and undoes it', async () => {
  const { scope, make, age } = await setup('Resurface responses')
  const note = await make('Old one')
  age(60)
  const first = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(first.picks.map((p: { id: string }) => p.id)).toContain(note.id)

  const never = await (
    await H.respond.POST(
      req(`resurface/respond?${scope}`, 'POST', { pageId: note.id, response: 'never' }),
    )
  ).json()
  expect(never.excluded).toBe(true)
  expect(never.excludedNotes.map((n: { title: string }) => n.title)).toContain('Old one')

  // The next day the note is out of the pool.
  await H.db.getDb().run(sql`DELETE FROM resurface_log WHERE workspace_id = ${scope.split('=')[1]}`)
  const nextDay = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(nextDay.picks.map((p: { id: string }) => p.id)).not.toContain(note.id)

  const undo = await (
    await H.respond.POST(
      req(`resurface/respond?${scope}`, 'POST', { pageId: note.id, response: 'undo' }),
    )
  ).json()
  expect(undo.excluded).toBe(false)
  expect(undo.excludedNotes).toEqual([])
  const back = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(back.picks.map((p: { id: string }) => p.id)).toContain(note.id)
})

it('hides a note for 7 days on later', async () => {
  const { scope, make, age } = await setup('Resurface later')
  const note = await make('Old one')
  age(60)
  await H.resurface.GET(req(`resurface?${scope}`))
  const later = await (
    await H.respond.POST(
      req(`resurface/respond?${scope}`, 'POST', { pageId: note.id, response: 'later' }),
    )
  ).json()
  expect(later.snoozedUntil).toBeGreaterThan(Date.now() + 6 * DAY)
  await H.db.getDb().run(sql`DELETE FROM resurface_log WHERE workspace_id = ${scope.split('=')[1]}`)
  const next = await (await H.resurface.GET(req(`resurface?${scope}`))).json()
  expect(next.picks.map((p: { id: string }) => p.id)).not.toContain(note.id)
})
