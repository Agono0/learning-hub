/**
 * Slice 9b-4 through the real handlers: the daily upload cap and where it is
 * shown (FFM-006 rule 10), the public form's options and limits (FFM-006
 * rule 1, FFM-007), the settings guard, and the owner notice feed (FRS-003).
 */
import { type Body, type RouteModules, routes } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-4-')), 'forms.db')

const url = (p: string) => `http://localhost${p}`
const json = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Body

let H: RouteModules
beforeAll(async () => {
  // Creating a form checks the caller's seat in the workspace it names, so the id this file
  // creates in has a row behind it.
  seatWorkspace('ws-4')
  // This suite is about forms, not plans: it publishes more forms than the free plan's five
  // published pages (a publish charges the workspace's hosted-page level, USE-001 rule 8), so its
  // workspace is given the paid set once here. The plan limit itself is proved at the route in
  // plan-forms-limit.test.ts.
  const db = await import('@learning-hub/db')
  db.saveEntitlementInputs({
    workspaceId: 'ws-4',
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: null,
    source: 'local-default',
  })
  H = routes({
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    pub: await import('@/server/handlers/f/[publicId]/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    upload: await import('@/server/handlers/f/[publicId]/upload/route'),
    abuse: await import('@/server/handlers/forms/[id]/abuse/route'),
    notices: await import('@/server/handlers/forms/notices/route'),
  })
})

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
  {
    id: 'p2',
    name: 'Colour',
    type: 'select',
    config: { options: [{ id: 'o1', label: 'Red', color: 'red' }] },
    position: 'b',
    deletedAt: null,
  },
]

async function publishedForm(settings: Record<string, unknown> = {}) {
  const form = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        json('POST', {
          databaseId: 'db-4',
          workspaceId: 'ws-4',
          ownerId: ownerActorId(),
          title: 'Four',
          properties,
        }),
      ),
    ),
  )
  if (Object.keys(settings).length > 0) {
    const res = await H.formId.PATCH(Req(url(`/api/forms/${form.id}`), json('PATCH', { settings })))
    expect(res.status).toBe(200)
  }
  const add = async (propertyId: string, propertyType: string, label: string) =>
    readJson(
      await H.fields.POST(
        Req(url(`/api/forms/${form.id}/fields`), json('POST', { propertyId, propertyType, label })),
      ),
    )
  const f1 = await add('p1', 'text', 'Name')
  await add('p2', 'select', 'Colour')
  const pub = await readJson(
    await H.publish.POST(
      Req(url(`/api/forms/${form.id}/publish`), json('POST', { actorId: ownerActorId() })),
    ),
  )
  return { formId: form.id as string, publicId: pub.publicId as string, fieldId: f1.id as string }
}

const png = (n: number) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(n).fill(n)]
const send = (publicId: string, bytes: number[], name = 'a.png') =>
  H.upload.POST(
    Req(
      url(`/api/f/${publicId}/upload`),
      json('POST', {
        filename: name,
        mime: 'image/png',
        dataBase64: Buffer.from(bytes).toString('base64'),
      }),
    ),
  )

describe('public form page data', () => {
  it('sends choice options (id and label only) and the upload limits, never the cap', async () => {
    const { publicId } = await publishedForm({ uploads: { maxFiles: 2, dailyBytes: 5000 } })
    const body = await readJson(await H.pub.GET(Req(url(`/api/f/${publicId}`))))
    const select = body.fields.find((f: Body) => f.type === 'select')
    expect(select.options).toEqual([{ id: 'o1', label: 'Red' }])
    expect(body.fields.find((f: Body) => f.type === 'text').options).toEqual([])
    expect(body.uploads.maxFiles).toBe(2)
    expect(body.uploads.acceptedMimes).toContain('application/pdf')
    expect(JSON.stringify(body)).not.toContain('5000')
    expect(JSON.stringify(body)).not.toContain('dailyBytes')
  })
  it('sends uploads: null when the form takes no files', async () => {
    const { publicId } = await publishedForm()
    const body = await readJson(await H.pub.GET(Req(url(`/api/f/${publicId}`))))
    expect(body.uploads).toBeNull()
  })
})

