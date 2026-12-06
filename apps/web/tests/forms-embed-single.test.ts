/**
 * One question embedded alone (EMB-004, spec 14.10), driven against a temp
 * SQLite database: the single-question page asks only its question and keeps
 * the owner's frame policy, a submission through it is recorded with the same
 * shape as a full response plus the partial marker, a conditional question and
 * a question that is gone each answer a stated page, the full-form link is the
 * owner's switch, and the counts and the CSV export leave partial responses
 * out and say so.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-embed-q-')), 'embedq.db')

const url = (p: string) => `http://embedq.test${p}`
const owner = (p: string, body?: unknown) =>
  new Request(url(p), {
    ...(body === undefined ? {} : { method: 'POST' }),
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const patch = (p: string, body: unknown) =>
  new Request(url(p), {
    method: 'PATCH',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const plainPost = (p: string, fields: Record<string, string>) =>
  new Request(url(p), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  })

type H = {
  forms: typeof import('@/server/handlers/forms/route')
  form: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  embed: typeof import('@/server/handlers/forms/[id]/embed/route')
  question: typeof import('@/server/handlers/f/[publicId]/q/[fieldId]/route')
  submitPlain: typeof import('@/server/handlers/f/[publicId]/submit-plain/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  responses: typeof import('@/server/handlers/forms/[id]/responses/route')
  exportCsv: typeof import('@/server/handlers/forms/[id]/export.csv/route')
}

let h: H
let formId = ''
let publicId = ''
let nameField = ''
let emailField = ''
let conditionalField = ''

beforeAll(async () => {
  // The route checks the caller's seat in the form's workspace, and an id with no row behind it
  // answers the same 404 a missing form gets, so the id this file names is seated first.
  seatWorkspace('ws-eq')
  h = {
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    embed: await import('@/server/handlers/forms/[id]/embed/route'),
    question: await import('@/server/handlers/f/[publicId]/q/[fieldId]/route'),
    submitPlain: await import('@/server/handlers/f/[publicId]/submit-plain/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    responses: await import('@/server/handlers/forms/[id]/responses/route'),
    exportCsv: await import('@/server/handlers/forms/[id]/export.csv/route'),
  }
  // The forms routes check the caller's seat in the workspace the body names, and this suite was
  // written before that guard existed, so it answered 403/404 from a fixture with no row behind it.
  seatWorkspace('ws-eq')
  const created = await h.forms.POST(
    owner('/api/forms', {
      databaseId: 'db-eq',
      workspaceId: 'ws-eq',
      ownerId: ownerActorId(),
      title: 'Survey',
      properties: [
        { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
        { id: 'p2', name: 'Email', type: 'text', config: {}, position: 'b', deletedAt: null },
        { id: 'p3', name: 'Why', type: 'text', config: {}, position: 'c', deletedAt: null },
      ],
    }),
  )
  formId = ((await created.json()) as { id: string }).id
  const name = await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  nameField = ((await name.json()) as { id: string }).id
  const email = await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p2',
      propertyType: 'text',
      label: 'Your email',
      required: false,
    }),
  )
  emailField = ((await email.json()) as { id: string }).id
  // A question that only shows when the name is answered (FFM-005).
  const conditional = await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p3',
      propertyType: 'text',
      label: 'Why',
      required: false,
      rules: { visibleWhen: { fieldId: nameField, operator: 'is_not_empty' } },
    }),
  )
  conditionalField = ((await conditional.json()) as { id: string }).id
  const pub = await h.publish.POST(
    owner(`/api/forms/${formId}/publish`, { actorId: ownerActorId() }),
  )
  // A refusal here used to be silent: the suite read `.publicId` off the refusal body and failed
  // twenty lines later on a 404 built from an empty id. The status is asserted where the call is.
  expect(pub.status).toBe(200)
  publicId = ((await pub.json()) as { publicId: string }).publicId
  await h.embed.PATCH(
    patch(`/api/forms/${formId}/embed`, { mode: 'restricted', origins: ['https://a.example'] }),
  )
})

describe('the single-question page', () => {
  it("asks only its question, says it is one of many, and keeps the owner's frame policy", async () => {
    const res = await h.question.GET(new Request(url(`/api/f/${publicId}/q/${nameField}`)))
    expect(res.status).toBe(200)
    const csp = res.headers.get('content-security-policy') ?? ''
    // EMB-004 rule 5: the same allow-list as the full form's embed page.
    expect(csp).toContain("frame-ancestors 'self' https://a.example")
    expect(csp).toContain("script-src 'self'")
    const html = await res.text()
    expect(html).toContain('This is one question of a longer form.')
    expect(html).toContain(`name="q_${nameField}"`)
    expect(html).not.toContain(`name="q_${emailField}"`)
    // Rule 1: the post names the question, so the server narrows validation.
    expect(html).toContain(`question=${nameField}`)
  })

  it('answers a question that is no longer on the form with a stated page (rule 10)', async () => {
    const res = await h.question.GET(new Request(url(`/api/f/${publicId}/q/gone_field`)))
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('This question is no longer on the form')
    expect(html).toContain('Open the full form')
    // The form may be framed, so the message shows inside the frame.
    expect(res.headers.get('content-security-policy')).toContain(
      "frame-ancestors 'self' https://a.example",
    )
  })

  it('refuses a conditional question and says why (rule 6)', async () => {
    const res = await h.question.GET(new Request(url(`/api/f/${publicId}/q/${conditionalField}`)))
    const html = await res.text()
    expect(html).toContain('This question cannot be embedded on its own')
    expect(html).toContain(en('l7.embed.q.refused.conditional'))
  })

  it('refuses every question when nobody may embed the form (rule 5)', async () => {
    await h.embed.PATCH(patch(`/api/forms/${formId}/embed`, { mode: 'restricted', origins: [] }))
    const res = await h.question.GET(new Request(url(`/api/f/${publicId}/q/${nameField}`)))
    expect(res.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
    expect(await res.text()).toContain('This form cannot be embedded here.')
    await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, {
        mode: 'restricted',
        origins: ['https://a.example'],
      }),
    )
  })

  it('offers the settings for each question, with a snippet or the reason it has none', async () => {
    const res = await h.embed.GET(owner(`/api/forms/${formId}/embed`))
    const { embed } = (await res.json()) as {
      embed: {
        singleQuestionFullLink: boolean
        questions: {
          id: string
          embeddable: boolean
          refusal: string | null
          snippet: string | null
        }[]
      }
    }
    expect(embed.singleQuestionFullLink).toBe(true)
    const name = embed.questions.find((question) => question.id === nameField)!
    expect(name.embeddable).toBe(true)
    expect(name.snippet).toContain(`/api/f/${publicId}/q/${nameField}`)
    const conditional = embed.questions.find((question) => question.id === conditionalField)!
    expect(conditional.embeddable).toBe(false)
    expect(conditional.refusal).toBe('conditional')
    expect(conditional.snippet).toBeNull()
  })
})

describe('a single-question submission', () => {
  it('records the same shape with a partial marker, and only its own answer', async () => {
    const res = await h.submitPlain.POST(
      plainPost(`/api/f/${publicId}/submit-plain?embed=1&question=${nameField}`, {
        [`q_${nameField}`]: 'Amal',
        // A stray answer for another question must not widen the submission.
        [`q_${emailField}`]: 'amal@example.test',
        idempotencyKey: 'single-key-0001',
      }),
    )
    expect(res.status).toBe(200)
    const html = await res.text()
    // Rule 4: the full form is offered after the answer by default.
    expect(html).toContain(`<a href="/f/${publicId}">Open the full form</a>`)

    const inbox = await h.responses.GET(owner(`/api/forms/${formId}/responses`))
    const body = (await inbox.json()) as {
      rows: { id: string; partial: number; values: Record<string, unknown> }[]
      counts: { complete: number; partial: number }
    }
    const row = body.rows.find((candidate) => candidate.values[nameField] === 'Amal')!
    expect(row.partial).toBe(1)
    expect(Object.keys(row.values)).toEqual([nameField])
    expect(body.counts.partial).toBe(1)
    expect(body.counts.complete).toBe(0)
  })

  it('drops the full-form link when the owner turned it off (rule 4)', async () => {
    await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, {
        mode: 'restricted',
        origins: ['https://a.example'],
        singleQuestionFullLink: false,
      }),
    )
    const res = await h.submitPlain.POST(
      plainPost(`/api/f/${publicId}/submit-plain?embed=1&question=${emailField}`, {
        [`q_${emailField}`]: 'amal@example.test',
        idempotencyKey: 'single-key-0002',
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.text()).not.toContain('Open the full form')
    await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, {
        mode: 'restricted',
        origins: ['https://a.example'],
        singleQuestionFullLink: true,
      }),
    )
  })

  it('still enforces the required questions on the full form', async () => {
    // The narrowing is the single-question path's alone: a plain post with no
    // name is refused, so the partial route cannot become a way around it.
    const res = await h.submitPlain.POST(
      plainPost(`/api/f/${publicId}/submit-plain`, {
        [`q_${emailField}`]: 'someone@example.test',
        idempotencyKey: 'single-key-0003',
      }),
    )
    expect(res.status).toBe(400)
  })

  it('refuses a partial marker that no plain post signed (rule 2)', async () => {
    // The marker is the server's decision from the URL it rendered. Without the signature the
    // plain post sends, it is just a field in a body: set it and every required question on the
    // form is skipped, which is what this route did before the proof existed.
    const res = await h.submit.POST(
      new Request(url(`/api/f/${publicId}/submit`), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          answers: { [nameField]: 'Ada' },
          partialOnly: nameField,
          idempotencyKey: 'key-unsigned-1',
        }),
      }),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code?: string }).code).toBe('partial_unproven')
  })

  it('answers a post that names a question the form no longer has', async () => {
    const res = await h.submitPlain.POST(
      plainPost(`/api/f/${publicId}/submit-plain?embed=1&question=gone_field`, {
        idempotencyKey: 'single-key-0004',
      }),
    )
    expect(res.status).toBe(404)
  })
})

describe('counting and exporting with partial responses', () => {
  it('counts a whole response apart from the single-question ones (rule 9)', async () => {
    const full = await h.submitPlain.POST(
      plainPost(`/api/f/${publicId}/submit-plain`, {
        [`q_${nameField}`]: 'Bilal',
        idempotencyKey: 'single-key-0005',
      }),
    )
    expect(full.status).toBe(200)
    const inbox = await h.responses.GET(owner(`/api/forms/${formId}/responses`))
    const body = (await inbox.json()) as { counts: { complete: number; partial: number } }
    expect(body.counts).toMatchObject({ complete: 1, partial: 2 })
  })

  it('leaves partial responses out of the CSV and says how many (FAN-003 rule 7)', async () => {
    const res = await h.exportCsv.GET(owner(`/api/forms/${formId}/export.csv`))
    expect(res.status).toBe(200)
    const csv = await res.text()
    expect(csv).toContain('single-question responses excluded: 2')
    // One whole response, so one data row besides the two header rows.
    const lines = csv.split('\r\n').filter(Boolean)
    const headerRows = lines.filter((line) => line.includes('Your name'))
    expect(headerRows.length).toBeGreaterThanOrEqual(1)
    expect(csv).toContain('Bilal')
    expect(csv).not.toContain('Amal')
  })
})
