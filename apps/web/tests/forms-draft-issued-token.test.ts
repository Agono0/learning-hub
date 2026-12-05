/**
 * Draft token issuance (FFM-004, #3518).
 *
 * The save handler issues the token itself: the body carries the answers only,
 * so no request can name a draft it was not given, and a second save issues a
 * fresh token instead of rewriting an earlier draft. The token is read back
 * through the repo because a draft has no public read route of its own.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, ownerActorId } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-forms-draft-')), 'forms.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  draft: typeof import('@/server/handlers/forms/[id]/draft/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
}

let H: Handlers

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

beforeAll(async () => {
  // This suite is about drafts, not plans: give the workspace the paid set so
  // publishing never trips the free plan's page limit.
  const db = await import('@learning-hub/db')
  db.saveEntitlementInputs({
    workspaceId: 'ws-draft',
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: null,
    source: 'local-default',
  })
  H = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    draft: await import('@/server/handlers/forms/[id]/draft/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
  }
})

async function makeForm() {
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-draft',
        workspaceId: 'ws-draft',
        ownerId: ownerActorId(),
        title: 'Signup',
        properties,
      }),
    ),
  )
  expect(created.status).toBe(201)
  const form = (await created.json()) as Record<string, unknown>
  const field = await H.fields.POST(
    Req(
      url(`/api/forms/${form.id}/fields`),
      post({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
    ),
  )
  expect(field.status).toBe(201)
  const nameField = (await field.json()) as Record<string, unknown>
  return { formId: form.id as string, nameFieldId: nameField.id as string }
}

async function publish(formId: string) {
  const published = await H.publish.POST(
    Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
  )
  expect(published.status).toBe(200)
  return ((await published.json()) as Record<string, unknown>).publicId as string
}

async function saveDraft(formId: string, body: unknown) {
  const res = await H.draft.POST(Req(url(`/api/forms/${formId}/draft`), post(body)))
  expect(res.status).toBe(201)
  return (await res.json()) as Record<string, unknown>
}

describe('the draft save issues its own token (FFM-004, #3518)', () => {
  it('returns a server-issued token and ignores a token the caller sends', async () => {
    const { formId, nameFieldId } = await makeForm()
    const body = await saveDraft(formId, {
      token: 'chosen-by-the-caller',
      answers: { [nameFieldId]: 'half' },
    })
    const token = body.token as string
    expect(typeof token).toBe('string')
    expect(token).not.toBe('chosen-by-the-caller')
    expect(token.startsWith('fdt.')).toBe(true)
    expect(body.retentionDays).toBeGreaterThan(0)
    const db = await import('@learning-hub/db')
    const now = new Date().toISOString()
    expect(db.getFormDraft(token, now)?.formId).toBe(formId)
    expect(db.getFormDraft(token, now)?.answers).toEqual({ [nameFieldId]: 'half' })
    expect(db.getFormDraft('chosen-by-the-caller', now)).toBeNull()
  })

  it('issues a fresh token per save, so a save never rewrites another draft', async () => {
    const { formId, nameFieldId } = await makeForm()
    const first = await saveDraft(formId, { answers: { [nameFieldId]: 'one' } })
    const second = await saveDraft(formId, { answers: { [nameFieldId]: 'two' } })
    expect(second.token).not.toBe(first.token)
    const db = await import('@learning-hub/db')
    const now = new Date().toISOString()
    expect(db.getFormDraft(first.token as string, now)?.answers).toEqual({ [nameFieldId]: 'one' })
    expect(db.getFormDraft(second.token as string, now)?.answers).toEqual({ [nameFieldId]: 'two' })
  })

  it('submitting with the issued token deletes that draft', async () => {
    const { formId, nameFieldId } = await makeForm()
    const publicId = await publish(formId)
    const saved = await saveDraft(formId, { answers: { [nameFieldId]: 'half' } })
    const token = saved.token as string
    const submitted = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [nameFieldId]: 'Done' }, draftToken: token }),
      ),
    )
    expect(submitted.status).toBe(201)
    const db = await import('@learning-hub/db')
    expect(db.getFormDraft(token, new Date().toISOString())).toBeNull()
  })
})
