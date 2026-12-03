import type { Metadata } from 'next'
import { BillingPanel } from '@/components/BillingPanel'

export const metadata: Metadata = { title: 'Billing' }

/**
 * Billing settings (unit C5, spec 15.41-15.98). The plan, the payment method, the period and
 * currency, the invoices and their tax lines, the year's summary and the retention rule for the
 * records. The screen is linked from /settings/account.
 *
 * The panel mounts the rest of the screen itself, each group behind its own error boundary: the lane B
 * sections (what each metered limit counts, quotes, settlements by hand, tax-exemption claims, the seller
 * block) and the plan-change ask with its decision. Mounting them here as well put every one of those
 * sections on the page twice, with the same element ids twice.
 */
export default function BillingSettingsPage() {
  return (
    <BillingPanel />
  )
}
