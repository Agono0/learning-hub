'use client'

/**
 * /automations: rules, webhooks and API keys on one page (spec 14.5 to 14.7). The three
 * panels share one translator so the whole page follows the interface language and mirrors
 * under Arabic.
 */
import React, { useEffect, useState } from 'react'
import { Workflow } from 'lucide-react'
import { Callout, PageHeader } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { OverviewPanel } from '@/components/automations/OverviewPanel'
import { RulesPanel } from '@/components/automations/RulesPanel'
import { WebhooksPanel } from '@/components/automations/WebhooksPanel'
import { KeysPanel } from '@/components/automations/KeysPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './automations-lane-catalogs'

type Tab = 'overview' | 'rules' | 'webhooks' | 'keys'

export default function AutomationsPage() {
  const { t, dir } = useAppTranslator()
  const [tab, setTab] = useState<Tab>('overview')
  // The panels below act on one workspace; the page is where that id is resolved, so nothing in a
  // panel has to guess or fall back to a literal.
  const [workspaceId, setWorkspaceId] = useState('')
  const [workspaceFailed, setWorkspaceFailed] = useState(false)
  useEffect(() => {
    let alive = true
    loadActiveWorkspaceId().then(
      (id) => {
        if (alive) setWorkspaceId(id)
      },
      () => {
        if (alive) setWorkspaceFailed(true)
      },
    )
    return () => {
      alive = false
    }
  }, [])
  return (
    <MotionSurface id="automations.page" as="div" className="space-y-5 pb-8">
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
        {workspaceId === '' && workspaceFailed ? (
          <Callout tone="danger">{t('l7.common.error')}</Callout>
        ) : workspaceId === '' ? (
          <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
        ) : (
          <>
            {tab === 'overview' && (
              <OverviewPanel t={t} workspaceId={workspaceId} onOpenRules={() => setTab('rules')} />
            )}
            {tab === 'rules' && <RulesPanel t={t} workspaceId={workspaceId} />}
            {tab === 'webhooks' && <WebhooksPanel t={t} workspaceId={workspaceId} />}
            {tab === 'keys' && <KeysPanel t={t} workspaceId={workspaceId} />}
          </>
        )}
      </div>
    </MotionSurface>
  )
}
