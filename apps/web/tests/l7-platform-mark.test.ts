/**
 * The platform mark through the API (PMK-001, spec 14.115).
 *
 * The page is told whether to draw the credit line, and the artifacts that
 * leave the page never carry it: the export is the one an owner forwards, and a
 * credit line in someone's spreadsheet is a credit in the wrong place.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mark-')), 'mark.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  exportCsv: typeof import('@/server/handlers/forms/[id]/export.csv/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    exportCsv: await import('@/server/handlers/forms/[id]/export.csv/route'),
    db: await import('@learning-hub/db'),
  }
})

const properties = [
  { id: 'p-1', name: 'Answer', type: 'text', config: {}, position: 'a', deletedAt: null },
]

/** A published form, with the mark's workspace setting as the caller states it. */
async function publishForm(hidePlatformMark: boolean) {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-mark')
  const created = await (
    await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-mark',
          workspaceId: 'ws-mark',
          ownerId: ownerActorId(),
          title: 'Signup',
          properties,
        }),
      ),
    )
  ).json()
  const formId = created.id as string
  if (hidePlatformMark) {
    const row = H.db.getForm(formId)
    H.db.updateForm(formId, {
      settings: { ...(row?.settings ?? {}), hidePlatformMark: true },
    })
  }
  const publishedRes = await H.publish.POST(
    Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
  )
  // A refusal here used to be silent: the fixture read `.publicId` off the refusal body and every
  // test failed later on a 404 built from an empty id.
  expect(publishedRes.status).toBe(200)
  const published = (await publishedRes.json()) as { publicId: string }
  return { formId, publicId: published.publicId as string }
}

describe('the mark on the published page (PMK-001)', () => {
  it('tells a free-plan page to show the credit and that it cannot be hidden', async () => {
    const { publicId } = await publishForm(false)
    const body = await (await H.publicForm.GET(Req(url(`/api/f/${publicId}`)))).json()
    expect(body.platformMark).toEqual({ show: true, canHide: false })
  })

  it('does not honour the hide flag on a free plan, so the page and settings agree', async () => {
    const { publicId } = await publishForm(true)
    const body = await (await H.publicForm.GET(Req(url(`/api/f/${publicId}`)))).json()
    // The workspace setting exists but the plan does not carry the feature.
    expect(body.platformMark).toEqual({ show: true, canHide: false })
  })
})

describe('the mark never travels into an artifact (rules 4 and 5)', () => {
  it('is absent from the response export', async () => {
    const { formId, publicId } = await publishForm(false)
    const sent = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: {}, idempotencyKey: 'mark-key-1' })),
    )
    expect([200, 201]).toContain(sent.status)
    const res = await H.exportCsv.GET(Req(url(`/api/forms/${formId}/export.csv`)))
    expect(res.status).toBe(200)
    const csv = await res.text()
    expect(csv).not.toMatch(/learning hub/i)
    expect(csv).not.toMatch(/made with/i)
  })
})
