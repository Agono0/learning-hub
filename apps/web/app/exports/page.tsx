'use client'

/**
 * /exports: take the member list or the audit log out as a file (spec 15.42, 15.89, 15.94).
 * The page follows the interface language and mirrors under Arabic; file contents are data
 * and stay as written.
 */
import React from 'react'
import { FileDown } from 'lucide-react'
import { PageHeader } from '@/ui'
import { ExportsPanel } from '@/components/automations/ExportsPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './exports-lane-catalogs'

export default function ExportsPage() {
  const { t, dir } = useAppTranslator()
  return (
    <MotionSurface id="exports.page" as="div" className="space-y-5 pb-8">
      <div dir={dir} className="space-y-5">
        <PageHeader
          title={t('l7.export.page.title')}
          subtitle={t('l7.export.page.subtitle')}
          icon={<FileDown className="h-5 w-5" />}
        />
        <ExportsPanel t={t} />
      </div>
    </MotionSurface>
  )
}
