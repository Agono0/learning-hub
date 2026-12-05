'use client'

/**
 * /focus/review - the weekly review (AMB-904). A page of its own rather than a form on /focus, for
 * the same reason /focus/goals is: the timer surface is a live session, and a question beside a
 * running clock invites a mis-tap mid-block.
 */
import { PageHeader } from '@/ui'
import { WeeklyReviewCard } from '@/components/focus/WeeklyReviewCard'
import { PlannedVersusDone } from '@/components/planner/PlannedVersusDone'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../shell-lane-catalogs'

export default function FocusReviewPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
      <PageHeader title={t('focWeek.title')} subtitle={t('focWeek.subtitle')} />
      <WeeklyReviewCard />
      <PlannedVersusDone />
    </div>
  )
}
