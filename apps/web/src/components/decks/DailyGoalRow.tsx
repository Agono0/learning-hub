'use client'

/**
 * A deck's daily review goal (spec 10.110 DGT-001, DGT-002): the setting row, today's progress
 * against it, and the suggestion the field offers.
 *
 * The copy does the honesty work. The goal is aspirational and says so; when the deck's own daily
 * limit sits below the goal, the progress reads as met and says the limit decided, because a number
 * the learner was never allowed to reach is not progress. A deck with no goal shows one quiet
 * "set a goal" line and no ring, and the suggestion only appears when the deck has history.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Target } from 'lucide-react'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './decks-lane-catalogs'

interface GoalResponse {
  ok: boolean
  dayKey: string
  goal: number | null
  done: number
  progress: {
    mode: 'none' | 'progress' | 'met' | 'cap'
    goal: number | null
    done: number
    percent: number
    met: boolean
    capDecided: boolean
  }
  suggestion: { goal: number; windowDays: number; median: number } | null
}

export function DailyGoalRow({ deckId }: { deckId: number }): React.ReactElement | null {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [state, setState] = useState<GoalResponse | null>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const offset = new Date().getTimezoneOffset()

  const load = useCallback(async () => {
    try {
      const res = await apiGet<GoalResponse>(`/api/decks/${deckId}/daily-goal`, {
        offsetMinutes: offset,
      })
      setState(res)
      setDraft(res.goal == null ? '' : String(res.goal))
    } catch {
      setState(null)
    }
  }, [deckId, offset])

  useEffect(() => {
    void load()
  }, [load])

  if (!state) return null

  const save = async (goal: number | null) => {
    setBusy(true)
    setError(null)
    try {
      await apiSend(`/api/decks/${deckId}/daily-goal`, 'PUT', { goal })
      await load()
    } catch {
      setError(t.t('l11b.goal.err'))
    } finally {
      setBusy(false)
    }
  }

  const { progress } = state
  const progressLine =
    progress.mode === 'none'
      ? null
      : progress.mode === 'cap'
        ? t.t('l11b.goal.capLine', { goal: progress.goal ?? 0, done: progress.done })
        : progress.mode === 'met'
          ? t.t('l11b.goal.metLine', { done: progress.done, goal: progress.goal ?? 0 })
          : t.t('l11b.goal.progressLine', {
              done: progress.done,
              goal: progress.goal ?? 0,
              percent: progress.percent,
            })

  return (
    <MotionSurface id="decks.dailyGoal" className="space-y-2">
      <div className="flex items-center gap-2">
        <Target className="h-4 w-4" aria-hidden />
        <span className="text-sm font-medium text-strong">{t.t('l11b.goal.label')}</span>
      </div>
      <p className="text-xs text-secondary">{t.t('l11b.goal.aspirational')}</p>
      {progressLine ? (
        <p className="text-sm text-secondary" aria-live="polite">
          {progressLine}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t.t('l11b.goal.field')}
          inputMode="numeric"
          placeholder={t.t('l11b.goal.none')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button
          variant="secondary"
          loading={busy}
          onClick={() => {
            const parsed = draft.trim() === '' ? null : Number(draft)
            void save(parsed != null && Number.isFinite(parsed) ? Math.floor(parsed) : null)
          }}
        >
          {t.t('l11b.goal.save')}
        </Button>
        {state.goal != null ? (
          <Button variant="ghost" onClick={() => void save(null)}>
            {t.t('l11b.goal.clear')}
          </Button>
        ) : null}
      </div>
      {state.suggestion ? (
        <p className="text-xs text-tertiary">
          {t.t('l11b.goal.suggestion', {
            goal: state.suggestion.goal,
            days: state.suggestion.windowDays ?? 0,
          })}
        </p>
      ) : (
        <p className="text-xs text-tertiary">{t.t('l11b.goal.noHistory')}</p>
      )}
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-secondary">
          {error}
        </p>
      ) : null}
    </MotionSurface>
  )
}
