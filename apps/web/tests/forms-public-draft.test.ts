/**
 * A respondent's public save (#7700).
 *
 * The published form's id is the address, the token the save answers with is the only way back to
 * the answers, and the token stays bound to the form it saved for. A timed form refuses save and
 * resume outright: a draft that outlives its clock is a way around the clock.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pubdraft-')), 'draft.db')

const url = (p: string) => `http://audit.test${p}`
const owner = (p: string, body?: unknown) =>
  new Request(url(p), {
    ...(body === undefined ? {} : { method: 'POST' }),
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const save = (publicId: string, body: unknown) =>
  new Request(url(`/api/f/${publicId}/draft`), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const ctx = (publicId: string) => ({ params: Promise.resolve({ publicId }) }) as never

type Store = typeof import('@learning-hub/db')

let store: Store
let draft: typeof import('@/server/handlers/f/[publicId]/draft/route')
let forms: typeof import('@/server/handlers/forms/route')
let fields: typeof import('@/server/handlers/forms/[id]/fields/route')
let publish: typeof import('@/server/handlers/forms/[id]/publish/route')
let resume: typeof import('@/server/handlers/forms/draft/route')

async function publishedForm(title: string): Promise<{ formId: string; publicId: string }> {
  const created = await forms.POST(
    owner('/api/forms', {
      databaseId: `db-${title}`,
      workspaceId: 'ws-draft',
      ownerId: ownerActorId(),
      title,
      properties: [
        { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
      ],
    }),
  )
  const formId = ((await created.json()) as { id: string }).id
  await fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  const pub = await publish.POST(
    owner(`/api/forms/${formId}/publish`, { actorId: ownerActorId() }),
  )
  expect(pub.status).toBe(200)
  return { formId, publicId: ((await pub.json()) as { publicId: string }).publicId }
}

beforeAll(async () => {
  seatWorkspace('ws-draft')
  store = await import('@learning-hub/db')
  draft = await import('@/server/handlers/f/[publicId]/draft/route')
  forms = await import('@/server/handlers/forms/route')
  fields = await import('@/server/handlers/forms/[id]/fields/route')
  publish = await import('@/server/handlers/forms/[id]/publish/route')
  resume = await import('@/server/handlers/forms/draft/route')
})

describe('public draft save (#7700)', () => {
  it('issues a token for a published form, and the token saves that draft again', async () => {
    const { formId, publicId } = await publishedForm('Draftable')
    const first = await draft.POST(save(publicId, { answers: { p1: 'Ada' } }), ctx(publicId))
    expect(first.status).toBe(201)
    const body = (await first.json()) as { saved: boolean; token: string; retentionDays: number }
    expect(body.saved).toBe(true)
    expect(typeof body.token).toBe('string')
    expect(store.getFormDraft(body.token, new Date().toISOString())).toMatchObject({
      formId,
      answers: { p1: 'Ada' },
    })
    // The same token writes the same row rather than a second one.
    const second = await draft.POST(
      save(publicId, { token: body.token, answers: { p1: 'Ada Lovelace' } }),
      ctx(publicId),
    )
    expect(second.status).toBe(201)
    expect(((await second.json()) as { token: string }).token).toBe(body.token)
    expect(store.getFormDraft(body.token, new Date().toISOString())?.answers).toEqual({
      p1: 'Ada Lovelace',
    })
  })

  it('resumes that draft with no session at all, which is what the token is for', async () => {
    const { formId, publicId } = await publishedForm('Resumable')
    const saved = await draft.POST(save(publicId, { answers: { p1: 'Ada' } }), ctx(publicId))
    const token = ((await saved.json()) as { token: string }).token
    // No cookie and no owner header: the token in the body is the whole credential (#7700).
    const resumed = await resume.POST(
      new Request(url('/api/forms/draft'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      }),
    )
    expect(resumed.status).toBe(200)
    expect(await resumed.json()).toMatchObject({ formId, answers: { p1: 'Ada' } })
  })

  it('refuses a timed form, because the draft would outlive its clock', async () => {
    const { formId, publicId } = await publishedForm('Timed')
    store.updateForm(formId, { timeLimitMinutes: 5 })
    const res = await draft.POST(save(publicId, { answers: { p1: 'Ada' } }), ctx(publicId))
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'timed_form_no_resume' })
  })

  it('answers like an unknown link for a publicId that is not a published form', async () => {
    const res = await draft.POST(save('no-such-form', { answers: {} }), ctx('no-such-form'))
    expect(res.status).toBe(404)
  })

  it('refuses a token that already belongs to another form', async () => {
    const a = await publishedForm('First')
    const b = await publishedForm('Second')
    const saved = await draft.POST(save(a.publicId, { answers: { p1: 'Ada' } }), ctx(a.publicId))
    const token = ((await saved.json()) as { token: string }).token
    const res = await draft.POST(
      save(b.publicId, { token, answers: { p1: 'someone else' } }),
      ctx(b.publicId),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'draft_token_taken' })
  })
})
