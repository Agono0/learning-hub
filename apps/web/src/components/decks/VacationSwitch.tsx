'use client'

/**
 * Vacation mode (spec 10.48 VAC-001): one switch that pauses every deck until a stated day, through
 * the ordinary per-deck pause.
 *
 * The switch shows what it will cover before it is taken, says that a deck already paused for longer
 * keeps its own day, and offers one way back: ending it early resumes exactly the decks it paused.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { PlaneTakeoff, PlaneLanding } from 'lucide-react'
import { Button, Callout } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './decks-lane-catalogs'
import { readerTodayKey } from '@/lib/reader-day'
import { TemporalInput } from '@/components/ui/temporal-input'

interface VacationRow {
  id: number
  startedAt: number
  returnDate: string
  endedAt: number | null
}

interface VacationState {
  ok: boolean
  vacation: VacationRow | null
  size: { decks: number; cards: number }
}

export function VacationSwitch(): React.ReactElement | null {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [state, setState] = useState<VacationState | null>(null)
  // Kept apart from `state`: a null state used to mean both "not answered yet" and "the read
  // failed", and the panel simply disappeared in the second case (#5662 census).
  const [loadError, setLoadError] = useState<unknown>(null)
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const today = () => readerTodayKey()

  const load = useCallback(async () => {
    try {
      const next = await apiGet<VacationState>('/api/vacation', { today: today() })
      setState(next)
      setLoadError(null)
    } catch (err) {
      setState(null)
      setLoadError(err)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const start = async () => {
    if (!date) {
      setNote(t.t('l11b.vacation.needDate'))
      return
    }
    setBusy(true)
    setNote(null)
    try {
      await apiSend('/api/vacation', 'POST', { returnDate: date, today: today() })
      setDate('')
      await load()
    } catch {
      setNote(t.t('l11b.vacation.failed'))
    } finally {
      setBusy(false)
    }
  }

  const end = async () => {
    setBusy(true)
    setNote(null)
    try {
      await apiSend('/api/vacation', 'DELETE')
      await load()
    } catch {
      setNote(t.t('l11b.vacation.endFailed'))
    } finally {
      setBusy(false)
    }
  }

  // Nothing to say until the state is known, and nothing at all when there are no decks to pause.
  // A read that failed is neither of those: the switch is not missing, it could not be read.
  if (!state) {
    if (loadError === null) return null
    return (
      <section id="vacation-mode" className="panel space-y-3">
        <LocalizedLoadFailure
          error={loadError}
          what={t.t('l11b.vacation.state')}
          onRetry={() => void load()}
        />
      </section>
    )
  }
  const running = state.vacation

  return (
    <section id="vacation-mode" className="panel space-y-3">
      <div className="flex items-center gap-2">
        {running ? (
          <PlaneLanding className="h-4 w-4 text-status-info-text" aria-hidden />
        ) : (
          <PlaneTakeoff className="h-4 w-4 text-secondary" aria-hidden />
        )}
        <h2 className="text-sm font-semibold text-strong">{t.t('l11b.vacation.title')}</h2>
      </div>

      {running ? (
        <div className="space-y-2">
          <p className="text-sm text-secondary">
            {t.t('l11b.vacation.running', { date: running.returnDate })}
          </p>
          <Button variant="secondary" loading={busy} onClick={() => void end()}>
            {t.t('l11b.vacation.end')}
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-tertiary">
            {t.t('l11b.vacation.hint', { decks: state.size.decks, cards: state.size.cards })}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm text-secondary" htmlFor="vacation-return">
              {t.t('l11b.vacation.until')}
            </label>
            <TemporalInput
              id="vacation-return"
              type="date"
              className="panel-inset h-11 px-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Button loading={busy} onClick={() => void start()}>
              {t.t('l11b.vacation.start')}
            </Button>
          </div>
          <p className="text-xs text-faint">{t.t('l11b.vacation.kept')}</p>
        </div>
      )}

      {note ? <Callout tone="danger" title={note} /> : null}
    </section>
  )
}
