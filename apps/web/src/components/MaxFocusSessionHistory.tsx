'use client'

import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { Badge, Callout, EmptyState, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { loadFailureText } from '@/lib/load-failure'
import { formatDatePref, formatTimePref } from '@learning-hub/core/settings/calendar-prefs'
import { useStoredSetting } from '@/lib/settings-store'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

/**
 * Row shape of GET /api/focus/max/history (subset the UI renders).
 */
export interface MaxFocusHistorySession {
  id: number
  startedAt: string
  endedAt: string | null
  plannedMinutes: number
  actualMinutes: number | null
  task: string | null
  state: string | null
  exitReason: string | null
  tier: string | null
}

export interface MaxFocusHistoryExit {
  id: number
  sessionId: number | null
  reflection: string | null
  proceeded: boolean
  createdAt: string
}

/** Human copy per unlock reason (the session machine's union, M2-01). */
export const EXIT_REASON_LABELS: Record<string, string> = {
  timer: 'ran to completion',
  pin: 'exited with PIN and a reason',
  battery: 'unlocked, battery low',
  failure: 'unlocked, watchdog failure',
  tamper: 'unlocked, tamper detected',
}

/** Tone per unlock reason — one hue per meaning (danger stays rose). */
export const EXIT_REASON_TONES: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  timer: 'success',
  pin: 'warning',
  battery: 'warning',
  failure: 'danger',
  tamper: 'danger',
}

/**
 * Max Focus session history (M2-25): recent locked sessions (with their
 * persisted lock state, exit reason and tier) plus the exit reflections from
 * the append-only friction log. Data comes from GET /api/focus/max/history
 * (M2-04); presentation only.
 */
export function MaxFocusSessionHistory() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The clock cycle and the date order are the person's, not the browser's.
  const prefs = useCalendarPrefs()
  const stamp = (iso: string) => {
    const at = new Date(iso)
    if (Number.isNaN(at.getTime())) return iso
    return `${formatDatePref(at, prefs, locale)} ${formatTimePref(at, prefs, locale)}`
  }
  const reasonLabel = (reason: string) => {
    const key = `maxfocus.history.reason.${reason}`
    const text = t(key)
    return text === key ? (EXIT_REASON_LABELS[reason] ?? reason) : text
  }
  const history = useQuery({
    queryKey: ['focus-max-history'],
    queryFn: () =>
      apiGet<{ ok: boolean; sessions: MaxFocusHistorySession[]; exits: MaxFocusHistoryExit[] }>(
        '/api/focus/max/history',
      ),
  })

  const sessions = history.data?.sessions ?? []
  const exits = history.data?.exits ?? []

  return (
    <div className="panel space-y-3">
      <p className="label flex items-center gap-2">
        <History className="h-4 w-4 text-indigo-400" /> {t('maxfocus.history.title')}
      </p>

      {history.isLoading ? (
        <div className="space-y-2" aria-hidden>
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : history.isError ? (
        <Callout tone="danger" title={t('maxfocus.history.loadError')}>
          {/* The reason a fetch failed is the transport's business, not the reader's: a raw
              message here printed "Request failed (500)" or a JSON detail on a page whose other
              panels all say a sentence. Same helper as the focus page's own history panel, so the
              two say the same thing in the same language. */}
          {history.error
            ? loadFailureText(history.error, 'failure.what.history')
            : t('maxfocus.history.retry')}
        </Callout>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" aria-hidden />}
          title={t('maxfocus.history.emptyTitle')}
        >
          {t('maxfocus.history.emptyBody')}
        </EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
            {sessions.map((s) => {
              const running = s.endedAt === null
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-neutral-700 dark:text-neutral-200">
                      {s.task ?? t('maxfocus.history.sessionFallback')}
                    </p>
                    <p className="text-xs text-tertiary">
                      {stamp(s.startedAt)} ·{' '}
                      {t('maxfocus.history.planned', { minutes: s.plannedMinutes })}
                      {s.actualMinutes != null
                        ? ` · ${t('maxfocus.history.actual', { minutes: s.actualMinutes })}`
                        : ''}
                      {s.tier ? ` · ${t('maxfocus.history.tier', { tier: s.tier })}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {s.exitReason && (
                      <Badge tone={EXIT_REASON_TONES[s.exitReason] ?? 'neutral'}>
                        {reasonLabel(s.exitReason)}
                      </Badge>
                    )}
                    {running && (
                      <Badge tone="accent" pulse>
                        {t('maxfocus.history.running')}
                      </Badge>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {exits.length > 0 && (
            <div className="space-y-1.5">
              <p className="label">{t('maxfocus.history.reflections')}</p>
              <ul className="space-y-1">
                {exits.map((e) => (
                  <li key={e.id} className="text-xs text-tertiary">
                    <span className="text-secondary">{stamp(e.createdAt)}:</span>{' '}
                    {e.reflection ?? t('maxfocus.history.noReflection')}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default MaxFocusSessionHistory
