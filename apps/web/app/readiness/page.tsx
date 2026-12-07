'use client'

import React from 'react'
import { Target } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ReadinessStudio } from '@/components/readiness/ReadinessStudio'

export default function ReadinessPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-6">
      <PageHeader
        title={t('s4.page.readiness.title')}
        subtitle={t('s4.page.readiness.subtitle')}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-300">
            <Target className="h-3.5 w-3.5" />
            <span>{t('s4.el.modelEstimate')}</span>
          </span>
        }
      />
      <ReadinessStudio />
    </div>
  )
}
