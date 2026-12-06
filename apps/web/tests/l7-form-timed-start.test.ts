/**
 * Starting a timed attempt (TMF-001 rule 2, spec 14.127).
 *
 * The start is server state: it records the instant the respondent first
 * interacts and hands back the deadline and the disclosure. These cases pin
 * down that an untimed form refuses a start, a timed one hands out a fresh
 * attempt each time, an unknown link answers not-found, and the stated window
 * survives the settings write.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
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

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-timed-start-')), 'timed.db')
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
  start: typeof import('@/server/handlers/f/[publicId]/start/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  publicForm: typeof import('@/server/handlers/f/[publicId]/route')
  draft: typeof import('@/server/handlers/forms/[id]/draft/route')
  responses: typeof import('@/server/handlers/forms/[id]/responses/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    start: await import('@/server/handlers/f/[publicId]/start/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    publicForm: await import('@/server/handlers/f/[publicId]/route'),
    draft: await import('@/server/handlers/forms/[id]/draft/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
    db: await import('@learning-hub/db'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

/**
 * Publishing costs one of the workspace's published pages and a workspace may hold five (USE-001
 * rule 8, `published_pages`), so every published form here gets a workspace of its own. They all
 * sharing one 'ws-timed' ran into that limit on the sixth publish and answered 403.
 */
let workspaceSeq = 0

/** A published form with one field, timed when `minutes` is given. */
async function makePublished(minutes: number | null) {
  const n = ++workspaceSeq
  // The create and publish check the caller's seat in the workspace, and an id with no row
  // behind it answers the same 404 a missing form gets, so the id this file names is seated.
  seatWorkspace(`ws-timed-${n}`)
  const created = await H.forms.POST(
    Req(
      url('/api/forms'),
      post({
        databaseId: `db-timed-${n}`,
        workspaceId: `ws-timed-${n}`,
        ownerId: ownerActorId(),
        title: 'Quiz',
        properties,
      }),
    ),
  )
  const form = await readJson(created)
  const field = await readJson(
    await H.fields.POST(
      Req(
        url(`/api/forms/${form.id}/fields`),
        post({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
      ),
    ),
  )
  if (minutes !== null) {
    const timed = await H.formId.PATCH(
      Req(url(`/api/forms/${form.id}`), patch({ timeLimitMinutes: minutes })),
    )
    expect(timed.status).toBe(200)
    expect((await readJson(timed)).timeLimitMinutes).toBe(minutes)
  }
  const published = await H.publish.POST(
    Req(url(`/api/forms/${form.id}/publish`), post({ actorId: ownerActorId() })),
  )
  expect(published.status).toBe(200)
  return {
    formId: form.id as string,
    publicId: (await readJson(published)).publicId as string,
    fieldId: field.id as string,
  }
}

/** The submission rows of one form, oldest first, read straight from the table. */
async function submissionRows(formId: string) {
  const { eq } = await import('drizzle-orm')
  const rows = await H.db.db
    .select()
    .from(H.db.formSubmissions)
    .where(eq(H.db.formSubmissions.formId, formId))
    .orderBy(H.db.formSubmissions.createdAt, H.db.formSubmissions.id)
  return rows
}

describe('starting an attempt (TMF-001 rules 1 and 2)', () => {
  it('refuses a start on an untimed form', async () => {
    const { publicId } = await makePublished(null)
    const res = await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({})))
    expect(res.status).toBe(400)
    expect((await readJson(res)).code).toBe('not_timed')
  })

  it('records the start and hands back the deadline and the disclosure', async () => {
    const { publicId } = await makePublished(20)
    const res = await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({})))
    expect(res.status).toBe(201)
    expect(res.headers.get('x-robots-tag')).toBe('noindex')
    const body = await readJson(res)
    expect(typeof body.token).toBe('string')
    expect((body.token as string).startsWith('fat.')).toBe(true)
    expect(body.remainingMs).toBe(20 * 60_000)
    expect(body.deadline).toBeTruthy()
    expect(body.disclosure).toEqual({
      minutes: 20,
      atZero: 'submit-current-answers',
      pausable: false,
    })
  })

  it('gives each start its own attempt rather than reusing one clock', async () => {
    const { publicId } = await makePublished(5)
    const first = await readJson(await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))))
    const second = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    expect(first.token).not.toBe(second.token)
  })

  it('refuses an unknown link and a window outside the stated range', async () => {
    const missing = await H.start.POST(Req(url('/api/f/f_nope/start'), post({})))
    expect(missing.status).toBe(404)

    // The create and publish check the caller's seat in the workspace, and an id with no row
    // behind it answers the same 404 a missing form gets, so the id this file names is seated.
    seatWorkspace('ws-timed')
    const created = await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-timed',
          workspaceId: 'ws-timed',
          ownerId: ownerActorId(),
          title: 'X',
          properties,
        }),
      ),
    )
    const form = await readJson(created)
    const bad = await H.formId.PATCH(
      Req(url(`/api/forms/${form.id}`), patch({ timeLimitMinutes: 0 })),
    )
    expect(bad.status).toBe(400)
  })
})

