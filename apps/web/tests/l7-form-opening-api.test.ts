/**
 * The scheduled opening moment, end to end (SOP-001, SOP-002, spec 14.50).
 *
 * Drives the real handlers against a temp SQLite database: set the moment from
 * an owner clock reading plus a zone, publish, read the public link (it answers
 * the pre-opening page and no questions), try to submit (refused by the server,
 * not by a hidden button), then clear the moment and watch the same link turn
 * into the form. Opening and closing are checked to stay independent.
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-form-opening-')), 'opening.db')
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
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

/** A form with one field, not published yet: the moment is set before publishing. */
async function makeForm() {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-opening')
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-opening',
        workspaceId: 'ws-opening',
        ownerId: ownerActorId(),
        title: 'Autumn intake',
        properties,
      }),
    ),
  )
  expect(created.status).toBe(201)
  const form = await readJson(created)
  const field = await H.fields.POST(
    Req(
      url(`/api/forms/${form.id}/fields`),
      post({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
    ),
  )
  expect(field.status).toBe(201)
  const nameField = await readJson(field)
  return { formId: form.id as string, nameFieldId: nameField.id as string }
}

async function publish(formId: string): Promise<string> {
  const res = await H.publish.POST(
    Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
  )
  expect(res.status).toBe(200)
  return (await readJson(res)).publicId as string
}

/** A moment that is always in the future, so the test never depends on the clock. */
function futureWallClock(daysAhead = 3): string {
  const at = new Date(Date.now() + daysAhead * 86_400_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}T09:00`
}

describe('setting the moment (SOP-001 rule 1)', () => {
  it('stores the instant and the zone the owner stated, and reads it back', async () => {
    const { formId } = await makeForm()
    const wallClock = futureWallClock()
    const res = await H.formId.PATCH(
      Req(url(`/api/forms/${formId}`), patch({ opening: { wallClock, timezone: 'Africa/Cairo' } })),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.opensAtTz).toBe('Africa/Cairo')
    // Cairo is UTC+2 in winter, so 09:00 there is 07:00 UTC.
    expect((body.opensAt as string).endsWith('T07:00:00.000Z')).toBe(true)
  })

  it('refuses an unknown zone, a past moment and a window that cannot open', async () => {
    const { formId } = await makeForm()
    const zone = await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({ opening: { wallClock: futureWallClock(), timezone: 'Mars/Olympus' } }),
      ),
    )
    expect(zone.status).toBe(400)
    expect((await readJson(zone)).code).toBe('invalid_timezone')

    const past = await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({ opening: { wallClock: '2020-01-01T09:00', timezone: 'Africa/Cairo' } }),
      ),
    )
    expect(past.status).toBe(400)
    expect((await readJson(past)).code).toBe('opening_in_past')

    // A closing moment before the opening moment would open and shut at once.
    const order = await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({
          opening: { wallClock: futureWallClock(5), timezone: 'Africa/Cairo' },
          closesAt: new Date(Date.now() + 86_400_000).toISOString(),
        }),
      ),
    )
    expect(order.status).toBe(400)
    expect((await readJson(order)).code).toBe('window_order')
  })
})

describe('the pre-opening page and the refusal (SOP-001 rule 2, SOP-002 rules 1 and 2)', () => {
  it('answers with the moment and no questions, and refuses the submit', async () => {
    const { formId, nameFieldId } = await makeForm()
    await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({ opening: { wallClock: futureWallClock(), timezone: 'Africa/Cairo' } }),
      ),
    )
    const publicId = await publish(formId)

    const res = await H.publicForm.GET(Req(url(`/api/f/${publicId}`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('x-robots-tag')).toBe('noindex')
    const body = await readJson(res)
    expect(body.state).toBe('scheduled')
    expect(body.title).toBe('Autumn intake')
    expect(body.timezone).toBe('Africa/Cairo')
    expect(typeof body.openingText).toBe('string')
    expect((body.openingText as string).length).toBeGreaterThan(0)
    // Never the questions (rule 1) and never the workspace or database names.
    expect(body.fields).toBeUndefined()
    expect(JSON.stringify(body)).not.toContain('ws-opening')
    expect(JSON.stringify(body)).not.toContain('db-opening')

    // Rule 2: the refusal is the server's, so the API finds it too.
    const submit = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: 'Aisha' } })),
    )
    expect(submit.status).toBe(409)
    const refused = await readJson(submit)
    expect(refused.code).toBe('not_open')
    expect(refused.opensAt).toBeTruthy()
  })

  it('opens on publish again when the moment is cleared', async () => {
    const { formId, nameFieldId } = await makeForm()
    await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({ opening: { wallClock: futureWallClock(), timezone: 'Africa/Cairo' } }),
      ),
    )
    const publicId = await publish(formId)
    expect((await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))).state).toBe(
      'scheduled',
    )

    const cleared = await H.formId.PATCH(Req(url(`/api/forms/${formId}`), patch({ opening: null })))
    expect(cleared.status).toBe(200)
    const clearedBody = await readJson(cleared)
    expect(clearedBody.opensAt).toBeNull()
    expect(clearedBody.opensAtTz).toBeNull()

    const open = await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))
    expect(open.state).toBe('published')
    expect((open.fields as unknown[]).length).toBe(1)

    const submit = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: 'Aisha' } })),
    )
    expect(submit.status).toBe(201)
  })

  it('keeps a closing rule working on its own while the opening waits', async () => {
    const { formId } = await makeForm()
    const res = await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({
          opening: { wallClock: futureWallClock(2), timezone: 'Africa/Cairo' },
          maxResponses: 5,
        }),
      ),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.maxResponses).toBe(5)
    expect(body.opensAt).toBeTruthy()
    const publicId = await publish(formId)
    // The opening still decides the page: a response limit never opens it early.
    expect((await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))).state).toBe(
      'scheduled',
    )
  })
})
