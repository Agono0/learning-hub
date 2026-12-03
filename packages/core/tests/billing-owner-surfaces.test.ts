/**
 * Lane B of unit C5: the behaviour behind the sections on /settings/billing.
 *
 * These assert what each surface does, not that a module imports: that every metered limit has the one
 * sentence that says what counts toward it, that a quote refuses to exist without prices and expires on
 * its own date, that a hand settlement keeps both events, that a tax claim changes nothing until it is
 * verified, that an incomplete seller block refuses instead of printing, and that the plan-change shape
 * delegates to the one implementation of those rules.
 */
import { describe, expect, it } from 'vitest'
import { API_COUNTING_LINES, metersWithoutStartLine, startLineFor } from '../src/usage/start-line'
import { METERS } from '../src/usage/meter'
import {
  IMAGE_ALLOWANCE_CHARS,
  SIZE_UNIT,
  admitInput,
  canSave,
  roomIndicator,
  sizeOf,
  sizeRefusalMessage,
} from '../src/plans/size-limit'
import {
  QUOTE_EXPIRY_DAYS,
  decideQuoteAcceptance,
  issueQuote,
  quoteState,
  validateQuoteRequest,
} from '../src/billing/quotes'
import {
  entityForRegion,
  sellerBlock,
  sellerIdentityChangePath,
} from '../src/billing/seller-identity'
import { decideMarkSettled, decideUnmark, reconciliationNote } from '../src/billing/settle-by-hand'
import {
  exemptionTaxLine,
  fileExemptionClaim,
  recordVerification,
} from '../src/billing/tax-exemption'
import { PLAN_CHANGE_ROLES, askForPlanChange, decideAsk } from '../src/billing/plan-change-request'

describe('the plan section: what each limit counts', () => {
  it('has one start line for every meter the app reads', () => {
    expect(metersWithoutStartLine()).toEqual([])
    for (const meter of METERS) {
      const line = startLineFor(meter.limitKey)
      expect(line, meter.limitKey).toBeTruthy()
      expect(line!.endsWith('.')).toBe(true)
    }
  })

  it('answers null for a limit that is not metered rather than inventing a sentence', () => {
    expect(startLineFor('not_a_limit')).toBeNull()
  })

  it('states the three API counting lines the documentation shows', () => {
    expect(API_COUNTING_LINES).toHaveLength(3)
    expect(API_COUNTING_LINES[0]).toContain('rate limit')
  })
})

describe('the size limit', () => {
  it('counts code points and the stated per-image allowance, never bytes', () => {
    expect(SIZE_UNIT).toBe('characters')
    expect(sizeOf({ text: 'abc' })).toBe(3)
    expect(sizeOf({ text: 'abc', images: 2 })).toBe(3 + 2 * IMAGE_ALLOWANCE_CHARS)
    // An emoji and a bare Arabic letter count once each.
    expect(sizeOf({ text: '🙂ب' })).toBe(2)
  })

  it('shows the room indicator only from nine tenths of the cap', () => {
    expect(roomIndicator(899, 1000).visible).toBe(false)
    expect(roomIndicator(900, 1000).visible).toBe(true)
    expect(roomIndicator(1000, 1000).atCap).toBe(true)
    expect(roomIndicator(1200, 1000).overCap).toBe(true)
    expect(roomIndicator(1200, 1000).remaining).toBe(0)
  })

  it('cuts a paste at the cap and refuses nothing that already fits', () => {
    const cut = admitInput({ text: 'abcd' }, 'efgh', 6)
    expect(cut.accepted).toBe('ef')
    expect(cut.cutAt).toBe(2)
    expect(cut.refused).toBe(false)
    expect(admitInput({ text: 'abcd' }, 'x', 6).refused).toBe(false)
    expect(admitInput({ text: 'abcdef' }, 'x', 6).refused).toBe(true)
  })

  it('lets a page already over a lowered cap be edited down, never truncated', () => {
    expect(canSave({ size: 1200, cap: 1000, loadedSize: 1200 })).toBe(true)
    expect(canSave({ size: 1300, cap: 1000, loadedSize: 1200 })).toBe(false)
  })

  it('writes the refusal with both numbers in the one unit, in the reader locale', () => {
    const message = sizeRefusalMessage(1200, 1000, 'en')
    expect(message).toContain('1,200')
    expect(message).toContain('1,000')
    expect(message).toContain(SIZE_UNIT)
    // The locale reaches Intl.NumberFormat, so a locale the runtime localises changes the digits.
    expect(sizeRefusalMessage(1200, 1000, 'ar')).toContain(SIZE_UNIT)
  })
})

