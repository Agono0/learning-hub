/**
 * A public form submit refuses an API key outright (#2816, #5971).
 *
 * The form's public id is the credential; an account only decides who a response is recorded under.
 * A key resolves to the account that minted it, so a submission carrying one would be recorded as
 * the owner's - an escalation on a door that needs no account at all. The route now refuses a key
 * before it parses the body, and an anonymous respondent is untouched.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-public-key-')), 'public.db')

const ORIGIN = 'http://localhost'
const WORKSPACE = 'ws-keyform'

type H = {
  forms: typeof import('@/server/handlers/forms/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  submit: typeof import('@/server/handlers/f/[publicId]/submit/route')
}

let owner: TestOwner
let key: RestrictedKey
let h: H
let publicId = ''

const post = (headers: Record<string, string>, path: string, body: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  seatWorkspace(WORKSPACE)
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId: WORKSPACE, label: 'form' })
  h = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    submit: await import('@/server/handlers/f/[publicId]/submit/route'),
  }
  const created = await h.forms.POST(
    owner.request('/api/forms', {
      method: 'POST',
      json: {
        databaseId: 'db-keyform',
        workspaceId: WORKSPACE,
        ownerId: owner.actorId,
        title: 'Survey',
        properties: [
          { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
        ],
      },
    }),
  )
  expect(created.status).toBe(200)
  const formId = ((await created.json()) as { id: string }).id
  await h.fields.POST(
    owner.request(`/api/forms/${formId}/fields`, {
      method: 'POST',
      json: { propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true },
    }),
  )
  const pub = await h.publish.POST(
    owner.request(`/api/forms/${formId}/publish`, { method: 'POST', json: { actorId: owner.actorId } }),
  )
  expect(pub.status).toBe(200)
  publicId = ((await pub.json()) as { publicId: string }).publicId
})

const ctx = () => ({ params: Promise.resolve({ publicId }) }) as never

describe('a public form submit', () => {
  it('refuses a page:read key before it reads the body', async () => {
    const res = await h.submit.POST(
      post(key.headers, `/api/f/${publicId}/submit`, { answers: { p1: 'Ada' } }),
      ctx(),
    )
    expect(res.status).toBe(403)
    expect(await res.text()).toContain('key_route_ungated')
  })

  it('still answers an anonymous respondent on the form rules', async () => {
    const res = await h.submit.POST(
      post({}, `/api/f/${publicId}/submit`, { answers: {} }),
      ctx(),
    )
    expect(res.status).not.toBe(403)
  })
})
