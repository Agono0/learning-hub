/**
 * Starting a timed attempt (TMF-001 rule 2, spec 14.127).
 *
 * The start is server state: it records the instant the respondent first
 * interacts and hands back the deadline and the disclosure. These cases pin
 * down that an untimed form refuses a start, a timed one hands out a fresh
 * attempt each time, an unknown link answers not-found, and the stated window
 * survives the settings write.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-timed-start-')), 'timed.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const patch = (body: unknown) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  formId: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  start: typeof import('@/server/handlers/f/[publicId]/start/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    start: await import('@/server/handlers/f/[publicId]/start/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

/** A published form with one field, timed when `minutes` is given. */
async function makePublished(minutes: number | null) {
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-timed',
        workspaceId: 'ws-timed',
        ownerId: 'u-timed',
        title: 'Quiz',
        properties,
      }),
    ),
  )
  const form = await readJson(created)
  await H.fields.POST(
    Req(
      url(`/api/forms/${form.id}/fields`),
      post({ propertyId: 'p1', propertyType: 'text', label: 'Your name' }),
    ),
  )
  if (minutes !== null) {
    const timed = await H.formId.PATCH(
      Req(url(`/api/forms/${form.id}`), patch({ timeLimitMinutes: minutes })),
    )
    expect(timed.status).toBe(200)
    expect((await readJson(timed)).timeLimitMinutes).toBe(minutes)
  }
  const published = await H.publish.POST(
    Req(url(`/api/forms/${form.id}/publish`), post({ actorId: 'u-timed' })),
  )
  expect(published.status).toBe(200)
  return (await readJson(published)).publicId as string
}

describe('starting an attempt (TMF-001 rules 1 and 2)', () => {
  it('refuses a start on an untimed form', async () => {
    const publicId = await makePublished(null)
    const res = await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({})))
    expect(res.status).toBe(400)
    expect((await readJson(res)).code).toBe('not_timed')
  })

  it('records the start and hands back the deadline and the disclosure', async () => {
    const publicId = await makePublished(20)
    const res = await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({})))
    expect(res.status).toBe(201)
    expect(res.headers.get('x-robots-tag')).toBe('noindex')
    const body = await readJson(res)
    expect(typeof body.token).toBe('string')
    expect((body.token as string).startsWith('fat.')).toBe(true)
    expect(body.remainingMs).toBe(20 * 60_000)
    expect(body.deadline).toBeTruthy()
    expect(body.disclosure).toEqual({
      minutes: 20,
      atZero: 'submit-current-answers',
      pausable: false,
    })
  })

  it('gives each start its own attempt rather than reusing one clock', async () => {
    const publicId = await makePublished(5)
    const first = await readJson(await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))))
    const second = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    expect(first.token).not.toBe(second.token)
  })

  it('refuses an unknown link and a window outside the stated range', async () => {
    const missing = await H.start.POST(Req(url('/api/f/f_nope/start'), post({})))
    expect(missing.status).toBe(404)

    const created = await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-timed',
          workspaceId: 'ws-timed',
          ownerId: 'u-timed',
          title: 'X',
          properties,
        }),
      ),
    )
    const form = await readJson(created)
    const bad = await H.formId.PATCH(
      Req(url(`/api/forms/${form.id}`), patch({ timeLimitMinutes: 0 })),
    )
    expect(bad.status).toBe(400)
  })
})
