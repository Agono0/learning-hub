'use client'

import React from 'react'

/** Your certificates across courses (LMS-229). Only your own. */
import Link from 'next/link'
import { Award } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MyCertificatesPanel } from '@/components/MyCertificatesPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'

export default function CertificatesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const t = createTranslator(locale)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/courses" className="text-sm text-tertiary hover:underline">
        {t.t('l9.sheet.allCourses')}
      </Link>
      <PageHeader
        title={t.t('l9.sheet.listTitle')}
        icon={<Award className="h-6 w-6 text-status-warning-text" />}
      />
      <MyCertificatesPanel locale={locale} />
    </div>
  )
}
