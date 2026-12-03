'use client'

/**
 * /focus/goals — the daily focus goal (AMB-903.4). A page of its own rather
 * than a section on /focus: the timer surface is a live session, and a goal
 * form beside a running clock invites a mis-tap mid-block.
 */
import { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import { PageHeader } from '@/ui'
import { FocusGoalCard } from '@/components/focus/FocusGoalCard'
import { useStoredSetting } from '@/lib/settings-store'

export default function FocusGoalsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
      <PageHeader title={t('focusGoal.title')} subtitle={t('focusGoal.subtitle')} />
      <FocusGoalCard />
    </div>
  )
}
