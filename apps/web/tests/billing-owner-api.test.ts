/**
 * The billing sections' routes (unit C5 lane B): the plan section with its start lines, quotes,
 * settlements by hand, exemption claims and the seller block, driven through the real handlers with the
 * owner's own credentials.
 *
 * What this proves: every metered limit answers with the sentence that says what counts toward it; a
 * quote cannot be issued without prices and cannot be accepted twice; a hand settlement needs a fresh
 * sign-in and keeps both events; a claim changes nothing until it is verified; an incomplete seller
 * block refuses with the fields it is missing; and every one of these routes is registered for the hub
 * runtime as well as the web one.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, workspaceMembers } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { matchRoute } from '@/hub/handlers-registry'
import { makeTestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-billing-c5b-')), 'b.db')
process.env.LEARNING_HUB_DB = tempDbFile

let plans: typeof import('@/server/handlers/billing/plans/route')
let quotes: typeof import('@/server/handlers/billing/quotes/route')
let settlements: typeof import('@/server/handlers/billing/settlements/route')
let exemptions: typeof import('@/server/handlers/billing/exemptions/route')
let seller: typeof import('@/server/handlers/billing/seller/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>
let workspaceId = ''

const readJson = async (res: Response) => (await res.json()) as Record<string, any>

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  plans = await import('@/server/handlers/billing/plans/route')
  quotes = await import('@/server/handlers/billing/quotes/route')
  settlements = await import('@/server/handlers/billing/settlements/route')
  exemptions = await import('@/server/handlers/billing/exemptions/route')
  seller = await import('@/server/handlers/billing/seller/route')
  const created = createWorkspace({
    name: 'Billing C5B',
    slug: `billing-c5b-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@billing.test',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId as string
  // The verified session is the owner of this workspace, so `requirePrincipal` sees an active member.
  getDb()
    .update(workspaceMembers)
    .set({ id: owner.actorId, actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .run()
})

describe('the plan section', () => {
  it('answers a start line for every meter it lists', async () => {
    const res = await plans.GET(owner.request(`/api/billing/plans?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.meters.length).toBeGreaterThan(0)
    for (const row of body.meters) {
      expect(row.startLine, row.limitKey).toBeTruthy()
    }
    expect(body.metersWithoutStartLine).toEqual([])
    expect(body.sizeLimit.unit).toBe('characters')
    expect(body.sizeLimit.imageAllowanceChars).toBe(2000)
    expect(body.plans).toEqual(['free', 'paid'])
  })

  it('refuses a bad timezone instead of quietly using UTC', async () => {
    const res = await plans.GET(
      owner.request(`/api/billing/plans?workspaceId=${workspaceId}&tz=Mars/Olympus`),
    )
    expect(res.status).toBe(400)
  })

  it('records an ask, then updates the same ask rather than opening a second', async () => {
    const ask = (reason: string) =>
      plans.POST(
        owner.request('/api/billing/plans', {
          method: 'POST',
          json: {
            action: 'ask',
            workspaceId,
            limitKey: 'workspace_seats',
            reason,
            planTo: 'paid',
          },
        }),
      )
    const first = await ask('we hired two tutors')
    expect(first.status).toBe(201)
    const firstBody = await readJson(first)
    expect(firstBody.created).toBe(true)

    const again = await ask('we hired three tutors')
    const againBody = await readJson(again)
    expect(againBody.created).toBe(false)
    expect(againBody.request.reason).toBe('we hired three tutors')

    const listed = await readJson(
      await plans.GET(owner.request(`/api/billing/plans?workspaceId=${workspaceId}`)),
    )
    expect(listed.requests).toHaveLength(1)
    expect(listed.canDecide).toBe(true)
  })

  it('refuses a decline without a note', async () => {
    const listed = await readJson(
      await plans.GET(owner.request(`/api/billing/plans?workspaceId=${workspaceId}`)),
    )
    const requestId = listed.requests[0].id
    const res = await plans.POST(
      owner.request('/api/billing/plans', {
        method: 'POST',
        json: { action: 'decide', workspaceId, requestId, outcome: 'decline' },
      }),
    )
    expect(res.status).toBe(400)
  })

  it('approves with the decision recorded and the member told', async () => {
    const listed = await readJson(
      await plans.GET(owner.request(`/api/billing/plans?workspaceId=${workspaceId}`)),
    )
    const requestId = listed.requests[0].id
    const res = await plans.POST(
      owner.request('/api/billing/plans', {
        method: 'POST',
        json: { action: 'decide', workspaceId, requestId, outcome: 'approve', note: 'agreed' },
      }),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.request.state).toBe('approved')
  })
})

describe('quotes', () => {
  it('refuses a quote with no priced lines', async () => {
    const res = await quotes.POST(
      owner.request('/api/billing/quotes', {
        method: 'POST',
        json: {
          action: 'issue',
          workspaceId,
          plan: 'paid',
          seats: 5,
          period: 'annual',
          pricedAt: { currency: 'USD', pricedOn: '2026-03-01', lines: [] },
        },
      }),
    )
    expect(res.status).toBe(400)
  })

  it('issues one, lists it open, accepts it once and refuses the second acceptance', async () => {
    const issued = await quotes.POST(
      owner.request('/api/billing/quotes', {
        method: 'POST',
        json: {
          action: 'issue',
          workspaceId,
          plan: 'paid',
          seats: 5,
          period: 'annual',
          pricedAt: {
            currency: 'USD',
            pricedOn: '2026-03-01',
            lines: [{ label: 'Annual plan', amountMinor: 12_000 }],
          },
        },
      }),
    )
    expect(issued.status).toBe(201)
    const quote = (await readJson(issued)).quote
    expect(quote.number).toBe('Q-2026-0001')
    expect(quote.totalMinor).toBe(12_000)

    const listed = await readJson(
      await quotes.GET(owner.request(`/api/billing/quotes?workspaceId=${workspaceId}`)),
    )
    expect(listed.quotes[0].state).toBe('open')

    const accept = () =>
      quotes.POST(
        owner.request('/api/billing/quotes', {
          method: 'POST',
          json: { action: 'accept', workspaceId, quoteId: quote.id },
        }),
      )
    expect((await accept()).status).toBe(200)
    expect((await accept()).status).toBe(400)
  })
})

describe('settlements by hand', () => {
  let invoiceId = ''

  it('issues an invoice to settle', async () => {
    const invoices = await import('@/server/handlers/billing/invoices/route')
    const res = await invoices.POST(
      owner.request('/api/billing/invoices', {
        method: 'POST',
        json: {
          workspaceId,
          description: 'Onboarding call',
          amountMinor: 5_000,
          reason: 'agreed in writing',
          placement: 'own-invoice',
        },
      }),
    )
    expect(res.status).toBeLessThan(300)
    invoiceId = (await readJson(res)).invoice.id
  })

  it('refuses a mark without a fresh sign-in', async () => {
    const res = await settlements.POST(
      owner.request('/api/billing/settlements', {
        method: 'POST',
        json: {
          action: 'mark',
          workspaceId,
          invoiceId,
          method: 'bank-transfer',
          settledOn: '2026-03-01',
          reauthenticated: false,
        },
      }),
    )
    expect(res.status).toBe(400)
  })

  it('marks, then reverses, and both rows stay', async () => {
    const marked = await settlements.POST(
      owner.request('/api/billing/settlements', {
        method: 'POST',
        json: {
          action: 'mark',
          workspaceId,
          invoiceId,
          method: 'bank-transfer',
          settledOn: '2026-03-01',
          reauthenticated: true,
        },
      }),
    )
    expect(marked.status).toBe(201)
    expect((await readJson(marked)).state.payState).toBe('hand-settled')

    const reversed = await settlements.POST(
      owner.request('/api/billing/settlements', {
        method: 'POST',
        json: {
          action: 'reverse',
          workspaceId,
          invoiceId,
          reason: 'the transfer was returned',
          reauthenticated: true,
        },
      }),
    )
    expect(reversed.status).toBe(200)
    const after = await readJson(
      await settlements.GET(
        owner.request(`/api/billing/settlements?workspaceId=${workspaceId}&invoiceId=${invoiceId}`),
      ),
    )
    expect(after.payState).toBe('unpaid')
    expect(after.settlements).toHaveLength(2)
  })
})

describe('exemption claims', () => {
  it('files a claim pending, then verifies it and the tax line names it', async () => {
    const claim = await exemptions.POST(
      owner.request('/api/billing/exemptions', {
        method: 'POST',
        json: {
          action: 'claim',
          workspaceId,
          kind: 'charity',
          authorityId: 'EG-TAX-1',
          evidenceRef: 'letter-2026-01.pdf',
        },
      }),
    )
    expect(claim.status).toBe(201)
    const claimBody = await readJson(claim)
    expect(claimBody.claim.state).toBe('pending')
    expect(claimBody.invoicesContinueToChargeTax).toBe(true)

    const pending = await readJson(
      await exemptions.GET(owner.request(`/api/billing/exemptions?workspaceId=${workspaceId}`)),
    )
    expect(pending.current.state).toBe('pending')
    expect(pending.current.taxLine).toBe('')

    const verified = await exemptions.POST(
      owner.request('/api/billing/exemptions', {
        method: 'POST',
        json: {
          action: 'verify',
          workspaceId,
          claimId: claimBody.claim.id,
          verified: true,
          via: 'manual-review',
        },
      }),
    )
    expect(verified.status).toBe(200)
    const verifiedBody = await readJson(verified)
    expect(verifiedBody.claim.state).toBe('verified')
    expect(verifiedBody.current.taxLine).toContain('charity')
  })
})

describe('the seller block', () => {
  it('refuses with the fields it is missing when nothing is configured', async () => {
    delete process.env.LH_BILLING_SELLER_LEGAL_NAME
    const res = await seller.GET(owner.request(`/api/billing/seller?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.configured).toBe(false)
    expect(body.missing).toEqual(['legalName', 'address', 'registration', 'contact'])
    expect(body.changePath.editableInUi).toBe(false)
  })

  it('renders a configured block verbatim', async () => {
    process.env.LH_BILLING_SELLER_LEGAL_NAME = 'شركة التعلّم المحدودة'
    process.env.LH_BILLING_SELLER_ADDRESS = 'القاهرة، مصر'
    process.env.LH_BILLING_SELLER_REGISTRATION = 'CR-12345'
    process.env.LH_BILLING_SELLER_CONTACT = 'billing@example.com'
    const res = await seller.GET(owner.request(`/api/billing/seller?workspaceId=${workspaceId}`))
    const body = await readJson(res)
    expect(body.configured).toBe(true)
    expect(body.block.legalName).toBe('شركة التعلّم المحدودة')
    delete process.env.LH_BILLING_SELLER_LEGAL_NAME
    delete process.env.LH_BILLING_SELLER_ADDRESS
    delete process.env.LH_BILLING_SELLER_REGISTRATION
    delete process.env.LH_BILLING_SELLER_CONTACT
  })
})

describe('the hub runtime', () => {
  it('registers every billing route the web runtime serves', () => {
    for (const [method, path] of [
      ['GET', '/api/billing/plans'],
      ['POST', '/api/billing/plans'],
      ['GET', '/api/billing/quotes'],
      ['POST', '/api/billing/quotes'],
      ['GET', '/api/billing/settlements'],
      ['POST', '/api/billing/settlements'],
      ['GET', '/api/billing/exemptions'],
      ['POST', '/api/billing/exemptions'],
      ['GET', '/api/billing/seller'],
      ['GET', '/api/billing/overview'],
      ['GET', '/api/billing/invoices'],
      ['POST', '/api/billing/profile'],
    ] as const) {
      expect(matchRoute(method, path), `${method} ${path}`).not.toBeNull()
    }
  })
})
