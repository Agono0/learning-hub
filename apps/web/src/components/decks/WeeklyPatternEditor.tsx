'use client'

/**
 * A deck's weekly pattern of normal, lighter and rest days (spec 10.84 LWD-001 to LWD-003).
 *
 * One row per weekday, a native select for each kind, and the next two weeks as the plan reads them.
 * The preview asks the server what a change would do before anything is saved, and says plainly that
 * no card moves. A deck with no daily limit says there is no number, rather than inventing one. An
 * all-rest week is refused on the spot, because there would be no day to study on.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'

import { DAY_MARKS, type DayMark } from '@learning-hub/core/decks/weekly-pattern'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './decks-lane-catalogs'

interface PlanDay {
  dayKey: string
  weekday: number
  mark: DayMark
  reviewCap: number | null
  target: number | null
  metEarly: boolean
  newCardTarget: number | null
}

interface PatternResponse {
  ok: boolean
  deckId: number
  dayKey: string
  cap: number | null
  pattern: DayMark[]
  isDefault: boolean
  weeklyTarget: number | null
  plan: PlanDay[]
}

interface PreviewRow {
  dayKey: string
  weekday: number
  before: PlanDay
  after: PlanDay
  changed: boolean
}

interface PreviewResponse {
  ok: boolean
  preview: {
    rows: PreviewRow[]
    changedDays: number
    weeklyBefore: number | null
    weeklyAfter: number | null
    cardsMoved: 0
  }
}

/** Sunday-based anchor, used only to ask Intl for weekday names in the learner's language. */
const SUNDAY_ANCHOR = Date.UTC(2024, 0, 7)

function weekdayName(locale: string, weekday: number): string {
  const day = new Date(SUNDAY_ANCHOR + weekday * 86_400_000)
  return new Intl.DateTimeFormat(locale || undefined, { weekday: 'short', timeZone: 'UTC' }).format(
    day,
  )
}

