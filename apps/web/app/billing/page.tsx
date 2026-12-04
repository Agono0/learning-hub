import type { Metadata } from 'next'
import { BillingScreen } from '@/components/BillingScreen'
import { BillingUsageSection } from '@/components/billing/BillingUsageSection'
import { SubscriptionSection } from '@/components/billing/SubscriptionSection'

export const metadata: Metadata = { title: 'Billing' }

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
    </div>
  )
}
