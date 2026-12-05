'use client'

/**
 * PlanImportCard: reading a calendar file into the plan (spec 19.8 PLN-171).
 *
 * The card reads the chosen file in the browser, asks the route what would happen, and shows that
 * before anything is written: how many blocks would be added, updated, already match, and how many
 * cannot land, with each refused item named and its reason spelled out. The learner decides from
 * there; only "Import these" writes, and the same file imported twice changes nothing the second time.
 */
import React, { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { CalendarPlus, Upload } from 'lucide-react'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui'
import './planner-lane-catalogs'

type T = (key: string, vars?: Record<string, string | number>) => string

export interface PlanImportEntry {
  uid: string
  title: string
  day: string
  startMinute: number | null
  minutes: number | null
  action: 'add' | 'update' | 'skip' | 'refuse'
  reason?: 'unchanged' | 'overlap' | 'no-time'
}

export interface PlanImportPreview {
  ok: true
  entries: PlanImportEntry[]
  counts: { add: number; update: number; skip: number; refuse: number }
  skipped: { noTime: number; overlap: number; unreadable: number }
  from: string
  to: string
  series: number
}

export interface PlanImportApplied {
  added: number
  updated: number
  unchanged: number
  refused: number
}

export type PlanImportState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'preview'; preview: PlanImportPreview }
  | { kind: 'applying'; preview: PlanImportPreview }
  | { kind: 'done'; applied: PlanImportApplied }

/** How many refused items the preview names before it says how many more there are. */
const NAMED_REFUSALS = 5

/**
 * The card's markup for one state, with no fetching: the screen test renders it directly, the way
 * this repo tests surfaces.
 */
export function PlanImportView({
  state,
  locale,
  t,
  dir,
  onChoose,
  onApply,
  onCancel,
  onRetry,
}: {
  state: PlanImportState
  locale: string
  t: T
  dir?: 'ltr' | 'rtl'
  onChoose?: () => void
  onApply?: () => void
  onCancel?: () => void
  onRetry?: () => void
}) {
  const day = (key: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )
  const clock = (minute: number | null) =>
    minute === null
      ? ''
      : new Intl.DateTimeFormat(locale, {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'UTC',
          hour12: false,
        }).format(new Date(Date.UTC(2026, 0, 1, 0, minute)))

  return (
    <section
      dir={dir}
      aria-label={t('pln.import.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <CalendarPlus className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.import.title')}
      </h2>
      <p className="mb-2 text-xs text-tertiary">{t('pln.import.desc')}</p>

      {state.kind === 'idle' && (
        <Button variant="secondary" onClick={onChoose}>
          {t('pln.import.choose')}
        </Button>
      )}

      {state.kind === 'loading' && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.import.loading')}
        </p>
      )}

      {state.kind === 'error' && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.import.error')}</span>
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              {t('pln.import.retry')}
            </Button>
          )}
        </div>
      )}

      {(state.kind === 'preview' || state.kind === 'applying') && (
        <PlanImportPreviewBody
          preview={state.preview}
          day={day}
          clock={clock}
          t={t}
          busy={state.kind === 'applying'}
          onApply={onApply}
          onCancel={onCancel}
        />
      )}

      {state.kind === 'done' && (
        <p role="status" className="text-sm text-secondary">
          {t('pln.import.done', {
            added: state.applied.added,
            updated: state.applied.updated,
            refused: state.applied.refused,
          })}
        </p>
      )}

      <p className="mt-3 text-xs text-tertiary">{t('pln.import.privacy')}</p>
    </section>
  )
}

