/**
 * The two billing writes ask `billing.manage`, and a key holding only the read capability is refused
 * both (#5533).
 *
 * `resolveBillingWorkspace` takes the capability the call needs and defaults it to `billing.view`.
 * `/api/billing/settings` POST and `/api/billing/tax-exemption` POST both left the default in place,
 * so a `billing:read` key moved what a workspace is billed under and filed a tax-exemption claim
 * with the capability that only authorises reading the bill. The settlements, subscription and
 * records writes already passed `billing.manage`.
 *
 * The biting cases are the two POSTs with a key that holds `billing.view` and not `billing.manage`;
 * the same key still reads the tax-exemption screen and the owner's session still writes, so the
 * refusals are about the capability and not about a route that refuses keys or refuses writes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-billing-manage-')), 'test.db')

const ORIGIN = 'http://localhost:3000'

let SETTINGS: typeof import('@/server/handlers/billing/settings/route')
let TAX: typeof import('@/server/handlers/billing/tax-exemption/route')
let owner: TestOwner
let readKey: RestrictedKey

const asKey = (path: string, body: unknown) =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { ...readKey.headers, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  SETTINGS = await import('@/server/handlers/billing/settings/route')
  TAX = await import('@/server/handlers/billing/tax-exemption/route')
  // `billing:read` is the scope that grants billing.view, and nothing grants billing.manage to a key.
  readKey = mintRestrictedKey(owner, { scopes: ['billing:read'], origin: ORIGIN })
})

describe('the key the cases use', () => {
  it('holds the read capability and not the write one', () => {
    expect(capabilitiesForScopes(['billing:read'])).toContain('billing.view')
    expect(capabilitiesForScopes(['billing:read'])).not.toContain('billing.manage')
  })
})

describe('a billing:read key cannot write billing', () => {
  it('is refused the workspace billing settings write', async () => {
    const res = await SETTINGS.POST(
      asKey('/api/billing/settings', { key: 'billingTimezone', value: 'Africa/Cairo' }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('is refused the tax-exemption claim write', async () => {
    const res = await TAX.POST(
      asKey('/api/billing/tax-exemption', {
        kind: 'vat',
        authorityId: 'EG-vat',
        evidenceRef: 'evidence-1',
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('still reads the tax-exemption screen, so the refusal is the write', async () => {
    const res = await TAX.GET(
      new Request(`${ORIGIN}/api/billing/tax-exemption`, {
        method: 'GET',
        headers: readKey.headers,
      }),
    )
    expect(res.status).toBe(200)
  })
})

describe("the owner's session writes what the key could not", () => {
  it('saves the billing timezone', async () => {
    const res = await SETTINGS.POST(
      owner.request('/api/billing/settings', {
        method: 'POST',
        json: { key: 'billingTimezone', value: 'Africa/Cairo' },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ key: 'billingTimezone', saved: true })
  })
})
