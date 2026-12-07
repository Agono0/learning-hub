'use client'

import React from 'react'
import { CalendarClock } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ExamPrepStudio } from '@/components/exam-prep/ExamPrepStudio'

export default function ExamPrepPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-6">
      <PageHeader
        title={t('s4.page.exam-prep.title')}
        subtitle={t('s4.page.exam-prep.subtitle')}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-300">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{t('s4.el.modelEstimate')}</span>
          </span>
        }
      />
      <ExamPrepStudio />
    </div>
  )
}
