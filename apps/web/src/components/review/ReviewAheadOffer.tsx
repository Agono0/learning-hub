'use client'

/**
 * The ahead-session offer (spec 10.61 SAH-001).
 *
 * Two jobs, in this order: say whether the offer exists at all, and if it does, state the price of
 * borrowing before anything is graded. The panel is presentational and takes its state as a prop, so
 * the same markup is what the screen shows and what the render test asserts.
 *
 * It chooses cards; it does not grade them. Grading stays on the ordinary review screen, which is
 * the only place that writes the log.
 */
import React, { useEffect, useState } from 'react'
import { Badge, Callout } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import Link from 'next/link'
import { SelectField } from '@/ui/Field'
import { apiGet } from '@/lib/transport'

import { useStoredSetting } from '@/lib/settings-store'
import { MAX_LIST, reviewHref } from '@/components/exam-prep/types'
import {
  AHEAD_DEFAULT_WINDOW_DAYS,
  AHEAD_WINDOW_MAX_DAYS,
  AHEAD_WINDOW_MIN_DAYS,
  type AheadRefusal,
} from '@learning-hub/core/review/ahead'
import { useAppTranslator } from '@/lib/use-app-translator'
import './review-lane-catalogs'

export interface AheadCardRow {
  id: number
  deckId: number | null
  front: string
  due: string
  pulledDays: number
}

export type AheadPanelState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'blocked'; dueCount: number }
  | { kind: 'refused'; reason: AheadRefusal; windowDays: number }
  | {
      kind: 'plan'
      windowDays: number
      days: { day: string; count: number }[]
      cards: AheadCardRow[]
      price: { count: number; windowDays: number; shortestPull: number; longestPull: number }
      /**
       * Every card in the window, and how many of them this response carries. Absent when the caller
       * did not say; present, they are what the cap note and the "too many" count are read from.
       */
      windowTotal?: number
      shown?: number
    }

export interface AheadPanelProps {
  state: AheadPanelState
  dir: 'ltr' | 'rtl'
  t: (key: string, values?: Record<string, string | number>) => string
  onWindowChange?: (days: number) => void
  /**
   * Where Start goes: the ordinary review screen on exactly these cards, through the existing
   * explicit `cardIds` list. Absent when the window holds more cards than one session takes.
   */
  startHref?: string
}

const WINDOW_OPTIONS = Array.from(
  { length: AHEAD_WINDOW_MAX_DAYS - AHEAD_WINDOW_MIN_DAYS + 1 },
  (_, i) => AHEAD_WINDOW_MIN_DAYS + i,
)

function dayLabel(day: string): string {
  return day
}

export function AheadPanel({ state, dir, t, onWindowChange, startHref }: AheadPanelProps) {
  const windowDays =
    state.kind === 'plan' || state.kind === 'refused' ? state.windowDays : AHEAD_DEFAULT_WINDOW_DAYS

  return (
    <div dir={dir} className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-strong sm:text-3xl">
          {t('l6x.ahead.title')}
        </h1>
        <p className="mt-1.5 max-w-prose text-sm text-secondary">{t('l6x.ahead.subtitle')}</p>
      </header>

      {state.kind === 'loading' && (
        <p className="text-sm text-secondary">{t('l6x.ahead.loading')}</p>
      )}

      {state.kind === 'error' && (
        <Callout tone="danger" title={t('l6x.ahead.error')}>
          {t('l6x.ahead.error')}
        </Callout>
      )}

      {state.kind === 'blocked' && (
        <Callout tone="warning" title={t('l6x.ahead.blockedTitle')}>
          <p>{t('l6x.ahead.blocked')}</p>
          <p className="mt-1 font-medium">{t('l6x.ahead.dueCount', { count: state.dueCount })}</p>
        </Callout>
      )}

      {state.kind !== 'loading' && state.kind !== 'error' && (
        <SelectField
          label={t('l6x.ahead.window')}
          hint={t('l6x.ahead.windowHint')}
          value={String(windowDays)}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            onWindowChange?.(Number(e.target.value))
          }
        >
          {WINDOW_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {String(n)}
            </option>
          ))}
        </SelectField>
      )}

      {state.kind === 'refused' && (
        <Callout tone="warning" title={t('l6x.ahead.refused.' + state.reason)}>
          {t('l6x.ahead.refused.' + state.reason)}
        </Callout>
      )}

      {state.kind === 'plan' && (
        <>
          <Callout tone="cyan" title={t('l6x.ahead.price')}>
            <p>
              {t('l6x.ahead.total', {
                count: state.price.count,
                windowDays: state.price.windowDays,
              })}
            </p>
            {state.shown !== undefined &&
              state.windowTotal !== undefined &&
              state.shown < state.windowTotal && (
                <p className="mt-1 text-xs text-secondary">
                  {t('l6x.ahead.capped', { shown: state.shown, total: state.windowTotal })}
                </p>
              )}
          </Callout>

          <section aria-labelledby="ahead-days" className="space-y-2">
            <h2 id="ahead-days" className="text-sm font-semibold text-strong">
              {t('l6x.ahead.days')}
            </h2>
            <ul className="space-y-1">
              {state.days.map((d) => (
                <li key={d.day} className="flex items-center gap-2 text-sm text-secondary">
                  <Badge tone="accent">{dayLabel(d.day)}</Badge>
                  <span>{t('l6x.ahead.dayCount', { count: d.count })}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            {startHref ? (
              <Link href={startHref} className="btn">
                {t('l6x.ahead.start')}
              </Link>
            ) : (
              <>
                <Button disabled>{t('l6x.ahead.start')}</Button>
                <p className="text-xs text-secondary">
                  {t('l6x.ahead.tooMany', {
                    count: state.windowTotal ?? state.cards.length,
                  })}
                </p>
              </>
            )}
            <p className="text-xs text-secondary">{t('l6x.ahead.startNote')}</p>
          </div>
        </>
      )}
    </div>
  )
}

/** Fetches the offer and hands it to the panel. */
export function ReviewAheadOffer({ locale }: { locale?: string }): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale ?? stored)
  const [windowDays, setWindowDays] = useState(AHEAD_DEFAULT_WINDOW_DAYS)
  const [state, setState] = useState<AheadPanelState>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    setState({ kind: 'loading' })
    apiGet<{
      ok: boolean
      dueCount: number
      windowDays: number
      reason?: AheadRefusal
      days?: { day: string; count: number }[]
      price?: { count: number; windowDays: number; shortestPull: number; longestPull: number }
      cards?: AheadCardRow[]
      windowTotal?: number
      shown?: number
    }>(`/api/review/ahead?days=${windowDays}`)
      .then((res) => {
        if (cancelled) return
        if (res.dueCount > 0) {
          setState({ kind: 'blocked', dueCount: res.dueCount })
          return
        }
        if (!res.ok) {
          setState({
            kind: 'refused',
            reason: res.reason ?? 'nothing_ahead',
            windowDays: res.windowDays ?? windowDays,
          })
          return
        }
        setState({
          kind: 'plan',
          windowDays: res.windowDays,
          days: res.days ?? [],
          cards: res.cards ?? [],
          price: res.price ?? { count: 0, windowDays, shortestPull: 0, longestPull: 0 },
          windowTotal: res.windowTotal,
          shown: res.shown,
        })
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [windowDays])

  return (
    <AheadPanel
      state={state}
      dir={dir}
      t={t}
      onWindowChange={setWindowDays}
      startHref={
        state.kind === 'plan' && state.cards.length <= MAX_LIST
          ? reviewHref(state.cards.map((c) => c.id))
          : undefined
      }
    />
  )
}
