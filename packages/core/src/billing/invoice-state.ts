/**
 * An invoice's due date and overdue state (IDO-001 and IDO-002, spec 15.58).
 *
 * The payment state is derived from facts, never set by hand: paid when the provider says paid, due until
 * the due date has passed in the billing timezone, overdue after. Overdue is a state we name, never a lock
 * (BIL-004). The state is separate from the mail state. Pure; nothing here sends mail or reads a provider.
 */

export type PaymentState = 'paid' | 'due' | 'overdue'

export interface InvoiceFacts {
  /** The due instant; its calendar date is read in the billing timezone. */
  dueAt: string
  /** The provider's fact that the invoice is paid; null while unpaid. */
  paidAt: string | null
  timeZone: string
}

function localDay(iso: string | Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(typeof iso === 'string' ? new Date(iso) : iso)
  const [y, m, d] = parts.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!) / 86_400_000
}

export interface PaymentStateView {
  state: PaymentState
  /** Whole calendar days past the due date in the billing timezone; 0 unless overdue. */
  daysOverdue: number
  /** The plain words the invoice list shows (IDO-001 rule 3). */
  words: string
}

export function paymentState(facts: InvoiceFacts, now: string): PaymentStateView {
  if (facts.paidAt) return { state: 'paid', daysOverdue: 0, words: 'Paid' }
  const late = localDay(now, facts.timeZone) - localDay(facts.dueAt, facts.timeZone)
  if (late <= 0) return { state: 'due', daysOverdue: 0, words: 'Due' }
  return {
    state: 'overdue',
    daysOverdue: late,
    words: `Overdue by ${late} ${late === 1 ? 'day' : 'days'}`,
  }
}

export interface OverdueNotice {
  send: boolean
  /** Billing contacts only (IDO-002 rule 3). */
  audience: 'billing-contact'
  /** Why nothing is sent, when nothing is. */
  reason?: string
}

/** One notice per invoice, only while it is overdue, never after payment (IDO-002 rules 1 and 4). */
export function overdueNotice(view: PaymentStateView, noticedAt: string | null): OverdueNotice {
  if (view.state !== 'overdue') {
    return {
      send: false,
      audience: 'billing-contact',
      reason: view.state === 'paid' ? 'paid: no mail after payment' : 'not overdue yet',
    }
  }
  if (noticedAt) return { send: false, audience: 'billing-contact', reason: 'already noticed once' }
  return { send: true, audience: 'billing-contact' }
}

/** The line every overdue notice carries (IDO-002 rule 2 and BIL-004). */
export const OVERDUE_BOUNDARY_LINE =
  'Nothing is locked and no data is lost because of this invoice; you can still use and export everything.'

export interface OverdueNoticeBody {
  invoiceNumber: string
  amount: string
  daysOverdue: number
  paymentUrl: string
}

export function overdueNoticeText(b: OverdueNoticeBody): string {
  const days = `${b.daysOverdue} ${b.daysOverdue === 1 ? 'day' : 'days'}`
  return `Invoice ${b.invoiceNumber} for ${b.amount} is ${days} past its due date. Pay it here: ${b.paymentUrl}\n\n${OVERDUE_BOUNDARY_LINE}`
}
