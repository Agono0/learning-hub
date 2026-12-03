/**
 * The overview payload carries the currency exponent (unit C5, lane A).
 *
 * This was red on purpose while the mappers in packages/db/src/repos/billing.ts dropped
 * `currency_exponent`: a helper that always receives undefined is the same defect one layer up, and a
 * red test under this lane's name was the honest evidence that the column was decorative. The mappers
 * carry the field now, so it is green, and it stays here as the guard on the wiring rather than on the
 * rendering - billing-panel-money.test.tsx proves the rendering.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, issueInvoice, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-billing-exp-')), 'b.db')
process.env.LEARNING_HUB_DB = tempDbFile

let overview: typeof import('@/server/handlers/billing/overview/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>
let workspaceId = ''

const readJson = async (res: Response) => (await res.json()) as Record<string, any>

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  overview = await import('@/server/handlers/billing/overview/route')
  const created = createWorkspace({
    name: 'Billing exponent',
    slug: `billing-exp-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@billing.test',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId as string
  getDb()
    .update(workspaceMembers)
    .set({ id: owner.actorId, actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .run()
  issueInvoice({
    workspaceId,
    actorId: owner.actorId,
    description: 'One-off: exponent proof',
    amountMinor: 1000,
    placement: 'own-invoice',
    reason: 'a one-off charge',
    actorIsTeam: true,
    providerTax: null,
  })
})

describe('the overview payload carries the exponent the rows froze', () => {
  it('sends currencyExponent on the billing profile', async () => {
    const body = await readJson(await overview.GET(owner.request(`/api/billing/overview?workspaceId=${workspaceId}`)))
    expect(typeof body.profile.currencyExponent).toBe('number')
  })

  it('sends currencyExponent on every invoice record', async () => {
    const body = await readJson(await overview.GET(owner.request(`/api/billing/overview?workspaceId=${workspaceId}`)))
    expect(body.invoices.length).toBeGreaterThan(0)
    expect(typeof body.invoices[0].currencyExponent).toBe('number')
  })
})
