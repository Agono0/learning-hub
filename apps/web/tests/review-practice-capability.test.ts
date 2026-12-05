/** The card read asks for the capability a content read needs, so a key is bounded by its scopes. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { apiKeysRepo, createWorkspace } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-practice-')), 'db.sqlite')

let owner: TestOwner
let R: typeof import('@/server/handlers/review/practice/route')
let readKey = ''
let examKey = ''

const path = '/api/review/practice?cardId=999999'
const get = (headers: Record<string, string> = {}) =>
  R.GET(new Request(`http://localhost:3000${path}`, { headers }))

beforeAll(async () => {
  owner = await makeTestOwner()
  R = await import('@/server/handlers/review/practice/route')
  const ws = createWorkspace({
    name: 'Practice',
    slug: 'practice-cap',
    creatorId: 'u-practice',
    creatorEmail: 'o@practice.test',
    creatorLanguage: 'en',
  }).workspaceId as string
  const mint = (scopes: string[]) =>
    apiKeysRepo.createApiKey({ workspaceId: ws, principalId: owner.actorId, label: scopes[0]!, scopes })
      .value
  readKey = mint(['page:read'])
  examKey = mint(['exam:write'])
})

describe('review practice read', () => {
  it('refuses a caller with no credentials', async () => {
    expect((await get()).status).toBe(401)
  })

  it('refuses a key whose scopes carry no read capability', async () => {
    const res = await get(owner.bearer(examKey))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('still answers a key that holds the read capability, and the owner session', async () => {
    // Past the check an unknown card is a 404; the point is that it is not a refusal.
    expect((await get(owner.bearer(readKey))).status).toBe(404)
    const session = await R.GET(owner.request(path))
    expect(session.status).toBe(404)
  })
})