describe('a quote before subscribing', () => {
  const request = { plan: 'paid', seats: 5, period: 'annual' as const }

  it('refuses a request that leaves out any of its three choices', () => {
    expect(validateQuoteRequest({ plan: null, seats: 5, period: 'annual' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'paid', seats: null, period: 'annual' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'paid', seats: 5, period: 'weekly' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'paid', seats: 5, period: 'annual' }).ok).toBe(true)
  })

  it('refuses to issue without priced lines, and never issues a zero quote', () => {
    const none = issueQuote({
      request,
      pricedAt: { currency: 'USD', lines: [] },
      issuedOn: '2026-03-01',
    })
    expect(none.ok).toBe(false)
  })

  it('carries the priced lines, the day the prices were read and its own expiry', () => {
    const issued = issueQuote({
      request,
      pricedAt: {
        currency: 'USD',
        lines: [{ label: 'Annual plan', amountMinor: 12_000 }],
      },
      issuedOn: '2026-03-01',
    })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return
    expect(issued.document.totalMinor).toBe(12_000)
    expect(issued.document.issuedOn).toBe('2026-03-01')
    expect(issued.document.expiresOn).toBe('2026-03-31')
    expect(issued.document.chargesNothing).toBe(true)
    expect(issued.document.startsNothing).toBe(true)
    expect(QUOTE_EXPIRY_DAYS).toBe(30)
  })

  it('is open on its expiry day and expired the day after', () => {
    expect(quoteState({ expiresOn: '2026-03-31', today: '2026-03-31', accepted: false })).toBe(
      'open',
    )
    expect(quoteState({ expiresOn: '2026-03-31', today: '2026-04-01', accepted: false })).toBe(
      'expired',
    )
    expect(quoteState({ expiresOn: '2026-03-31', today: '2026-02-01', accepted: true })).toBe(
      'accepted',
    )
  })

  it('refuses an expired quote and says to ask for a fresh one', () => {
    const expired = decideQuoteAcceptance({ state: 'expired', plan: 'paid', seats: 5 })
    expect(expired.ok).toBe(false)
    if (!expired.ok) expect(expired.reason).toContain('fresh one')
    const accepted = decideQuoteAcceptance({ state: 'open', plan: 'paid', seats: 5 })
    expect(accepted.ok).toBe(true)
    if (accepted.ok) expect(accepted.startsSubscription).toBe(true)
  })
})

