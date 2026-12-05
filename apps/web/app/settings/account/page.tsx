import type { Metadata } from 'next'
import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'
import { AccountSettingsHeader } from '@/components/AccountSettingsHeader'

export const metadata: Metadata = { title: 'Account' }

/**
 * Account settings (spec 11 PRM-101). The handle and the address live here:
 * the handle is the stable display value that stays put when the address
 * changes, and the address is what an invite is sent to.
 */
export default function AccountSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <AccountSettingsHeader />
      <AccountPrincipalSection />
    </div>
  )
}
