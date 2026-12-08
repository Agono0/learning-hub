/**
 * A written quote before subscribing (QTE-001 to QTE-003, spec 15.65).
 *
 * The paperwork-first buyer: an owner whose organisation needs a written quote
 * before any card exists. A quote is not an invoice - it charges nothing, binds
 * nobody and expires - and every surface keeps the two documents apart.
 *
 * The rules this module holds:
 *
 * - The request names the plan, the seat count and the period (rule 1). A quote
 *   for "whatever we need" answers nothing, so a missing field is refused, never
 *   defaulted.
 * - The numbers come from the billing system at issue time, with the issue date
 *   on the document (rule 2, PLN-005). A price without its date is a promise
 *   nobody made; a quote with no priced lines cannot be issued at all.
 * - The quote carries a stated expiry on its face (rule 3).
 * - It charges nothing and starts nothing: no subscription, no payment method
 *   request, no trial clock (rule 4).
 * - It goes to the billing contact as a document mail with MLG-001's delivery
 *   states, and it is downloadable from the billing screen like an invoice
 *   (rule 5).
 *
 * Every refusal and the statement on the document are {@link Message}s rather
 * than finished English sentences: the screen translates them, so an Arabic
 * owner reads the rule in Arabic, and the date the sentence needs is a value the
 * screen formats.
 */
import { message, type Message } from '../i18n/message'

export const QUOTE_PERIODS = ['monthly', 'annual'] as const
export type QuotePeriod = (typeof QUOTE_PERIODS)[number]

/** Days a quote stays open unless the caller states otherwise (rule 3). */
export const QUOTE_EXPIRY_DAYS = 30

export interface QuoteRequest {
  plan: string
  seats: number
  period: QuotePeriod
}

export type QuoteRequestDecision =
  | { ok: true; request: QuoteRequest }
  | { ok: false; reason: Message }

/** The request form's three explicit choices (rule 1). */
export function validateQuoteRequest(input: {
  plan: string | null
  seats: number | null
  period: string | null
}): QuoteRequestDecision {
  const plan = input.plan?.trim() ?? ''
  if (plan === '') return { ok: false, reason: message('billing.quote.refusal.plan') }
  if (input.seats === null || !Number.isInteger(input.seats) || input.seats < 1) {
    return { ok: false, reason: message('billing.quote.refusal.seats') }
  }
  const period = input.period
  if (period !== 'monthly' && period !== 'annual') {
    return { ok: false, reason: message('billing.quote.refusal.period') }
  }
  return { ok: true, request: { plan, seats: input.seats, period } }
}

export interface QuoteLine {
  label: string
  amountMinor: number
}

export interface QuoteDocument {
  kind: 'quote'
  plan: string
  seats: number
  period: QuotePeriod
  currency: string
  lines: QuoteLine[]
  totalMinor: number
  /** The day the prices were read from the billing system (rule 2). */
  issuedOn: string
  expiresOn: string
  chargesNothing: true
  startsNothing: true
  acceptancePath: 'billing-screen'
  /** The sentence the document states about itself, in the reader's language (rule 4). */
  statement: Message
}

export type QuoteIssueDecision =
  | {
      ok: true
      document: QuoteDocument
      mail: { to: 'billing-contact'; states: readonly string[]; documentAttached: true }
      downloadFromBillingScreen: true
      event: 'quote.issued'
    }
  | { ok: false; reason: Message }

const DAY_MS = 24 * 60 * 60 * 1000

function addDays(day: string, days: number): string {
  return new Date(new Date(`${day}T00:00:00.000Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/**
 * Issue a quote from prices read at issue time. `pricedAt` is the billing
 * system's answer: the currency and the priced lines. Empty prices are a
 * refusal, not a zero quote (rule 2).
 */
export function issueQuote(input: {
  request: QuoteRequest
  pricedAt: { currency: string; lines: QuoteLine[] }
  issuedOn: string
  expiryDays?: number
}): QuoteIssueDecision {
  if (input.pricedAt.lines.length === 0) {
    return { ok: false, reason: message('billing.quote.refusal.no-prices') }
  }
  for (const line of input.pricedAt.lines) {
    if (!Number.isInteger(line.amountMinor) || line.amountMinor < 0) {
      return {
        ok: false,
        reason: message('billing.quote.refusal.line', { label: line.label }),
      }
    }
  }
  const totalMinor = input.pricedAt.lines.reduce((sum, line) => sum + line.amountMinor, 0)
  const expiryDays = input.expiryDays ?? QUOTE_EXPIRY_DAYS
  const expiresOn = addDays(input.issuedOn, expiryDays)
  return {
    ok: true,
    document: {
      kind: 'quote',
      plan: input.request.plan,
      seats: input.request.seats,
      period: input.request.period,
      currency: input.pricedAt.currency,
      lines: input.pricedAt.lines,
      totalMinor,
      issuedOn: input.issuedOn,
      expiresOn,
      chargesNothing: true,
      startsNothing: true,
      acceptancePath: 'billing-screen',
      statement: message('billing.quote.statement', { date: expiresOn }),
    },
    mail: {
      to: 'billing-contact',
      states: ['queued', 'sent', 'delivered', 'bounced'],
      documentAttached: true,
    },
    downloadFromBillingScreen: true,
    event: 'quote.issued',
  }
}

export type QuoteState = 'open' | 'expired' | 'accepted'

/** A quote's state today. The expiry day itself is still open. */
export function quoteState(input: {
  expiresOn: string
  today: string
  accepted: boolean
}): QuoteState {
  if (input.accepted) return 'accepted'
  return input.today > input.expiresOn ? 'expired' : 'open'
}

export type QuoteAcceptanceDecision =
  | {
      ok: true
      startsSubscription: true
      /** Acceptance is what starts the clock; the quote itself never did (rule 4). */
      chargesOnAcceptance: false
      carriesQuotedPrices: true
    }
  | { ok: false; reason: Message }

/** Accepting a quote. An expired quote is refused with a fresh one offered. */
export function decideQuoteAcceptance(input: {
  state: QuoteState
  plan: string
  seats: number
}): QuoteAcceptanceDecision {
  if (input.state === 'expired') {
    return { ok: false, reason: message('billing.quote.refusal.expired') }
  }
  if (input.state === 'accepted') {
    return { ok: false, reason: message('billing.quote.refusal.already-accepted') }
  }
  if (!Number.isInteger(input.seats) || input.seats < 1) {
    return { ok: false, reason: message('billing.quote.refusal.seats') }
  }
  return {
    ok: true,
    startsSubscription: true,
    chargesOnAcceptance: false,
    carriesQuotedPrices: true,
  }
}
