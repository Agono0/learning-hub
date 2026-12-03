'use client'

/**
 * /sites: publish a page tree as a public site (spec 14.4). A site belongs to the workspace the
 * reader is in, which this page resolves the way the databases screen does rather than assuming a
 * workspace id.
 */
import React, { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageHeader } from '@/ui'
import { ClayIn } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { SitesWorkspace } from '@/components/sites/SitesWorkspace'

export default function SitesPage() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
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
    <ClayIn as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.sites.page.title')}
          subtitle={t('l7.sites.page.subtitle')}
          icon={<Globe className="h-5 w-5" />}
        />
        {workspaceId !== '' && <SitesWorkspace t={t} workspaceId={workspaceId} />}
      </div>
    </ClayIn>
  )
}