describe('submitting a timed attempt (TMF-001 rules 3 and 4)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('stamps the attempt clock on a submission made inside the window', async () => {
    const { formId, publicId, fieldId } = await makePublished(30)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    const res = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({
          answers: { [fieldId]: 'Aisha' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-1',
        }),
      ),
    )
    expect(res.status).toBe(201)
    const [row] = await submissionRows(formId)
    expect(row.submittedBy).toBe('person')
    expect(row.startedAt).toBe(attempt.startedAt)
    expect(row.extensionMinutes).toBe(0)
  })

  it('refuses a token that was started on a different form', async () => {
    const long = await makePublished(60)
    const short = await makePublished(5)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${long.publicId}/start`), post({}))),
    )
    const res = await H.submit.POST(
      Req(
        url(`/api/f/${short.publicId}/submit`),
        post({
          answers: { [short.fieldId]: 'Aisha' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-cross-form',
        }),
      ),
    )
    expect(res.status).toBe(409)
    expect((await readJson(res)).code).toBe('attempt_spent')
    expect(await submissionRows(short.formId)).toHaveLength(0)
  })

  it('still takes the answers when the clock ran out, and says a timeout took them', async () => {
    const { formId, publicId, fieldId } = await makePublished(5)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    // Six minutes past a five-minute window: the page was still open and the
    // answers are real, so they are kept and marked as a timeout (rule 3).
    vi.useFakeTimers()
    vi.setSystemTime(new Date(Date.now() + 6 * 60_000))
    const res = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({
          answers: { [fieldId]: 'Omar' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-2',
        }),
      ),
    )
    vi.useRealTimers()
    expect(res.status).toBe(201)
    const [row] = await submissionRows(formId)
    expect(row.submittedBy).toBe('timeout')
    expect(row.startedAt).toBe(attempt.startedAt)
  })

  it('refuses a second submission on a spent attempt and writes one row', async () => {
    const { formId, publicId, fieldId } = await makePublished(30)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    const send = (key: string) =>
      H.submit.POST(
        Req(
          url(`/api/f/${publicId}/submit`),
          post({
            answers: { [fieldId]: 'Nour' },
            attemptToken: attempt.token,
            idempotencyKey: key,
          }),
        ),
      )
    expect((await send('timed-key-3')).status).toBe(201)
    const again = await send('timed-key-4')
    expect(again.status).toBe(409)
    const body = await readJson(again)
    expect(body.code).toBe('attempt_spent')
    expect((await submissionRows(formId)).length).toBe(1)
  })

  it('refuses a token issued for another form, indistinguishably from an unknown one', async () => {
    // An attempt started on one form, presented to another. The clock is server state, so a token
    // that carries another form's window would stamp this form's row with a start and a limit
    // nobody here granted. It is refused exactly as an unknown token is, and the token stays open
    // for the form it was issued for.
    const mine = await makePublished(30)
    const other = await makePublished(30)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${other.publicId}/start`), post({}))),
    )
    const crossed = await H.submit.POST(
      Req(
        url(`/api/f/${mine.publicId}/submit`),
        post({
          answers: { [mine.fieldId]: 'Sara' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-6',
        }),
      ),
    )
    expect(crossed.status).toBe(409)
    const crossedBody = await readJson(crossed)
    expect(crossedBody.code).toBe('attempt_spent')

    const unknown = await H.submit.POST(
      Req(
        url(`/api/f/${mine.publicId}/submit`),
        post({
          answers: { [mine.fieldId]: 'Sara' },
          attemptToken: 'fat.not-a-real-token',
          idempotencyKey: 'timed-key-7',
        }),
      ),
    )
    expect(unknown.status).toBe(409)
    // Indistinguishable: the same status and the same body, so the answer says nothing about
    // whether the token existed or which form it belonged to.
    expect(await readJson(unknown)).toEqual(crossedBody)
    expect(await submissionRows(mine.formId)).toHaveLength(0)
    expect(await submissionRows(other.formId)).toHaveLength(0)

    // The refusal cost the respondent nothing: the same token still works on its own form.
    const own = await H.submit.POST(
      Req(
        url(`/api/f/${other.publicId}/submit`),
        post({
          answers: { [other.fieldId]: 'Sara' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-8',
        }),
      ),
    )
    expect(own.status).toBe(201)
  })

  it('keeps the attempt open when the answers were refused as invalid', async () => {
    const { publicId, fieldId } = await makePublished(30)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    const bad = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({ answers: { [fieldId]: '' }, attemptToken: attempt.token }),
      ),
    )
    expect(bad.status).toBe(400)
    const good = await H.submit.POST(
      Req(
        url(`/api/f/${publicId}/submit`),
        post({
          answers: { [fieldId]: 'Yara' },
          attemptToken: attempt.token,
          idempotencyKey: 'timed-key-5',
        }),
      ),
    )
    expect(good.status).toBe(201)
  })
})

describe('a timed form says so, and refuses to be resumable (TMF-001 rule 6, TMF-002)', () => {
  it('states the window with the published definition, before anyone starts', async () => {
    const timed = await makePublished(20)
    const timedBody = await readJson(await H.publicForm.GET(Req(url(`/api/f/${timed.publicId}`))))
    expect(timedBody.timeLimitMinutes).toBe(20)

    const untimed = await makePublished(null)
    const plain = await readJson(await H.publicForm.GET(Req(url(`/api/f/${untimed.publicId}`))))
    expect(plain.timeLimitMinutes).toBeNull()
  })

  it('refuses a draft with its reason, so save-and-resume cannot contradict the clock', async () => {
    const { formId, publicId } = await makePublished(10)
    const attempt = await readJson(
      await H.start.POST(Req(url(`/api/f/${publicId}/start`), post({}))),
    )
    const refused = await H.draft.POST(
      Req(
        url(`/api/forms/${formId}/draft`),
        post({ token: 'draft-token-0123456789', answers: {} }),
      ),
    )
    expect(refused.status).toBe(409)
    expect((await readJson(refused)).code).toBe('timed_form_no_resume')
    expect(attempt.token).toBeTruthy()
  })

  it('still saves a draft on an untimed form', async () => {
    const { formId } = await makePublished(null)
    const res = await H.draft.POST(
      Req(
        url(`/api/forms/${formId}/draft`),
        post({ token: 'draft-token-0123456789', answers: {} }),
      ),
    )
    expect(res.status).toBe(201)
  })
})
