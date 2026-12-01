import { DeveloperTokensStudio } from '@/components/DeveloperTokensStudio'
import { InboundEndpointsPanel } from '@/components/settings/InboundEndpointsPanel'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'

export default function DeveloperSettingsPage() {
  return (
    <div className="space-y-6">
      <DeveloperTokensStudio />
      <InboundEndpointsPanel />
      <SyncDiagnosticsPanel />
    </div>
  )
}
