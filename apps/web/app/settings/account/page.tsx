import type { Metadata } from 'next'
import { PageHeader } from '@/ui'
import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'

export const metadata: Metadata = { title: 'Account' }

/**
 * Account settings (spec 11 PRM-101). The handle and the address live here:
 * the handle is the stable display value that stays put when the address
 * changes, and the address is what an invite is sent to.
 */
export default function AccountSettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 pb-16 pt-8">
      <PageHeader title="Account" />
      <AccountPrincipalSection />
    </div>
  )
}
