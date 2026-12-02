import { DeveloperTokensStudio } from '@/components/DeveloperTokensStudio'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'
import { LinkIndexDiagnosticsSection } from '@/components/pages/LinkIndexDiagnosticsSection'

export default function DeveloperSettingsPage() {
  return (
    <div className="space-y-6">
      <DeveloperTokensStudio />
      <SyncDiagnosticsPanel />
      <LinkIndexDiagnosticsSection />
    </div>
  )
}
