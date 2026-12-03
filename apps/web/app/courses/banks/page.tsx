'use client'

import React from 'react'

/** Question banks an author shares between courses (LMS-210). Only the caller's own banks. */
import Link from 'next/link'
import { Library } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { QuestionBankListPanel } from '@/components/QuestionBankListPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { PageHeader } from '@/ui'

export default function BanksPage() {
  const locale = useStoredSetting<string>('language.locale')
  const t = createTranslator(locale)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/courses" className="text-sm text-tertiary hover:underline">
        {t.t('l9.sheet.allCourses')}
      </Link>
      <PageHeader
        title={t.t('l9.bank.listTitle')}
        icon={<Library className="h-6 w-6 text-status-info-text" />}
      />
      <QuestionBankListPanel locale={locale} />
    </div>
  )
}
