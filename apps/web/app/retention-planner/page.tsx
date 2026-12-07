'use client'

import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { RetentionPlannerStudio } from '@/components/retention-planner/RetentionPlannerStudio'

export default function RetentionPlannerPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-6">
      <PageHeader
        title={t('s4.page.retention-planner.title')}
        subtitle={t('s4.page.retention-planner.subtitle')}
      />
      <RetentionPlannerStudio />
    </div>
  )
}
