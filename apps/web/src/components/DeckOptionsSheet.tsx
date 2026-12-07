'use client'

/**
 * DeckOptionsSheet: the per-deck scheduling options from spec 10 (daily review cap, new cards at a spent
 * cap, maximum interval, new card order, sibling hold, easy days). Values are checked in the browser with
 * the same `mergeDeckOptions` the server runs, so a bad value is named next to its field before anything
 * is sent. Saving only changes how future cards are scheduled; no existing card is rewritten.
 * Empty cap or interval means "no limit". Weekday chips follow the language's week start and mirror in RTL.
 */
import React, { useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_DECK_OPTIONS,
  MAX_REVIEW_CAP,
  MAX_SIBLING_HOLD_DAYS,
  MIN_MAX_INTERVAL_DAYS,
  mergeDeckOptions,
  toggleEasyWeekday,
  weekdayDisplayOrder,
  type DeckOptions,
} from '@learning-hub/core/deck-options/index'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, SelectField, Sheet, TextField, Toggle } from '@/ui'
import { cx } from '@/ui/cx'
import { DailyGoalRow } from '@/components/decks/DailyGoalRow'
import { DeckHistorySheet } from '@/components/decks/DeckHistorySheet'
import { WeeklyPatternEditor } from '@/components/decks/WeeklyPatternEditor'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'

/** Lowest whole-number value the sibling hold field accepts (the upper bound is MAX_SIBLING_HOLD_DAYS). */
const MIN_SIBLING_HOLD_DAYS = 0
import '@/ui/lane-catalogs/subsets/src-components--l11b-deck-history'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'

export interface DeckOptionsSheetProps {
  open: boolean
  deckId: number | null
  deckName?: string
  /** The deck's stored options. Null columns are read as the defaults. */
  options: Partial<DeckOptions> | null
  onClose: () => void
  /** Called after a successful save so the caller can refresh its deck list. */
  onSaved: () => void
}

/** Fixed Sunday-based date used only to ask Intl for weekday names. */
const WEEKDAY_SAMPLE = Date.UTC(2023, 0, 1)

