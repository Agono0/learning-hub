'use client'

/**
 * TodayBlocksCard - today's blocks, kept as the name the previews and the tests know.
 *
 * The card used to carry its own copy of the day: a ring, a list under it, and a Start beside every
 * row. The planner shipped that list three times over (a next-block panel, `DayBlockList`, and this
 * card), so the day was rewritten into one surface - `PlannerDayActions` - and the Start beside each
 * row became the planner's one primary action. What is left here is the card's frame, so a preview
 * or a test that mounts it still gets the real surface rather than a copy that can drift.
 *
 * The ring, the move write, the early finish and the undo are all in `PlannerDayActions`; this adds
 * nothing to them.
 */
import React from 'react'
import { ListChecks } from 'lucide-react'
import { GlassPanel } from '@/components/ui/glass-panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { PlannerDayActions } from './PlannerDayActions'
import './planner-lane-catalogs'

export function TodayBlocksCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  return (
    <GlassPanel
      as="section"
      dir={dir}
      aria-label={t('pln.blocks.title')}
      radius={16}
      className="mb-4 p-4"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <ListChecks className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.blocks.title')}
      </h2>
      <PlannerDayActions />
    </GlassPanel>
  )
}
