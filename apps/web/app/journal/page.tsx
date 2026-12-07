'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Calendar, PenLine, Sparkles, Trash2 } from 'lucide-react'
import { dayKey } from '@learning-hub/core/src/streaks'
import { mondayOf } from '@learning-hub/core/src/journal/week-start'
import { journalRollover } from '@learning-hub/core/src/journal'
import { useAiStatus } from '@/components/TransportPanel'
import { apiGet, apiSend } from '@/lib/transport'
import { writeFailureNotice, writeFailureText } from '@/lib/write-failure'
import { PageHeader } from '@/ui'
import { MotionSurface } from '@/motion'
import { MetacognitiveJournalStudio } from '@/components/MetacognitiveJournalStudio'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
import { JournalHistoryPanel } from '@/components/journal/JournalHistoryPanel'
import { StudyLogPanel } from '@/components/journal/StudyLogPanel'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  canDeleteDay,
  deleteConfirmCopy,
  deleteFailedCopy,
  deleteOutcomeCopy,
  journalDeletePath,
  nextDeleteStage,
  withoutDay,
  type DeleteStage,
} from '@/lib/journal-delete'

interface JournalEntry {
  id: number
  date: string
  mood: number | null
  smallWins: string | null
  gratitude: string | null
  worryDump: string | null
  aiInsight: string | null
}

interface WeekResponse {
  weekStart: string
  days: {
    date: string
    reviews: number
    xp: number
    focusMinutes: number
    habitsDone: number
    mood: number | null
  }[]
  totals: { reviews: number; xp: number; focusMinutes: number; habitsDone: number }
  moodAvg: number | null
  prompts: string[]
  weekEnd: string
}

/** One stored answer to a weekly reflection prompt (JRA-602). */
interface Reflection {
  id: number
  weekStart: string
  promptIndex: number
  promptText: string
  answer: string
  updatedAt: string
}

interface ReflectionsResponse {
  weekStart: string
  prompts: string[]
  reflections: Reflection[]
}

const MOODS = ['😞', '🙁', '😐', '🙂', '😄'] as const

const VIEW_MODES = ['metacognitive', 'daily', 'weekly', 'history', 'log'] as const
type ViewMode = (typeof VIEW_MODES)[number]

/** ?tab=daily|weekly|history|log|metacognitive picks the opening view; anything else is the default. */
function viewFromTab(tab: string | null): ViewMode {
  return VIEW_MODES.find((m) => m === tab) ?? 'metacognitive'
}

/** useSearchParams needs a Suspense boundary in the static (Tauri) export. */
export default function JournalPage() {
  return (
    <Suspense fallback={null}>
      <JournalPageInner />
    </Suspense>
  )
}

