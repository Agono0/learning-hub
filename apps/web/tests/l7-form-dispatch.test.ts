/** Lane L7: a recorded response fires the workspace's form-submission rules (AUE-002). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'l7-dispatch-')), 'db.sqlite')
// Automation routes need a verified principal (#439). Every request carries the owner session;
// the public submit route ignores it, so the same helper serves the whole file.
const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { ...ownerHeaders(), 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const W = 'ws-dispatch'

let forms: typeof import('@/server/handlers/forms/route')
let fields: typeof import('@/server/handlers/forms/[id]/fields/route')
let publish: typeof import('@/server/handlers/forms/[id]/publish/route')
let submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
let auto: typeof import('@/server/handlers/automations/route')
let autoEnable: typeof import('@/server/handlers/automations/[id]/enable/route')
let autoRuns: typeof import('@/server/handlers/automations/[id]/runs/route')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  seatWorkspace('ws-dispatch')
  forms = await import('@/server/handlers/forms/route')
  fields = await import('@/server/handlers/forms/[id]/fields/route')
  publish = await import('@/server/handlers/forms/[id]/publish/route')
  submit = await import('@/server/handlers/f/[publicId]/submit/route')
  auto = await import('@/server/handlers/automations/route')
  autoEnable = await import('@/server/handlers/automations/[id]/enable/route')
  autoRuns = await import('@/server/handlers/automations/[id]/runs/route')
  db = await import('@learning-hub/db')
})

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

async function makeForm(title: string) {
  const created = await forms.POST(
    new Request(
      url('/api/forms'),
      post({ databaseId: 'db-d', workspaceId: W, ownerId: ownerActorId(), title, properties }),
    ),
  )
  const form = (await created.json()) as { id: string }
  const f = await fields.POST(
    new Request(
      url(`/api/forms/${form.id}/fields`),
      post({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
    ),
  )
  const field = (await f.json()) as { id: string }
  const pub = await publish.POST(
    new Request(url(`/api/forms/${form.id}/publish`), post({ actorId: ownerActorId() })),
  )
  const { publicId } = (await pub.json()) as { publicId: string }
  return { formId: form.id, publicId, fieldId: field.id }
}

async function makeRule(formId: string, enabled = true) {
  const res = await auto.POST(
    new Request(
      url('/api/automations'),
      post({
        workspaceId: W,
        actorId: ownerActorId(),
        rule: {
          name: 'On submit',
          trigger: { type: 'form_submitted', formId },
          conditions: [],
          actions: [{ type: 'send_notification', params: { title: 'New response' } }],
        },
      }),
    ),
  )
  const { rule } = (await res.json()) as { rule: { id: string } }
  if (enabled)
    await autoEnable.POST(
      new Request(url('/api/x'), post({ workspaceId: W, enabled: true })),
      ctx(rule.id),
    )
  return rule.id
}

it('a recorded submission fires the form rule once; a duplicate fires nothing', async () => {
  const { formId, publicId, fieldId } = await makeForm('Intake')
  const ruleId = await makeRule(formId)
  const answers = { [fieldId]: 'Ada' }
  const first = await submit.POST(
    new Request(
      url(`/api/f/${publicId}/submit`),
      post({ answers, idempotencyKey: 'sub-dispatch-1' }),
    ),
    ctx(publicId),
  )
  expect(first.status).toBe(201)
  const runsOf = async () =>
    (
      (await (
        await autoRuns.GET(
          new Request(url('/api/x?workspaceId=' + W), { headers: ownerHeaders() }),
          ctx(ruleId),
        )
      ).json()) as { runs: { kind: string; status: string }[] }
    ).runs
  expect(await runsOf()).toHaveLength(1)
  expect((await runsOf())[0]).toMatchObject({ status: 'success' })
  // The owner got the in-app message the rule's action wrote.
  expect(
    db.automationMessagesRepo
      .listMessages(ownerActorId())
      .some((m: { title: string }) => m.title === 'New response'),
  ).toBe(true)

  // FRS-004 rule 2: the duplicate returns the original confirmation and fires nothing.
  const dup = await submit.POST(
    new Request(
      url(`/api/f/${publicId}/submit`),
      post({ answers, idempotencyKey: 'sub-dispatch-1' }),
    ),
    ctx(publicId),
  )
  expect(dup.status).toBe(200)
  expect(await runsOf()).toHaveLength(1)

  // A second, genuinely new response fires a second run.
  const second = await submit.POST(
    new Request(url(`/api/f/${publicId}/submit`), post({ answers })),
    ctx(publicId),
  )
  expect(second.status).toBe(201)
  expect(await runsOf()).toHaveLength(2)
})

it('a rule for another form or workspace hears nothing', async () => {
  const a = await makeForm('Form A')
  const b = await makeForm('Form B')
  const ruleOnB = await makeRule(b.formId)
  const res = await submit.POST(
    new Request(url(`/api/f/${a.publicId}/submit`), post({ answers: { [a.fieldId]: 'Bo' } })),
    ctx(a.publicId),
  )
  expect(res.status).toBe(201)
  const runs = (
    (await (
      await autoRuns.GET(
        new Request(url('/api/x?workspaceId=' + W), { headers: ownerHeaders() }),
        ctx(ruleOnB),
      )
    ).json()) as { runs: unknown[] }
  ).runs
  expect(runs).toHaveLength(0)
})
