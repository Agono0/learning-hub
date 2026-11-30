'use client'

/**
 * /exports: take the member list or the audit log out as a file (spec 15.42, 15.89, 15.94).
 * The page follows the interface language and mirrors under Arabic; file contents are data
 * and stay as written.
 */
import React from 'react'
import { FileDown } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageHeader } from '@/ui'
import { ClayIn } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { ExportsPanel } from '@/components/automations/ExportsPanel'

export default function ExportsPage() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  return (
    <ClayIn as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.export.page.title')}
          subtitle={t('l7.export.page.subtitle')}
          icon={<FileDown className="h-5 w-5" />}
        />
        <ExportsPanel t={t} />
      </div>
    </ClayIn>
  )
}