function JournalPageInner() {
  const qc = useQueryClient()
  const { data: aiStatus } = useAiStatus()
  const manual = aiStatus?.configured === false
  // same offset the API expects: new Date().getTimezoneOffset() (negative east of UTC)
  const tz = new Date().getTimezoneOffset()

  // The clock is state, not a value read during render (JRA-801): a page left open across
  // local midnight has to notice the day moved on, and a render-time read only notices when
  // something else happens to re-render.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = setInterval(tick, 30_000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const today = dayKey(now, tz)
  const weekStart = mondayOf(now, tz)

  // The day the form belongs to. It starts as today and only moves when the learner says so
  // or when the form is empty, so text written before midnight is never posted to the new date.
  const [formDate, setFormDate] = useState(today)
  const [dirty, setDirty] = useState(false)
  const [mood, setMood] = useState<number | null>(null)
  const [smallWins, setSmallWins] = useState('')
  const [gratitude, setGratitude] = useState('')
  const [worryDump, setWorryDump] = useState('')
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [deleteStage, setDeleteStage] = useState<DeleteStage>('idle')
  const [aiResult, setAiResult] = useState<{ ok: boolean; text: string } | null>(null)
  const searchParams = useSearchParams()
  const { t } = useAppTranslator()
  const [viewMode, setViewMode] = useState<ViewMode>(() => viewFromTab(searchParams.get('tab')))
  const smallWinsRef = useRef<HTMLTextAreaElement | null>(null)

  const entryQ = useQuery({
    queryKey: ['journal', 'range', weekStart, today],
    queryFn: () =>
      apiGet<{ entries: JournalEntry[] }>(
        `/api/journal?from=${weekStart}&to=${today}&tzOffset=${tz}`,
      ),
  })
  const weekly = useQuery({
    queryKey: ['journal', 'weekly', weekStart],
    queryFn: () =>
      apiGet<WeekResponse>(`/api/journal/weekly?weekStart=${weekStart}&tzOffset=${tz}`),
  })
  const reflections = useQuery({
    queryKey: ['journal', 'reflections', weekStart],
    queryFn: () => apiGet<ReflectionsResponse>(`/api/journal/reflections?weekStart=${weekStart}`),
  })

  const entryForFormDate = entryQ.data?.entries?.find((e) => e.date === formDate)
  // One name for the state three things below depend on: the form, and both writes that carry the
  // form's fields.
  const entryFailed = entryQ.isError

  const clearForm = useCallback(() => {
    setMood(null)
    setSmallWins('')
    setGratitude('')
    setWorryDump('')
    setDirty(false)
    setAiResult(null)
  }, [])

  // Prefill the stored entry of the day the form belongs to, while it holds nothing of its own.
  useEffect(() => {
    if (dirty || !entryQ.data) return
    const stored = entryQ.data.entries?.find((e) => e.date === formDate)
    setMood(stored?.mood ?? null)
    setSmallWins(stored?.smallWins ?? '')
    setGratitude(stored?.gratitude ?? '')
    setWorryDump(stored?.worryDump ?? '')
  }, [dirty, entryQ.data, formDate])

  // A confirm belongs to the day it was asked about: moving the form leaves it behind.
  useEffect(() => {
    setDeleteStage('idle')
  }, [formDate])

  const rollover = journalRollover({ formDate, today, dirty })

  // The day moved on while nothing was typed: the form belongs to the new day again.
  useEffect(() => {
    if (rollover !== 'reload') return
    setFormDate(today)
    clearForm()
  }, [rollover, today, clearForm])

  // A link that says "log a small win" opens the daily tab with that box focused (JRA-803).
  useEffect(() => {
    if (searchParams.get('focus') !== 'smallWins') return
    if (viewMode !== 'daily') setViewMode('daily')
    const id = setTimeout(() => smallWinsRef.current?.focus(), 50)
    return () => clearTimeout(id)
  }, [searchParams, viewMode])

  const save = useMutation({
    // Always the form's own day: a save after midnight updates the evening it was written on
    // instead of silently creating the next day's entry (JRA-801).
    mutationFn: (date: string) =>
      apiSend<{ created: boolean; xpAwarded: number }>('/api/journal', 'POST', {
        date,
        // A field whose value came from a read that failed is not a value: the server writes every
        // field it receives, so sending the empty defaults would replace what the day holds. The
        // form is not offered in that state; this is the guard for any other path to the same write.
        ...(entryFailed ? {} : { mood, smallWins, gratitude, worryDump }),
        tzOffset: tz,
      }),
    onSuccess: (res, date) => {
      setSaveFailed(false)
      setSavedMsg(res.created ? `Saved · +${res.xpAwarded} XP` : 'Updated')
      setTimeout(() => setSavedMsg(null), 3000)
      setDirty(false)
      void qc.invalidateQueries({ queryKey: ['journal'] })
      // Saving the evening's text for yesterday leaves the form free for the new day.
      if (date !== today) {
        setFormDate(today)
        clearForm()
      }
    },
    onError: (err) => {
      setSaveFailed(true)
      setSavedMsg(writeFailureText(err, 'failure.what.change'))
      setTimeout(() => setSavedMsg(null), 5000)
    },
  })

  const deleteDay = useMutation({
    // The day the confirm named, not whatever the form shows when the request lands.
    mutationFn: (date: string) =>
      apiSend<{ deleted: boolean; date: string }>(journalDeletePath(date), 'DELETE'),
    onSuccess: (res) => {
      setSaveFailed(false)
      setSavedMsg(deleteOutcomeCopy(res.date, today))
      setTimeout(() => setSavedMsg(null), 4000)
      clearForm()
      // The prefill effect reads the cached list, so the removed day leaves it here first.
      // Otherwise the deleted words come back into the form until the refetch lands, and stay
      // there if it fails.
      qc.setQueriesData<{ entries: JournalEntry[] }>({ queryKey: ['journal'] }, (prev) =>
        prev && Array.isArray(prev.entries)
          ? { ...prev, entries: withoutDay(prev.entries, res.date) }
          : prev,
      )
      void qc.invalidateQueries({ queryKey: ['journal'] })
    },
    onError: (err) => {
      setSaveFailed(true)
      setSavedMsg(deleteFailedCopy(undefined))
      setTimeout(() => setSavedMsg(null), 5000)
    },
    onSettled: () => setDeleteStage((stage) => nextDeleteStage(stage, 'settled')),
  })

  const saveAnswer = useMutation({
    mutationFn: (input: { promptIndex: number; promptText: string; answer: string }) =>
      apiSend('/api/journal/reflections', 'PUT', { weekStart, ...input }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['journal', 'reflections'] }),
    onError: (err) => {
      // A reflection that did not save must say so instead of looking stored.
      const notice = writeFailureNotice(err, {
        what: 'this reflection',
        online: typeof navigator === 'undefined' ? true : navigator.onLine,
      })
      setSaveFailed(true)
      setSavedMsg(`${notice.title} ${notice.description}`)
      setTimeout(() => setSavedMsg(null), 5000)
    },
  })

  const aiCoach = useMutation({
    // provider 'none' → the server stores deterministic reflection prompts as the
    // insight (mode: 'manual') — the button never dead-ends offline
    mutationFn: () =>
      apiSend<{ ok: boolean; insight?: string; mode?: string; error?: string; hint?: string }>(
        '/api/journal/ai',
        'POST',
        { date: formDate, tzOffset: tz },
      ),
    onSuccess: (res) => {
      if (res.ok && res.insight)
        setAiResult({
          ok: true,
          text: `${res.mode === 'manual' ? '[manual reflection] ' : ''}${res.insight}`,
        })
      else
        setAiResult({
          ok: false,
          text: `${res.error ?? 'AI not configured'}${res.hint ? ` — ${res.hint}` : ''}`,
        })
    },
    onError: () =>
      setAiResult({
        ok: false,
        text: 'Network error — the weekly prompts below work without any provider.',
      }),
  })

  // prefill from existing entry once loaded
  const shownMood = mood ?? entryForFormDate?.mood ?? null

  // GSAP reveal (per-page motion mandate): the view switcher's buttons rise in
  // on scroll — motionOK-gated; SSR/tests keep the static content.
  const switcherRef = useGsapReveal<HTMLDivElement>()

  const answersByPrompt = useMemo(() => {
    const map = new Map<number, Reflection>()
    for (const r of reflections.data?.reflections ?? []) map.set(r.promptIndex, r)
    return map
  }, [reflections.data])

  return (
    <MotionSurface id="journal.page" as="div" className="space-y-5">
      <PageHeader
        icon={<PenLine className="h-6 w-6 text-indigo-400" />}
        title="Journal"
        subtitle="Small wins compound. Mood is data, not judgment."
      />

      {/* View Mode Switcher */}
      <div ref={switcherRef} className="flex flex-wrap gap-2 border-b border-(--glass-border) pb-3">
        <button
          type="button"
          onClick={() => setViewMode('metacognitive')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            viewMode === 'metacognitive'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Metacognitive Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('daily')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            viewMode === 'daily'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <PenLine className="h-4 w-4" />
          <span>Daily Entry</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('weekly')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            viewMode === 'weekly'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Weekly Retrospective</span>
        </button>
        <button
          type="button"
          className={`rounded-xl px-4 py-2 text-xs font-semibold [@media(pointer:coarse)]:min-h-11 ${viewMode === 'history' ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)' : 'text-tertiary hover:bg-hub-accent/5'}`}
          onClick={() => setViewMode('history')}
        >
          History
        </button>
        <button
          type="button"
          className={`rounded-xl px-4 py-2 text-xs font-semibold [@media(pointer:coarse)]:min-h-11 ${viewMode === 'log' ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)' : 'text-tertiary hover:bg-hub-accent/5'}`}
          onClick={() => setViewMode('log')}
        >
          Study log
        </button>
      </div>

      {savedMsg && (
        <span
          role={saveFailed ? 'alert' : 'status'}
          className={`text-xs ${saveFailed ? 'text-status-warning-text' : 'celebrate text-status-success-text'}`}
        >
          {savedMsg}
        </span>
      )}

      {viewMode === 'log' ? (
        <StudyLogPanel />
      ) : viewMode === 'history' ? (
        <JournalHistoryPanel />
      ) : viewMode === 'metacognitive' ? (
        <MetacognitiveJournalStudio
          weeklyStats={{
            totalReviews: weekly.data?.totals?.reviews ?? 0,
            totalFocusMinutes: weekly.data?.totals?.focusMinutes ?? 0,
            habitsDone: weekly.data?.totals?.habitsDone ?? 0,
            moodAvg: weekly.data?.moodAvg ?? null,
          }}
          onSaveToJournal={async (text) => {
            const updated = smallWins ? `${smallWins}\n\n${text}` : text
            const previous = smallWins
            setSmallWins(updated)
            try {
              await apiSend('/api/journal', 'POST', {
                date: formDate,
                // This composer is reachable while the entry read has failed, so only the text it
                // writes goes out: the other three would be empty defaults written over the day.
                ...(entryFailed
                  ? { smallWins: updated }
                  : { mood, smallWins: updated, gratitude, worryDump }),
                tzOffset: tz,
              })
              void qc.invalidateQueries({ queryKey: ['journal'] })
            } catch (err) {
              // The composer showed the merged text before the write landed, so put it back and say why.
              setSmallWins(previous)
              setSaveFailed(true)
              setSavedMsg(writeFailureText(err, 'failure.what.entry'))
              setTimeout(() => setSavedMsg(null), 5000)
              // The composer says "saved" as soon as this resolves, so the failure has to reach it.
              throw err
            }
          }}
          onCreateActionCard={async (card) => {
            try {
              const decksRes = await apiGet<{ decks: Array<{ id: number }> }>('/api/decks')
              const targetDeckId = decksRes.decks[0]?.id ?? 1
              await apiSend('/api/cards', 'POST', {
                deckId: targetDeckId,
                type: 'basic',
                content: { front: card.front, back: card.back },
                tags: ['metacognition'],
              })
            } catch (err) {
              setSaveFailed(true)
              setSavedMsg(writeFailureText(err, 'failure.what.card'))
              setTimeout(() => setSavedMsg(null), 5000)
              throw err
            }
          }}
        />
      ) : viewMode === 'daily' ? (
        // A failed read is not a blank day. The form below writes all four fields, so opening it
        // over a day nobody read is a form that replaces that day's entry on the first save.
        entryFailed ? (
          <LocalizedLoadFailure
            error={entryQ.error}
            what={t('failure.what.entry')}
            onRetry={() => void entryQ.refetch()}
          />
        ) : (
          /* the day's entry */
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <p className="label">{formDate}</p>
            </div>

            {rollover === 'ask' && (
              <div
                role="alert"
                className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-status-warning-text"
              >
                <p>
                  The date changed to {today} while this entry was open. This text was written for{' '}
                  {formDate}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => save.mutate(formDate)}
                    disabled={save.isPending}
                  >
                    Save it to {formDate}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => {
                      setFormDate(today)
                      setDirty(false)
                    }}
                  >
                    Keep it and move to {today}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => {
                      setFormDate(today)
                      clearForm()
                    }}
                  >
                    Discard it
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {MOODS.map((emoji, i) => (
                <button
                  key={emoji}
                  className={`h-11 w-11 rounded-full text-xl transition-colors ${
                    shownMood === i + 1
                      ? 'bg-indigo-600/30 ring-2 ring-indigo-400'
                      : 'hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                  }`}
                  onClick={() => {
                    setMood(i + 1)
                    setDirty(true)
                  }}
                  aria-label={`mood ${i + 1}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <textarea
              id="small-wins"
              ref={smallWinsRef}
              className="input min-h-20"
              placeholder="Small wins — even tiny ones, especially tiny ones"
              value={smallWins}
              onChange={(e) => {
                setSmallWins(e.target.value)
                setDirty(true)
              }}
            />
            <textarea
              className="input min-h-16"
              placeholder="Gratitude — one specific thing"
              value={gratitude}
              onChange={(e) => {
                setGratitude(e.target.value)
                setDirty(true)
              }}
            />
            <textarea
              className="input min-h-16"
              placeholder="Worry dump — exam expressive writing empties working memory"
              value={worryDump}
              onChange={(e) => {
                setWorryDump(e.target.value)
                setDirty(true)
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                className="btn-ghost text-xs"
                onClick={() => aiCoach.mutate()}
                disabled={aiCoach.isPending}
              >
                <Bot className="h-4 w-4" />{' '}
                {manual ? 'Weekly reflection (offline)' : 'AI coach reflection'}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                {canDeleteDay(entryForFormDate) && deleteStage === 'idle' && (
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => setDeleteStage((stage) => nextDeleteStage(stage, 'ask'))}
                  >
                    <Trash2 className="h-4 w-4" /> Delete entry
                  </button>
                )}
                <button
                  className="btn"
                  onClick={() => save.mutate(formDate)}
                  disabled={save.isPending}
                >
                  Save entry
                </button>
              </div>
            </div>

            {(deleteStage === 'confirming' || deleteStage === 'deleting') && (
              <div
                role="alert"
                className="space-y-2 rounded-lg border border-danger-strong/40 bg-danger-soft p-3 text-sm text-status-warning-text"
              >
                <p>{deleteConfirmCopy(formDate, today)}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    disabled={deleteStage === 'deleting'}
                    onClick={() => setDeleteStage((stage) => nextDeleteStage(stage, 'cancel'))}
                  >
                    Keep it
                  </button>
                  <button
                    type="button"
                    className="btn text-xs"
                    disabled={deleteDay.isPending}
                    onClick={() => {
                      setDeleteStage((stage) => nextDeleteStage(stage, 'confirm'))
                      deleteDay.mutate(formDate)
                    }}
                  >
                    {deleteDay.isPending ? 'Deleting…' : `Delete ${formDate}`}
                  </button>
                </div>
              </div>
            )}

            {aiResult && (
              <div
                className={`rounded-lg border p-3 text-sm ${aiResult.ok ? 'border-indigo-500/40 bg-indigo-500/10 text-ac-text' : 'border-amber-500/40 bg-amber-500/5 text-status-warning-text'}`}
              >
                <Sparkles className="me-2 inline h-4 w-4" />
                {aiResult.text}
              </div>
            )}
          </div>
        )
      ) : weekly.isError ? (
        <LocalizedLoadFailure
          error={weekly.error}
          what={t('failure.what.weeklyReview')}
          onRetry={() => void weekly.refetch()}
        />
      ) : (
        <>
          {/* week calendar */}
          <div className="panel space-y-2">
            <p className="label">This week</p>
            <div className="grid grid-cols-7 gap-1 text-center">
              {(weekly.data?.days ?? []).map((d) => (
                <div
                  key={d.date}
                  className={`rounded-lg p-2 ${d.date === today ? 'bg-indigo-600/15' : ''}`}
                >
                  <p className="text-xs text-tertiary">{d.date.slice(8)}</p>
                  <p className="text-lg">
                    {d.mood != null ? MOODS[Math.min(4, Math.max(0, d.mood - 1))] : '·'}
                  </p>
                  <p className="text-xs text-tertiary">{d.reviews} rev</p>
                </div>
              ))}
            </div>
          </div>

          {/* weekly review (auto-summary from real data) */}
          <div className="panel space-y-3">
            <p className="label">Weekly review — computed, not remembered</p>
            <KeyMetricRow
              columns={3}
              metrics={[
                { label: 'Reviews', value: String(weekly.data?.totals?.reviews ?? 0) },
                { label: 'XP', value: String(weekly.data?.totals?.xp ?? 0) },
                { label: 'Focus min', value: String(weekly.data?.totals?.focusMinutes ?? 0) },
                { label: 'Habits', value: String(weekly.data?.totals?.habitsDone ?? 0) },
                {
                  label: 'Mood avg',
                  value: weekly.data?.moodAvg != null ? String(weekly.data.moodAvg) : '—',
                },
              ]}
            />
            {/* The rows below are seeded from a read, so they wait for it. Drawn before the read
                answers, every box opens blank over an answer that exists, and the blur that follows
                saves the blankness back over it. */}
            {reflections.isError ? (
              <LocalizedLoadFailure
                error={reflections.error}
                what={t('failure.what.reflectionAnswers')}
                onRetry={() => void reflections.refetch()}
              />
            ) : reflections.data === undefined ? null : (
              <ul className="space-y-2">
                {/* One answerable prompt per row: the answer is stored against this week and this
                  prompt, so it never mixes into the day's other writing (JRA-602). */}
                {(weekly.data?.prompts ?? []).map((p, i) => {
                  const stored = answersByPrompt.get(i)
                  return (
                    <li key={`${weekly.data?.weekStart ?? weekStart}:${i}`} className="space-y-1.5">
                      <p
                        dir="auto"
                        className="rounded-lg bg-neutral-100 px-3 py-2 text-sm text-neutral-600 dark:bg-(--hub-sunken) dark:text-secondary"
                      >
                        {p}
                      </p>
                      <textarea
                        dir="auto"
                        className="input min-h-16 text-sm"
                        placeholder="Your answer — leave it empty to skip this prompt"
                        defaultValue={stored?.answer ?? ''}
                        onBlur={(e) => {
                          const answer = e.target.value
                          if (answer === (stored?.answer ?? '')) return
                          saveAnswer.mutate({ promptIndex: i, promptText: p, answer })
                        }}
                      />
                    </li>
                  )
                })}
              </ul>
            )}
            {saveAnswer.isError && (
              <p role="alert" className="text-xs text-status-warning-text">
                Could not save that answer. It stays in the box — try again.
              </p>
            )}
          </div>
        </>
      )}
    </MotionSurface>
  )
}
