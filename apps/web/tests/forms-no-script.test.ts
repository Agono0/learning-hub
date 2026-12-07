/**
 * A published form answered with JavaScript off (NJS-001, spec 14.122): the plain page lists every
 * question, and a urlencoded post lands in the same pipeline as a scripted one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-noscript-')), 'ns.db')
// The visitor address is read from X-Forwarded-For only when the install names its proxy.
process.env.LH_TRUSTED_PROXIES = '10.0.0.1'

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, body: unknown) =>
  new Request(url(p), {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

type H = {
  forms: typeof import('@/server/handlers/forms/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  plain: typeof import('@/server/handlers/f/[publicId]/plain/route')
  submitPlain: typeof import('@/server/handlers/f/[publicId]/submit-plain/route')
}
let h: H
let publicId = ''
let nameField = ''

beforeAll(async () => {
  // The route checks the caller's seat in the form's workspace, and an id with no row behind it
  // answers the same 404 a missing form gets, so the id this file names is seated first.
  seatWorkspace('ws-ns')
  h = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    plain: await import('@/server/handlers/f/[publicId]/plain/route'),
    submitPlain: await import('@/server/handlers/f/[publicId]/submit-plain/route'),
  }
  const created = await h.forms.POST(
    owner('/api/forms', {
      databaseId: 'db-ns',
      workspaceId: 'ws-ns',
      ownerId: ownerActorId(),
      title: 'Plain form',
      properties: [
        { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
      ],
    }),
  )
  const form = (await created.json()) as { id: string }
  const field = await h.fields.POST(
    owner(`/api/forms/${form.id}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  nameField = ((await field.json()) as { id: string }).id
  const pub = await h.publish.POST(
    owner(`/api/forms/${form.id}/publish`, { actorId: ownerActorId() }),
  )
  // A refusal here used to be silent: the suite read `.publicId` off the refusal body and failed
  // twenty lines later on a 404 built from an empty id. The status is asserted where the call is.
  expect(pub.status).toBe(200)
  publicId = ((await pub.json()) as { publicId: string }).publicId
})

const post = (fields: Record<string, string>) =>
  h.submitPlain.POST(
    new Request(url(`/api/f/${publicId}/submit-plain`), {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    }),
  )

describe('the plain page', () => {
  it('is a script-free document with a real form post', async () => {
    const res = await h.plain.GET(new Request(url(`/api/f/${publicId}/plain`)))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'")
    const html = await res.text()
    expect(html).not.toContain('<script')
    expect(html).toContain('method="post"')
    expect(html).toContain(`name="q_${nameField}"`)
  })

  it('answers an unknown link with a 404 page', async () => {
    const res = await h.plain.GET(new Request(url('/api/f/nope/plain')))
    expect(res.status).toBe(404)
  })
})

describe('the plain post', () => {
  it('records an answer and prints the reference', async () => {
    const res = await post({ [`q_${nameField}`]: 'Amal', idempotencyKey: 'plain-key-0001' })
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('<strong>')
  })

  it('lists the refusal when a required answer is missing', async () => {
    const res = await post({ idempotencyKey: 'plain-key-0002' })
    expect(res.status).toBe(400)
    expect(await res.text()).toContain('/api/f/')
  })
})

describe('the plain post is rate limited (it shares the submit handler)', () => {
  // submit-plain has no limiter of its own: it forwards to the submit route with the client's
  // user-agent and x-forwarded-for, so the same per-form, per-client tracker counts it. This pins
  // that claim, so a refactor that stops forwarding the client facts fails here. The limit is only
  // as good as x-forwarded-for: behind a proxy that does not set it, every client shares one key.
  const from = (address: string, n: number) =>
    h.submitPlain.POST(
      new Request(url(`/api/f/${publicId}/submit-plain`), {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-forwarded-for': address,
        },
        body: new URLSearchParams({
          [`q_${nameField}`]: `Rate ${n}`,
          idempotencyKey: `rate-key-${address}-${n}`,
        }).toString(),
      }),
    )

  it('refuses a client that fills its window and still serves another client', async () => {
    const statuses: number[] = []
    for (let i = 0; i < 40; i += 1) statuses.push((await from('203.0.113.7', i)).status)
    expect(statuses[0]).toBe(200)
    expect(statuses).toContain(429)
    expect((await from('203.0.113.99', 0)).status).toBe(200)
  })
})
