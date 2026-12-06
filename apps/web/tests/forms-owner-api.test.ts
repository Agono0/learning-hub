/**
 * Forms owner tools API tests (bundle 9 slice 9b-2): version restore
 * (FFM-008), burst purge and abuse panel (FRS-005), deletion requests
 * (FRS-006 rule 10), and the version id recorded on a submission.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-owner-')), 'forms.db')

const url = (p: string) => `http://localhost${p}`
const json = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Body

let H: RouteModules
beforeAll(async () => {
  seatWorkspace('ws-o')
  H = routes({
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
    versions: await import('@/server/handlers/forms/[id]/versions/route'),
    restore: await import('@/server/handlers/forms/[id]/versions/[versionId]/restore/route'),
    purge: await import('@/server/handlers/forms/[id]/purge-burst/route'),
    abuse: await import('@/server/handlers/forms/[id]/abuse/route'),
    delReq: await import('@/server/handlers/forms/submission/[token]/deletion-request/route'),
    delList: await import('@/server/handlers/forms/[id]/deletion-requests/route'),
    delOne: await import('@/server/handlers/forms/[id]/deletion-requests/[requestId]/route'),
  })
})

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

async function publishedForm() {
  const form = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        json('POST', {
          databaseId: 'db-o',
          workspaceId: 'ws-o',
          ownerId: ownerActorId(),
          title: 'T',
          properties,
        }),
      ),
    ),
  )
  const field = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        json('POST', { propertyId: 'p1', propertyType: 'text', label: 'Name', required: true }),
      ),
    ),
  )
  const pub = await readJson(
    await H.publish.POST(
      Req(url(`/api/forms/${form.id}/publish`), json('POST', { actorId: ownerActorId() })),
    ),
  )
  return {
    formId: form.id as string,
    publicId: pub.publicId as string,
    fieldId: field.id as string,
  }
}

const submit = (publicId: string, fieldId: string, name: string) =>
  H.submit.POST(
    Req(url(`/api/f/${publicId}/submit`), json('POST', { answers: { [fieldId]: name } })),
  )

describe('version restore (FFM-008)', () => {
  it('records the version on a submission and restores as a new version', async () => {
    const { formId, publicId, fieldId } = await publishedForm()
    const created = await submit(publicId, fieldId, 'Ann')
    expect(created.status).toBe(201)
    const inbox = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect(inbox.rows[0].formVersionId).toBeTruthy()
    const before = await readJson(await H.versions.GET(Req(url(`/api/forms/${formId}/versions`))))
    const first = before.versions[0].id as string
    const res = await H.restore.POST(
      Req(
        url(`/api/forms/${formId}/versions/${first}/restore`),
        json('POST', { actorId: ownerActorId() }),
      ),
    )
    expect(res.status).toBe(201)
    const body = await readJson(res)
    expect(body.brokenFieldIds).toEqual([])
    const after = await readJson(await H.versions.GET(Req(url(`/api/forms/${formId}/versions`))))
    expect(after.versions.length).toBe(before.versions.length + 1)
    const missing = await H.restore.POST(
      Req(
        url(`/api/forms/${formId}/versions/nope/restore`),
        json('POST', { actorId: ownerActorId() }),
      ),
    )
    expect(missing.status).toBe(404)
  })
})

describe('burst purge (FRS-005 rule 8)', () => {
  it('previews first, archives on confirm, deletes nothing and logs it', async () => {
    const { formId, publicId, fieldId } = await publishedForm()
    // Distinct idempotency is not set, so identical bodies are three rows.
    for (const n of ['spam', 'spam', 'spam', 'real'])
      await H.submit.POST(
        Req(
          url(`/api/f/${publicId}/submit`),
          json('POST', { answers: { [fieldId]: n }, idempotencyKey: `${n}-${Math.random()}` }),
        ),
      )
    const list = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    const sample = list.rows.find((r: Body) => r.values[fieldId] === 'spam').id as string
    const window = { since: '2000-01-01T00:00:00Z', until: '2100-01-01T00:00:00Z' }
    const preview = await readJson(
      await H.purge.POST(
        Req(
          url(`/api/forms/${formId}/purge-burst`),
          json('POST', { actorId: ownerActorId(), sampleId: sample, ...window }),
        ),
      ),
    )
    expect(preview.preview).toBe(true)
    expect(preview.count).toBe(3)
    const done = await readJson(
      await H.purge.POST(
        Req(
          url(`/api/forms/${formId}/purge-burst`),
          json('POST', { actorId: ownerActorId(), sampleId: sample, confirm: true, ...window }),
        ),
      ),
    )
    expect(done.archived).toBe(3)
    const all = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect(all.rows.length).toBe(4)
    const archived = await readJson(
      await H.responses.GET(Req(url(`/api/forms/${formId}/responses?status=archived`))),
    )
    expect(archived.rows.length).toBe(3)
    const panel = await readJson(await H.abuse.GET(Req(url(`/api/forms/${formId}/abuse`))))
    expect(panel.log[0].action).toBe('form.burst.purged')
  })
})

describe('deletion requests (FRS-006 rule 10)', () => {
  it('lands as an open task and the owner can delete or decline', async () => {
    const { formId, publicId, fieldId } = await publishedForm()
    const created = await readJson(await submit(publicId, fieldId, 'Zed'))
    const token = created.token as string
    const asked = await H.delReq.POST(
      Req(url(`/api/forms/submission/${token}/deletion-request`), json('POST', {})),
    )
    expect(asked.status).toBe(202)
    const { requestId } = await readJson(asked)
    const again = await readJson(
      await H.delReq.POST(
        Req(url(`/api/forms/submission/${token}/deletion-request`), json('POST', {})),
      ),
    )
    expect(again.requestId).toBe(requestId)
    const open = await readJson(
      await H.delList.GET(Req(url(`/api/forms/${formId}/deletion-requests?status=open`))),
    )
    expect(open.requests.length).toBe(1)
    const bad = await H.delReq.POST(
      Req(url('/api/forms/submission/not-a-token/deletion-request'), json('POST', {})),
    )
    expect(bad.status).toBe(404)
    const resolved = await H.delOne.PATCH(
      Req(
        url(`/api/forms/${formId}/deletion-requests/${requestId}`),
        json('PATCH', { actorId: ownerActorId(), decision: 'delete' }),
      ),
    )
    expect(resolved.status).toBe(200)
    const inbox = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect(inbox.rows.length).toBe(0)
  })
})
