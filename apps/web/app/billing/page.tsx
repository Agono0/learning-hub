import { BillingScreen } from '@/components/BillingScreen'
import { BillingUsageSection } from '@/components/billing/BillingUsageSection'
import { ExemptionsSection } from '@/components/billing/ExemptionsSection'
import { PlanRequestsSection } from '@/components/billing/PlanRequestsSection'
import { QuotesSection } from '@/components/billing/QuotesSection'
import { SubscriptionSection } from '@/components/billing/SubscriptionSection'

/**
 * The billing screen (spec 15, BIL-001, BIL-003, IVL-001, YBS-001) and, under it, the usage and
 * limits section (USE-001, USE-004): the money screen is where a person looks for how much of the
 * plan has been used.
 */
export default function BillingPage() {
  return (
    <div className="space-y-4">
      <BillingScreen />
      {/* SUB-1: the period end and the renewal date, and the three changes that move them. */}
      <SubscriptionSection />
      <BillingUsageSection />
      {/* TXE-001: the tax-exemption claims, owner-only, over a route that had no screen. */}
      <ExemptionsSection />
      {/* QTE-001: written quotes, owner-only, and not invoices. */}
      <QuotesSection />
      {/* PLC-001 to PLC-003: the ask, and the owner's decision, on the money screen. */}
      <PlanRequestsSection />
    </div>
  )
}
