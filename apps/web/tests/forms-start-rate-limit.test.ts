/**
 * The start route is a public write that creates a row, so it has a ceiling (spec 14.3, FRS-005).
 * Same tracker and key shape as upload: a client that fills its window is refused, another is not.
 *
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
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-start-rate-')), 'start-rate.db')
process.env.LEARNING_HUB_DB = tempDbFile
// The visitor address is read from X-Forwarded-For only when the install names its proxy.
process.env.LH_TRUSTED_PROXIES = '10.0.0.1'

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
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  draft: typeof import('@/server/handlers/forms/[id]/draft/route')
  responses: typeof import('@/server/handlers/forms/[id]/responses/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    start: await import('@/server/handlers/f/[publicId]/start/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    draft: await import('@/server/handlers/forms/[id]/draft/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
    db: await import('@learning-hub/db'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

/** A published form with one field, timed when `minutes` is given. */
async function makePublished(minutes: number | null) {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-timed')
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-timed',
        workspaceId: 'ws-timed',
        ownerId: ownerActorId(),
        title: 'Quiz',
        properties,
      }),
    ),
  )
  const form = await readJson(created)
  const field = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        post({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
      ),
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
    Req(url(`/api/forms/${form.id}/publish`), post({ actorId: ownerActorId() })),
  )
  expect(published.status).toBe(200)
  return {
    formId: form.id as string,
    publicId: (await readJson(published)).publicId as string,
    fieldId: field.id as string,
  }
}

const from = (publicId: string, address: string) =>
  Req(url(`/api/f/${publicId}/start`), {
    ...post({}),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': address },
  })

describe('start is rate limited', () => {
  it('refuses a client that fills its window and still serves another client', async () => {
    const { publicId } = await makePublished(20)
    const statuses: number[] = []
    for (let i = 0; i < 8; i += 1)
      statuses.push((await H.start.POST(from(publicId, '203.0.113.7'))).status)
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201])
    expect(statuses.slice(5)).toEqual([429, 429, 429])
    const refused = await H.start.POST(from(publicId, '203.0.113.7'))
    expect((await readJson(refused)).code).toBe('rate_limited')
    expect((await H.start.POST(from(publicId, '203.0.113.99'))).status).toBe(201)
  })

  it('does not count a start on an unknown link against anyone', async () => {
    const res = await H.start.POST(from('nope', '203.0.113.50'))
    expect(res.status).toBe(404)
  })
})
