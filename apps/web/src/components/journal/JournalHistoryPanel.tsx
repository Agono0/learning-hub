'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import {
  clampMonth,
  localMonth,
  monthBounds,
  monthEntries,
  selectHistoryDay,
  stepMonth,
  type HistoryEntry,
} from '@/lib/journal-history'
import { JournalHistoryEntry } from './JournalHistoryEntry'
import { useAppTranslator } from '@/lib/use-app-translator'
import './journal-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/** The top of the mood scale, passed as a value so the digit follows the reader's numerals. */
const MOOD_SCALE = 5

export function JournalHistoryPanel() {
  const { t } = useAppTranslator()
  const current = localMonth(new Date())
  const [month, setMonth] = useState(current)
  const [query, setQuery] = useState('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const { from, to } = monthBounds(month)
  const result = useQuery<{ entries: HistoryEntry[] }>({
    queryKey: ['journal', 'history', month],
    queryFn: () =>
      apiGet(
        `/api/journal?${new URLSearchParams({ from, to, tzOffset: String(new Date().getTimezoneOffset()) })}`,
      ),
  })
  const all = monthEntries(result.data?.entries ?? [], month, '')
  const matches = monthEntries(all, month, query)
  const selected = selectHistoryDay(matches, selectedDate)
  const changeMonth = (value: string) => {
    setMonth(clampMonth(value, current))
    setSelectedDate(null)
    setQuery('')
  }
  return (
    <section className="space-y-4" aria-label={t('worklog.history.title')}>
      <div className="panel space-y-3">
        <h2 className="font-semibold">{t('worklog.history.panel.title')}</h2>
        <p className="text-sm text-secondary">{t('worklog.history.panel.intro')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <button className="btn-ghost" onClick={() => changeMonth(stepMonth(month, -1, current))}>
            {t('worklog.history.panel.previousMonth')}
          </button>
          <label className="text-sm">
            {t('worklog.history.panel.monthLabel')}
            <TemporalInput
              className="input mt-1 block"
              type="month"
              min="0001-01"
              max={current}
              value={month}
              onChange={(event) => changeMonth(event.target.value)}
            />
          </label>
          <button
            className="btn-ghost"
            disabled={month >= current}
            onClick={() => changeMonth(stepMonth(month, 1, current))}
          >
            {t('worklog.history.panel.nextMonth')}
          </button>
          <button className="btn-ghost" onClick={() => changeMonth(current)}>
            {t('worklog.history.panel.currentMonth')}
          </button>
          <button
            className="btn-ghost"
            disabled={result.isFetching}
            onClick={() => void result.refetch()}
          >
            {t('worklog.history.panel.refresh')}
          </button>
        </div>
        <label className="block text-sm">
          {t('worklog.history.panel.searchLabel')}
          <input
            className="input mt-1 w-full"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <p className="text-xs text-secondary">
          {t('worklog.history.panel.scope', { from, to })}
        </p>
      </div>
      {result.isPending ? (
        <p role="status">{t('worklog.history.panel.loading')}</p>
      ) : result.isError ? (
        <div className="panel" role="alert">
          {t('worklog.history.panel.loadFailed')}{' '}
          <button className="underline" onClick={() => void result.refetch()}>
            {t('worklog.history.panel.retry')}
          </button>
        </div>
      ) : (
        <>
          {all.length > 0 ? (
            <p role="status">
              {t('worklog.history.panel.count', { count: all.length, month })}{' '}
              {query && matches.length > 0
                ? t('worklog.history.panel.matching', { count: matches.length })
                : ''}
            </p>
          ) : null}
          {all.length === 0 ? (
            <p role="status">{t('worklog.history.panel.empty')}</p>
          ) : matches.length === 0 ? (
            <p role="status">{t('worklog.history.panel.noMatches')}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-[230px_1fr]">
              <div className="space-y-2" aria-label={t('worklog.history.days')}>
                {matches.map((entry) => (
                  <button
                    className="panel block w-full text-start text-sm"
                    key={entry.id}
                    aria-pressed={selected?.id === entry.id}
                    onClick={() => setSelectedDate(entry.date)}
                  >
                    {entry.date}
                    <span className="mt-1 block text-xs text-secondary">
                      {entry.mood === null
                        ? t('worklog.history.panel.moodNone')
                        : t('worklog.history.panel.moodRecorded', {
                            mood: entry.mood,
                            scale: MOOD_SCALE,
                          })}
                    </span>
                  </button>
                ))}
              </div>
              {selected ? (
                <JournalHistoryEntry
                  key={`${month}:${selected.id}:${selected.date}`}
                  entry={selected}
                />
              ) : (
                <p>{t('worklog.history.panel.selectPrompt')}</p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
