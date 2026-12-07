/**
 * Closing a report asks `channel.moderate`, and asks it before the lookup.
 *
 * Dismissing a report decides someone else's report about someone else's card, so `content.edit`
 * was the wrong authority: a `page:write` key could close a report. No scope grants
 * `channel.moderate` (`packages/core/src/publicapi/scopes.ts`), so a key answers 403
 * `capability_missing` - and it answers that for an id that does not exist too, so the refusal
 * cannot be read as a report's existence.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-report-dismiss-')), 'rd.db')

let route: typeof import('../src/server/handlers/reports/[id]/dismiss/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = makeTestOwner()
  key = mintRestrictedKey(owner)
  route = await import('../src/server/handlers/reports/[id]/dismiss/route')
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (headers: Record<string, string>, id: string) =>
  new Request(`http://localhost/api/reports/${id}/dismiss`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: '{}',
  })

describe('POST /api/reports/[id]/dismiss', () => {
  it('refuses a key that holds content.edit', async () => {
    const res = await route.POST(post(key.headers, 'rep-1'), ctx('rep-1'))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('refuses the key before the lookup, so an absent report and a present one answer alike', async () => {
    const res = await route.POST(post(key.headers, 'no-such-report'), ctx('no-such-report'))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('lets the owner session reach the lookup', async () => {
    const res = await route.POST(
      owner.request('/api/reports/no-such-report/dismiss', { method: 'POST', json: {} }),
      ctx('no-such-report'),
    )
    expect(res.status).toBe(404)
  })
})
