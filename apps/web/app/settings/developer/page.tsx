import { DeveloperTokensStudio } from '@/components/DeveloperTokensStudio'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'

export default function DeveloperSettingsPage() {
  return (
    <div className="space-y-6">
      <DeveloperTokensStudio />
      <SyncDiagnosticsPanel />
    </div>
  )
}