describe('the seller block on invoices', () => {
  it('refuses to render an incomplete block and names what is missing', () => {
    const refused = sellerBlock({ configured: { legalName: 'شركة التعلم' } })
    expect(refused.ok).toBe(false)
    if (!refused.ok) {
      expect(refused.missing).toEqual(['address', 'registration', 'contact'])
    }
  })

  it('renders a complete block verbatim, non-Latin names included', () => {
    const ok = sellerBlock({
      configured: {
        legalName: 'شركة التعلّم المحدودة',
        address: 'القاهرة، مصر',
        registration: 'CR-12345',
        contact: 'billing@example.com',
      },
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      expect(ok.block.legalName).toBe('شركة التعلّم المحدودة')
      expect(ok.renderedVerbatim).toBe(true)
      expect(ok.normalized).toBe(false)
    }
  })

  it('is configuration, not a field any screen writes', () => {
    expect(sellerIdentityChangePath().editableInUi).toBe(false)
    expect(sellerIdentityChangePath().source).toBe('configuration')
  })

  it('picks the entity configured for a region and refuses an unconfigured one', () => {
    const identities = [
      { legalName: 'A', address: 'a', registration: 'r', contact: 'c', region: 'EG' },
      { legalName: 'B', address: 'b', registration: 'r', contact: 'c', region: 'SA' },
    ]
    const found = entityForRegion({ identities, region: 'SA' })
    expect(found.ok && found.identity.legalName).toBe('B')
    expect(entityForRegion({ identities, region: 'AE' }).ok).toBe(false)
  })
})

describe('marking an invoice settled by hand', () => {
  const base = {
    actorIsOwner: true,
    reauthenticated: true,
    invoice: { payState: 'unpaid' as const, paidByProvider: false },
    method: 'bank-transfer',
    settledOn: '2026-03-01',
    now: '2026-03-05T09:00:00.000Z',
  }

  it('refuses anyone but the owner, and refuses a change without signing in again', () => {
    expect(decideMarkSettled({ ...base, actorIsOwner: false }).ok).toBe(false)
    expect(decideMarkSettled({ ...base, reauthenticated: false }).ok).toBe(false)
  })

  it('refuses a future date and an invoice that is not unpaid', () => {
    expect(decideMarkSettled({ ...base, settledOn: '2026-03-06' }).ok).toBe(false)
    expect(
      decideMarkSettled({ ...base, invoice: { payState: 'paid', paidByProvider: true } }).ok,
    ).toBe(false)
  })

  it('ends overdue counting at the settlement date and touches nothing else', () => {
    const marked = decideMarkSettled(base)
    expect(marked.ok).toBe(true)
    if (!marked.ok) return
    expect(marked.overdueEndsOn).toBe('2026-03-01')
    expect(marked.providerTold).toBe(false)
    expect(marked.touchesSubscription).toBe(false)
    expect(marked.documentChanged).toBe(false)
  })

  it('keeps both events when the mark is removed', () => {
    const removed = decideUnmark({
      actorIsOwner: true,
      reauthenticated: true,
      payState: 'hand-settled',
      reason: 'the transfer was returned',
    })
    expect(removed.ok).toBe(true)
    if (removed.ok) {
      expect(removed.keepsBothEvents).toBe(true)
      expect(removed.ledgerRow.kind).toBe('settlement-reversal')
    }
    expect(
      decideUnmark({ actorIsOwner: true, reauthenticated: true, payState: 'unpaid', reason: 'x' })
        .ok,
    ).toBe(false)
  })

  it('names the double-receipt question when the provider also reports it paid', () => {
    expect(reconciliationNote({ handSettled: true, providerPaid: true })).toContain('twice')
    expect(reconciliationNote({ handSettled: true, providerPaid: false })).toBeNull()
  })
})

describe('tax-exemption claims', () => {
  const claim = { kind: 'charity', authorityId: 'EG-TAX-1', evidenceRef: 'letter-2026-01.pdf' }

  it('refuses a claim from anyone but the owner, or one without evidence', () => {
    expect(fileExemptionClaim({ actorIsOwner: false, actorId: 'm1', claim }).ok).toBe(false)
    expect(
      fileExemptionClaim({
        actorIsOwner: true,
        actorId: 'o1',
        claim: { ...claim, evidenceRef: ' ' },
      }).ok,
    ).toBe(false)
  })

  it('starts pending and changes nothing about what invoices charge', () => {
    const filed = fileExemptionClaim({ actorIsOwner: true, actorId: 'o1', claim })
    expect(filed.ok).toBe(true)
    if (!filed.ok) return
    expect(filed.state).toBe('pending')
    expect(filed.appliesNow).toBe(false)
    expect(filed.invoicesContinueToChargeTax).toBe(true)
  })

  it('applies from the next invoice, never retroactively', () => {
    const verified = recordVerification({
      current: 'pending',
      verified: true,
      decidedBy: 'provider',
    })
    expect(verified.ok).toBe(true)
    if (!verified.ok) return
    expect(verified.appliesFrom).toBe('next-invoice')
    expect(verified.appliesRetroactively).toBe(false)
    expect(verified.storesReasoning).toBe(false)
  })

  it('only verifies a pending claim, and the tax line names the exemption once verified', () => {
    expect(
      recordVerification({ current: 'verified', verified: true, decidedBy: 'provider' }).ok,
    ).toBe(false)
    expect(exemptionTaxLine({ state: 'pending', kind: 'charity' }).namesExemption).toBe(false)
    const line = exemptionTaxLine({ state: 'verified', kind: 'charity' })
    expect(line.namesExemption).toBe(true)
    expect(line.line).toContain('charity')
  })
})

describe('the plan-change ask, converged onto billing/plan-requests', () => {
  const ask = {
    actorRole: 'member' as const,
    actorId: 'm1',
    limitId: 'workspace_seats',
    reason: 'we hired two tutors',
    targetPlan: 'paid',
    priceDifferenceMinor: 4_900,
    currency: 'USD',
    hasBillingContact: true,
    openAskForSameLimit: false,
    currentPlan: 'free',
    now: '2026-03-01T00:00:00.000Z',
  }

  it('only a member or admin asks, and only the owner approves', () => {
    expect(PLAN_CHANGE_ROLES.canAsk).toEqual(['member', 'admin'])
    expect(askForPlanChange({ ...ask, actorRole: 'owner' }).ok).toBe(false)
  })

  it('takes its refusals from the one implementation of those rules', () => {
    const unknown = askForPlanChange({ ...ask, limitId: 'not_a_limit' })
    expect(unknown.ok).toBe(false)
    if (!unknown.ok) expect(unknown.reason).toContain('not a plan limit')
    expect(askForPlanChange({ ...ask, reason: '   ' }).ok).toBe(false)
    expect(askForPlanChange({ ...ask, targetPlan: 'free' }).ok).toBe(false)
  })

  it('records an update rather than a second ask for the same limit', () => {
    const first = askForPlanChange(ask)
    expect(first.ok).toBe(true)
    if (first.ok) expect(first.updatesExistingAsk).toBe(false)
    const again = askForPlanChange({ ...ask, openAskForSameLimit: true })
    if (again.ok) expect(again.updatesExistingAsk).toBe(true)
  })

  it('a decline needs a note, and an approval hands off to the upgrade flow', () => {
    const noNote = decideAsk({
      actorRole: 'owner',
      actorId: 'o1',
      approve: false,
      priceDifferenceMinor: 4_900,
      currency: 'USD',
    })
    expect(noNote.ok).toBe(false)
    const declined = decideAsk({
      actorRole: 'owner',
      actorId: 'o1',
      approve: false,
      priceDifferenceMinor: 4_900,
      currency: 'USD',
      note: 'not this quarter',
    })
    expect(declined.ok && declined.state).toBe('declined')
    const approved = decideAsk({
      actorRole: 'owner',
      actorId: 'o1',
      approve: true,
      priceDifferenceMinor: 4_900,
      currency: 'USD',
    })
    expect(approved.ok && approved.state).toBe('approved')
    if (approved.ok && approved.state === 'approved') {
      expect(approved.runsUpgradeFlow).toBe(true)
    }
    expect(
      decideAsk({
        actorRole: 'member',
        actorId: 'm1',
        approve: true,
        priceDifferenceMinor: 1,
        currency: 'USD',
      }).ok,
    ).toBe(false)
  })
})
