'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, Coffee, Link2, PartyPopper, Plus, Trash2 } from 'lucide-react'
import { DOPAMINE_MENU, type DopamineType } from '@learning-hub/core/habits'
import { dayKey } from '@learning-hub/core/streaks'
import { getHabitLink, offerSession } from '@learning-hub/core/habits/scene-link'
import { apiGet, apiSend } from '@/lib/transport'
import { LoadFailure } from '@/ui/LoadFailure'
import {
  Callout,
  EmptyState,
  IconButton,
  PageHeader,
  Skeleton,
  Bidi,
  SelectField,
  TextField,
  useToast,
} from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { SectionHeader } from '@/components/ui/section-header'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { HabitInsights } from '@/components/habits/HabitInsights'
import { HabitPlanEditor } from '@/components/habits/HabitPlanEditor'
import { HabitRoutines } from '@/components/habits/HabitRoutines'
import { HabitSceneLinkPanel, HABIT_LINK_OWNER } from '@/components/habits/HabitSceneLinkPanel'
import { HabitStartOffer } from '@/components/habits/HabitStartOffer'
import { loadSessionState } from '@/lib/focus-session-store'
import { useStoredSetting } from '@/lib/settings-store'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { SimpleCounters } from '@/components/tasks/SimpleCounters'
import { CounterStatsSection } from '@/components/tasks/CounterStatsSection'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import '../shell-lane-catalogs'

interface Habit {
  id: number
  name: string
  cue: string | null
  cueType: string | null
  craving: string | null
  response: string | null
  reward: string | null
  anchor: string | null
  order: number
  archived: boolean
  logDates: string[]
  todayDone: boolean
  solidifying: {
    days: number
    stage: 'forming' | 'solidifying' | 'automatic'
    daysToNext: number
    nextStage: string | null
  }
}

interface HabitsResponse {
  habits: Habit[]
  today: string
  stageThresholds: { solidifying: number; automatic: number }
}

const STAGE_COLOR: Record<string, string> = {
  forming: 'text-status-warning-text',
  solidifying: 'text-status-info-text',
  automatic: 'text-status-success-text',
}

const EMPTY_FORM = {
  name: '',
  cue: '',
  cueType: 'time',
  craving: '',
  response: '',
  reward: '',
  anchor: '',
}