function PlanImportPreviewBody({
  preview,
  day,
  clock,
  t,
  busy,
  onApply,
  onCancel,
}: {
  preview: PlanImportPreview
  day: (key: string) => string
  clock: (minute: number | null) => string
  t: T
  busy: boolean
  onApply?: () => void
  onCancel?: () => void
}) {
  const refused = preview.entries.filter((e) => e.action === 'refuse')
  const named = refused.slice(0, NAMED_REFUSALS)
  const more = refused.length - named.length
  const lands = preview.counts.add + preview.counts.update

  return (
    <div className="space-y-2 text-sm text-secondary">
      <p className="text-xs text-tertiary">
        {t('pln.import.preview', { from: day(preview.from), to: day(preview.to) })}
      </p>
      <ul className="space-y-1">
        <li>{t('pln.import.add', { count: preview.counts.add })}</li>
        <li>{t('pln.import.update', { count: preview.counts.update })}</li>
        <li>{t('pln.import.skip', { count: preview.counts.skip })}</li>
        {preview.counts.refuse > 0 && (
          <li className="text-amber-700 dark:text-amber-400">
            {t('pln.import.refuse', { count: preview.counts.refuse })}
          </li>
        )}
      </ul>

      {preview.series > 0 && (
        <p className="text-xs text-tertiary">{t('pln.import.series', { count: preview.series })}</p>
      )}

      {refused.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-2">
          <p className="mb-1 text-xs font-medium text-amber-800 dark:text-amber-300">
            {t('pln.import.refusedTitle')}
          </p>
          <ul className="space-y-1 text-xs text-secondary">
            {named.map((e) => (
              <li key={e.uid}>
                <span className="font-medium">{e.title}</span>{' '}
                <span className="text-tertiary">
                  {day(e.day)}
                  {e.startMinute === null ? '' : ` ${clock(e.startMinute)}`} —{' '}
                  {e.reason === 'no-time'
                    ? t('pln.import.reason.noTime')
                    : t('pln.import.reason.overlap')}
                </span>
              </li>
            ))}
            {more > 0 && <li className="text-tertiary">{t('pln.import.more', { count: more })}</li>}
          </ul>
        </div>
      )}

      {lands === 0 && <p className="text-xs text-tertiary">{t('pln.import.empty')}</p>}

      <div className="flex items-center gap-2 pt-1">
        <Button onClick={onApply} disabled={busy || lands === 0}>
          {t('pln.import.apply')}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          {t('pln.import.cancel')}
        </Button>
      </div>
    </div>
  )
}

export function PlanImportCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { zone } = useCalendarPrefs()
  const [state, setState] = useState<PlanImportState>({ kind: 'idle' })
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const preview = useMutation({
    mutationFn: (ics: string) =>
      apiSend<{ ok: true; preview: PlanImportPreview }>('/api/planner/import.ics', 'POST', {
        ics,
        zone,
      }),
    onMutate: () => setState({ kind: 'loading' }),
    onSuccess: (r) => setState({ kind: 'preview', preview: r.preview }),
    onError: () => setState({ kind: 'error' }),
  })

  const apply = useMutation({
    mutationFn: (ics: string) =>
      apiSend<{ ok: true; applied: PlanImportApplied }>('/api/planner/import.ics', 'POST', {
        ics,
        zone,
        apply: true,
      }),
    onMutate: () =>
      setState((s) => (s.kind === 'preview' ? { kind: 'applying', preview: s.preview } : s)),
    onSuccess: (r) => setState({ kind: 'done', applied: r.applied }),
    onError: () => setState({ kind: 'error' }),
  })

  const read = async (file: File) => {
    setState({ kind: 'loading' })
    try {
      const body = await file.text()
      setText(body)
      preview.mutate(body)
    } catch {
      setState({ kind: 'error' })
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".ics,text/calendar"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void read(file)
          e.target.value = ''
        }}
      />
      <PlanImportView
        state={state}
        locale={resolved}
        t={t}
        dir={dir}
        onChoose={() => input.current?.click()}
        onApply={() => text && apply.mutate(text)}
        onCancel={() => setState({ kind: 'idle' })}
        onRetry={() => text && preview.mutate(text)}
      />
    </>
  )
}
