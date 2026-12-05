/**
 * The published-pages limit covers a published form too (ENT-003; spec 15.2, USE-001 rule 8:
 * "Publishing counts hosted pages that exist, not publish actions, so re-publishing does not consume
 * a quota").
 *
 * A form answers at its own public address while it is visible, so it is a hosted page that exists
 * and costs one. The refusal happens before the version row is written, so a refused publish leaves
 * the form a draft with no public link rather than half-live.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'plan-forms-')), 'forms.db')

const owner = (p: string, init: RequestInit = {}) =>
  new Request(`http://localhost${p}`, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

let store: typeof import('@learning-hub/db')
let H: {
  forms: typeof import('@/server/handlers/forms/route')
  formId: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  pages: typeof import('@/server/handlers/pages/route')
  linkAccess: typeof import('@/server/handlers/pages/[id]/link-access/route')
  pagePublish: typeof import('@/server/handlers/pages/[id]/publish/route')
  guard: typeof import('@/server/plan-guard')
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    pages: await import('@/server/handlers/pages/route'),
    linkAccess: await import('@/server/handlers/pages/[id]/link-access/route'),
    pagePublish: await import('@/server/handlers/pages/[id]/publish/route'),
    guard: await import('@/server/plan-guard'),
  }
})

async function publishPage(workspaceId: string, title: string): Promise<void> {
  const scope = `workspaceId=${workspaceId}`
  const doc = (
    await (
      await H.pages.POST(
        owner(`/api/pages?${scope}`, {
          method: 'POST',
          ...json({ title, markdown: `# ${title}\n` }),
        }),
      )
    ).json()
  ).page
  await H.linkAccess.POST(
    owner(`/api/pages/${doc.id}/link-access?${scope}`, {
      method: 'POST',
      ...json({ state: 'anyone' }),
    }),
    ctx(doc.id),
  )
  const res = await H.pagePublish.POST(
    owner(`/api/pages/${doc.id}/publish?${scope}`, { method: 'POST', ...json({}) }),
    ctx(doc.id),
  )
  expect(res.status).toBe(200)
}

/** A draft form with one healthy field, ready to publish. */
async function makeForm(workspaceId: string): Promise<string> {
  const created = await H.forms.POST(
    owner('/api/forms', {
      method: 'POST',
      ...json({
        databaseId: 'db-plan',
        workspaceId,
        ownerId: ownerActorId(),
        title: 'Signup',
        properties,
      }),
    }),
  )
  expect(created.status).toBe(201)
  const form = (await created.json()) as { id: string }
  const field = await H.fields.POST(
    owner(`/api/forms/${form.id}/fields`, {
      method: 'POST',
      ...json({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
    }),
  )
  expect(field.status).toBe(201)
  return form.id
}

const publishForm = (formId: string) =>
  H.publish.POST(
    owner(`/api/forms/${formId}/publish`, { method: 'POST', ...json({ actorId: ownerActorId() }) }),
    ctx(formId),
  )

it('refuses the sixth hosted thing and leaves the form a draft', async () => {
  const workspace = store.createPageWorkspace('Limits forms full')
  // Five published pages fill the free plan exactly.
  for (let i = 1; i <= 5; i += 1) await publishPage(workspace.id, `Page ${i}`)
  const formId = await makeForm(workspace.id)

  const refused = await publishForm(formId)
  expect(refused.status).toBe(403)
  const body = (await refused.json()) as {
    code: string
    detail: { limitKey: string; usage: number; limit: number; action: string }
  }
  expect(body.code).toBe('plan.limit.exceeded')
  expect(body.detail.limitKey).toBe('published_pages')
  expect(body.detail.usage).toBe(5)
  expect(body.detail.limit).toBe(5)
  // A refusal mints nothing: no public link, still a draft, no version row.
  const form = store.getForm(formId)
  expect(form?.publicId ?? null).toBeNull()
  expect(form?.state).toBe('draft')
  expect(store.listFormVersions(formId)).toHaveLength(0)
})

it('counts a published form, and re-publishing it does not consume a quota', async () => {
  const workspace = store.createPageWorkspace('Limits forms one')
  const formId = await makeForm(workspace.id)

  const published = await publishForm(formId)
  expect(published.status).toBe(200)
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(1)

  // Fill the free plan: one form plus four pages is five hosted pages.
  for (let i = 1; i <= 4; i += 1) await publishPage(workspace.id, `Page ${i}`)
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(5)

  // Re-publishing the same form is not a new hosted page (USE-001 rule 8).
  const again = await publishForm(formId)
  expect(again.status).toBe(200)
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(5)
})

it('keeps counting a closed form, because its address still answers', async () => {
  const workspace = store.createPageWorkspace('Limits forms closed')
  const formId = await makeForm(workspace.id)
  expect((await publishForm(formId)).status).toBe(200)
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(1)

  const closed = await H.formId.PATCH(
    owner(`/api/forms/${formId}`, { method: 'PATCH', ...json({ state: 'closed' }) }),
    ctx(formId),
  )
  expect(closed.status).toBe(200)
  expect(store.getForm(formId)?.state).toBe('closed')
  // A closed form still serves its public address (FRS-001 rule 4), so it is still a hosted page
  // that exists, and reopening it costs nothing new.
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(1)
  expect((await publishForm(formId)).status).toBe(200)
  expect(H.guard.publishedPageLevel(workspace.id, Date.now())).toBe(1)
})
