/**
 * The five lane B sections of /settings/billing, rendered as markup with the props the page passes.
 *
 * This is a behaviour test, not a rendering test: it proves that the numbers and the sentences reach
 * the markup a person reads - the meter and the sentence that says what counts toward it, the cap
 * sentence in the unit the write path uses, a quote that says it charges nothing, a settlement that
 * says what it does not do, a pending claim that says invoices keep charging, and a seller block that
 * refuses by naming what is missing. It proves nothing about layout: there is no layout engine here, so
 * overflow, column collision and a 360px screen are owed to a real browser and are recorded as owed.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PlanSection } from '@/components/billing/PlanSection'
import { QuotesSection } from '@/components/billing/QuotesSection'
import { SettlementsSection } from '@/components/billing/SettlementsSection'
import { ExemptionsSection } from '@/components/billing/ExemptionsSection'
import { SellerSection } from '@/components/billing/SellerSection'

describe('the plan section as markup', () => {
  const html = renderToStaticMarkup(
    <PlanSection
      locale="en"
      initial={{
        plan: {
          plan: 'free',
          source: 'entitlements',
          resolvedAt: '2026-03-01T00:00:00Z',
          warnings: [],
        },
        meters: [
          {
            limitKey: 'ai_requests_monthly',
            unit: 'requests',
            countingRule: 'served requests',
            windowStart: '2026-03-01',
            cap: 100,
            used: 40,
            measured: true,
            remaining: 60,
            atCap: false,
            startLine:
              'A request counts once it is served; one refused for a bad input never counts.',
            limitNote: null,
          },
          {
            limitKey: 'published_pages',
            unit: 'count',
            countingRule: 'pages that exist',
            windowStart: '2026-03-01',
            cap: 10,
            used: null,
            measured: false,
            remaining: null,
            atCap: false,
            startLine:
              'A page counts while it is published; publishing it again does not count it twice.',
            limitNote: null,
          },
        ],
        metersWithoutStartLine: [],
        apiCountingLines: [],
        sizeLimit: {
          unit: 'characters',
          imageAllowanceChars: 2000,
          indicatorFrom: 0.9,
          capCharacters: 1000,
          refusalAtCap: 'This page is 1,000 characters; the limit is 1,000 characters.',
        },
        canDecide: false,
        requests: [],
        plans: ['free', 'paid'],
      }}
    />,
  )

  it('shows each meter with its number and the sentence that says what counts toward it', () => {
    expect(html).toContain('ai_requests_monthly')
    expect(html).toContain('40')
    expect(html).toContain('/ 100')
    expect(html).toContain('A request counts once it is served')
    expect(html).toContain('A page counts while it is published')
  })

  it('says a meter with no reading is not measured rather than showing a confident zero', () => {
    expect(html).toContain('Not measured yet')
  })

  it('states the size unit and the sentence a person reads at the cap', () => {
    expect(html).toContain('characters')
    expect(html).toContain('2,000')
    expect(html).toContain('This page is 1,000 characters; the limit is 1,000 characters.')
  })
})

describe('the quotes section as markup', () => {
  const html = renderToStaticMarkup(
    <QuotesSection
      locale="en"
      initial={[
        {
          id: 'q1',
          number: 'Q-2026-0001',
          plan: 'paid',
          seats: 5,
          period: 'annual',
          currency: 'USD',
          totalMinor: 12_000,
          pricedOn: '2026-03-01',
          issuedOn: '2026-03-02',
          expiresOn: '2026-04-01',
          state: 'open',
          statement: 'This is a quote, not an invoice.',
        },
      ]}
    />,
  )

  it('keeps a quote apart from an invoice in words, and shows its expiry and priced day', () => {
    expect(html).toContain('A quote is not an invoice')
    expect(html).toContain('Q-2026-0001')
    expect(html).toContain('2026-04-01')
    expect(html).toContain('2026-03-01')
    expect(html).toContain('120.00')
  })
})

describe('the settlement section as markup', () => {
  const html = renderToStaticMarkup(
    <SettlementsSection
      locale="en"
      initial={[
        {
          id: 'inv1',
          number: 'LH-2026-000001',
          status: 'issued',
          totalMinor: 5_000,
          currency: 'USD',
          issuedAt: '2026-03-01T10:00:00Z',
        },
      ]}
    />,
  )

  it('says what the mark does and what it does not do, and refuses to act without a fresh sign-in', () => {
    expect(html).toContain('ends overdue counting')
    expect(html).toContain('no provider call')
    expect(html).toContain('I signed in again')
    expect(html).toContain('LH-2026-000001')
  })
})

describe('the exemption section as markup', () => {
  const html = renderToStaticMarkup(
    <ExemptionsSection
      locale="en"
      initial={{
        current: { state: 'pending', kind: 'charity', taxLine: '' },
        claims: [
          {
            id: 'c1',
            kind: 'charity',
            authorityId: 'EG-TAX-1',
            evidenceRef: 'letter-2026-01.pdf',
            state: 'pending',
            claimedOn: '2026-05-01T10:00:00Z',
            decidedOn: null,
            decidedVia: null,
          },
        ],
      }}
    />,
  )

  it('says a pending claim changes nothing, and shows the claim with its evidence', () => {
    expect(html).toContain('applies only after verification')
    expect(html).toContain('invoices charge tax as usual')
    expect(html).toContain('EG-TAX-1')
    expect(html).toContain('letter-2026-01.pdf')
  })
})

describe('the seller section as markup', () => {
  it('refuses by naming the fields an invoice law requires and this block is missing', () => {
    const html = renderToStaticMarkup(
      <SellerSection
        locale="en"
        initial={{
          configured: false,
          block: null,
          refusal: 'missing',
          missing: ['legalName', 'address'],
          changePath: {
            editableInUi: false,
            source: 'configuration',
            recorded: true,
            affectsIssuedInvoices: false,
          },
          regionsConfigured: [],
        }}
      />,
    )
    expect(html).toContain('Invoice generation refuses')
    expect(html).toContain('legalName, address')
    expect(html).toContain('configuration')
  })

  it('renders a configured block verbatim, non-Latin legal name included', () => {
    const html = renderToStaticMarkup(
      <SellerSection
        locale="en"
        initial={{
          configured: true,
          block: {
            legalName: 'شركة التعلّم المحدودة',
            address: 'القاهرة، مصر',
            registration: 'CR-12345',
            contact: 'billing@example.com',
          },
          refusal: null,
          missing: [],
          changePath: {
            editableInUi: false,
            source: 'configuration',
            recorded: true,
            affectsIssuedInvoices: false,
          },
          regionsConfigured: [],
        }}
      />,
    )
    expect(html).toContain('شركة التعلّم المحدودة')
    expect(html).toContain('CR-12345')
  })
})
