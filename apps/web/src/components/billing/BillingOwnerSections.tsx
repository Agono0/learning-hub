'use client'

/**
 * The lane B sections of /settings/billing (unit C5): the plan and what each limit counts, quotes,
 * settlements by hand, tax-exemption claims and the seller block.
 *
 * Each section is its own component and its own read, so a failure in one leaves the others standing
 * and a change in one does not reload the rest. `BillingPanel` stays the screen's header and its lane A
 * sections; this is mounted beside it.
 */
import { ExemptionsSection } from './ExemptionsSection'
import { PlanSection } from './PlanSection'
import { QuotesSection } from './QuotesSection'
import { SellerSection } from './SellerSection'
import { SettlementsSection } from './SettlementsSection'

export function BillingOwnerSections({ locale }: { locale?: string }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pb-6">
      <PlanSection {...(locale === undefined ? {} : { locale })} />
      <QuotesSection {...(locale === undefined ? {} : { locale })} />
      <SettlementsSection {...(locale === undefined ? {} : { locale })} />
      <ExemptionsSection {...(locale === undefined ? {} : { locale })} />
      <SellerSection {...(locale === undefined ? {} : { locale })} />
    </div>
  )
}
