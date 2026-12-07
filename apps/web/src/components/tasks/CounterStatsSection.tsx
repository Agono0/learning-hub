'use client'

/**
 * CounterStatsSection (S3-31) - `CounterStatsPanel` with the page's own data.
 *
 * The panel was written for the habits page and never mounted there: the page mounted
 * `SimpleCounters`, which owns the write (tap, undo, archive, create, delete). This section gives
 * the panel the mount without giving the page a second set of buttons: it renders the panel with
 * `showTap={false}`, so what it adds is the 14-day sparkline and the streak line for each live
 * counter, under the cards that carry the actions.
 *
 * Reads go through the same routes the cards use, and the query key sits under the shared
 * `['tasks-counters']` prefix, so a tap in the cards invalidates this read with them.
 *
 * Renders nothing until the day key resolves (the page reads the clock after mount) and when there
 * are no live counters: the counters section above already says what a counter is, and a second
 * empty state would say it twice. A read that *failed* is not that silence (#2854): it says so and
 * offers the retry, because "the stats section is not here" and "your stats could not be read" are
 * two different things to tell someone.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import type { CounterLogDay } from '@learning-hub/core/tasks/counters'
import { apiGet } from '@/lib/transport'
import { ReadOutcome } from '@/components/ReadOutcome'
import { SectionHeader } from '@/components/ui/section-header'
import { readResultOf } from '@/lib/read-state'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { CounterStatsPanel, type CounterRow } from './CounterStatsPanel'
import './tasks-lane-catalogs'

interface CountersResponse {
  counters: CounterRow[]
}
interface CounterDetailResponse {
  counter: CounterRow
  logs: CounterLogDay[]
}

export interface CounterStatsSectionProps {
  /** Client day key, null until the page has read the clock (SSR renders nothing here). */
  today: string | null
}

export function CounterStatsSection({ today }: CounterStatsSectionProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const statsQ = useQuery({
    queryKey: ['tasks-counters', 'stats', today],
    enabled: today !== null,
    queryFn: async () => {
      const res = await apiGet<Partial<CountersResponse>>('/api/tasks-counters?all=1')
      const active = (res.counters ?? []).filter((c) => !c.archived)
      const details = await Promise.all(
        active.map((c) => apiGet<CounterDetailResponse>(`/api/tasks-counters/${c.id}`)),
      )
      const logsByCounter: Record<number, CounterLogDay[]> = {}
      active.forEach((c, i) => {
        logsByCounter[c.id] = details[i]?.logs ?? []
      })
      return { active, logsByCounter }
    },
  })

  if (today === null) return null

  return (
    <ReadOutcome
      state={readResultOf(statsQ)}
      what={t('counter.stats.title')}
      onRetry={() => void statsQ.refetch()}
      isEmpty={(data) => data.active.length === 0}
      empty={null}
    >
      {(data) => (
        <section className="mt-6">
          <SectionHeader title={t('counter.stats.title')} />
          <div className="mt-2">
            <CounterStatsPanel
              counters={data.active}
              logsByCounter={data.logsByCounter}
              today={today}
              showTap={false}
            />
          </div>
        </section>
      )}
    </ReadOutcome>
  )
}