export function DeckOptionsSheet({
  open,
  deckId,
  deckName,
  options,
  onClose,
  onSaved,
}: DeckOptionsSheetProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const base: DeckOptions = useMemo(
    () => ({ ...DEFAULT_DECK_OPTIONS, ...stripNulls(options) }),
    [options],
  )
  const [cap, setCap] = useState('')
  const [ignoreCap, setIgnoreCap] = useState(false)
  const [maxInterval, setMaxInterval] = useState('')
  const [order, setOrder] = useState<'added' | 'random'>('added')
  const [hold, setHold] = useState('1')
  const [easy, setEasy] = useState(0)
  const [error, setError] = useState<{ field?: string; message: string } | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Reset the draft when the sheet opens or switches deck. Not on every parent render, or typing would be wiped.
  useEffect(() => {
    if (!open) return
    setCap(options?.maxReviewsPerDay == null ? '' : String(options.maxReviewsPerDay))
    setIgnoreCap(options?.newCardsIgnoreReviewCap ?? false)
    setMaxInterval(options?.maxIntervalDays == null ? '' : String(options.maxIntervalDays))
    setOrder(options?.newCardOrder === 'random' ? 'random' : 'added')
    setHold(String(options?.siblingHoldDays ?? DEFAULT_DECK_OPTIONS.siblingHoldDays))
    setEasy(options?.easyWeekdays ?? 0)
    setError(null)
  }, [open, deckId])

  const weekStart = resolved === 'ar' ? 6 : 0
  const names = useMemo(() => {
    const f = new Intl.DateTimeFormat(resolved, { weekday: 'short', timeZone: 'UTC' })
    return Array.from({ length: 7 }, (_, d) => f.format(WEEKDAY_SAMPLE + d * 86_400_000))
  }, [resolved])

  /** Parse a number box: empty is null (no limit), anything else must be a whole number. */
  const num = (s: string): number | null | undefined => {
    const v = s.trim()
    if (v === '') return null
    return /^\d+$/.test(v) ? Number(v) : undefined
  }

  const draft = (): { patch?: Partial<DeckOptions>; bad?: { field: string; message: string } } => {
    const c = num(cap)
    const m = num(maxInterval)
    const h = num(hold)
    if (c === undefined)
      return {
        bad: {
          field: 'maxReviewsPerDay',
          message: t('l6.deckOptions.errCap', { min: 1, max: MAX_REVIEW_CAP }),
        },
      }
    if (m === undefined)
      return {
        bad: {
          field: 'maxIntervalDays',
          message: t('l6.deckOptions.errInterval', { days: MIN_MAX_INTERVAL_DAYS }),
        },
      }
    if (h === undefined || h === null)
      return {
        bad: {
          field: 'siblingHoldDays',
          message: t('l6.deckOptions.errHold', {
            min: formatAppNumber(MIN_SIBLING_HOLD_DAYS),
            max: formatAppNumber(MAX_SIBLING_HOLD_DAYS),
          }),
        },
      }
    return {
      patch: {
        maxReviewsPerDay: c,
        newCardsIgnoreReviewCap: ignoreCap,
        maxIntervalDays: m,
        newCardOrder: order,
        siblingHoldDays: h,
        easyWeekdays: easy,
      },
    }
  }

  const save = async () => {
    const { patch, bad } = draft()
    if (bad || !patch) return setError(bad ?? { message: t('l6.deckOptions.saveFailed') })
    const checked = mergeDeckOptions(base, patch)
    if (!checked.ok) {
      return setError({
        field: checked.field,
        message: fieldMessage(checked.field, t, checked.error),
      })
    }
    if (deckId == null) return
    setSaving(true)
    setError(null)
    try {
      await apiSend(`/api/decks/${deckId}`, 'PATCH', { options: checked.options })
      onSaved()
      onClose()
    } catch {
      setError({ message: t('l6.deckOptions.saveFailed') })
    } finally {
      setSaving(false)
    }
  }

  const err = (field: string) => (error?.field === field ? error.message : undefined)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      dir={dir}
      title={deckName ? `${t('l6.deckOptions.title')}: ${deckName}` : t('l6.deckOptions.title')}
      closeLabel={t('l6.deckOptions.close')}
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t('l6.deckOptions.cancel')}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {t('l6.deckOptions.save')}
          </Button>
        </div>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <p className="text-sm text-secondary">{t('l6.deckOptions.intro')}</p>

        <TextField
          label={t('l6.deckOptions.cap')}
          hint={t('l6.deckOptions.capHint')}
          error={err('maxReviewsPerDay')}
          inputMode="numeric"
          placeholder={t('l6.deckOptions.noLimit')}
          value={cap}
          onChange={(e) => setCap(e.target.value)}
        />
        <Toggle
          label={t('l6.deckOptions.ignoreCap')}
          description={t('l6.deckOptions.ignoreCapHint')}
          checked={ignoreCap}
          onChange={setIgnoreCap}
          disabled={cap.trim() === ''}
        />

        <TextField
          label={t('l6.deckOptions.maxInterval')}
          hint={t('l6.deckOptions.maxIntervalHint', { days: MIN_MAX_INTERVAL_DAYS })}
          error={err('maxIntervalDays')}
          inputMode="numeric"
          placeholder={t('l6.deckOptions.noLimit')}
          value={maxInterval}
          onChange={(e) => setMaxInterval(e.target.value)}
        />

        <SelectField
          label={t('l6.deckOptions.order')}
          value={order}
          onChange={(e) => setOrder(e.target.value === 'random' ? 'random' : 'added')}
        >
          <option value="added">{t('l6.deckOptions.orderAdded')}</option>
          <option value="random">{t('l6.deckOptions.orderRandom')}</option>
        </SelectField>

        <TextField
          label={t('l6.deckOptions.hold')}
          hint={t('l6.deckOptions.holdHint', { off: 0 })}
          error={err('siblingHoldDays')}
          inputMode="numeric"
          value={hold}
          onChange={(e) => setHold(e.target.value)}
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-strong">
            {t('l6.deckOptions.easyDays')}
          </legend>
          <p className="text-xs text-secondary">{t('l6.deckOptions.easyDaysHint')}</p>
          <div className="flex flex-wrap gap-1.5">
            {weekdayDisplayOrder(weekStart).map((d) => {
              const on = (easy & (1 << d)) !== 0
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setEasy((m) => toggleEasyWeekday(m, d))}
                  className={cx(
                    'min-w-12 rounded-xl px-3 py-1.5 text-sm transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400',
                    on
                      ? 'bg-indigo-500 text-white'
                      : 'bg-black/5 text-secondary hover:text-strong dark:bg-white/10',
                  )}
                >
                  {names[d]}
                </button>
              )
            })}
          </div>
          {err('easyWeekdays') && (
            <p role="alert" className="text-xs text-danger-text">
              {err('easyWeekdays')}
            </p>
          )}
        </fieldset>

        {deckId ? <DailyGoalRow deckId={deckId} /> : null}
        {deckId ? (
          <div className="mt-2">
            <Button variant="ghost" onClick={() => setHistoryOpen(true)}>
              {t('l11b.history.open')}
            </Button>
          </div>
        ) : null}

        {deckId ? <WeeklyPatternEditor deckId={deckId} /> : null}

        {error && !error.field && <Callout tone="danger">{error.message}</Callout>}
      </form>
      <DeckHistorySheet
        open={historyOpen}
        deckId={deckId}
        deckName={deckName}
        onClose={() => setHistoryOpen(false)}
      />
    </Sheet>
  )
}

function stripNulls(o: Partial<DeckOptions> | null): Partial<DeckOptions> {
  if (!o) return {}
  // maxReviewsPerDay and maxIntervalDays are legitimately null (no limit); keep them.
  const out: Partial<DeckOptions> = { ...o }
  if (o.newCardsIgnoreReviewCap == null) delete out.newCardsIgnoreReviewCap
  if (o.newCardOrder == null) delete out.newCardOrder
  if (o.siblingHoldDays == null) delete out.siblingHoldDays
  if (o.easyWeekdays == null) delete out.easyWeekdays
  return out
}

function fieldMessage(
  field: keyof DeckOptions,
  t: (k: string, p?: Record<string, string | number>) => string,
  fallback: string,
): string {
  if (field === 'maxReviewsPerDay')
    return t('l6.deckOptions.errCap', { min: 1, max: MAX_REVIEW_CAP })
  if (field === 'maxIntervalDays')
    return t('l6.deckOptions.errInterval', { days: MIN_MAX_INTERVAL_DAYS })
  if (field === 'siblingHoldDays')
    return t('l6.deckOptions.errHold', {
      min: formatAppNumber(MIN_SIBLING_HOLD_DAYS),
      max: formatAppNumber(MAX_SIBLING_HOLD_DAYS),
    })
  if (field === 'easyWeekdays') return t('l6.deckOptions.errEasy')
  return fallback
}
