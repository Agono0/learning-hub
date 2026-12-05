'use client'

/**
 * /automations: rules, webhooks and API keys on one page (spec 14.5 to 14.7). The three
 * panels share one translator so the whole page follows the interface language and mirrors
 * under Arabic.
 */
import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Workflow } from 'lucide-react'
import { Button, PageHeader, Tabs } from '@/ui'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { OverviewPanel } from '@/components/automations/OverviewPanel'
import { RulesPanel } from '@/components/automations/RulesPanel'
import { WebhooksPanel } from '@/components/automations/WebhooksPanel'
import { KeysPanel } from '@/components/automations/KeysPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './automations-lane-catalogs'

type Tab = 'overview' | 'rules' | 'webhooks' | 'keys'
const TABS: Tab[] = ['overview', 'rules', 'webhooks', 'keys']

/** `?tab=rules` opens the tab it names; anything else opens Overview. */
function tabFromSearch(value: string | null): Tab {
  return TABS.find((tab) => tab === value) ?? 'overview'
}

/** useSearchParams needs a Suspense boundary in the static (Tauri) export. */
export default function AutomationsPage() {
  return (
    <Suspense fallback={null}>
      <AutomationsPageInner />
    </Suspense>
  )
}

function AutomationsPageInner() {
  const { t, dir } = useAppTranslator()
  const searchParams = useSearchParams()
  const [tab, setTab] = useState<Tab>(() => tabFromSearch(searchParams.get('tab')))

  /** The tab lives in the address, so a reload keeps it, a link can open it and Back moves. */
  function changeTab(next: Tab) {
    setTab(next)
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    params.set('tab', next)
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }
  // The panels below act on one workspace; the page is where that id is resolved, so nothing in a
  // panel has to guess or fall back to a literal.
  // Three states, not two: a workspace-store failure used to leave the page on
  // its loading line forever, with no error and no way to try again.
  const [workspace, setWorkspace] = useState<{ state: 'loading' | 'failed' | 'ready'; id: string }>(
    {
      state: 'loading',
      id: '',
    },
  )
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let alive = true
    setWorkspace((current) => (current.state === 'failed' ? { state: 'loading', id: '' } : current))
    loadActiveWorkspaceId().then(
      (id) => {
        if (alive) setWorkspace({ state: 'ready', id })
      },
      () => {
        if (alive) setWorkspace({ state: 'failed', id: '' })
      },
    )
    return () => {
      alive = false
    }
  }, [attempt])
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
          onChange={changeTab}
          items={[
            { key: 'overview', label: t('l7.tab.overview') },
            { key: 'rules', label: t('l7.tab.rules') },
            { key: 'webhooks', label: t('l7.tab.webhooks') },
            { key: 'keys', label: t('l7.tab.keys') },
          ]}
        />
        {workspace.state === 'failed' ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-danger-text">{t('l7.common.error')}</p>
            <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              {t('l7.common.retry')}
            </Button>
          </div>
        ) : workspace.state === 'loading' ? (
          <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
        ) : (
          <>
            {tab === 'overview' && (
              <OverviewPanel
                t={t}
                workspaceId={workspace.id}
                onOpenRules={() => changeTab('rules')}
              />
            )}
            {tab === 'rules' && <RulesPanel t={t} workspaceId={workspace.id} />}
            {tab === 'webhooks' && <WebhooksPanel t={t} workspaceId={workspace.id} />}
            {tab === 'keys' && <KeysPanel t={t} workspaceId={workspace.id} />}
          </>
        )}
      </div>
    </MotionSurface>
  )
}
