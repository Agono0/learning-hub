'use client'

import React from 'react'

/** Your certificates across courses (LMS-229). Only your own. */
import Link from 'next/link'
import { Award } from 'lucide-react'
import { MyCertificatesPanel } from '@/components/MyCertificatesPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

export default function CertificatesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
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