export function WeeklyPatternEditor({ deckId }: { deckId: number }): React.ReactElement {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [loaded, setLoaded] = useState<PatternResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [draft, setDraft] = useState<DayMark[]>([])
  const [preview, setPreview] = useState<PreviewResponse['preview'] | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const offset = new Date().getTimezoneOffset()

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const res = await apiGet<PatternResponse>(`/api/decks/${deckId}/weekly-pattern`, {
        offsetMinutes: offset,
      })
      setLoaded(res)
      setDraft(res.pattern)
      setPreview(null)
    } catch {
      setFailed(true)
    }
  }, [deckId, offset])

  useEffect(() => {
    void load()
  }, [load])

  const allRest = draft.length > 0 && draft.every((mark) => mark === 'rest')

  const setMark = (weekday: number, mark: DayMark) => {
    setSaved(false)
    setError(null)
    setPreview(null)
    setDraft((current) => current.map((m, i) => (i === weekday ? mark : m)))
  }

  const runPreview = async () => {
    setError(null)
    try {
      const res = await apiSend<PreviewResponse>(
        `/api/decks/${deckId}/weekly-pattern/preview`,
        'POST',
        { pattern: draft },
      )
      setPreview(res.preview)
      setShowPreview(true)
    } catch {
      setError(t.t('lwd.err'))
    }
  }

  const save = async () => {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      const res = await apiSend<PatternResponse>(`/api/decks/${deckId}/weekly-pattern`, 'PUT', {
        pattern: draft,
      })
      setLoaded(res)
      setDraft(res.pattern)
      setPreview(null)
      setSaved(true)
    } catch {
      setError(t.t('lwd.err'))
    } finally {
      setBusy(false)
    }
  }

  if (failed) {
    return (
      <MotionSurface id="decks.weeklyPattern" className="space-y-2">
        <p role="alert" className="text-sm text-secondary">
          {t.t('lwd.err')}
        </p>
        <Button variant="ghost" onClick={() => void load()}>
          {t.t('lwd.retry')}
        </Button>
      </MotionSurface>
    )
  }

  if (!loaded) {
    return (
      <MotionSurface id="decks.weeklyPattern" className="space-y-2">
        <p className="text-sm text-secondary" aria-live="polite">
          {t.t('lwd.loading')}
        </p>
      </MotionSurface>
    )
  }

  const noLimit = loaded.cap === null

  return (
    <MotionSurface id="decks.weeklyPattern" className="space-y-3">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4" aria-hidden />
        <span className="text-sm font-medium text-strong">{t.t('lwd.title')}</span>
      </div>
      <p className="text-xs text-secondary">{t.t('lwd.intro')}</p>

      {noLimit ? <p className="text-xs text-tertiary">{t.t('lwd.noLimit')}</p> : null}
      {loaded.isDefault && !noLimit ? (
        <p className="text-xs text-tertiary">{t.t('lwd.default')}</p>
      ) : null}

      <fieldset className="space-y-2">
        <legend className="sr-only">{t.t('lwd.groupLabel')}</legend>
        {draft.map((mark, weekday) => (
          <div key={weekday} className="flex items-center justify-between gap-3">
            <span className="w-16 text-sm text-strong">{weekdayName(locale, weekday)}</span>
            <select
              aria-label={t.t('lwd.dayAria', {
                weekday: weekdayName(locale, weekday),
                mark: t.t(`lwd.mark.${mark}`),
              })}
              value={mark}
              onChange={(e) => setMark(weekday, e.target.value as DayMark)}
              className="rounded-xl bg-black/5 px-3 py-1.5 text-sm text-strong dark:bg-white/10"
            >
              {DAY_MARKS.map((option) => (
                <option key={option} value={option}>
                  {t.t(`lwd.mark.${option}`)}
                </option>
              ))}
            </select>
          </div>
        ))}
      </fieldset>

      {allRest ? (
        <p role="alert" className="text-sm text-secondary">
          {t.t('lwd.refused')}
        </p>
      ) : null}

      {loaded.weeklyTarget !== null ? (
        <p className="text-sm text-secondary">
          {t.t('lwd.weekTotal', { total: loaded.weeklyTarget })}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void runPreview()} disabled={allRest}>
          {t.t('lwd.preview')}
        </Button>
        <Button variant="ghost" onClick={() => setDraft(draft.map((): DayMark => 'normal'))}>
          {t.t('lwd.reset')}
        </Button>
        <Button loading={busy} onClick={() => void save()} disabled={allRest}>
          {t.t('lwd.save')}
        </Button>
      </div>

      {saved ? (
        <p className="text-sm text-secondary" aria-live="polite">
          {t.t('lwd.saved')}
        </p>
      ) : null}

      {preview && showPreview ? (
        <section className="space-y-2" aria-live="polite">
          <h3 className="text-sm font-medium text-strong">{t.t('lwd.planTitle')}</h3>
          <p className="text-sm text-secondary">
            {t.t('lwd.previewCount', { days: preview.changedDays })}
          </p>
          <p className="text-xs text-tertiary">{t.t('lwd.cardsSafe')}</p>
          <ul className="space-y-1">
            {preview.rows
              .filter((row) => row.changed)
              .map((row) => (
                <li key={row.dayKey} className="text-xs text-secondary">
                  {weekdayName(locale, row.weekday)} {row.dayKey}:{' '}
                  {t.t('lwd.change', {
                    from: row.before.target === null ? t.t('lwd.noNumber') : row.before.target,
                    to: row.after.target === null ? t.t('lwd.noNumber') : row.after.target,
                  })}
                </li>
              ))}
          </ul>
          <Button variant="ghost" onClick={() => setShowPreview(false)}>
            {t.t('lwd.hidePreview')}
          </Button>
        </section>
      ) : null}

      <section className="space-y-1">
        <h3 className="text-sm font-medium text-strong">{t.t('lwd.planTitle')}</h3>
        <ul className="space-y-1">
          {loaded.plan.map((day) => (
            <li key={day.dayKey} className="flex justify-between text-xs text-secondary">
              <span>
                {weekdayName(locale, day.weekday)} {day.dayKey} · {t.t(`lwd.mark.${day.mark}`)}
              </span>
              <span>
                {day.metEarly
                  ? t.t('lwd.metEarly')
                  : day.target === null
                    ? t.t('lwd.noNumber')
                    : t.t('lwd.target', { target: day.target })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {error ? (
        <p dir="auto" role="alert" className="text-sm text-secondary">
          {error}
        </p>
      ) : null}
    </MotionSurface>
  )
}
