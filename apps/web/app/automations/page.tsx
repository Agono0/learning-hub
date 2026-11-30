'use client'

/**
 * /automations: rules, webhooks and API keys on one page (spec 14.5 to 14.7). The three
 * panels share one translator so the whole page follows the interface language and mirrors
 * under Arabic.
 */
import React, { useState } from 'react'
import { Workflow } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageHeader, Tabs } from '@/ui'
import { ClayIn } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { OverviewPanel } from '@/components/automations/OverviewPanel'
import { RulesPanel } from '@/components/automations/RulesPanel'
import { WebhooksPanel } from '@/components/automations/WebhooksPanel'
import { KeysPanel } from '@/components/automations/KeysPanel'

type Tab = 'overview' | 'rules' | 'webhooks' | 'keys'

export default function AutomationsPage() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const [tab, setTab] = useState<Tab>('overview')
  return (
    <ClayIn as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.page.title')}
          subtitle={t('l7.page.subtitle')}
          icon={<Workflow className="h-5 w-5" />}
        />
        <Tabs
          label={t('l7.tabs.label')}
          value={tab}
          onChange={setTab}
          items={[
            { key: 'overview', label: t('l7.tab.overview') },
            { key: 'rules', label: t('l7.tab.rules') },
            { key: 'webhooks', label: t('l7.tab.webhooks') },
            { key: 'keys', label: t('l7.tab.keys') },
          ]}
        />
        {tab === 'overview' && <OverviewPanel t={t} onOpenRules={() => setTab('rules')} />}
        {tab === 'rules' && <RulesPanel t={t} />}
        {tab === 'webhooks' && <WebhooksPanel t={t} />}
        {tab === 'keys' && <KeysPanel t={t} />}
      </div>
    </ClayIn>
  )
}
