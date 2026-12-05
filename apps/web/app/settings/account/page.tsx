import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'
import { AccountSettingsHeader } from '@/components/AccountSettingsHeader'

/**
 * Account settings (spec 11 PRM-101). The handle and the address live here:
 * the handle is the stable display value that stays put when the address
 * changes, and the address is what an invite is sent to.
 *
 * No `metadata` export: the tab title comes from the route-title table
 * (`lib/route-titles.ts`) like every other settings screen's, so it follows the
 * interface language instead of staying the English word. The header below is a
 * catalog key for the same reason.
 */
export default function AccountSettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <AccountSettingsHeader />
      <AccountPrincipalSection />
    </div>
  )
}
