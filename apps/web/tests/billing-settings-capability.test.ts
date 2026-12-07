/**
 * The billing settings screen reads with `billing.view` and writes with `billing.manage`.
 *
 * `resolveBillingWorkspace` takes the capability the caller needs and defaults it to the read one,
 * so a single `workspaceOf` helper behind GET and POST handed the write the read capability: a
 * `billing:read` key could move what the workspace is billed under. A key inherits its owner's seat
 * and role, so the seat check alone never caught it.
 *
 * On main the key's POST answers 200. After the fix it answers 403 `capability_missing`, while the
 * same key still reads the screen and the owner's own session still writes it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-billing-settings-')), 'bs.db')

let settings: typeof import('../src/server/handlers/billing/settings/route')
let tax: typeof import('../src/server/handlers/billing/tax-exemption/route')
let owner: TestOwner
let reader: RestrictedKey

beforeAll(async () => {
  owner = makeTestOwner()
  reader = mintRestrictedKey(owner, { scopes: ['billing:read'] })
  settings = await import('../src/server/handlers/billing/settings/route')
  tax = await import('../src/server/handlers/billing/tax-exemption/route')
})

const write = (headers: Record<string, string>) =>
  new Request('http://localhost/api/billing/settings', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ key: 'billingTimezone', value: 'Africa/Cairo' }),
  })

describe('POST /api/billing/settings', () => {
  it('lets a billing:read key read the screen', async () => {
    const res = await settings.GET(
      new Request('http://localhost/api/billing/settings', { headers: reader.headers }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { currency: string }).currency).toBe('USD')
  })

  it('refuses a billing:read key the write it does not hold', async () => {
    const res = await settings.POST(write(reader.headers))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('lets the owner session write the setting', async () => {
    const res = await settings.POST(
      owner.request('/api/billing/settings', {
        method: 'POST',
        json: { key: 'billingTimezone', value: 'Africa/Cairo' },
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { saved: boolean }).saved).toBe(true)
  })
})

describe('POST /api/billing/tax-exemption', () => {
  it('refuses a billing:read key a claim, before the owner-only role check answers for its seat', async () => {
    const res = await tax.POST(
      new Request('http://localhost/api/billing/tax-exemption', {
        method: 'POST',
        headers: { ...reader.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'vat', authorityId: 'EG-123', evidenceRef: 'cert-1' }),
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
