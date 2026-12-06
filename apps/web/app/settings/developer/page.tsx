'use client'

import Link from 'next/link'
import { PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { InboundEndpointsPanel } from '@/components/settings/InboundEndpointsPanel'
import { SyncDiagnosticsPanel } from '@/components/SyncDiagnosticsPanel'
import { WebhookSubscriptionsPanel } from '@/components/settings/WebhookSubscriptionsPanel'
import { LinkIndexDiagnosticsSection } from '@/components/pages/LinkIndexDiagnosticsSection'
import { DeveloperToolLinks } from '@/components/diagnostics/DeveloperToolLinks'

export default function DeveloperSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div className="space-y-6">
      <PageHeader title={t('s56.dev.title')} subtitle={t('s56.dev.subtitle')} />
      {/*
        The performance screen lives on its own route (/settings/performance) rather than inside this
        page, because it is read on its own and it is where the budgets are explained. This is its entry
        point until the settings index gets a row for it (that index is owned by the settings-shape lane).
      */}
      <Link
        href="/settings/performance"
        className="block rounded-xl border border-neutral-200 bg-white p-4 text-sm hover:bg-neutral-50 dark:border-hub-border dark:bg-hub-panel dark:hover:bg-hub-panel-2"
      >
        <span className="font-medium">{t('s39.dev.perf.title')}</span>
        <span className="ms-2 text-tertiary">{t('s39.dev.perf.body')}</span>
      </Link>
      <Link
        href="/settings/platform-intake"
        className="block rounded-xl border border-neutral-200 bg-white p-4 text-sm hover:bg-neutral-50 dark:border-hub-border dark:bg-hub-panel dark:hover:bg-hub-panel-2"
      >
        <span className="font-medium">{t('route.title.settings.platform-intake')}</span>
      </Link>
      <p className="text-sm text-secondary" data-testid="developer-keys-note">
        {t('s56.dev.keys.note')}{' '}
        <Link className="underline decoration-dotted underline-offset-2" href="/automations">
          {t('s56.dev.keys.link')}
        </Link>
      </p>
      <DeveloperToolLinks />
      <InboundEndpointsPanel />
      <WebhookSubscriptionsPanel />
      <SyncDiagnosticsPanel />
      <LinkIndexDiagnosticsSection />
    </div>
  )
}
