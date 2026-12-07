/**
 * Uploads, rate limit and challenge through the real handlers (bundle 9
 * slice 9b-3: FFM-006, FRS-005 rules 2 to 6).
 */
import { type Body, type RouteModules, routes } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { solveChallenge } from '@learning-hub/core/forms'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-abuse-')), 'forms.db')
// The visitor address is read from X-Forwarded-For only when the install names its proxy.
process.env.LH_TRUSTED_PROXIES = '10.0.0.1'

const url = (p: string) => `http://localhost${p}`
const json = (method: string, body: unknown, headers: Record<string, string> = {}) => ({
  method,
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Body

let H: RouteModules
beforeAll(async () => {
  H = routes({
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    upload: await import('@/server/handlers/f/[publicId]/upload/route'),
    serve: await import('@/server/handlers/forms/uploads/[hash]/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
  })
})

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

async function publishedForm(settings: Record<string, unknown> = {}) {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-a')
  const form = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        json('POST', {
          databaseId: 'db-a',
          workspaceId: 'ws-a',
          ownerId: ownerActorId(),
          title: 'T',
          properties,
        }),
      ),
    ),
  )
  if (Object.keys(settings).length > 0) {
    const patched = await H.formId.PATCH(
      Req(url(`/api/forms/${form.id}`), json('PATCH', { settings })),
    )
    expect(patched.status).toBe(200)
  }
  const field = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        json('POST', { propertyId: 'p1', propertyType: 'text', label: 'Name' }),
      ),
    ),
  )
  const published = await H.publish.POST(
    Req(url(`/api/forms/${form.id}/publish`), json('POST', { actorId: ownerActorId() })),
  )
  // A refusal here used to be silent: the fixture read `.publicId` off the refusal body and every
  // test failed later on a 404 built from an empty id.
  expect(published.status).toBe(200)
  const pub = await readJson(published)
  return {
    formId: form.id as string,
    publicId: pub.publicId as string,
    fieldId: field.id as string,
  }
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]
const b64 = (bytes: number[]) => Buffer.from(bytes).toString('base64')

describe('uploads (FFM-006)', () => {
  it('stages, dedupes, serves with a download disposition and refuses bad files', async () => {
    const { publicId, fieldId } = await publishedForm({ uploads: { maxFileBytes: 1000 } })
    const send = (mime: string, bytes: number[], name = 'a.png') =>
      H.upload.POST(
        Req(
          url(`/api/f/${publicId}/upload`),
          json('POST', { filename: name, mime, dataBase64: b64(bytes) }),
        ),
      )
    const first = await send('image/png', PNG)
    expect(first.status).toBe(201)
    const a = await readJson(first)
    const b = await readJson(await send('image/png', PNG, 'copy.png'))
    expect(b.hash).toBe(a.hash)
    expect(b.uploadId).not.toBe(a.uploadId)
    const served = await H.serve.GET(Req(url(`/api/forms/uploads/${a.hash}`)))
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/png')
    expect(served.headers.get('content-disposition')).toBe('attachment')
    expect(served.headers.get('x-content-type-options')).toBe('nosniff')
    expect((await send('application/pdf', PNG)).status).toBe(400)
    const big = await send('image/png', [...PNG, ...new Array(2000).fill(0)])
    expect((await readJson(big)).limit).toBe(1000)
    expect((await H.serve.GET(Req(url('/api/forms/uploads/nothex')))).status).toBe(404)

    // A submission naming an unknown upload is refused as a whole.
    const bad = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        json('POST', { answers: { [fieldId]: 'x' }, uploadIds: ['nope'] }),
      ),
    )
    expect(bad.status).toBe(400)
    const ok = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        json('POST', { answers: { [fieldId]: 'x' }, uploadIds: [a.uploadId] }),
      ),
    )
    expect(ok.status).toBe(201)
    // The same upload cannot be claimed twice.
    const again = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        json('POST', { answers: { [fieldId]: 'y' }, uploadIds: [a.uploadId] }),
      ),
    )
    expect(again.status).toBe(400)
  })

  it('refuses uploads on a form that did not opt in', async () => {
    const { publicId } = await publishedForm()
    const res = await H.upload.POST(
      Req(
        url(`/api/f/${publicId}/upload`),
        json('POST', { filename: 'a.png', mime: 'image/png', dataBase64: b64(PNG) }),
      ),
    )
    expect(res.status).toBe(400)
  })
})

describe('rate limit and challenge (FRS-005)', () => {
  const ip = { 'x-forwarded-for': '203.0.113.9' }
  it('offers a challenge before the limit and accepts the solved one', async () => {
    const { publicId, fieldId } = await publishedForm()
    const post = (answer: string, extra: Record<string, unknown> = {}) =>
      H.submit.POST(
        Req(
          url(`/api/f/${publicId}/submit`),
          json('POST', { answers: { [fieldId]: answer }, ...extra }, ip),
        ),
      )
    for (let i = 0; i < 5; i++) expect((await post(`a${i}`)).status).toBe(201)
    const gated = await post('a5')
    expect(gated.status).toBe(429)
    const body = await readJson(gated)
    expect(body.challenge).toBeTruthy()
    // The message never names a hidden check, and it was a challenge, not a block.
    const solution = solveChallenge(body.challenge)
    const passed = await post('a5', { challenge: body.challenge, solution })
    expect(passed.status).toBe(201)
    const forged = await post('a6', { challenge: body.challenge, solution: 'nope' })
    expect(forged.status).toBe(429)
  })

  it('refuses an identical body from the same address as a duplicate, generically', async () => {
    const { publicId, fieldId } = await publishedForm()
    const post = () =>
      H.submit.POST(
        Req(
          url(`/api/f/${publicId}/submit`),
          json('POST', { answers: { [fieldId]: 'same' } }, { 'x-forwarded-for': '198.51.100.4' }),
        ),
      )
    expect((await post()).status).toBe(201)
    const dup = await post()
    expect(dup.status).toBe(429)
    expect((await readJson(dup)).error).toBe('The submission could not be accepted')
  })
})
