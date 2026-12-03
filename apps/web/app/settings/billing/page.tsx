import type { Metadata } from 'next'
import { BillingSettings } from '@/components/BillingSettings'

export const metadata: Metadata = { title: 'Billing settings' }

/** The billing settings section (spec 15, BIL-003, ADX-005). */
export default function BillingSettingsPage() {
  return <BillingSettings />
}
