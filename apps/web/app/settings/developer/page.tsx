import Link from 'next/link'
import { DeveloperTokensStudio } from '@/components/DeveloperTokensStudio'
import { InboundEndpointsPanel } from '@/components/settings/InboundEndpointsPanel'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'
import { WebhookSubscriptionsPanel } from '@/components/settings/WebhookSubscriptionsPanel'
import { LinkIndexDiagnosticsSection } from '@/components/pages/LinkIndexDiagnosticsSection'

export default function DeveloperSettingsPage() {
  return (
    <div className="space-y-6">
      {/*
        The performance screen lives on its own route (/settings/performance) rather than inside this
        page, because it is read on its own and it is where the budgets are explained. This is its entry
        point until the settings index gets a row for it (that index is owned by the settings-shape lane).
      */}
      <Link
        href="/settings/performance"
        className="block rounded-xl border border-neutral-200 bg-white p-4 text-sm hover:bg-neutral-50 dark:border-hub-border dark:bg-hub-panel dark:hover:bg-hub-panel-2"
      >
        <span className="font-medium">Performance</span>
        <span className="ms-2 text-tertiary">
          What this page downloaded, its budget, and what loads before you ask for it.
        </span>
      </Link>
      <DeveloperTokensStudio />
      <InboundEndpointsPanel />
      <WebhookSubscriptionsPanel />
      <SyncDiagnosticsPanel />
      <LinkIndexDiagnosticsSection />
    </div>
  )
}
