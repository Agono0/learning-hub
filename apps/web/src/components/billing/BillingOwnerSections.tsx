'use client'

/**
 * The lane B sections of /settings/billing (unit C5): the plan and what each limit counts, quotes,
 * settlements by hand, tax-exemption claims and the seller block.
 *
 * Each section is its own component and its own read, so a failure in one leaves the others standing
 * and a change in one does not reload the rest. `BillingPanel` stays the screen's header and its lane A
 * sections; this is mounted beside it.
 *
 * The panel owns the page container (`mx-auto w-full max-w-3xl p-6`) and these five sections are its
 * children, so this wrapper adds no width, no centring and no page padding. It used to carry its own
 * `max-w-3xl px-6 pb-6`, which inset every lane B card 24px further and made it 48px narrower than the
 * lane A cards above it: at 360 a 264px card under a 312px one, and the plan table squeezed into a
 * 232px cell.
 */
import { ExemptionsSection } from './ExemptionsSection'
import { PlanSection } from './PlanSection'
import { QuotesSection } from './QuotesSection'
import { SellerSection } from './SellerSection'
import { SettlementsSection } from './SettlementsSection'

export function BillingOwnerSections({ locale }: { locale?: string }) {
  return (
    <div className="flex w-full flex-col gap-6">
      <PlanSection {...(locale === undefined ? {} : { locale })} />
      <QuotesSection {...(locale === undefined ? {} : { locale })} />
      <SettlementsSection {...(locale === undefined ? {} : { locale })} />
      <ExemptionsSection {...(locale === undefined ? {} : { locale })} />
      <SellerSection {...(locale === undefined ? {} : { locale })} />
    </div>
  )
}
