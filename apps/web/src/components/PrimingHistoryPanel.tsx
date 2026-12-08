'use client'

import { formatAppDate } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { BreathingProtocol } from '@learning-hub/core/coherence'

/** One recorded priming session, as `/api/physio/priming` returns it. */
export interface PrimingSessionView {
  id: string
  protocol: string
  startedAt: string
  endedAt: string
  localDate: string
  plannedSeconds: number
  practicedSeconds: number
  completedCycles: number
  taps: number
  source: string
}

export interface PrimingSummaryView {
  sessions: number
  pacedSeconds: number
  pacedMinutes: number
  cycles: number
  lastEndedAt: string | null
  lastProtocol: string | null
  todayCount: number
}

export interface PrimingHistoryPanelProps {
  /** `loading` until the first read answers, `failed` when it did not, `ready` once it did. */
  state: 'loading' | 'failed' | 'ready'
  sessions?: readonly PrimingSessionView[]
  summary?: PrimingSummaryView
  className?: string
}

/**
 * What the pacer recorded, under the studio on /physiology.
 *
 * Counts and time only: minutes paced and cycles counted, never a reading of the body. The empty
 * state says when a row is written, because an empty list next to a studio that just ran would
 * otherwise read as "the pacer did nothing" — it writes on a session that reached its planned end,
 * and a paused or reset session writes nothing.
 *
 * It is a component rather than inline page markup so the render harness can photograph it with real
 * rows and in its empty state (`render-preview/coherence-entry.tsx`).
 */
export function PrimingHistoryPanel({
  state,
  sessions = [],
  summary,
  className,
}: PrimingHistoryPanelProps) {
  const { t } = useAppTranslator()
  // A closed enum, so every label is a static key: an unknown protocol falls back to its raw value
  // rather than to a missing-key string.
  const protocolLabels: Record<BreathingProtocol, string> = {
    resonance_0_1hz: t('s61.coherence.protocol.resonance_0_1hz'),
    calm_parasympathetic: t('s61.coherence.protocol.calm_parasympathetic'),
    box_focus: t('s61.coherence.protocol.box_focus'),
    energizing_gamma: t('s61.coherence.protocol.energizing_gamma'),
  }

  return (
    <section
      className={className ? `space-y-3 ${className}` : 'space-y-3'}
      aria-labelledby="priming-history-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="priming-history-heading" className="label">
          {t('physiology.priming.title')}
        </p>
        {state === 'ready' && summary && summary.sessions > 0 ? (
          <span className="text-xs text-tertiary">
            {t('physiology.priming.summary', {
              sessions: summary.sessions,
              minutes: summary.pacedMinutes,
            })}
          </span>
        ) : null}
      </div>
      {state === 'failed' ? (
        <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
          {t('physiology.priming.failed')}
        </p>
      ) : state === 'loading' ? (
        <p className="text-xs text-tertiary">{t('physiology.priming.loading')}</p>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-tertiary">{t('physiology.priming.empty')}</p>
      ) : (
        <ul className="space-y-1.5">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--glass-border) px-3 py-2 text-xs"
            >
              <span className="text-body">
                {protocolLabels[session.protocol as BreathingProtocol] ?? session.protocol}
              </span>
              <span className="text-tertiary">
                {formatAppDate(new Date(session.endedAt), { month: 'short', day: 'numeric' })}
                {' · '}
                {t('physiology.priming.row', {
                  minutes: Math.round(session.practicedSeconds / 60),
                  cycles: session.completedCycles,
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
