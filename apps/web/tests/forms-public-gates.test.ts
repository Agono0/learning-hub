/**
 * Upload and start follow the same phase as the public read and submit: a form that is not open
 * yet answers like an unknown link, and a form closed by date refuses an upload with 410.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pubgates-')), 'gates.db')

const url = (p: string) => `http://audit.test${p}`
const owner = (p: string, body?: unknown) =>
  new Request(url(p), {
    ...(body === undefined ? {} : { method: 'POST' }),
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

type Store = typeof import('@learning-hub/db')
type H = {
  forms: typeof import('@/server/handlers/forms/route')
  form: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  embed: typeof import('@/server/handlers/forms/[id]/embed/route')
  publicEmbed: typeof import('@/server/handlers/f/[publicId]/embed/route')
  upload: typeof import('@/server/handlers/f/[publicId]/upload/route')
  start: typeof import('@/server/handlers/f/[publicId]/start/route')
  submitPlain: typeof import('@/server/handlers/f/[publicId]/submit-plain/route')
}

let store: Store
let h: H
let formId = ''
let publicId = ''

beforeAll(async () => {
  // The route checks the caller's seat in the form's workspace, and an id with no row behind it
  // answers the same 404 a missing form gets, so the id this file names is seated first.
  seatWorkspace('ws-emb')
  store = await import('@learning-hub/db')
  h = {
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    embed: await import('@/server/handlers/forms/[id]/embed/route'),
    publicEmbed: await import('@/server/handlers/f/[publicId]/embed/route'),
    upload: await import('@/server/handlers/f/[publicId]/upload/route'),
    start: await import('@/server/handlers/f/[publicId]/start/route'),
    submitPlain: await import('@/server/handlers/f/[publicId]/submit-plain/route'),
  }
  const created = await h.forms.POST(
    owner('/api/forms', {
      databaseId: 'db-emb',
      workspaceId: 'ws-emb',
      ownerId: ownerActorId(),
      title: 'Survey',
      properties: [
        { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
      ],
    }),
  )
  formId = ((await created.json()) as { id: string }).id
  await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  const pub = await h.publish.POST(
    owner(`/api/forms/${formId}/publish`, { actorId: ownerActorId() }),
  )
  // A refusal here used to be silent: the suite read `.publicId` off the refusal body and failed
  // twenty lines later on a 404 built from an empty id. The status is asserted where the call is.
  expect(pub.status).toBe(200)
  publicId = ((await pub.json()) as { publicId: string }).publicId
})

const ctx = () => ({ params: Promise.resolve({ publicId }) }) as never
const upload = () =>
  new Request(url(`/api/f/${publicId}/upload`), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ filename: 'a.txt', mime: 'text/plain', dataBase64: 'aGk=' }),
  })
const start = () => new Request(url(`/api/f/${publicId}/start`), { method: 'POST' })

describe('upload and start follow the form phase', () => {
  it('answers like an unknown link before a scheduled form opens', async () => {
    const f = store.getFormByPublicId(publicId)!
    store.updateForm(f.id, { opensAt: new Date(Date.now() + 86_400_000).toISOString() })
    expect((await h.upload.POST(upload(), ctx())).status).toBe(404)
    expect((await h.start.POST(start(), ctx())).status).toBe(404)
    store.updateForm(f.id, { opensAt: null })
  })

  it('refuses an upload with 410 once the form closed by date', async () => {
    const f = store.getFormByPublicId(publicId)!
    store.updateForm(f.id, { closesAt: new Date(Date.now() - 1000).toISOString() })
    const res = await h.upload.POST(upload(), ctx())
    expect(res.status).toBe(410)
    store.updateForm(f.id, { closesAt: null })
  })

  it('still reaches the form rules on an open form', async () => {
    // Not scheduled and not closed: the gate lets it through to the next check (no uploads set).
    const res = await h.upload.POST(upload(), ctx())
    expect(res.status).toBe(400)
  })
})
