'use client'

/**
 * /sites: publish a page tree as a public site (spec 14.4). A site belongs to the workspace the
 * reader is in, which this page resolves the way the databases screen does rather than assuming a
 * workspace id.
 */
import React, { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'
import { PageHeader } from '@/ui'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { SitesWorkspace } from '@/components/sites/SitesWorkspace'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './sites-lane-catalogs'

export default function SitesPage() {
  const { t, dir } = useAppTranslator()
  const [workspaceId, setWorkspaceId] = useState('')
  useEffect(() => {
    let alive = true
    loadActiveWorkspaceId().then(
      (id) => {
        if (alive) setWorkspaceId(id)
      },
      () => undefined,
    )
    return () => {
      alive = false
    }
  }, [])
  return (
    <MotionSurface id="sites.page" as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.sites.page.title')}
          subtitle={t('l7.sites.page.subtitle')}
          icon={<Globe className="h-5 w-5" />}
        />
        {workspaceId !== '' ? (
          <SitesWorkspace t={t} workspaceId={workspaceId} />
        ) : (
          <div
            role="status"
            className="space-y-1 rounded-xl border border-neutral-200 p-4 dark:border-hub-border"
          >
            <p className="font-medium">{t('l7.sites.empty.title')}</p>
            <p className="text-sm text-secondary">{t('l7.sites.empty.body')}</p>
          </div>
        )}
      </div>
    </MotionSurface>
  )
}