describe('upload settings guard', () => {
  it('refuses a malformed or over-ceiling upload setting and accepts null', async () => {
    const { formId } = await publishedForm()
    const patch = (settings: unknown) =>
      H.formId.PATCH(Req(url(`/api/forms/${formId}`), json('PATCH', { settings })))
    expect((await patch({ uploads: { maxFiles: 'many' } })).status).toBe(400)
    expect((await patch({ uploads: { dailyBytes: 10 ** 12 } })).status).toBe(400)
    expect((await patch({ uploads: { surprise: true } })).status).toBe(400)
    expect((await patch({ uploads: { maxFiles: 3 } })).status).toBe(200)
    expect((await patch({ uploads: null })).status).toBe(200)
  })
})

describe('daily storage cap (FFM-006 rule 10)', () => {
  it('refuses past the cap with a generic message and shows usage to the builder', async () => {
    // Each PNG here is 8 + n bytes. Cap 40 bytes: 20 + 21 passes? 20+21=41 > 40.
    const { publicId, formId } = await publishedForm({ uploads: { dailyBytes: 40 } })
    expect((await send(publicId, png(12))).status).toBe(201) // 20 bytes
    expect((await send(publicId, png(12), 'again.png')).status).toBe(201) // 40, exactly the cap
    const over = await send(publicId, png(3), 'over.png')
    expect(over.status).toBe(429)
    const text = JSON.stringify(await readJson(over))
    // The submitter learns nothing about the cap or its size.
    expect(text).not.toMatch(/40|cap|bytes/i)
    const abuse = await readJson(await H.abuse.GET(Req(url(`/api/forms/${formId}/abuse`))))
    expect(abuse.storage).toMatchObject({ enabled: true, usedBytes: 40, capBytes: 40 })
    expect(abuse.counts.some((c: Body) => c.kind === 'storage_cap' && c.count === 1)).toBe(true)
  })
  it('reports no storage for a form without uploads', async () => {
    const { formId } = await publishedForm()
    const abuse = await readJson(await H.abuse.GET(Req(url(`/api/forms/${formId}/abuse`))))
    expect(abuse.storage.enabled).toBe(false)
    expect(abuse.storage.usedBytes).toBe(0)
  })
})

describe('owner notice feed (FRS-003)', () => {
  it('lists new responses by form since a time, ids and times only', async () => {
    const { publicId, fieldId, formId } = await publishedForm({
      notify: { mode: 'immediate', digestHour: 9 },
    })
    const before = new Date(Date.now() - 1000).toISOString()
    const sub = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        json('POST', { answers: { [fieldId]: 'secret-answer' } }),
      ),
    )
    expect(sub.status).toBe(201)
    const res = await H.notices.GET(
      Req(url(`/api/forms/notices?since=${encodeURIComponent(before)}&workspaceId=ws-4`)),
    )
    const body = await readJson(res)
    const group = body.groups.find((g: Body) => g.formId === formId)
    expect(group.title).toBe('Four')
    expect(group.responses).toHaveLength(1)
    expect(Object.keys(group.responses[0]).sort()).toEqual(['createdAt', 'id'])
    expect(JSON.stringify(body)).not.toContain('secret-answer')
    const later = await readJson(
      await H.notices.GET(
        Req(
          url(
            `/api/forms/notices?since=${encodeURIComponent(new Date(Date.now() + 5000).toISOString())}`,
          ),
        ),
      ),
    )
    expect(later.groups).toEqual([])
  })
  it('refuses a missing or invalid since', async () => {
    expect((await H.notices.GET(Req(url('/api/forms/notices')))).status).toBe(400)
  })
})
