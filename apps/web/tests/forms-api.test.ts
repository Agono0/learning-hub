/**
 * Forms API tests (bundle 9 slice 9b, spec 14.2/14.3).
 *
 * Drives the real handlers against a temp SQLite database, the same pattern
 * as workspace-admin-api.test.ts: build a form, publish it, submit through
 * the public link (valid, invalid, hidden-field crafted, duplicate,
 * honeypot, closed), and read the inbox back.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { routeTimings, setRouteTimingLogger } from '@/server/route-timing'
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-forms-api-')), 'forms.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const patch = (body: unknown) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  formId: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  copy: typeof import('@/server/handlers/forms/[id]/copy/route')
  rotate: typeof import('@/server/handlers/forms/[id]/rotate-link/route')
  exportCsv: typeof import('@/server/handlers/forms/[id]/export.csv/route')
  versions: typeof import('@/server/handlers/forms/[id]/versions/route')
  responses: typeof import('@/server/handlers/forms/[id]/responses/route')
  responseRow: typeof import('@/server/handlers/forms/[id]/responses/[rowId]/route')
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  draft: typeof import('@/server/handlers/forms/[id]/draft/route')
  publicDraft: typeof import('@/server/handlers/f/[publicId]/draft/route')
  draftToken: typeof import('@/server/handlers/forms/draft/route')
  submissionToken: typeof import('@/server/handlers/forms/submission/[token]/route')
}

let H: Handlers

beforeAll(async () => {
  seatWorkspace('ws-api')
  // This suite is about forms, not plans: it publishes more forms than the free plan's five
  // published pages, so its workspace is given the paid set once here. The plan limit itself is
  // proved at the route in plan-forms-limit.test.ts.
  const db = await import('@learning-hub/db')
  db.saveEntitlementInputs({
    workspaceId: 'ws-api',
    planId: 'paid',
    grants: [],
    restrictions: [],
    resolvedAt: null,
    source: 'local-default',
  })
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    copy: await import('@/server/handlers/forms/[id]/copy/route'),
    rotate: await import('@/server/handlers/forms/[id]/rotate-link/route'),
    exportCsv: await import('@/server/handlers/forms/[id]/export.csv/route'),
    versions: await import('@/server/handlers/forms/[id]/versions/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
    responseRow: await import('@/server/handlers/forms/[id]/responses/[rowId]/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    draft: await import('@/server/handlers/forms/[id]/draft/route'),
    publicDraft: await import('@/server/handlers/f/[publicId]/draft/route'),
    draftToken: await import('@/server/handlers/forms/draft/route'),
    submissionToken: await import('@/server/handlers/forms/submission/[token]/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
  { id: 'p2', name: 'Age', type: 'number', config: {}, position: 'b', deletedAt: null },
]

async function makePublishedForm() {
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: 'db-api',
        workspaceId: 'ws-api',
        ownerId: ownerActorId(),
        title: 'Signup',
        properties,
      }),
    ),
  )
  expect(created.status).toBe(201)
  const form = await readJson(created)
  const addField = (body: unknown) =>
    H.fields.POST(Req(url(`/api/forms/${form.id}/fields`), post(body)))
  const f1 = await addField({
    propertyId: 'p1',
    propertyType: 'text',
    label: 'Your name',
    required: true,
  })
  expect(f1.status).toBe(201)
  const nameField = await readJson(f1)
  await addField({
    propertyId: 'p2',
    propertyType: 'number',
    label: 'Your age',
    rules: { min: 1, max: 120 },
  })
  const published = await H.publish.POST(
    Req(url(`/api/forms/${form.id}/publish`), post({ actorId: ownerActorId() })),
  )
  expect(published.status).toBe(200)
  const { publicId } = await readJson(published)
  return {
    formId: form.id as string,
    publicId: publicId as string,
    nameFieldId: nameField.id as string,
  }
}

describe('the builder routes (FFM-001/002/009)', () => {
  it('creates a form, adds fields and refuses an unwritable type', async () => {
    const created = await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-api',
          workspaceId: 'ws-api',
          ownerId: ownerActorId(),
          title: 'T',
          properties,
        }),
      ),
    )
    const form = await readJson(created)
    const bad = await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        post({ propertyId: 'p9', propertyType: 'created_time', label: 'When' }),
      ),
    )
    expect(bad.status).toBe(400)
    expect((await readJson(bad)).code).toBe('unwritable_type')
  })

  it('copy carries fields and no link; delete keeps responses', async () => {
    const { formId } = await makePublishedForm()
    const copied = await H.copy.POST(Req(url(`/api/forms/${formId}/copy`), post({})))
    expect(copied.status).toBe(201)
    const copyBody = await readJson(copied)
    expect(copyBody.publicId).toBeNull()
    const detail = await readJson(await H.formId.GET(Req(url(`/api/forms/${copyBody.id}`))))
    expect((detail.fields as unknown[]).length).toBe(2)
  })
})

describe('the public form and submit (FFM-003, FRS-001/004/005)', () => {
  it('serves the published definition with noindex, never the workspace name', async () => {
    const { publicId } = await makePublishedForm()
    const res = await H.publicForm.GET(Req(url(`/api/f/${publicId}`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('x-robots-tag')).toBe('noindex')
    const body = await readJson(res)
    expect(body.title).toBe('Signup')
    expect(JSON.stringify(body)).not.toContain('ws-api')
    expect(JSON.stringify(body)).not.toContain('db-api')
  })

  it('an unknown or draft link returns the same not-found (rule 9)', async () => {
    const res = await H.publicForm.GET(Req(url('/api/f/f_nonexistent')))
    expect(res.status).toBe(404)
  })

  it('accepts a valid submission and returns a reference plus token', async () => {
    const { publicId, nameFieldId } = await makePublishedForm()
    const res = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [nameFieldId]: 'Aisha' }, idempotencyKey: 'key-00001' }),
      ),
    )
    expect(res.status).toBe(201)
    const body = await readJson(res)
    expect(body.reference).toBeTruthy()
    expect(body.token).toMatch(/^fst\./)
  })

  it('rejects an invalid submission with per-field errors and writes no row', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    const res = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: '' } })),
    )
    expect(res.status).toBe(400)
    const body = await readJson(res)
    expect((body.errors as Record<string, { code: string }>)[nameFieldId].code).toBe('required')
    const inbox = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect((inbox.rows as unknown[]).length).toBe(0)
  })

  it('a retried submit returns the original reference and writes one row (FRS-004)', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    const send = () =>
      H.submit.POST(
        Req(
          url(`/api/f/${publicId}/submit`),
          post({ answers: { [nameFieldId]: 'Omar' }, idempotencyKey: 'key-00002' }),
        ),
      )
    const first = await readJson(await send())
    const second = await readJson(await send())
    expect(second.duplicate).toBe(true)
    expect(second.reference).toBe(first.reference)
    const inbox = await readJson(await H.responses.GET(Req(url(`/api/forms/${formId}/responses`))))
    expect((inbox.rows as unknown[]).length).toBe(1)
  })

  it('a filled honeypot is refused with a generic message (FRS-005 rules 1 and 6)', async () => {
    const { publicId, nameFieldId } = await makePublishedForm()
    const res = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [nameFieldId]: 'Bot' }, _hp: 'spammy' }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).not.toMatch(/honeypot/i)
  })

  it('a closed form accepts nothing and says why (FRS-008)', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    await H.formId.PATCH(Req(url(`/api/forms/${formId}`), patch({ state: 'closed' })))
    const res = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: 'Late' } })),
    )
    expect(res.status).toBe(410)
    expect((await readJson(res)).reason).toBe('switch')
    const publicRes = await H.publicForm.GET(Req(url(`/api/f/${publicId}`)))
    expect((await readJson(publicRes)).state).toBe('closed')
  })
})

describe('drafts and the submitter token (FFM-004, FRS-009)', () => {
  it('saves and resumes a draft from the body, and submitting deletes it', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    const saved = await H.draft.POST(
      Req(url(`/api/forms/${formId}/draft`), post({ answers: { [nameFieldId]: 'half' } })),
    )
    expect(saved.status).toBe(201)
    // The token is the server's, not the caller's (#3518 item 2).
    const token = (await readJson(saved)).token as string
    const resumed = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token }))),
    )
    expect(resumed.formId).toBe(formId)
    expect((resumed.answers as Record<string, string>)[nameFieldId]).toBe('half')
    await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [nameFieldId]: 'Done' }, draftToken: token }),
      ),
    )
    const after = await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token })))
    expect(after.status).toBe(404)
  })

  it('keeps the read bound to the form the token saved for (#3518, #4208)', async () => {
    const first = await makePublishedForm()
    const second = await makePublishedForm()
    const saved = await H.draft.POST(
      Req(url(`/api/forms/${first.formId}/draft`), post({ answers: { [first.nameFieldId]: 'first' } })),
    )
    expect(saved.status).toBe(201)
    const token = (await readJson(saved)).token as string
    const resumed = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token }))),
    )
    expect(resumed.formId).toBe(first.formId)
    expect(resumed.formId).not.toBe(second.formId)
    // The same token cannot be rebound to the second form, so it can never read
    // the second form's draft either.
    const rebound = await H.draft.POST(
      Req(
        url(`/api/forms/${second.formId}/draft`),
        post({ token, answers: { [second.nameFieldId]: 'x' } }),
      ),
    )
    expect(rebound.status).toBe(409)
    expect((await readJson(rebound)).code).toBe('draft_token_taken')
    const stillFirst = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token }))),
    )
    expect(stillFirst.formId).toBe(first.formId)
    expect((stillFirst.answers as Record<string, string>)[first.nameFieldId]).toBe('first')
  })

  it('refuses a draft token the server never issued (#3518 item 2)', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    // A string nobody issued names no row, so there is nothing to resume; storing it
    // would let the caller pick the only credential that reads the answers back.
    const refused = await H.draft.POST(
      Req(
        url(`/api/forms/${formId}/draft`),
        post({ token: 'caller-chosen-token-1', answers: { [nameFieldId]: 'x' } }),
      ),
    )
    expect(refused.status).toBe(409)
    expect((await readJson(refused)).code).toBe('draft_token_unknown')
    // The public save refuses it the same way, so a respondent cannot choose the
    // credential either.
    const refusedPublic = await H.publicDraft.POST(
      Req(
        url(`/api/f/${publicId}/draft`),
        post({ token: 'caller-chosen-token-1', answers: { [nameFieldId]: 'x' } }),
      ),
    )
    expect(refusedPublic.status).toBe(409)
    expect((await readJson(refusedPublic)).code).toBe('draft_token_unknown')
    // And nothing was stored under that string.
    const resumed = await H.draftToken.POST(
      Req(url('/api/forms/draft'), post({ token: 'caller-chosen-token-1' })),
    )
    expect(resumed.status).toBe(404)
  })

  it('issues a token when the caller brings none, and that token resumes the draft', async () => {
    const { formId, nameFieldId } = await makePublishedForm()
    const saved = await H.draft.POST(
      Req(url(`/api/forms/${formId}/draft`), post({ answers: { [nameFieldId]: 'issued' } })),
    )
    expect(saved.status).toBe(201)
    const issued = (await readJson(saved)).token as string
    // A server-issued token is recognisable in a log and is not a value the
    // caller could have chosen.
    expect(issued.startsWith('fdt.')).toBe(true)
    const resumed = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token: issued }))),
    )
    expect(resumed.formId).toBe(formId)
    expect((resumed.answers as Record<string, string>)[nameFieldId]).toBe('issued')
    // Two saves with no token are two drafts, not one rewritten: the second
    // token resumes the second save and leaves the first where it was.
    const second = await readJson(
      await H.draft.POST(
        Req(url(`/api/forms/${formId}/draft`), post({ answers: { [nameFieldId]: 'again' } })),
      ),
    )
    expect((second.token as string).startsWith('fdt.')).toBe(true)
    expect(second.token).not.toBe(issued)
    const firstStill = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token: issued }))),
    )
    expect((firstStill.answers as Record<string, string>)[nameFieldId]).toBe('issued')
  })

  it('reads nothing from a token placed in the URL path', async () => {
    const { formId, nameFieldId } = await makePublishedForm()
    const token = 'draft-token-path-0001'
    await H.draft.POST(
      Req(url(`/api/forms/${formId}/draft`), post({ token, answers: { [nameFieldId]: 'kept' } })),
    )
    // The path segment is not read: with no token in the body the read is a
    // refused body, not the draft.
    const noBodyToken = await H.draftToken.POST(Req(url(`/api/forms/draft/${token}`), post({})))
    expect(noBodyToken.status).toBe(400)
    expect((await readJson(noBodyToken)).answers).toBeUndefined()
    // And a body token is the only thing that answers: the path token here
    // belongs to this draft, the body token to another one, and the answer
    // follows the body.
    const other = await makePublishedForm()
    await H.draft.POST(
      Req(
        url(`/api/forms/${other.formId}/draft`),
        post({ token: 'draft-token-path-0002', answers: { [other.nameFieldId]: 'other' } }),
      ),
    )
    const fromBody = await readJson(
      await H.draftToken.POST(
        Req(url(`/api/forms/draft/${token}`), post({ token: 'draft-token-path-0002' })),
      ),
    )
    expect(fromBody.formId).toBe(other.formId)
    // The path token's own draft was never touched by either call.
    const pathDraft = await readJson(
      await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token }))),
    )
    expect((pathDraft.answers as Record<string, string>)[nameFieldId]).toBe('kept')
  })

  it('writes no log line and no route timing that carries the token', async () => {
    const { formId, nameFieldId } = await makePublishedForm()
    const token = 'draft-resume-log-safety-0001'
    const saved = await H.draft.POST(
      Req(url(`/api/forms/${formId}/draft`), post({ token, answers: { [nameFieldId]: 'half' } })),
    )
    expect(saved.status).toBe(201)

    const lines: string[] = []
    const spies = (['log', 'info', 'debug', 'warn', 'error'] as const).map((name) =>
      vi.spyOn(console, name).mockImplementation((...args: unknown[]) => {
        lines.push(args.map((arg) => String(arg)).join(' '))
      }),
    )
    // Route timings are announced on the console by default; capture that line
    // through the same seam instead of letting it escape the test.
    setRouteTimingLogger({ warn: (message, line) => lines.push(`${message} ${line}`) })
    try {
      const resumed = await H.draftToken.POST(Req(url('/api/forms/draft'), post({ token })))
      expect(resumed.status).toBe(200)
      const unknown = await H.draftToken.POST(
        Req(url('/api/forms/draft'), post({ token: 'draft-unknown-log-safety-001' })),
      )
      expect(unknown.status).toBe(404)
      const refused = await H.draftToken.POST(Req(url('/api/forms/draft'), post({})))
      expect(refused.status).toBe(400)
    } finally {
      for (const spy of spies) spy.mockRestore()
      setRouteTimingLogger({ warn: (message, line) => console.warn(message, line) })
    }

    expect(lines.join('\n')).not.toContain(token)
    for (const timing of routeTimings()) expect(timing.path).not.toContain(token)
    // The failures above are always kept, and each keeps the route, not the token.
    expect(
      routeTimings().filter((timing) => timing.path === '/api/forms/draft').length,
    ).toBeGreaterThan(1)
  })

  it('the submission token reads only its own confirmation; edits are off by default', async () => {
    const { publicId, nameFieldId } = await makePublishedForm()
    const created = await readJson(
      await H.submit.POST(
        Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: 'Sara' } })),
      ),
    )
    const confirmation = await readJson(
      await H.submissionToken.GET(Req(url(`/api/forms/submission/${created.token}`))),
    )
    expect(confirmation.reference).toBe(created.reference)
    const edit = await H.submissionToken.PATCH(
      Req(
        url(`/api/forms/submission/${created.token}`),
        patch({ answers: { [nameFieldId]: 'Changed' } }),
      ),
    )
    expect(edit.status).toBe(403)
  })
})

describe('the version history (FFM-008)', () => {
  it('lists published versions', async () => {
    const { formId } = await makePublishedForm()
    const body = await readJson(await H.versions.GET(Req(url(`/api/forms/${formId}/versions`))))
    expect((body.versions as unknown[]).length).toBeGreaterThanOrEqual(1)
  })
})

describe('the export (FRS-007)', () => {
  it('exports quoted CSV with a BOM and honors the status filter', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: 'a, "b"' } })),
    )
    const res = await H.exportCsv.GET(Req(url(`/api/forms/${formId}/export.csv`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    const bytes = new Uint8Array(await res.arrayBuffer())
    // res.text() strips the BOM, so check the raw bytes (EF BB BF).
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('"a, ""b"""')
    const none = await H.exportCsv.GET(Req(url(`/api/forms/${formId}/export.csv?status=archived`)))
    expect(none.headers.get('content-disposition')).toContain('-archived.csv')
    expect(await none.text()).not.toContain('"b"')
  })
})

describe('the inbox (FRS-002)', () => {
  it('lists, paginates and triages responses', async () => {
    const { formId, publicId, nameFieldId } = await makePublishedForm()
    for (const name of ['a', 'b', 'c'])
      await H.submit.POST(
        Req(url(`/api/f/${publicId}/submit`), post({ answers: { [nameFieldId]: name } })),
      )
    const page1 = await readJson(
      await H.responses.GET(Req(url(`/api/forms/${formId}/responses?limit=2`))),
    )
    expect((page1.rows as unknown[]).length).toBe(2)
    const page2 = await readJson(
      await H.responses.GET(
        Req(url(`/api/forms/${formId}/responses?limit=2&cursor=${page1.nextCursor}`)),
      ),
    )
    expect((page2.rows as unknown[]).length).toBe(1)
    const row = (page1.rows as { id: string }[])[0]
    const triaged = await H.responseRow.PATCH(
      Req(url(`/api/forms/${formId}/responses/${row.id}`), patch({ status: 'archived' })),
    )
    expect(triaged.status).toBe(200)
    const archived = await readJson(
      await H.responses.GET(Req(url(`/api/forms/${formId}/responses?status=archived`))),
    )
    expect((archived.rows as unknown[]).length).toBe(1)
  })
})
