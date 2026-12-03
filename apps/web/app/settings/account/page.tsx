import type { Metadata } from 'next'
import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'
import { BillingLinkRow } from '@/components/BillingPanel'

export const metadata: Metadata = { title: 'Account' }

/**
 * Account settings (spec 11 PRM-101). The handle and the address live here:
 * the handle is the stable display value that stays put when the address
 * changes, and the address is what an invite is sent to.
 */
export default function AccountSettingsPage() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 20px 64px' }}>
      <div className="flex flex-col gap-4">
        <AccountPrincipalSection />
        <BillingLinkRow />
      </div>
    </div>
  )
}
