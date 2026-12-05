/**
 * One response per respondent through the submit path (ORP-001, spec 14.118).
 *
 * The limit is a form property enforced by the server, so it holds on every
 * surface: the first response from an identity is accepted, the second is
 * refused with the fact and nothing else, and a closed form's message wins over
 * the already-answered one when both apply.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-orp-')), 'orp.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
  db: typeof import('@learning-hub/db')
}

let H: Handlers

beforeAll(async () => {
  H = {
    forms: await import('@/server/handlers/forms/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
    db: await import('@learning-hub/db'),
  }
})

// No fields: the limit is what this suite is about, and an empty form keeps
// the submit body free of validation noise.
const properties: unknown[] = []

/** A published form whose limit is `mode`. */
async function publishForm(mode: 'off' | 'account' | 'email', dbSuffix: string) {
  const created = await (
    await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: `db-${dbSuffix}`,
          workspaceId: `ws-${dbSuffix}`,
          ownerId: ownerActorId(),
          title: 'Signup',
          properties,
        }),
      ),
    )
  ).json()
  const formId = created.id as string
  // The setting is a form column; the repo write stands in for the publishing
  // panel's save until that panel carries it.
  H.db.setOneResponsePer(formId, mode)
  const published = await (
    await H.publish.POST(
      Req(url(`/api/forms/${formId}/publish`), post({ actorId: ownerActorId() })),
    )
  ).json()
  return { formId, publicId: published.publicId as string }
}

const submit = (publicId: string, account: string, key: string) =>
  H.submit.POST(
    Req(
      url(`/api/f/${publicId}/submit`),
      post({ answers: {}, idempotencyKey: key, submitterAccountId: account }),
    ),
  )

describe('one response per account (ORP-001)', () => {
  it('accepts the first and refuses the second, with no old answers in the refusal', async () => {
    const { publicId } = await publishForm('account', 'a')
    const first = await submit(publicId, 'acct-1', 'key-0001')
    expect([200, 201]).toContain(first.status)
    const second = await submit(publicId, 'acct-1', 'key-0002')
    expect(second.status).toBe(409)
    const body = await second.json()
    expect(body.reason).toBe('already_answered')
    // Rule 2: the door says the fact and hands back nothing.
    expect(JSON.stringify(body)).not.toMatch(/answers/i)
  })

  it('lets a different identity answer', async () => {
    const { publicId } = await publishForm('account', 'b')
    expect([200, 201]).toContain((await submit(publicId, 'acct-a', 'key-0001')).status)
    expect([200, 201]).toContain((await submit(publicId, 'acct-b', 'key-0002')).status)
  })

  it('accepts everything when the limit is off', async () => {
    const { publicId } = await publishForm('off', 'c')
    expect([200, 201]).toContain((await submit(publicId, 'acct-1', 'key-0001')).status)
    expect([200, 201]).toContain((await submit(publicId, 'acct-1', 'key-0002')).status)
  })

  it('refuses an attempt with no identity rather than accepting it unrecorded', async () => {
    const { publicId } = await publishForm('account', 'd')
    const anonymous = await H.submit.POST(
      Req(url(`/api/f/${publicId}/submit`), post({ answers: {}, idempotencyKey: 'key-anon-1' })),
    )
    expect(anonymous.status).toBe(401)
    expect((await anonymous.json()).reason).toBe('identity_required')
  })

  it('lets a closed form win over the already-answered message (rule 4)', async () => {
    const { formId, publicId } = await publishForm('account', 'e')
    expect([200, 201]).toContain((await submit(publicId, 'acct-1', 'key-0001')).status)
    H.db.updateForm(formId, { state: 'closed', closedReason: 'switch' })
    const afterClose = await submit(publicId, 'acct-1', 'key-0002')
    expect(afterClose.status).toBe(410)
    expect((await afterClose.json()).error).toMatch(/closed/i)
  })
})
