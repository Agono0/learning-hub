/**
 * The welcome screen through the API (WSC-001, spec 14.93).
 *
 * The page only draws what the server decided to send: the screen when the
 * owner turned it on and it says something, nothing when it would be a click
 * of friction, and a response is still a response, never a screen view.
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-welcome-')), 'welcome.db')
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
  responses: typeof import('@/server/handlers/forms/[id]/responses/route')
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
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
  { id: 'p2', name: 'Note', type: 'text', config: {}, position: 'b', deletedAt: null },
]

/** A published form with `questionCount` fields and the given welcome screen. */
async function makeForm(questionCount: number, welcome: Record<string, unknown> | null) {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-welcome')
  const created = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-welcome',
          workspaceId: 'ws-welcome',
          ownerId: ownerActorId(),
          title: 'Signup',
          properties,
        }),
      ),
    ),
  )
  const formId = created.id as string
  const fieldIds: string[] = []
  for (const property of properties.slice(0, questionCount)) {
    const field = await readJson(
      await H.fields.POST(
        Req(
          url(`/api/forms/${formId}/fields`),
          post({ propertyId: property.id, propertyType: 'text', label: property.name }),
        ),
      ),
    )
    fieldIds.push(field.id as string)
  }
  if (welcome) {
    const saved = await H.formId.PATCH(
      Req(url(`/api/forms/${formId}`), patch({ settings: { welcome } })),
    )
    expect(saved.status).toBe(200)
  }
  const publishedRes = await H.publish.POST(
    Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
  )
  // A refusal here used to be silent: the fixture read `.publicId` off the refusal body and every
  // test failed later on a 404 built from an empty id.
  expect(publishedRes.status).toBe(200)
  const published = await readJson(publishedRes)
  return { formId, publicId: published.publicId as string, fieldIds }
}

describe('the welcome screen (WSC-001)', () => {
  it('travels with the definition when the owner turned it on', async () => {
    const { publicId } = await makeForm(2, {
      enabled: true,
      title: 'Before you start',
      body: 'Two questions, a minute.',
      imageId: null,
      buttonLabel: 'Begin',
    })
    const body = await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))
    expect(body.welcome).toEqual({
      enabled: true,
      title: 'Before you start',
      body: 'Two questions, a minute.',
      imageId: null,
      buttonLabel: 'Begin',
    })
  })

  it('is absent when it is off, and when it would say nothing', async () => {
    const off = await makeForm(2, null)
    const offBody = await readJson(await H.publicForm.GET(Req(url(`/api/f/${off.publicId}`))))
    expect(offBody.welcome).toBeNull()

    const empty = await makeForm(2, {
      enabled: true,
      title: '  ',
      body: '',
      imageId: null,
      buttonLabel: '',
    })
    const emptyBody = await readJson(await H.publicForm.GET(Req(url(`/api/f/${empty.publicId}`))))
    expect(emptyBody.welcome).toBeNull()
  })

  it('never becomes a question: the inbox counts responses, not the screen', async () => {
    const { formId, publicId, fieldIds } = await makeForm(2, {
      enabled: true,
      title: 'Before you start',
      body: '',
      imageId: null,
      buttonLabel: '',
    })
    const before = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect((before.rows as unknown[]).length).toBe(0)

    const sent = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [fieldIds[0]]: 'Aisha' }, idempotencyKey: 'welcome-key-1' }),
      ),
    )
    expect(sent.status).toBe(201)
    const after = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect((after.rows as unknown[]).length).toBe(1)
  })
})

describe('the estimate (FTE-001)', () => {
  it('travels with the definition in the reader language, and clears when removed', async () => {
    const { formId, publicId } = await makeForm(2, {
      enabled: true,
      title: 'Before you start',
      body: '',
      imageId: null,
      buttonLabel: '',
    })
    const saved = await H.formId.PATCH(
      Req(
        url(`/api/forms/${formId}`),
        patch({
          settings: {
            timeEstimate: {
              bucket: 'five',
              labels: { en: 'About 5 minutes', ar: 'حوالي ٥ دقائق' },
            },
          },
        }),
      ),
    )
    expect(saved.status).toBe(200)
    const withEstimate = await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))
    expect(withEstimate.timeEstimate).toBe('About 5 minutes')

    await H.formId.PATCH(
      Req(url(`/api/forms/${formId}`), patch({ settings: { timeEstimate: null } })),
    )
    const after = await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))
    expect(after.timeEstimate).toBeNull()
  })
})
