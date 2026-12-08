'use client'

/**
 * CalendarSubscriptions — planner section for subscribing to external
 * calendars (S3-27): an iCal feed URL (Google Calendar / Outlook / Fastmail
 * secret address) or a CalDAV calendar-data endpoint.
 *
 * Contract: the subscription LIST is device-local (`@/lib/calendar-feeds`,
 * zod-validated); fetching happens server-side through /api/calendar/import
 * (rule 1 — the handler is the one network hop), and the parsed snapshot is
 * cached device-local so the planner can render the overlay offline between
 * refreshes. Honest states: an unreachable feed names the reason, a junk
 * feed yields an empty preview — never a thrown error.
 *
 * SSR-safe: storage/platform reads happen after mount (device.ts pattern),
 * so the server markup matches the first client render exactly.
 */
import React, { useEffect, useState } from 'react'
import { CalendarClock, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Badge, Button, EmptyState, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { SectionHeader } from '@/components/ui/section-header'
import { apiSend } from '@/lib/transport'
import { type FeedImportReport, type UnsupportedFeedFeature } from '@learning-hub/core/time-prefs/feeds'
import {
  addSubscription,
  loadFeedCache,
  loadSubscriptions,
  putFeedCache,
  removeSubscription,
  updateSubscription,
  type CalendarFeedCache,
  type CalendarSubscription,
} from '@/lib/calendar-feeds'
import type { CalendarFeedEvent, CalendarFeedTodo } from '@learning-hub/core/ics'

/** One import result as /api/calendar/import replies. */
interface ImportResult {
  events: CalendarFeedEvent[]
  todos: CalendarFeedTodo[]
  counts: { events: number; todos: number }
  /** ICL-001 report: what arrived, what was cancelled, what was not applied. */
  report?: FeedImportReport
}

/** Calm dot palette per subscription (color token → bg class). */
const DOT_CLASSES: Record<CalendarSubscription['color'], string> = {
  indigo: 'bg-indigo-500',
  teal: 'bg-teal-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  lime: 'bg-lime-500',
}

/** How many upcoming events the preview shows (calm, not a wall). */
const PREVIEW_LIMIT = 5

/** The feed kinds the form offers, and the key that names each one in the reader's language. */
const KIND_KEYS: Record<CalendarSubscription['kind'], string> = {
  ical: 'pln.page.subs.kind.ical',
  caldav: 'pln.page.subs.kind.caldav',
}

/** How each unsupported ICS feature is named in the import sentence. */
const FEATURE_KEYS: Record<UnsupportedFeedFeature, string> = {
  attendee: 'pln.page.subs.feature.attendees',
  attachment: 'pln.page.subs.feature.attachments',
  alarm: 'pln.page.subs.feature.alarms',
  recurrence: 'pln.page.subs.feature.repeats',
  'free-busy': 'pln.page.subs.feature.freeBusy',
  journal: 'pln.page.subs.feature.journal',
}

/**
 * The planner's calendar-import section. Self-contained: renders its own
 * `<section id="calendar-subscriptions">` so the planner page only mounts it.
 */
export function CalendarSubscriptions(): React.ReactElement {
  const { t } = useAppTranslator()
  const [subs, setSubs] = useState<CalendarSubscription[]>([])
  const [cache, setCache] = useState<CalendarFeedCache[]>([])
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<'ical' | 'caldav'>('ical')
  const [importing, setImporting] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<{ key: string; values?: Record<string, string> } | null>(null)

  // Hydration-safe loads (device.ts pattern): storage reads happen after
  // mount — subscriptions AND the feed cache — so server markup matches the
  // first client render exactly.
  useEffect(() => {
    setSubs(loadSubscriptions())
    setCache(loadFeedCache())
  }, [])

  const add = () => {
    setError(null)
    if (name.trim().length === 0 || url.trim().length === 0) {
      setError({ key: 'm1.calendar.nameAndUrlRequired' })
      return
    }
    setSubs(addSubscription({ name, url, kind }))
    setName('')
    setUrl('')
    setKind('ical')
  }

  const refresh = async (sub: CalendarSubscription) => {
    setError(null)
    setImporting(sub.id)
    try {
      const result = await apiSend<ImportResult>('/api/calendar/import', 'POST', {
        url: sub.url,
        kind: sub.kind,
      })
      putFeedCache({
        subscriptionId: sub.id,
        events: result.events,
        todos: result.todos,
        fetchedAt: new Date().toISOString(),
      })
      setSubs(loadSubscriptions())
      setCache(loadFeedCache())
      setLastResult(result)
    } catch {
      setError({ key: 'pln.page.subs.unreachable', values: { name: sub.name } })
    } finally {
      setImporting(null)
    }
  }

  // The preview prefers a just-fetched result so the user immediately sees
  // what arrived; otherwise it falls back to the cached snapshot (offline
  // render between refreshes).
  const preview = (
    lastResult
      ? lastResult.events
      : (cache.find((c) => subs.some((s) => s.id === c.subscriptionId))?.events ?? [])
  ).slice(0, PREVIEW_LIMIT)

  /** The import sentence, assembled from keys so it reads in the reader's language. */
  const describeReport = (report: FeedImportReport): string => {
    const parts = [
      t('pln.page.subs.report.imported', { events: report.events, todos: report.todos }),
    ]
    if (report.cancelled > 0) {
      parts.push(t('pln.page.subs.report.cancelled', { count: report.cancelled }))
    }
    if (report.unsupported.length > 0) {
      const list = report.unsupported
        .map((entry) => `${t(FEATURE_KEYS[entry.feature])} (${entry.count})`)
        .join(t('pln.page.subs.report.listSeparator'))
      parts.push(t('pln.page.subs.report.unsupported', { list }))
    }
    if (report.truncated) parts.push(t('pln.page.subs.report.truncated'))
    return parts.join(' ')
  }

  return (
    <section id="calendar-subscriptions" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader icon={CalendarClock} title={t('pln.page.subs.title')} />
      <p className="text-xs text-tertiary">{t('pln.page.subs.hint')}</p>

      {subs.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" aria-hidden />}
          title={t('pln.page.subs.emptyTitle')}
        >
          {t('pln.page.subs.emptyBody')}
        </EmptyState>
      ) : (
        <div className="space-y-2">
          {subs.map((sub) => {
            const snapshot = cache.find((c) => c.subscriptionId === sub.id)
            return (
              <div
                key={sub.id}
                className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-3 sm:flex-row sm:items-center dark:border-(--hub-border)"
              >
                <span
                  className={`h-3 w-3 shrink-0 rounded-full ${DOT_CLASSES[sub.color]}`}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-strong">{sub.name}</p>
                  <p className="truncate text-xs text-tertiary">
                    {t(KIND_KEYS[sub.kind])} ·{' '}
                    {snapshot
                      ? t('pln.page.subs.cached', { count: snapshot.events.length })
                      : t('pln.page.subs.notImported')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => void refresh(sub)}
                    loading={importing === sub.id}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden /> {t('pln.page.subs.refresh')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setSubs(removeSubscription(sub.id))}
                    aria-label={t('pln.page.subs.remove', { name: sub.name })}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                  <Toggle
                    checked={sub.visible}
                    onChange={(next) => setSubs(updateSubscription(sub.id, { visible: next }))}
                    label={t('pln.page.subs.show')}
                    className="shrink-0"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <TextField
          label={t('pln.page.subs.nameLabel')}
          placeholder={t('pln.page.subs.namePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label={t('pln.page.subs.urlLabel')}
          placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
        />
        <div className="flex items-center gap-2">
          <select
            aria-label={t('l11b.calendar.feedType.aria')}
            value={kind}
            onChange={(e) => setKind(e.target.value as 'ical' | 'caldav')}
            className="panel-inset h-11 px-2 text-sm"
          >
            <option value="ical">{t(KIND_KEYS.ical)}</option>
            <option value="caldav">{t(KIND_KEYS.caldav)}</option>
          </select>
          <Button onClick={add}>
            <Plus className="h-4 w-4" aria-hidden /> {t('pln.page.subs.subscribe')}
          </Button>
        </div>
      </div>

      {error ? (
        <p dir="auto" role="alert" className="text-sm text-secondary">
          {t(error.key, error.values)}
        </p>
      ) : null}

      {preview.length > 0 ? (
        <div className="space-y-1 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
          <p className="text-xs font-semibold text-secondary">{t('pln.page.subs.nextEvents')}</p>
          {lastResult?.report ? (
            <p className="text-xs text-tertiary" role="status">
              {describeReport(lastResult.report)}
            </p>
          ) : null}

          {preview.map((ev) => (
            <p key={ev.uid} className="flex flex-wrap items-center gap-2 text-sm text-secondary">
              <Badge tone="neutral">{ev.allDay ? ev.start : ev.start.replace('T', ' ')}</Badge>
              <span className="truncate">{ev.title}</span>
            </p>
          ))}
          {lastResult && lastResult.counts.todos > 0 ? (
            <p className="pt-1 text-xs text-tertiary">
              {t('pln.page.subs.todosImported', { count: lastResult.counts.todos })}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
