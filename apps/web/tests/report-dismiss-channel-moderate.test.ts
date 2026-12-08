/**
 * Closing a report asks the channel moderation authority, and no key can hold it (#5528).
 *
 * `POST /api/reports/[id]/dismiss` asked `content.edit` and nothing else. That is the authority to
 * edit a page, not to decide someone else's report about someone else's card: a key minted for
 * writing pages carried it, so a `page:write` key closed reports on channels its owner moderated.
 * The route asks `channel.moderate` instead, which is catalogued with a label a person can be
 * asked to grant, granted to the editor, admin and owner roles (the same set `content.edit`
 * admitted), and named by no scope at all - so a key is refused however it was minted.
 *
 * The refusal is the whole point, so the biting test is the key holding EVERY scope: it is a real
 * key from `createApiKey`, sent as `Authorization: Bearer`, and it answers 403 `capability_missing`
 * with the report still open. The owner's own session closes the same report on the next line, so
 * the refusal is about the key and not about a route that refuses everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { en as accessOverviewEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-access-overview'
import {
  BUILTIN_ROLE_CAPABILITIES,
  CAPABILITIES,
  isCapabilityId,
} from '@learning-hub/core/workspace/capabilities'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-report-moderate-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const CAPABILITY = 'channel.moderate'

let REPORTS: typeof import('@/server/handlers/channels/[id]/reports/route')
let DISMISS: typeof import('@/server/handlers/reports/[id]/dismiss/route')
let owner: TestOwner
let everyScopeKey: RestrictedKey
let filed = 0

const ctxFor = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  REPORTS = await import('@/server/handlers/channels/[id]/reports/route')
  DISMISS = await import('@/server/handlers/reports/[id]/dismiss/route')
  everyScopeKey = mintRestrictedKey(owner, { scopes: allScopes(), origin: ORIGIN })
})

/** File a report against a fresh card and return its id. */
async function fileReport(channel = 'chan-1'): Promise<string> {
  filed += 1
  const res = await REPORTS.POST(
    owner.request(`/api/channels/${channel}/reports`, {
      method: 'POST',
      // A fixture note, not the app's sentence: the check flagged it for colliding with
      // `s4n.a11y.wrong`, and renaming the fixture is the fix it asks for.
      json: { sourceKey: `card-${filed}`, kind: 'wrongAnswer', note: 'answer key mismatch' },
    }),
    ctxFor(channel),
  )
  expect(res.status).toBe(200)
  const body = (await res.json()) as { report: { id: string } }
  return body.report.id
}

/** The open queue for a channel, as the publisher's screen reads it. */
async function openCards(channel = 'chan-1'): Promise<string[]> {
  const res = await REPORTS.GET(
    owner.request(`/api/channels/${channel}/reports`, { method: 'GET' }),
    ctxFor(channel),
  )
  const body = (await res.json()) as { groups: { sourceKey: string }[] }
  return body.groups.map((group) => group.sourceKey)
}

const dismiss = (id: string, headers: Record<string, string>) =>
  DISMISS.POST(
    new Request(`${ORIGIN}/api/reports/${id}/dismiss`, { method: 'POST', headers }),
    ctxFor(id),
  )

describe('the capability the dismiss route asks', () => {
  it('is in the catalog, with the label a person is asked to grant', () => {
    expect(isCapabilityId(CAPABILITY)).toBe(true)
    const def = CAPABILITIES.find((entry) => entry.id === CAPABILITY)
    // The roles screen reads this sentence from the lane catalog, so the test takes it from there
    // instead of typing a second copy that could drift from it.
    expect(def?.label).toBe(accessOverviewEn['access.overview.power.channel.moderate'])
  })

  it('is held by the roles content.edit already admitted, and by no other', () => {
    for (const role of ['owner', 'admin', 'editor'] as const)
      expect(BUILTIN_ROLE_CAPABILITIES[role]).toContain(CAPABILITY)
    for (const role of ['commenter', 'viewer'] as const)
      expect(BUILTIN_ROLE_CAPABILITIES[role]).not.toContain(CAPABILITY)
  })

  it('is granted by no scope, so no key can be minted to hold it', () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain(CAPABILITY)
    expect(capabilitiesForScopes(allScopes())).not.toContain(CAPABILITY)
  })
})

describe('a key holding every scope cannot close a report', () => {
  it('is refused with capability_missing and leaves the report open', async () => {
    const id = await fileReport()
    expect(await openCards()).toContain(`card-${filed}`)

    const res = await dismiss(id, everyScopeKey.headers)

    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
    // Nothing happened: the report is still in the publisher's open queue.
    expect(await openCards()).toContain(`card-${filed}`)
  })

  it('the owner session closes the same report, so the refusal is about the key', async () => {
    const id = await fileReport()
    const res = await DISMISS.POST(
      owner.request(`/api/reports/${id}/dismiss`, { method: 'POST', json: {} }),
      ctxFor(id),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { notified: boolean }).notified).toBe(false)
    expect(await openCards()).not.toContain(`card-${filed}`)
  })
})
