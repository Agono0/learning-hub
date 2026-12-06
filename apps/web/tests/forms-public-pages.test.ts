/**
 * Public form pages (plain, embed, one question) and what they must not show a stranger: no
 * question before a scheduled form opens, no raw id or title in markup, a not-found for a bad
 * escape, and a cap on a plain post. Driven against a temp SQLite database.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pubaudit-')), 'audit.db')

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
  submitPlain: typeof import('@/server/handlers/f/[publicId]/submit-plain/route')
}

let store: Store
let h: H
let formId = ''
let publicId = ''
let nameField = ''

beforeAll(async () => {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-emb')
  store = await import('@learning-hub/db')
  h = {
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    embed: await import('@/server/handlers/forms/[id]/embed/route'),
    publicEmbed: await import('@/server/handlers/f/[publicId]/embed/route'),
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
  const field = await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  nameField = ((await field.json()) as { id: string }).id
  const pub = await h.publish.POST(
    owner(`/api/forms/${formId}/publish`, { actorId: ownerActorId() }),
  )
  // A refusal here used to be silent: the suite read `.publicId` off the refusal body and failed
  // later on a 404 built from an empty id. The status is asserted where the call is.
  expect(pub.status).toBe(200)
  publicId = ((await pub.json()) as { publicId: string }).publicId
})

describe('public form pages hide what the JSON read hides', () => {
  it('shows no question on a scheduled form, on the plain, embed or one-question page', async () => {
    const f = store.getFormByPublicId(publicId)!
    store.updateForm(f.id, { opensAt: new Date(Date.now() + 86_400_000).toISOString() })
    const ctx = { params: Promise.resolve({ publicId }) }
    const plain = await (
      await import('@/server/handlers/f/[publicId]/plain/route')
    ).GET(new Request(url(`/api/f/${publicId}/plain`)), ctx as never)
    expect(plain.status).toBe(404)
    expect(await plain.text()).not.toContain('Your name')
    const embed = await h.publicEmbed.GET(
      new Request(url(`/api/f/${publicId}/embed`)),
      ctx as never,
    )
    expect(await embed.text()).not.toContain('Your name')
    const one = await (
      await import('@/server/handlers/f/[publicId]/q/[fieldId]/route')
    ).GET(new Request(url(`/api/f/${publicId}/q/${nameField}`)), ctx as never)
    expect(await one.text()).not.toContain('Your name')
    store.updateForm(f.id, { opensAt: null })
  })

  it('never puts an unknown id from the URL into the page as markup', async () => {
    const evil = encodeURIComponent(
      'x"><meta http-equiv="refresh" content="0;url=https://evil.example">',
    )
    const res = await h.publicEmbed.GET(new Request(url(`/api/f/${evil}/embed`)), {
      params: Promise.resolve({ publicId: evil }),
    } as never)
    const body = await res.text()
    expect(res.status).toBe(404)
    expect(body).not.toContain('<meta http-equiv')
    expect(body).not.toContain('<meta http-equiv="refresh')
  })

  it('answers a malformed escape in the id with a not-found, not a 500', async () => {
    const res = await h.publicEmbed.GET(new Request(url('/api/f/%E0%A4%A/embed')), {
      params: Promise.resolve({ publicId: '%E0%A4%A' }),
    } as never)
    expect(res.status).toBe(404)
  })

  it('refuses an oversized plain post', async () => {
    const res = await h.submitPlain.POST(
      new Request(url(`/api/f/${publicId}/submit-plain`), {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: `q_${nameField}=${'a'.repeat(300_000)}`,
      }),
      { params: Promise.resolve({ publicId }) } as never,
    )
    expect(res.status).toBe(413)
  })
})
