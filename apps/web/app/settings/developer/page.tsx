import { DeveloperTokensStudio } from '@/components/DeveloperTokensStudio'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'
import { WebhookSubscriptionsPanel } from '@/components/settings/WebhookSubscriptionsPanel'

export default function DeveloperSettingsPage() {
  return (
    <div className="space-y-6">
      <DeveloperTokensStudio />
      <WebhookSubscriptionsPanel />
      <SyncDiagnosticsPanel />
    </div>
  )
}
