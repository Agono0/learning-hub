'use client'

/**
 * The planner's one action, chosen by the day (direction B).
 *
 * Two states, both of which land somewhere real:
 *  - `start`: a running block, or the next block that has not ended, opens on /focus with that block
 *    preloaded. This is the only Start on the page - the rows in "Start times and actions" have none,
 *    which is what halved the controls.
 *  - `plan`: nothing is left to start today, so the action points at the week, where the template and
 *    its minutes are built. A plain anchor, because that is what it does.
 */
import React from 'react'
import Link from 'next/link'
import { CalendarPlus, Play } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { PrimaryAction } from './planner-day-clock'
import './planner-lane-catalogs'

export function PlannerPrimaryAction({ action }: { action: PrimaryAction }) {
  const { t } = useAppTranslator()

  if (action.kind === 'start') {
    return (
      <Link
        href={`/focus?block=${action.blockId ?? ''}`}
        className="btn btn-md inline-flex min-h-[44px] items-center gap-1.5"
        data-primary-action="start"
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        {t('pln.page.start')}
      </Link>
    )
  }

  return (
    <a
      href="#planner-week"
      className="btn-secondary btn-md inline-flex min-h-[44px] items-center gap-1.5 border"
      data-primary-action="plan"
    >
      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
      {t('pln.page.primaryPlan')}
    </a>
  )
}
