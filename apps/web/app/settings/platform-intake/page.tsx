import { PlatformIntakePanel } from '@/components/PlatformIntakePanel'
import { PlatformLinksPanel } from '@/components/PlatformLinksPanel'

export default function PlatformIntakeSettingsPage() {
  return (
    <div className="space-y-6">
      <PlatformIntakePanel />
      <PlatformLinksPanel />
    </div>
  )
}
