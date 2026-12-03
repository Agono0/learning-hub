'use client'

/**
 * /sites: publish a page tree as a public site (spec 14.4). The workspace is the local one, the
 * same default the automations page uses, because a site belongs to the workspace the owner is in.
 */
import React from 'react'
import { Globe } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageHeader } from '@/ui'
import { ClayIn } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { SitesWorkspace } from '@/components/sites/SitesWorkspace'

export default function SitesPage() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  return (
    <ClayIn as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.sites.page.title')}
          subtitle={t('l7.sites.page.subtitle')}
          icon={<Globe className="h-5 w-5" />}
        />
        <SitesWorkspace t={t} workspaceId="local" />
      </div>
    </ClayIn>
  )
}
