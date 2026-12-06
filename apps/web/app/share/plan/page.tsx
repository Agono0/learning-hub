'use client'

/**
 * /share/plan — share one saved study plan, and manage the links already made (spec 19.14).
 *
 * A screen of its own rather than a panel bolted onto the planner: sharing that leaves the device is
 * a privacy surface, and it deserves one place where the scope, the link and the withdraw action are
 * all in view. The planner stays a planning screen.
 */
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { PlanSharePanel } from '@/components/share/PlanSharePanel'

export default function SharePlanPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-4">
      <PageHeader
        title={t('planShare.title')}
        subtitle={t('planShare.intro')}
      />
      <PlanSharePanel />
    </div>
  )
}
