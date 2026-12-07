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
        <h2 className="font-semibold">Read-only Journal history</h2>
        <p className="text-sm text-secondary">
          Browse saved reflections one local calendar month at a time. No past entry is edited here.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <button className="btn-ghost" onClick={() => changeMonth(stepMonth(month, -1, current))}>
            Previous month
          </button>
          <label className="text-sm">
            History month
            <input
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
            Next month
          </button>
          <button className="btn-ghost" onClick={() => changeMonth(current)}>
            Current month
          </button>
          <button
            className="btn-ghost"
            disabled={result.isFetching}
            onClick={() => void result.refetch()}
          >
            Refresh month
          </button>
        </div>
        <label className="block text-sm">
          Search loaded month reflections
          <input
            className="input mt-1 w-full"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <p className="text-xs text-secondary">
          Only {from} through {to}: small wins, gratitude and worry text. This is not whole-history
          search. Worry hiding is display-only, and matches can reveal its presence.
        </p>
      </div>
      {result.isPending ? (
        <p role="status">Loading saved month…</p>
      ) : result.isError ? (
        <div className="panel" role="alert">
          Could not load this month.{' '}
          <button className="underline" onClick={() => void result.refetch()}>
            Retry history
          </button>
        </div>
      ) : (
        <>
          {all.length > 0 ? (
            <p role="status">
              {all.length} recorded {all.length === 1 ? 'entry' : 'entries'} in {month}.{' '}
              {query && matches.length > 0 ? `${matches.length} matching.` : ''}
            </p>
          ) : null}
          {all.length === 0 ? (
            <p role="status">No saved entries in this month.</p>
          ) : matches.length === 0 ? (
            <p role="status">No matching reflections in the loaded month.</p>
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
                      {entry.mood === null ? 'Mood not recorded' : `Recorded mood ${entry.mood}/5`}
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
                <p>Select a recorded day to read its saved reflection.</p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