export default function HabitsPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [celebrated, setCelebrated] = useState<number | null>(null)
  const [dopamineFilter, setDopamineFilter] = useState<DopamineType | 'all'>('all')
  // Habit id awaiting destructive confirmation (AlertDialog) — null = none.
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [insightId, setInsightId] = useState<number | null>(null)
  // One line offered after a check in on a habit that has a scene (AMB-401).
  const [offer, setOffer] = useState<{ habitId: number; name: string; minutes: number } | null>(
    null,
  )
  // The counters' day key. Read after mount so the server render and the device agree, and the
  // streak math and the 14-day window use the device's calendar rather than the server's.
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => {
    setToday(dayKey(new Date(), new Date().getTimezoneOffset()))
  }, [])
  const locale = useStoredSetting<string>('language.locale')
  const habitsT = useAppTranslator(locale)
  const practiceEnabled = useStoredSetting<boolean>('practice.enabled')

  const habitsQ = useQuery({
    queryKey: ['habits'],
    queryFn: () => apiGet<HabitsResponse>(`/api/habits?tzOffset=${new Date().getTimezoneOffset()}`),
  })

  const createHabit = useMutation({
    mutationFn: () => apiSend('/api/habits', 'POST', form),
    onSuccess: () => {
      setForm(EMPTY_FORM)
      setFormError(null)
      void qc.invalidateQueries({ queryKey: ['habits'] })
    },
    onError: (e) => {
      setFormError(writeFailureText(e, 'failure.what.change'))
    },
  })

  const checkin = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.habit'),
    mutationFn: (habitId: number) =>
      apiSend<{ alreadyDone: boolean }>('/api/habits/checkin', 'POST', {
        habitId,
        tzOffset: new Date().getTimezoneOffset(),
      }),
    onSuccess: (_res, habitId) => {
      // Offer a session only when the habit has a link, no session runs and
      // the user has not dismissed it. It never starts anything (AMB-401).
      const link = getHabitLink(window.localStorage, HABIT_LINK_OWNER, habitId)
      const saved = loadSessionState(window.localStorage)
      const running =
        !!saved && saved.snapshot.phase !== 'ended' && saved.snapshot.phase !== 'draft'
      void apiGet<{ plan: { target: { unit: string; value: number } | null } | null }>(
        `/api/habits/${habitId}/plan`,
      )
        .catch(() => ({ plan: null }))
        .then((r) => {
          const target = r.plan?.target
          const decision = offerSession({
            link,
            sessionRunning: running,
            sharedView: false,
            dismissedForThisCheckIn: false,
            targetMinutes: target && target.unit === 'minutes' ? target.value : null,
            defaultMinutes: 25,
          })
          const name = habitsQ.data?.habits.find((h) => h.id === habitId)?.name ?? ''
          setOffer(decision.offer ? { habitId, name, minutes: decision.minutes } : null)
        })
      setCelebrated(habitId)
      setTimeout(() => setCelebrated(null), 1200)
      void qc.invalidateQueries({ queryKey: ['habits'] })
      void qc.invalidateQueries({ queryKey: ['streaks'] })
    },
  })

  const removeHabit = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.habit'),
    mutationFn: (habitId: number) =>
      apiSend<{ ok: boolean; archived: boolean }>(`/api/habits/${habitId}`, 'DELETE'),
    onSuccess: (res) => {
      toast({
        title: habitsT.t(res.archived ? 'habits.delete.archived' : 'habits.delete.deleted'),
      })
      void qc.invalidateQueries({ queryKey: ['habits'] })
    },
  })

  // 90-day column dates (oldest → today)
  const days = useMemo(() => {
    const now = Date.now()
    return Array.from({ length: 90 }, (_, i) => dayKey(new Date(now - (89 - i) * 86_400_000)))
  }, [])

  const habits = habitsQ.data?.habits ?? []
  const doneToday = habits.filter((h) => h.todayDone).length
  const dopamine =
    dopamineFilter === 'all'
      ? DOPAMINE_MENU
      : DOPAMINE_MENU.filter((d) => d.type === dopamineFilter)

  // GSAP count-up (per-page motion mandate): the "today: N/M" header counter.
  // Rewrites textContent in a client effect — SSR/tests keep the static number.
  const doneTodayRef = useGsapCountUp(doneToday)

  return (
    <MotionSurface id="habits.page" as="div" className="space-y-5">
      <PageHeader
        icon={<CalendarCheck className="h-6 w-6 text-indigo-400" />}
        title="Habits"
        subtitle="Cue → craving → response → reward. Tiny versions count."
        actions={
          <p className="text-sm text-tertiary">
            today:{' '}
            <span className="font-semibold text-indigo-400">
              <span ref={doneTodayRef}>{doneToday}</span>/{habits.length}
            </span>
          </p>
        }
      />

      {/* today's checklist with stacking-chain order + celebrate */}
      <div className="panel space-y-2">
        <SectionHeader icon={Link2} title="Today — the stack, in chain order" />
        {habitsQ.isLoading ? (
          <div className="space-y-2" aria-hidden>
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : habitsQ.isError ? (
          <LoadFailure
            error={habitsQ.error}
            what="failure.what.habits"
            onRetry={() => void habitsQ.refetch()}
          />
        ) : habits.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck className="h-6 w-6" aria-hidden />}
            title="No habits yet"
          >
            Create the first tiny one below — two minutes counts as showing up.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {habits.map((h, i) => (
              <li key={h.id} className="flex items-center gap-3">
                <span className="w-5 text-center text-xs text-faint">{i === 0 ? '┌' : '└'}</span>
                <IconButton
                  label={`check in ${h.name}`}
                  size="sm"
                  variant="bare"
                  onClick={() => checkin.mutate(h.id)}
                  disabled={checkin.isPending}
                  className={`shrink-0 rounded-full border ${
                    h.todayDone
                      ? `border-emerald-500 bg-emerald-500/20 text-status-success-text ${celebrated === h.id ? 'celebrate' : ''}`
                      : 'border-neutral-300 text-tertiary hover:border-indigo-400 dark:border-(--hub-border)'
                  }`}
                >
                  {h.todayDone ? (
                    <PartyPopper className="h-4 w-4" />
                  ) : (
                    <Coffee className="h-4 w-4" />
                  )}
                </IconButton>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    {h.anchor ? (
                      <span className="text-xs text-indigo-400">After {h.anchor} → </span>
                    ) : null}
                    {h.name}
                  </p>
                  <p className="truncate text-xs text-tertiary">
                    {h.cue ? `cue: ${h.cue}` : 'no cue yet'} · {h.response ?? 'no tiny version yet'}
                  </p>
                </div>
                <div className="hidden w-28 sm:block">
                  <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${Math.min(100, (h.solidifying.days / 60) * 100)}%` }}
                    />
                  </div>
                  <p className={`mt-0.5 text-end text-xs ${STAGE_COLOR[h.solidifying.stage]}`}>
                    {h.solidifying.stage} · {h.solidifying.days}d
                  </p>
                </div>
                <IconButton
                  label={`delete ${h.name}`}
                  onClick={() => setConfirmDeleteId(h.id)}
                  className="text-faint hover:text-danger-text"
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 90-day heatmap grid */}
      {habits.length > 0 && (
        <div className="panel space-y-2 scroll-x">
          <p className="label">Last 90 days</p>
          <div className="space-y-1">
            {habits.map((h) => (
              <div key={h.id} className="flex items-center gap-1">
                <span className="w-28 shrink-0 truncate text-xs text-tertiary">{h.name}</span>
                <div className="flex min-w-[22rem] flex-1 gap-px">
                  {days.map((d) => {
                    const done = h.logDates.includes(d)
                    return (
                      <span
                        key={d}
                        title={`${d}: ${done ? 'done' : '—'}`}
                        className={`h-3 min-w-[3px] max-w-3 flex-1 rounded-[2px] ${done ? 'bg-emerald-500' : 'bg-neutral-200 dark:bg-white/10'}`}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {offer && (
        <div className="panel">
          <HabitStartOffer
            habitId={offer.habitId}
            habitName={offer.name}
            minutes={offer.minutes}
            locale={locale}
            onDismiss={() => setOffer(null)}
          />
        </div>
      )}

      <div className="panel">
        <HabitRoutines locale={locale} />
      </div>

      {/* per-habit insights (stats card, calendar strip, skip and repair) */}
      {habits.length > 0 && (
        <div className="panel space-y-3">
          <SectionHeader icon={CalendarCheck} title={habitsT.t('habits.insights.title')} />
          <div className="flex flex-wrap gap-2">
            {habits.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`btn ${(insightId ?? habits[0]!.id) === h.id ? 'bg-hub-accent text-white' : ''}`}
                onClick={() => setInsightId(h.id)}
              >
                {h.name}
              </button>
            ))}
          </div>
          <HabitInsights habitId={insightId ?? habits[0]!.id} locale={locale} />
          <HabitSceneLinkPanel habitId={insightId ?? habits[0]!.id} locale={locale} />
          <HabitPlanEditor
            habitId={insightId ?? habits[0]!.id}
            others={habits.map((h) => ({ id: h.id, name: h.name }))}
            locale={locale}
            practiceEnabled={practiceEnabled}
          />
        </div>
      )}

      {/* create habit */}
      <div className="panel space-y-3">
        <SectionHeader icon={Plus} title="New habit (the full loop)" />
        <div className="grid gap-2 sm:grid-cols-2">
          <TextField
            label="Name"
            placeholder="Name — e.g. Read 1 page"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <SelectField
            label="Cue type"
            value={form.cueType}
            onChange={(e) => setForm({ ...form, cueType: e.target.value })}
          >
            {['time', 'location', 'preceding', 'emotional', 'people'].map((t) => (
              <option key={t} value={t}>
                {t} cue
              </option>
            ))}
          </SelectField>
          <TextField
            label="Cue"
            required
            placeholder="Cue — when/where (required)"
            value={form.cue}
            onChange={(e) => setForm({ ...form, cue: e.target.value })}
          />
          <TextField
            label="Craving"
            placeholder="Craving — the feeling you want"
            value={form.craving}
            onChange={(e) => setForm({ ...form, craving: e.target.value })}
          />
          <TextField
            label="Response"
            required
            placeholder="Response — the two-minute version (required)"
            value={form.response}
            onChange={(e) => setForm({ ...form, response: e.target.value })}
          />
          <TextField
            label="Reward"
            placeholder="Reward — immediate satisfaction"
            value={form.reward}
            onChange={(e) => setForm({ ...form, reward: e.target.value })}
          />
          <TextField
            label="Anchor"
            className="sm:col-span-2"
            placeholder="Anchor — 'After [existing habit]' for stacking"
            value={form.anchor}
            onChange={(e) => setForm({ ...form, anchor: e.target.value })}
          />
        </div>
        {formError && (
          <Callout tone="danger" title="Couldn't create habit">
            <Bidi>{formError}</Bidi>
          </Callout>
        )}
        <button
          className="btn"
          onClick={() => createHabit.mutate()}
          disabled={createHabit.isPending}
        >
          Create habit
        </button>
      </div>

      {/* dopamine menu */}
      <div className="panel space-y-3">
        <SectionHeader
          title="Dopamine menu"
          action={<span className="text-xs normal-case text-faint">pick before the urge hits</span>}
        />
        <ChipPicker<DopamineType | 'all'>
          label="Filter the dopamine menu"
          items={(['all', 'move', 'create', 'connect', 'soothe'] as const).map((t) => ({
            value: t,
            label: t,
          }))}
          value={dopamineFilter}
          onChange={setDopamineFilter}
        />
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {dopamine.map((d, i) => (
            <li
              key={i}
              className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
            >
              <p className="text-neutral-700 dark:text-neutral-200">{d.label}</p>
              <p className="mt-1 text-xs text-tertiary">
                {d.type} · ~{d.minutes} min
              </p>
            </li>
          ))}
        </ul>
      </div>

      <AlertDialog
        open={confirmDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{habitsT.t('habits.delete.title')}</AlertDialogTitle>
            <AlertDialogDescription>{habitsT.t('habits.delete.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{habitsT.t('habits.delete.keep')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (confirmDeleteId !== null) removeHabit.mutate(confirmDeleteId)
                setConfirmDeleteId(null)
              }}
            >
              {habitsT.t('habits.delete.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* S3-31: SP simple counters - free-floating tap counters with
          streaks, under the habits loop (habits stay untouched). The stats
          section under them is the sparkline panel, which carries no buttons of
          its own: the cards above own the write. */}
      <SimpleCounters today={today} />
      <CounterStatsSection today={today} />
    </MotionSurface>
  )
}
