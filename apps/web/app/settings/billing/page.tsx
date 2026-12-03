import type { Metadata } from 'next'
import { BillingPanel } from '@/components/BillingPanel'
import { BillingOwnerSections } from '@/components/billing/BillingOwnerSections'

export const metadata: Metadata = { title: 'Billing' }

/**
 * Billing settings (unit C5, spec 15.41-15.98). The plan, the payment method, the period and
 * currency, the invoices and their tax lines, the year's summary and the retention rule for the
 * records. The screen is linked from /settings/account.
 *
 * Below the panel sit the lane B sections: what each metered limit counts, the plan-change ask and its
 * decision, quotes, settlements by hand, tax-exemption claims and the seller block.
 */
export default function BillingSettingsPage() {
  return (
    <>
      <BillingPanel />
      <BillingOwnerSections />
    </>
  )
}
