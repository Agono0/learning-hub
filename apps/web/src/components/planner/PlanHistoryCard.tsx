'use client'

/**
 * PlanHistoryCard: what changed the plan, newest first, for the learner only (spec 19.9 PLN-186). Reads
 * GET /api/planner/history and pages older entries by sequence number. Every sentence is a translated string
 * built from the stored counts; an entry kind this screen has no sentence for falls back to a plain line.
 */
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Entry {
  seq: number
  day: string
  kind: string
  counts: { items?: number; days?: number }
}
interface Page {
  entries: Entry[]
  nextBeforeSeq: number | null
}

export function PlanHistoryCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const [before, setBefore] = useState<number[]>([])
  const cursor = before.length > 0 ? before[before.length - 1] : undefined

  const first = useQuery<Page>({
    queryKey: ['planner-history', 'first'],
    queryFn: () => apiGet<Page>('/api/planner/history', { pageSize: 10 }),
  })
  const more = useQuery<Page>({
    queryKey: ['planner-history', 'more', cursor],
    enabled: cursor !== undefined,
    queryFn: () => apiGet<Page>('/api/planner/history', { pageSize: 10, beforeSeq: cursor }),
  })

  const entries = [...(first.data?.entries ?? []), ...(more.data?.entries ?? [])]
  const next = (more.data ?? first.data)?.nextBeforeSeq ?? null
  const fmt = (key: string) =>
    new Intl.DateTimeFormat(resolved, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )
  const line = (e: Entry) =>
    e.kind === 'rebalance-accepted'
      ? t('pln.history.rebalance-accepted', {
          items: e.counts.items ?? 0,
          days: e.counts.days ?? 0,
        })
      : t('pln.history.other')

  return (
    <section
      dir={dir}
      aria-label={t('pln.history.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <History className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.history.title')}
      </h2>
      {first.isLoading && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.history.loading')}
        </p>
      )}
      {first.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.history.error')}</span>
          <Button variant="secondary" onClick={() => void first.refetch()}>
            {t('pln.history.retry')}
          </Button>
        </div>
      )}
      {first.data && entries.length === 0 && (
        <p className="text-sm text-secondary">{t('pln.history.empty')}</p>
      )}
      {entries.length > 0 && (
        <ul className="mb-2 space-y-1 text-sm text-secondary">
          {entries.map((e) => (
            <li key={e.seq}>
              <span className="me-2 text-xs text-tertiary">{fmt(e.day)}</span>
              {line(e)}
            </li>
          ))}
        </ul>
      )}
      {/* The older page is its own read, and its failure used to be drawn as nothing: the button
          stayed, the tap set a cursor the query had already errored on, and nothing happened
          (#7991). Its own notice, its own retry, and no button that cannot do anything. */}
      {more.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.history.error')}</span>
          <Button variant="secondary" onClick={() => void more.refetch()}>
            {t('pln.history.retry')}
          </Button>
        </div>
      )}
      {next !== null && !more.isError && (
        <Button variant="ghost" onClick={() => setBefore((b) => [...b, next])}>
          {t('pln.history.more')}
        </Button>
      )}
      <p className="mt-2 text-xs text-tertiary">{t('pln.history.private')}</p>
    </section>
  )
}
