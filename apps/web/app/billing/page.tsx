import type { Metadata } from 'next'
import { BillingScreen } from '@/components/BillingScreen'

export const metadata: Metadata = { title: 'Billing' }

/** The billing screen (spec 15, BIL-001, BIL-003, IVL-001, YBS-001). */
export default function BillingPage() {
  return <BillingScreen />
}
