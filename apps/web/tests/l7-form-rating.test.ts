/**
 * The rating field through the API (RSF-001, spec 14.104).
 *
 * The page and the inbox both depend on what the server accepts and stores:
 * one whole point of the stated scale, an answer that keeps its scale, and a
 * value on another scale refused rather than reinterpreted.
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-rating-')), 'rating.db')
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
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  field: typeof import('@/server/handlers/forms/[id]/fields/[fieldId]/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    field: await import('@/server/handlers/forms/[id]/fields/[fieldId]/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    db: await import('@learning-hub/db'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p-stars', name: 'How was it', type: 'number', config: {}, position: 'a', deletedAt: null },
]

/** A published form with one rating field at `scale`. */
async function makeRatingForm(scale: number) {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-rating')
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-rating',
        workspaceId: 'ws-rating',
        ownerId: ownerActorId(),
        title: 'Feedback',
        properties,
      }),
    ),
  )
  const form = await readJson(created)
  const added = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        post({ propertyId: 'p-stars', propertyType: 'number', label: 'How was it' }),
      ),
    ),
  )
  const edited = await H.field.PATCH(
    Req(
      url(`/api/forms/${form.id}/fields/${added.id}`),
      patch({
        label: 'How was it',
        help: '',
        required: false,
        readOnly: false,
        rules: { scale, shape: 'stars', lowLabel: 'bad', highLabel: 'good' },
      }),
    ),
  )
  expect(edited.status).toBe(200)
  const publishedRes = await H.publish.POST(
    Req(url(`/api/forms/${form.id}/publish`), post({ actorId: ownerActorId() })),
  )
  // A refusal here used to be silent: the fixture read `.publicId` off the refusal body and every
  // test failed later on a 404 built from an empty id.
  expect(publishedRes.status).toBe(200)
  const published = await readJson(publishedRes)
  return {
    formId: form.id as string,
    fieldId: added.id as string,
    publicId: published.publicId as string,
  }
}

describe('the rating field (RSF-001)', () => {
  it('carries its scale to the page, so the row can be drawn', async () => {
    const { publicId } = await makeRatingForm(5)
    const body = await readJson(await H.publicForm.GET(Req(url(`/api/f/${publicId}`))))
    const fields = body.fields as { rules: Record<string, unknown> }[]
    expect(fields[0].rules.scale).toBe(5)
    expect(fields[0].rules.shape).toBe('stars')
    expect(fields[0].rules.highLabel).toBe('good')
  })

  it('stores one point with its scale, and keeps it after the scale changes', async () => {
    const { formId, fieldId, publicId } = await makeRatingForm(5)
    const sent = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [fieldId]: { rating: 4, scale: 5 } }, idempotencyKey: 'rating-key-1' }),
      ),
    )
    expect(sent.status).toBe(201)
    const stored = H.db.listSubmissions(formId).rows[0]
    expect((stored.values as Record<string, unknown>)[fieldId]).toEqual({ rating: 4, scale: 5 })

    // A later scale edit must not reinterpret an answer already sent.
    await H.field.PATCH(
      Req(
        url(`/api/forms/${formId}/fields/${fieldId}`),
        patch({
          label: 'How was it',
          help: '',
          required: false,
          readOnly: false,
          rules: { scale: 10 },
        }),
      ),
    )
    const after = H.db.listSubmissions(formId).rows[0]
    expect((after.values as Record<string, unknown>)[fieldId]).toEqual({ rating: 4, scale: 5 })
  })

  it('refuses an answer on another scale, and a bare number', async () => {
    const { fieldId, publicId } = await makeRatingForm(5)
    const wrongScale = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [fieldId]: { rating: 4, scale: 10 } }, idempotencyKey: 'rating-key-2' }),
      ),
    )
    expect(wrongScale.status).toBe(400)
    const body = await readJson(wrongScale)
    expect((body.errors as Record<string, { code: string }>)[fieldId].code).toBe('rating_scale')

    const bare = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [fieldId]: 4 }, idempotencyKey: 'rating-key-3' }),
      ),
    )
    expect(bare.status).toBe(400)
    expect((await readJson(bare)).errors).toBeTruthy()
  })
})
