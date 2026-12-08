/**
 * A price change with notice (PCN-001 and PCN-002, spec 15.99).
 *
 * A price rise applies only after a stated notice period and never reprices the current period: the first
 * affected renewal is the first one at or after announcement plus the period. A drop applies at the next
 * renewal. New subscriptions see the new price from the announcement. Pure; it holds no prices (PLN-005).
 *
 * Where this is read from. An announcement is a row (`price_change_announcements`, migration 802) that
 * states its own before and after; that row is not a price book, and nothing here looks a price up.
 * {@link priceForCharge} has no renewal writer to serve: nothing in this tree charges a renewal. Its
 * readers are the billing screen's cost-on-a-date line, which asks what a renewal on the next renewal
 * date would pay, and that future writer. An uncalled function with a stated reason and a named future
 * reader is a queue entry; the same function without one is dead code.
 */

/**
 * Days of notice before a rise applies.
 *
 * 30 is the number the product states, and it is the only place it is stated: the length is a legal
 * question about the notice a price change must give, not something this module can establish, and it
 * must be confirmed against the actual requirement before the first price change ships. Keeping it
 * named here means the confirmation changes one line rather than every call site.
 */
export const PRICE_NOTICE_DAYS = 30

export interface PriceChange {
  announcedAt: string
  oldMinor: number
  newMinor: number
}

export function isRise(change: PriceChange): boolean {
  return change.newMinor > change.oldMinor
}

/** The first instant a renewal may charge the new price: after the notice for a rise, at once for a drop. */
export function effectiveFrom(change: PriceChange, noticeDays: number = PRICE_NOTICE_DAYS): string {
  if (!isRise(change)) return change.announcedAt
  return new Date(new Date(change.announcedAt).getTime() + noticeDays * 86_400_000).toISOString()
}

/** The first renewal that charges the new price, from a workspace's ordered upcoming renewals. */
export function firstAffectedRenewal(
  change: PriceChange,
  renewals: readonly string[],
  noticeDays: number = PRICE_NOTICE_DAYS,
): string | null {
  const from = new Date(effectiveFrom(change, noticeDays)).getTime()
  const sorted = [...renewals].sort()
  return (
    sorted.find(
      (r) =>
        new Date(r).getTime() >= from &&
        new Date(r).getTime() > new Date(change.announcedAt).getTime(),
    ) ?? null
  )
}

/**
 * The price a subscription pays. A new (or re-)subscription after the announcement pays the new price
 * (rule 5); an existing one pays it from its first affected renewal; a renewal inside the notice keeps the
 * old price. An annual plan only renews yearly, so the same rule lands at its next annual renewal.
 */
export function priceForCharge(
  change: PriceChange,
  charge: { at: string; kind: 'renewal' | 'new-subscription' },
  noticeDays: number = PRICE_NOTICE_DAYS,
): number {
  const t = new Date(charge.at).getTime()
  if (t < new Date(change.announcedAt).getTime()) return change.oldMinor
  if (charge.kind === 'new-subscription') return change.newMinor
  return t >= new Date(effectiveFrom(change, noticeDays)).getTime()
    ? change.newMinor
    : change.oldMinor
}

export interface UpcomingPriceLineInput {
  isBillingContact: boolean
  now: string
  change: PriceChange
  /** The first renewal that charges the new price, from {@link firstAffectedRenewal}. */
  firstAffected: string | null
  /** The first charge at the new price has happened. */
  chargedAtNewPrice: boolean
  /** A scheduled cancellation's effective instant; the line stays until then (PCN-002 rule 4). */
  cancellationEffectiveAt: string | null
}

/** Whether the billing screen shows the upcoming-price line (PCN-002). */
export function showUpcomingPriceLine(i: UpcomingPriceLineInput): boolean {
  if (!i.isBillingContact) return false
  if (!i.firstAffected) return false
  if (new Date(i.now).getTime() < new Date(i.change.announcedAt).getTime()) return false
  if (i.chargedAtNewPrice) return false
  if (
    i.cancellationEffectiveAt &&
    new Date(i.now).getTime() >= new Date(i.cancellationEffectiveAt).getTime()
  )
    return false
  return true
}

export interface PriceNoticeFields {
  plan: string
  oldMinor: number
  newMinor: number
  currency: string
  effectiveAt: string
  cancelUrl: string
}

/** The fields every notice carries, for a drop as for a rise (rules 2 and 6); missing ones are listed. */
export function missingNoticeFields(n: Partial<PriceNoticeFields>): string[] {
  const keys: (keyof PriceNoticeFields)[] = [
    'plan',
    'oldMinor',
    'newMinor',
    'currency',
    'effectiveAt',
    'cancelUrl',
  ]
  return keys.filter((k) => n[k] === undefined || n[k] === null || n[k] === '')
}
