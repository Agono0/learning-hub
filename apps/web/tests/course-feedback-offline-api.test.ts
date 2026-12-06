/**
 * Feedback sent from the offline queue (spec 20.22 LMS-220, LMS-221, LMS-222): the same client id
 * sent twice stores one note and a note already read stays read, a malformed id is refused, the
 * author's response carries the notes side of the unit view, and no course-authoring response
 * carries a rating-shaped field.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { clientIdFrom } from '@learning-hub/core/courses/feedback-queue'
import { findRatingFields } from '@learning-hub/core/courses/feedback-guards'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'course-feedback-offline-')),
  'db.sqlite',
)

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  authoring: typeof import('@/server/handlers/course-authoring/route')
}

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    authoring: await import('@/server/handlers/course-authoring/route'),
  }
})

async function workspace() {
  const created = await (
    await H.workspaces.POST(
      req('workspaces', 'POST', { action: 'create', name: 'Offline feedback' }),
    )
  ).json()
  return created.workspace.id as string
}

const path = (ws: string, rest = '') => `course-authoring?workspaceId=${ws}${rest}`
const id = clientIdFrom(Array.from({ length: 16 }, (_, i) => 7 + i))
const send = (ws: string, over: Record<string, unknown> = {}) =>
  H.authoring.POST(
    req(path(ws), 'POST', {
      action: 'feedback.send',
      courseId: 'course-1',
      unitId: 'unit-1',
      edition: '2026-autumn',
      kind: 'unclear',
      body: 'The second example lost me.',
      clientId: id,
      ...over,
    }),
  )
const mine = async (ws: string) =>
  (await (await H.authoring.GET(req(path(ws, '&view=learner')))).json()).notes as {
    id: string
    state: string
  }[]

it('stores a queued note once when the same client id is sent twice', async () => {
  const ws = await workspace()
  const first = await send(ws)
  expect(first.status).toBe(201)
  expect((await first.json()).note).toMatchObject({ id, state: 'pending', edition: '2026-autumn' })

  const retry = await send(ws, { body: 'Same note, sent again after a timeout.' })
  expect(retry.status).toBe(200)
  const again = await retry.json()
  expect(again.duplicate).toBe(true)
  expect(again.note.body).toBe('The second example lost me.')

  const notes = await mine(ws)
  expect(notes.filter((n) => n.id === id)).toHaveLength(1)
})

it('keeps a note the author has read as read when a retry arrives late', async () => {
  const ws = await workspace()
  await send(ws)
  const read = await H.authoring.POST(
    req(path(ws), 'POST', { action: 'feedback.read', courseId: 'course-1', id }),
  )
  expect(read.status).toBe(200)
  const late = await send(ws)
  expect(late.status).toBe(200)
  expect((await late.json()).note.state).toBe('read')
  expect((await mine(ws)).find((n) => n.id === id)?.state).toBe('read')
})

it('refuses a malformed client id and still refuses a too-long note', async () => {
  const ws = await workspace()
  const bad = await send(ws, { clientId: 'not-an-id' })
  expect(bad.status).toBe(400)
  expect(await mine(ws)).toHaveLength(0)
  const long = await send(ws, { body: 'x'.repeat(1001) })
  expect(long.status).toBe(400)
})

it('still stores a note sent with no client id, under a server id', async () => {
  const ws = await workspace()
  const r = await send(ws, { clientId: undefined })
  expect(r.status).toBe(201)
  expect((await r.json()).note.id).not.toBe(id)
})

it('gives the author the notes side of the unit view, with the window in days and no item figure it does not have', async () => {
  const ws = await workspace()
  await send(ws)
  await send(ws, {
    clientId: clientIdFrom(Array.from({ length: 16 }, (_, i) => 90 + i)),
    unitId: 'unit-2',
    kind: 'error',
  })
  const res = await H.authoring.GET(
    req(path(ws, '&courseId=course-1&edition=2026-autumn&view=author')),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.insight.windowDays).toBe(90)
  expect(body.insight.itemsConnected).toBe(false)
  expect(body.insight.units.map((u: { unitId: string }) => u.unitId).sort()).toEqual([
    'unit-1',
    'unit-2',
  ])
  expect(body.insight.units.every((u: { items: unknown[] }) => u.items.length === 0)).toBe(true)
})

it('returns no rating-shaped field from any course-authoring response', async () => {
  const ws = await workspace()
  await send(ws)
  const responses = [
    await H.authoring.GET(req(path(ws, '&view=learner'))),
    await H.authoring.GET(req(path(ws, '&courseId=course-1&edition=2026-autumn&view=author'))),
    await H.authoring.GET(req(path(ws))),
    await send(ws),
  ]
  for (const r of responses) {
    expect(r.status).toBeLessThan(300)
    expect(findRatingFields(await r.json())).toEqual([])
  }
})

it('keeps a note in its own course when a withdraw or a read names another course', async () => {
  const ws = await workspace()
  await send(ws)
  const read = await H.authoring.POST(
    req(path(ws), 'POST', { action: 'feedback.read', courseId: 'some-other-course', id }),
  )
  expect(read.status).toBe(200)
  const inbox = async (courseId: string) =>
    (
      await (
        await H.authoring.GET(
          req(path(ws, `&courseId=${courseId}&edition=2026-autumn&view=author`)),
        )
      ).json()
    ).inbox as { notes: { id: string }[] }[]
  expect((await inbox('course-1')).flatMap((g) => g.notes.map((n) => n.id))).toEqual([id])
  expect(await inbox('some-other-course')).toEqual([])
})
