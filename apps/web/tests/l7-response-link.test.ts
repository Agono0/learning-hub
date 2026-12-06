/**
 * The response link (RLK-001, spec 14.112).
 *
 * The link carries the response id and nothing else, and opening it runs the
 * ordinary permission check: a permitted member reads the response, a
 * signed-out visitor is refused, a deleted response is the plain not-found,
 * and the link itself is the form plus the response id.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { linkedResponseId, responseLink } from '../src/lib/form-editor'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const Anonymous = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, { ...init, headers: { ...(init.headers as Record<string, string> | undefined) } })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-reslink-')), 'reslink.db')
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
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  row: typeof import('@/server/handlers/forms/[id]/responses/[rowId]/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    row: await import('@/server/handlers/forms/[id]/responses/[rowId]/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

/** A published form with one answer already recorded. */
async function makeAnsweredForm() {
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace('ws-reslink')
  const created = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-reslink',
          workspaceId: 'ws-reslink',
          ownerId: ownerActorId(),
          title: 'Signup',
          properties: [
            {
              id: 'p1',
              name: 'Name',
              type: 'text',
              config: {},
              position: 'a',
              deletedAt: null,
            },
          ],
        }),
      ),
    ),
  )
  const formId = created.id as string
  const field = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${formId}/fields`),
        post({ propertyId: 'p1', propertyType: 'text', label: 'Name' }),
      ),
    ),
  )
  const publishedRes = await H.publish.POST(
    Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
  )
  // A refusal here used to be silent: the fixture read `.publicId` off the refusal body and every
  // test failed later on a 404 built from an empty id.
  expect(publishedRes.status).toBe(200)
  const published = await readJson(publishedRes)
  const sent = await readJson(
    await H.submit.POST(
      Req(
        url(`/api/f/${published.publicId}/submit`),
        post({ answers: { [field.id as string]: 'Aisha' }, idempotencyKey: 'reslink-key-1' }),
      ),
    ),
  )
  return { formId, responseId: sent.reference as string }
}

describe('the link (RLK-001 rules 1 and 5)', () => {
  it('carries the form and the response id, and nothing that grants access', () => {
    const link = responseLink('form_1', 'sub_2')
    expect(link).toBe('/forms?form=form_1&tab=responses&response=sub_2')
    expect(link).not.toMatch(/token|key|share|sign/i)
    expect(linkedResponseId('?form=form_1&tab=responses&response=sub_2')).toBe('sub_2')
    expect(linkedResponseId('?form=form_1')).toBeNull()
  })
})

describe('opening it (RLK-001 rules 2, 4 and 8)', () => {
  it('gives a permitted member the response and refuses a signed-out visitor', async () => {
    const { formId, responseId } = await makeAnsweredForm()
    const allowed = await H.row.GET(Req(url(`/api/forms/${formId}/responses/${responseId}`)))
    expect(allowed.status).toBe(200)
    const body = await readJson(allowed)
    expect(body.id).toBe(responseId)
    expect(body.values).toBeTruthy()

    const refused = await H.row.GET(Anonymous(url(`/api/forms/${formId}/responses/${responseId}`)))
    expect(refused.status).toBe(401)
    expect(JSON.stringify(await readJson(refused))).not.toContain('Aisha')
  })

  it('answers the plain not-found for a response that is gone', async () => {
    const { formId } = await makeAnsweredForm()
    const gone = await H.row.GET(Req(url(`/api/forms/${formId}/responses/sub_missing`)))
    expect(gone.status).toBe(404)
  })
})
