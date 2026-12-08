'use client'

/**
 * Counter-proposals on tutoring requests (spec SOC-402 rules 5 and 7). On a pending request either
 * side suggests another start and length, or accepts the other side's suggestion. Two suggestions in
 * a row end the request, which then reads as expired and never as declined. Logical CSS properties
 * and dir mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { SESSION_MINUTES } from '@learning-hub/core/tutoring'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import type { RequestView, RequestsView } from '@/components/TutorRequestsPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9c-tutor-counter'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface CounterShown {
  id: string
  side: 'tutor' | 'learner'
  startsAt: number
  minutes: number
  state: 'open' | 'accepted' | 'superseded' | 'ended'
  createdAt: number
}

export const COUNTER_ERROR_KEYS: Record<string, string> = {
  not_party: 'l9.counter.err.notParty',
  not_found: 'l9.counter.err.notParty',
  not_pending: 'l9.counter.err.notPending',
  expired: 'l9.counter.err.expired',
  bad_time: 'l9.counter.err.badTime',
  limit: 'l9.counter.err.limit',
  no_open_counter: 'l9.counter.err.noOpenCounter',
  own_counter: 'l9.counter.err.ownCounter',
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function counterErrorKey(code: unknown): string {
  return (typeof code === 'string' && COUNTER_ERROR_KEYS[code]) || 'l9.counter.err.generic'
}

/** The side of a request the caller is on. */
export function mySide(request: RequestView, alias: string): 'tutor' | 'learner' | null {
  if (request.tutor === alias) return 'tutor'
  if (request.learner === alias) return 'learner'
  return null
}

/** The open suggestion, if any, and whether it came from the other side (so it can be accepted). */
export function openCounter(
  counters: CounterShown[],
  side: 'tutor' | 'learner',
): { counter: CounterShown; theirs: boolean } | null {
  const open = counters.filter((c) => c.state === 'open').at(-1)
  return open ? { counter: open, theirs: open.side !== side } : null
}

/** The start the learner typed in a datetime-local box, as milliseconds. NaN when empty. */
export function startFromInput(value: string): number {
  return value === '' ? Number.NaN : new Date(value).getTime()
}

function whenLabel(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function CounterRow({
  request,
  side,
  counters,
  t,
  locale,
  busy,
  start,
  minutes,
  onStart,
  onMinutes,
  onSend,
  onAccept,
}: {
  request: RequestView
  side: 'tutor' | 'learner'
  counters: CounterShown[]
  t: Translator
  locale: string
  busy: boolean
  start: string
  minutes: number
  onStart: (value: string) => void
  onMinutes: (value: number) => void
  onSend: (id: string) => void
  onAccept: (id: string) => void
}) {
  const open = openCounter(counters, side)
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
      data-testid="counter-row"
    >
      <p className="text-sm font-medium">{request.course}</p>
      {open ? (
        <p className="text-xs text-faint">
          {t.t(open.theirs ? 'l9.counter.theirs' : 'l9.counter.mine', {
            when: whenLabel(open.counter.startsAt, locale),
            n: open.counter.minutes,
          })}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-xs text-faint">
          {t.t('l9.counter.start')}
          <TemporalInput
            type="datetime-local"
            value={start}
            onChange={(e) => onStart(e.target.value)}
            className="block rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
          />
        </label>
        <label className="space-y-1 text-xs text-faint">
          {t.t('l9.counter.minutes')}
          <select
            value={minutes}
            onChange={(e) => onMinutes(Number(e.target.value))}
            className="block rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
          >
            {SESSION_MINUTES.map((m) => (
              <option key={m} value={m}>
                {t.t('l9.counter.minutesValue', { n: m })}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => onSend(request.id)}
        >
          {t.t('l9.counter.send')}
        </Button>
        {open?.theirs ? (
          <Button type="button" disabled={busy} onClick={() => onAccept(request.id)}>
            {t.t('l9.counter.accept')}
          </Button>
        ) : null}
      </div>
    </li>
  )
}

export function TutorCounterPanel({ alias, locale }: { alias: string; locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const loc = locale ?? stored ?? 'en'
  const t = useAppTranslator(loc)
  const [rows, setRows] = useState<{ request: RequestView; counters: CounterShown[] }[] | null>(
    null,
  )
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [starts, setStarts] = useState<Record<string, string>>({})
  const [lengths, setLengths] = useState<Record<string, number>>({})

  const load = useCallback(async () => {
    try {
      const view = await apiGet<RequestsView>('/api/social/tutor-requests')
      const pending = [...view.incoming, ...view.mine].filter((r) => r.state === 'pending')
      const withCounters = await Promise.all(
        pending.map(async (request) => {
          const res = await apiGet<{ counters: CounterShown[] }>(
            `/api/social/tutor-negotiation?requestId=${encodeURIComponent(request.id)}`,
          )
          return { request, counters: res.counters }
        }),
      )
      setRows(withCounters)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const act = async (
    body: Record<string, unknown>,
    done: (r: { requestEnded?: boolean }) => string,
  ) => {
    setBusy(true)
    try {
      const res = await apiSend<{ requestEnded?: boolean }>(
        '/api/social/tutor-negotiation',
        'POST',
        { ...body, alias },
      )
      setNote(t.t(done(res)))
      await load()
    } catch (e) {
      setNote(t.t(counterErrorKey((e as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.counter.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.counter.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.counter.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.counter.error')}
        </p>
      ) : !rows || rows.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.counter.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ request, counters }) => {
            const side = mySide(request, alias)
            if (!side) return null
            return (
              <CounterRow
                key={request.id}
                request={request}
                side={side}
                counters={counters}
                t={t}
                locale={loc}
                busy={busy}
                start={starts[request.id] ?? ''}
                minutes={lengths[request.id] ?? SESSION_MINUTES[0]}
                onStart={(v) => setStarts((s) => ({ ...s, [request.id]: v }))}
                onMinutes={(v) => setLengths((s) => ({ ...s, [request.id]: v }))}
                onSend={(id) => {
                  const startsAt = startFromInput(starts[id] ?? '')
                  if (Number.isNaN(startsAt)) {
                    setNote(t.t('l9.counter.err.badTime'))
                    return
                  }
                  void act(
                    {
                      action: 'counter',
                      requestId: id,
                      startsAt,
                      minutes: lengths[id] ?? SESSION_MINUTES[0],
                    },
                    (r) => (r.requestEnded ? 'l9.counter.ended' : 'l9.counter.sent'),
                  )
                }}
                onAccept={(id) =>
                  void act({ action: 'accept', requestId: id }, () => 'l9.counter.accepted')
                }
              />
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
