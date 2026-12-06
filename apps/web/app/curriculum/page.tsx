'use client'

import React from 'react'

/**
 * Curriculum: tracks → courses → units → lessons checklist, AI course
 * generation (topic or imported source), skill tree with unlock states,
 * exam countdown + mock exam runner (expressive writing BEFORE the timer,
 * format-matched questions, cram warning < 7 days), mastery bars.
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurriculumT } from './use-curriculum-t'
import { Markdown } from '@/ui/Markdown'
import { ExerciseInput, isAnswerReady, type AnswerValue } from '@/ui/exercises'
import { mockAnswerString, mockBreakdownRows, mockQuestionExercise } from '@/lib/mock-exercise'
import { worryDumpShortfall } from '@/lib/mock-clock'
import { CalendarClock, GraduationCap, Lock, Sparkles, Timer, Unlock, Wand2 } from 'lucide-react'
// subpath import (NOT the barrel) — keeps the client bundle free of the AI/db graph
import { BLOOM_VERBS } from '@learning-hub/core/curriculum'
import type { PublicMockExam } from '@learning-hub/core/curriculum'
import { TransportPanel, useAiStatus } from '@/components/TransportPanel'
import { RemedialPanel } from '@/components/RemedialPanel'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import Link from 'next/link'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { skillGraphLocale, skillGraphText } from '@/lib/skill-graph-copy'
import { Badge, PageHeader, Skeleton, useToast } from '@/ui'
import { MotionSurface } from '@/motion'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'
import { MockClock } from '@/components/MockClock'

interface Lesson {
  id: number
  title: string
  objective: string | null
  bloomVerb: string | null
  type: string
  completedAt: string | null
  order: number
}
interface Unit {
  id: number
  title: string
  order: number
  lessons: Lesson[]
}
interface Course {
  id: number
  trackId: number
  title: string
  description: string | null
  units: Unit[]
}
interface Track {
  id: number
  title: string
  emoji: string | null
  description: string | null
  courses: Course[]
}
interface Skill {
  id: number
  name: string
  pKnown: number
  masteryLevel: number
  masteryLabel: string
  unlocked: boolean
  prerequisites: number[]
  dependants: number[]
  elo: number
}
interface Radar {
  skills: { skillId: number; name: string; pKnown: number; attempts: number }[]
  leeches: { cardId: number; lapses: number; preview: string | null }[]
  overconfidentCards: number
  summary: string
}
interface Rec {
  skillId: number
  name: string
  pKnown: number
  unlocks: number
  reason: string
}
interface Plan {
  daysLeft: number
  cramWarning: boolean
  warning: string | null
  days: {
    date: string
    daysUntilExam: number
    focusSkills: { skillId: number; name: string; pKnown: number; minutes: number }[]
    mockExam: boolean
    expressiveWriting: boolean
  }[]
  optimalGap: { minDays: number; maxDays: number; recommendedDays: number } | null
}
interface SourceRow {
  id: number
  title: string
}

interface BuilderLesson {
  title: string
  objective: string
  bloomVerb: string
}
interface BuilderUnit {
  title: string
  lessons: BuilderLesson[]
}

/**
 * A plan day is a calendar day ("YYYY-MM-DD"), not an instant: parse it at local midnight so the
 * app's formatter prints that same day in every timezone. Anything that is not that shape comes
 * back as null, so a malformed value is printed as it arrived instead of throwing inside Intl.
 */
function parseIsoDay(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export default function CurriculumPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const t = useCurriculumT()
  const { data: aiStatus } = useAiStatus()
  const aiConfigured = aiStatus?.configured === true
  const [preferManual, setPreferManual] = useState(false) // user toggle when AI is available
  const manualBuild = !aiConfigured || preferManual
  const { data: tree } = useQuery<{ tracks: Track[] }>({
    queryKey: ['curriculum'],
    queryFn: () => apiGet<{ tracks: Track[] }>('/api/curriculum'),
  })
  const { data: skillData } = useQuery<{ skills: Skill[]; radar: Radar; recommendations: Rec[] }>({
    queryKey: ['skills'],
    queryFn: () =>
      apiGet<{ skills: Skill[]; radar: Radar; recommendations: Rec[] }>('/api/curriculum/skills'),
  })
  const examQuery = useQuery<{
    exam: { id: number; title: string; date: string } | null
    plan: Plan | null
  }>({
    queryKey: ['exam'],
    queryFn: () =>
      apiGet<{ exam: { id: number; title: string; date: string } | null; plan: Plan | null }>(
        '/api/curriculum/exam',
      ),
  })
  const examData = examQuery.data
  const { data: sourcesData } = useQuery<{ sources: SourceRow[] }>({
    queryKey: ['sources-for-course'],
    queryFn: () => apiGet<{ sources: SourceRow[] }>('/api/reading'),
  })

  const [courseId, setCourseId] = useState<number | null>(null)
  const { t: tFail } = useAppTranslator()
  const storedLocale = useStoredSetting<string>('language.locale')
  const fmt = useAppFormatters()
  // One date formatter for the two places this page shows a day: the exam date the person picked
  // and the plan rows below it.
  const formatDay = (iso: string): string => {
    const parsed = parseIsoDay(iso)
    return parsed ? fmt.date(parsed) : iso
  }
  const [genOpen, setGenOpen] = useState(false)
  // A refused AI request (plan limit) is its own named state in the generator, not a toast.
  const [genLimit, setGenLimit] = useState<unknown>(null)
  const [genTopic, setGenTopic] = useState('')
  const [genPdfId, setGenPdfId] = useState<number | ''>('')
  const [genDepth, setGenDepth] = useState('standard')
  // manual builder state (backward design, filled by hand — no AI)
  const [buildTitle, setBuildTitle] = useState('')
  const [buildDesc, setBuildDesc] = useState('')
  const [buildUnits, setBuildUnits] = useState<BuilderUnit[]>([
    { title: '', lessons: [{ title: '', objective: '', bloomVerb: 'explain' }] },
  ])
  const [examTitle, setExamTitle] = useState('')
  const [examDate, setExamDate] = useState('')
  const [mock, setMock] = useState<PublicMockExam | null>(null)
  const [worryDump, setWorryDump] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({})
  const [mockResult, setMockResult] = useState<{
    correct: number
    scored: number
    pKnownPct: number
    /** One row per graded question, so the taker can see which ones they got right. */
    rows: { cardId: number; prompt: string; correct: boolean }[]
  } | null>(null)
  // The clock ticks on its own: it was read at render time only, so it froze between keystrokes.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (startedAt === null) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [startedAt])

  const course = useMemo(
    () => tree?.tracks.flatMap((t) => t.courses).find((c) => c.id === courseId) ?? null,
    [tree, courseId],
  )
  const skills = skillData?.skills ?? []
  const plan = examData?.plan

  const generate = useMutation({
    mutationFn: async () => {
      const body = await apiSend<{ ok: boolean; courseId?: number; error?: string }>(
        '/api/curriculum',
        'POST',
        {
          topic: genTopic || undefined,
          pdfId: genPdfId || undefined,
          depth: genDepth,
        },
      )
      if (!body.ok) throw new Error(body.error ?? 'generation failed')
      return body as { courseId: number }
    },
    onSuccess: (r) => {
      setGenLimit(null)
      void qc.invalidateQueries({ queryKey: ['curriculum'] })
      void qc.invalidateQueries({ queryKey: ['skills'] })
      setGenOpen(false)
      setCourseId(r.courseId)
      toast({ title: t.t('cls.mock.toastGenerated'), tone: 'success' })
    },
    onError: (e: Error) => {
      if (planLimitRefusal(e)) {
        setGenLimit(e)
        return
      }
      setGenLimit(null)
      toast({ title: writeFailureText(e, 'failure.what.change'), tone: 'danger' })
    },
  })

  // Manual (non-AI) course creation — { manual: GeneratedCourse } on the same
  // endpoint; validated with the same zod schema + Bloom-verb rule as AI output.
  const buildManual = useMutation({
    mutationFn: async () => {
      const body = await apiSend<{
        ok: boolean
        courseId?: number
        error?: string
        detail?: { message: string }[]
      }>('/api/curriculum', 'POST', {
        manual: {
          title: buildTitle,
          description: buildDesc || undefined,
          units: buildUnits.map((u) => ({
            title: u.title,
            lessons: u.lessons.map((l) => ({
              title: l.title,
              objective: l.objective,
              bloomVerb: l.bloomVerb,
            })),
          })),
        },
      })
      if (!body.ok) {
        throw new Error(
          Array.isArray(body.detail)
            ? body.detail.map((d) => d.message).join('; ')
            : (body.error ?? 'creation failed'),
        )
      }
      return body as { courseId: number }
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['curriculum'] })
      void qc.invalidateQueries({ queryKey: ['skills'] })
      setGenOpen(false)
      setCourseId(r.courseId)
      toast({ title: t.t('cls.mock.toastCreated'), tone: 'success' })
    },
    onError: (e: Error) =>
      toast({ title: writeFailureText(e, 'failure.what.change'), tone: 'danger' }),
  })

  const builderValid =
    buildTitle.trim() !== '' &&
    buildUnits.every(
      (u) =>
        u.title.trim() !== '' &&
        u.lessons.length > 0 &&
        u.lessons.every(
          (l) =>
            l.title.trim() !== '' &&
            l.objective.trim() !== '' &&
            (BLOOM_VERBS as readonly string[]).includes(l.bloomVerb),
        ),
    )

  const updateUnit = (ui: number, patch: Partial<BuilderUnit>) =>
    setBuildUnits((units) => units.map((u, i) => (i === ui ? { ...u, ...patch } : u)))
  const updateLesson = (ui: number, li: number, patch: Partial<BuilderLesson>) =>
    setBuildUnits((units) =>
      units.map((u, i) =>
        i === ui
          ? { ...u, lessons: u.lessons.map((l, j) => (j === li ? { ...l, ...patch } : l)) }
          : u,
      ),
    )

  const completeLesson = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.progress'),
    mutationFn: ({ lessonId, complete }: { lessonId: number; complete: boolean }) =>
      apiSend('/api/curriculum', 'PATCH', { lessonId, complete }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['curriculum'] }),
  })

  const setExam = useMutation({
    mutationFn: async () => {
      const body = await apiSend<{ ok: boolean; error?: string }>('/api/curriculum/exam', 'POST', {
        action: 'set',
        title: examTitle,
        date: examDate,
      })
      if (!body.ok) throw new Error(body.error ?? 'failed')
      return body
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exam'] })
      setExamTitle('')
      toast({ title: t.t('cls.mock.toastSaved'), tone: 'success' })
    },
    onError: (e: Error) =>
      toast({ title: writeFailureText(e, 'failure.what.change'), tone: 'danger' }),
  })

  const startMock = useMutation({
    mutationFn: async () => {
      const body = await apiSend<{ ok: boolean; exam?: PublicMockExam; error?: string }>(
        '/api/curriculum/exam',
        'POST',
        {
          action: 'mock',
          minutes: 20,
          formatMatch: true,
        },
      )
      if (!body.ok) throw new Error(body.error ?? 'failed')
      return body as { exam: PublicMockExam }
    },
    onSuccess: (r) => setMock(r.exam),
    onError: (e: Error) =>
      toast({ title: writeFailureText(e, 'failure.what.change'), tone: 'danger' }),
  })

  const submitMock = useMutation({
    mutationFn: async () => {
      if (!mock) return
      // The paper arrives without its keys, so nothing here can score it: send what the taker
      // wrote, as a string, and let the server grade it against the stored cards.
      const answersForServer = mock.questions.map((q) => ({
        cardId: q.cardId,
        answer: mockAnswerString(q, answers[q.index]),
      }))
      const body = await apiSend<{
        ok: boolean
        graded?: { cardId: number; pKnownAfter: number; correct: boolean }[]
        scored?: number
        correct?: number
        error?: string
      }>('/api/curriculum/exam', 'POST', { action: 'submit', results: answersForServer })
      if (!body.ok) throw new Error(body.error ?? 'failed')
      return body as {
        graded: { cardId: number; pKnownAfter: number; correct: boolean }[]
        scored: number
        correct: number
      }
    },
    onSuccess: (r) => {
      const avg =
        r?.graded
          .filter((g) => g.pKnownAfter > 0)
          .reduce((acc, g, _i, arr) => acc + g.pKnownAfter / arr.length, 0) ?? 0
      const graded = r?.graded ?? []
      setMockResult({
        correct: r?.correct ?? 0,
        scored: r?.scored ?? 0,
        pKnownPct: Math.round(avg * 100),
        // The paper is still in hand here, so the prompts come from it and the verdicts from the
        // server. Nothing is re-graded in the browser.
        rows: mock ? mockBreakdownRows(mock.questions, graded) : [],
      })
      void qc.invalidateQueries({ queryKey: ['skills'] })
      setMock(null)
      setStartedAt(null)
      setAnswers({})
      toast({ title: t.t('cls.mock.toastGraded'), tone: 'success' })
    },
    onError: (e: Error) =>
      toast({ title: writeFailureText(e, 'failure.what.change'), tone: 'danger' }),
  })

  // GSAP moment: the "Study next" recommendation rows rise in with a capped
  // stagger when they scroll into view (rows are not framer-animated; the
  // page beats are ClayIn's — one animation owner per element).
  const recommendationsRevealRef = useGsapReveal<HTMLUListElement>()

  return (
    // Entrance choreography: header and remedial strip rise in on the clay
    // spring (beats 0/1, `staggerDelay`), the main two-column grid follows
    // (beat 2) — totals <300ms, transform/opacity only, gated by `motionOK`.
    // SSR renders the final state; animations are client-only, so hydration
    // output is unchanged. Skill-tree nodes are absolutely positioned and stay
    // un-animated (wrapping would disturb their coordinate space).
    <MotionSurface id="curriculum.overview" className="space-y-5">
      <MotionSurface id="curriculum.page">
        <PageHeader
          title={t.t('cls.mock.pageTitle')}
          subtitle={t.t('cls.mock.pageSubtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/skill-graph" className="btn">
                {skillGraphText(skillGraphLocale(storedLocale), 'title')}
              </Link>
              <button className="btn" onClick={() => setGenOpen(true)}>
                <Wand2 className="h-4 w-4" /> {t.t('cls.mock.generate')}
              </button>
            </div>
          }
        />
      </MotionSurface>

      <MotionSurface id="curriculum.page" delayS={staggerDelay(1)}>
        <RemedialPanel
          concepts={(skillData?.skills ?? []).map((sk) => ({ id: sk.id, title: sk.name }))}
        />
      </MotionSurface>

      {genOpen && (
        // Mounts when the learner opens the generator — ClayIn gives it a
        // one-shot rise per open (client-state mount; never in SSR output).
        <MotionSurface id="curriculum.page" className="panel space-y-3">
          {genLimit !== null && <PlanLimitNotice error={genLimit} />}
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              {manualBuild ? t.t('cls.mock.genManualTitle') : t.t('cls.mock.genAiTitle')}
            </h2>
            {aiConfigured && (
              <button className="btn-ghost text-xs" onClick={() => setPreferManual((v) => !v)}>
                {manualBuild ? t.t('cls.mock.useAi') : t.t('cls.mock.buildManual')}
              </button>
            )}
          </div>

          {manualBuild ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  className="input sm:col-span-2"
                  placeholder={t.t('cls.mock.courseTitle')}
                  value={buildTitle}
                  onChange={(e) => setBuildTitle(e.target.value)}
                />
                <input
                  className="input"
                  placeholder={t.t('cls.mock.descOpt')}
                  value={buildDesc}
                  onChange={(e) => setBuildDesc(e.target.value)}
                />
              </div>
              {buildUnits.map((u, ui) => (
                <div
                  key={ui}
                  className="space-y-2 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
                >
                  <div className="flex gap-2">
                    <input
                      className="input flex-1"
                      placeholder={t.t('cls.mock.unitTitle', { n: ui + 1 })}
                      value={u.title}
                      onChange={(e) => updateUnit(ui, { title: e.target.value })}
                    />
                    <button
                      className="btn-ghost text-xs"
                      disabled={buildUnits.length <= 1}
                      onClick={() => setBuildUnits((units) => units.filter((_, i) => i !== ui))}
                    >
                      {t.t('cls.mock.removeUnit')}
                    </button>
                  </div>
                  {u.lessons.map((l, li) => (
                    <div key={li} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                      <input
                        className="input"
                        placeholder={t.t('cls.mock.lessonTitle')}
                        value={l.title}
                        onChange={(e) => updateLesson(ui, li, { title: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder={t.t('cls.mock.objectiveHint')}
                        value={l.objective}
                        onChange={(e) => updateLesson(ui, li, { objective: e.target.value })}
                      />
                      <div className="flex gap-1">
                        <select
                          className="input w-28"
                          value={l.bloomVerb}
                          onChange={(e) => updateLesson(ui, li, { bloomVerb: e.target.value })}
                        >
                          {BLOOM_VERBS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn-ghost text-xs"
                          aria-label={t.t('cls.mock.removeLesson')}
                          disabled={u.lessons.length <= 1}
                          onClick={() =>
                            updateUnit(ui, { lessons: u.lessons.filter((_, j) => j !== li) })
                          }
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    className="btn-ghost text-xs"
                    onClick={() =>
                      updateUnit(ui, {
                        lessons: [...u.lessons, { title: '', objective: '', bloomVerb: 'explain' }],
                      })
                    }
                  >
                    {t.t('cls.mock.addLesson')}
                  </button>
                </div>
              ))}
              <button
                className="btn-ghost text-xs"
                onClick={() =>
                  setBuildUnits((units) => [
                    ...units,
                    { title: '', lessons: [{ title: '', objective: '', bloomVerb: 'explain' }] },
                  ])
                }
              >
                + unit
              </button>
              <button
                className="btn"
                onClick={() => buildManual.mutate()}
                disabled={!builderValid || buildManual.isPending}
              >
                {buildManual.isPending ? t.t('cls.mock.creating') : t.t('cls.mock.create')}
              </button>
              <p className="text-xs text-tertiary">{t.t('cls.mock.manualNote')}</p>
              <TransportPanel
                feature="course-generator"
                params={{ topic: buildTitle || genTopic || undefined, depth: 'standard' }}
                defaultOpen={false}
              />
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  className="input sm:col-span-2"
                  placeholder={t.t('cls.mock.topic')}
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                />
                <select
                  className="input"
                  value={genPdfId}
                  onChange={(e) => setGenPdfId(Number(e.target.value) || '')}
                >
                  <option value="">{t.t('cls.mock.fromSource')}</option>
                  {(sourcesData?.sources ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <select
                  className="input"
                  value={genDepth}
                  onChange={(e) => setGenDepth(e.target.value)}
                >
                  <option value="light">{t.t('cls.mock.depthLight')}</option>
                  <option value="standard">{t.t('cls.mock.depthStandard')}</option>
                  <option value="deep">{t.t('cls.mock.depthDeep')}</option>
                </select>
                <button
                  className="btn"
                  onClick={() => generate.mutate()}
                  disabled={generate.isPending || (!genTopic && !genPdfId)}
                >
                  {generate.isPending ? t.t('cls.mock.designing') : t.t('cls.mock.generateBtn')}
                </button>
              </div>
              <p className="text-xs text-tertiary">{t.t('cls.mock.aiNote')}</p>
            </>
          )}
        </MotionSurface>
      )}

      <MotionSurface
        id="curriculum.page"
        delayS={staggerDelay(2)}
        className="grid gap-4 lg:grid-cols-[280px_1fr]"
      >
        <aside className="space-y-2">
          <div className="label px-1">{t.t('cls.mock.tracks')}</div>
          {(tree?.tracks ?? []).map((t) => (
            <div key={t.id} className="panel">
              <div className="text-sm font-semibold">
                {t.emoji} {t.title}
              </div>
              {t.courses.map((c) => (
                <button
                  key={c.id}
                  className={`mt-1 block w-full rounded px-2 py-1 text-start text-xs ${courseId === c.id ? 'bg-indigo-600/10 font-medium text-ac-text dark:text-indigo-300' : 'text-faint hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'}`}
                  onClick={() => setCourseId(c.id)}
                >
                  {c.title}
                </button>
              ))}
            </div>
          ))}
          {tree && tree.tracks.length === 0 && (
            <p className="px-1 text-sm text-tertiary">{t.t('cls.mock.noCourses')}</p>
          )}
          {!tree && (
            <div className="space-y-2" aria-hidden>
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}
        </aside>

        <section className="space-y-4">
          {course && (
            <div className="panel space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <GraduationCap className="h-5 w-5" /> {course.title}
              </h2>
              {course.units.map((u) => (
                <div key={u.id}>
                  <div dir="auto" className="label">
                    {u.title}
                  </div>
                  {u.lessons.map((l) => (
                    <label
                      key={l.id}
                      className="mt-1 flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1 text-sm hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-indigo-500"
                        checked={Boolean(l.completedAt)}
                        onChange={(e) =>
                          completeLesson.mutate({ lessonId: l.id, complete: e.target.checked })
                        }
                      />
                      <span>
                        <span className={l.completedAt ? 'text-faint line-through' : ''}>
                          {l.title}
                        </span>
                        {l.bloomVerb && (
                          <span className="ms-2 rounded bg-indigo-600/10 px-1.5 py-0.5 text-xs font-medium uppercase text-indigo-400">
                            {l.bloomVerb}
                          </span>
                        )}
                        {l.objective && <div className="text-xs text-tertiary">{l.objective}</div>}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Learning-path recommendations (skill DAG) */}
          {skillData?.recommendations && skillData.recommendations.length > 0 && (
            <div className="panel space-y-2">
              <h2 className="text-sm font-semibold">{t.t('cls.mock.studyNext')}</h2>
              <ul ref={recommendationsRevealRef} className="space-y-1.5 text-sm">
                {skillData.recommendations.map((r) => (
                  <li
                    key={r.skillId}
                    className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2"
                  >
                    <span dir="auto" className="min-w-0 font-medium sm:flex-1 sm:truncate">
                      {r.name}
                    </span>
                    <span className="text-xs text-tertiary">{r.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Weakness radar */}
          {skillData?.radar &&
            (skillData.radar.skills.length > 0 || skillData.radar.leeches.length > 0) && (
              <div id="weakness-radar" className="panel space-y-2">
                <h2 className="text-sm font-semibold">{t.t('cls.mock.weakness')}</h2>
                <p className="text-xs text-tertiary">{skillData.radar.summary}</p>
                {skillData.radar.skills.length > 0 && (
                  <div className="space-y-1.5">
                    {skillData.radar.skills.map((s) => (
                      // A grid, not a row of fixed widths: three fixed boxes (160 + 96 + 40 plus
                      // gaps) made the panel's min-content 346 inside a 328 column at 360, which
                      // moved the whole document 2px sideways. `minmax(0,1fr)` on the name and
                      // `minmax(2rem,6rem)` on the bar keep the bar at 96px where there is room and
                      // let it give way where there is not.
                      <div
                        key={s.skillId}
                        className="grid grid-cols-[minmax(0,1fr)_minmax(2rem,min(6rem,24%))_2.5rem] items-center gap-2 text-xs"
                      >
                        <span dir="auto" className="truncate">
                          {s.name}
                        </span>
                        <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                          <div
                            className="h-full rounded-full bg-rose-400"
                            style={{ width: `${Math.round(s.pKnown * 100)}%` }}
                          />
                        </div>
                        <span className="text-end tabular-nums text-tertiary">
                          {Math.round(s.pKnown * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {skillData.radar.leeches.length > 0 && (
                  <div>
                    <p className="label mt-2">{t.t('cls.mock.leeches')}</p>
                    <ul className="space-y-1 text-xs">
                      {skillData.radar.leeches.map((l) => (
                        <li key={l.cardId} className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate">
                            {l.preview ?? `card #${l.cardId}`}
                          </span>
                          <span className="shrink-0 text-status-warning-text">
                            {t.t('cls.mock.lapses', { count: l.lapses })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {skillData.radar.overconfidentCards > 0 && (
                  <p className="text-xs text-status-warning-text">
                    {t.t('cls.mock.overconf', { count: skillData.radar.overconfidentCards })}{' '}
                    <a href="/analytics" className="underline underline-offset-2">
                      {t.t('cls.mock.drill')}
                    </a>
                    .
                  </p>
                )}
              </div>
            )}

          {/* Skill tree */}
          <div className="panel">
            <h2 className="mb-3 text-sm font-semibold">{t.t('cls.mock.skillTree')}</h2>
            {skills.length === 0 && (
              <p className="text-sm text-tertiary">{t.t('cls.mock.skillsAppear')}</p>
            )}
            {/* A grid, not absolute positions: a fixed 176px card placed at `24% + 25% per column`
                overlaps its neighbour below ~700px and clips its own Elo line, and a tree that runs
                off the edge is worse than one that stacks. */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {skills.map((s) => {
                return (
                  <div
                    key={s.id}
                    className="min-w-0 rounded-lg border p-2 text-xs"
                    style={{
                      borderColor: s.unlocked ? 'var(--ac-strong)' : 'var(--hub-border)',
                    }}
                  >
                    <div className="flex items-center gap-1 font-medium">
                      {s.unlocked ? (
                        <Unlock className="h-3 w-3 text-indigo-400" />
                      ) : (
                        <Lock className="h-3 w-3 text-tertiary" />
                      )}
                      <span dir="auto" className="truncate">
                        {s.name}
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${Math.round(s.pKnown * 100)}%` }}
                      />
                    </div>
                    <div className="mt-1 flex flex-wrap justify-between gap-x-2 text-xs text-tertiary">
                      <span className="whitespace-nowrap">
                        {s.masteryLabel} · {Math.round(s.pKnown * 100)}%
                      </span>
                      <span className="whitespace-nowrap">
                        {t.t('cls.mock.eloN', { n: Math.round(s.elo) })}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Exam countdown + mock runner */}
          <div className="panel space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="h-4 w-4" /> {t.t('cls.mock.examMode')}
            </h2>
            {plan?.cramWarning && (
              <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs whitespace-pre-wrap text-danger-text">
                {plan.warning ?? t.t('cls.mock.cram')}
              </div>
            )}
            {plan ? (
              <div>
                <div className="text-sm">{t.t('cls.mock.countdown', { count: plan.daysLeft })}</div>
                {plan.optimalGap && (
                  <p className="mt-1 text-xs text-tertiary">
                    {t.t('cls.mock.cepeda', {
                      min: plan.optimalGap.minDays,
                      max: plan.optimalGap.maxDays,
                      days: plan.daysLeft,
                      rec: plan.optimalGap.recommendedDays,
                    })}
                  </p>
                )}
                <div className="mt-2 space-y-1">
                  {plan.days.slice(0, 7).map((d) => (
                    <div key={d.date} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="w-24 text-tertiary">{formatDay(d.date)}</span>
                      {d.mockExam && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-status-warning-text">
                          {t.t('cls.mock.chipMock')}
                        </span>
                      )}
                      {d.expressiveWriting && (
                        <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-indigo-300">
                          {t.t('cls.mock.chipWorry')}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 sm:truncate">
                        {d.focusSkills.map((fs) => `${fs.name} (${fs.minutes}m)`).join(' · ') ||
                          t.t('cls.mock.rest')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : examQuery.isError ? (
              <LocalizedLoadFailure
                error={examQuery.error}
                what={tFail('failure.what.exam')}
                onRetry={() => void examQuery.refetch()}
              />
            ) : examQuery.isPending ? (
              <Skeleton className="h-10 w-full rounded-2xl" />
            ) : (
              <div className="flex flex-wrap items-end gap-2">
                <input
                  className="input w-44"
                  placeholder={t.t('cls.mock.examTitle')}
                  aria-label={t.t('cls.mock.examTitle')}
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                />
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-tertiary">{t.t('cls.mock.examDate')}</span>
                  <input
                    className="input w-40"
                    type="date"
                    aria-label={t.t('cls.mock.examDate')}
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </label>
                {examDate && (
                  // A native date input takes its placeholder and its digit order from the browser
                  // locale, never from the page, so on an Arabic page an English browser paints
                  // mm/dd/yyyy. This is the same day in the app's own language and numerals.
                  <span dir="auto" className="pb-2 text-xs text-tertiary">
                    {formatDay(examDate)}
                  </span>
                )}
                <button
                  className="btn"
                  onClick={() => setExam.mutate()}
                  disabled={!examTitle || !examDate}
                >
                  {t.t('cls.mock.setDate')}
                </button>
              </div>
            )}

            {!mock && (
              <button
                className="btn"
                onClick={() => startMock.mutate()}
                disabled={startMock.isPending}
              >
                <Timer className="h-4 w-4" /> {t.t('cls.mock.start', { n: 20 })}
              </button>
            )}

            {mock && startedAt === null && (
              // Mounts when a mock is loaded (client state) — one-shot rise.
              <MotionSurface
                id="curriculum.page"
                className="space-y-2 rounded-lg border border-indigo-500/40 p-3"
              >
                <div className="text-sm font-medium">{t.t('cls.mock.worryTitle')}</div>
                <p className="text-xs text-faint">{t.t('cls.mock.worryPrompt')}</p>
                <textarea
                  className="input min-h-28"
                  value={worryDump}
                  onChange={(e) => setWorryDump(e.target.value)}
                  placeholder={t.t('cls.mock.worryPlaceholder')}
                  aria-label={t.t('cls.mock.worryTitle')}
                  aria-describedby="mock-worry-reason"
                />
                {/* The reason is text on the page, not a tooltip: a touch screen never shows a title. */}
                <p
                  id="mock-worry-reason"
                  className="text-xs text-tertiary"
                  data-testid="worry-reason"
                >
                  {worryDumpShortfall(worryDump) > 0
                    ? t.t('cls.mock.worryMore', { n: worryDumpShortfall(worryDump) })
                    : t.t('cls.mock.worryReady')}
                </p>
                <button
                  className="btn"
                  disabled={worryDumpShortfall(worryDump) > 0}
                  onClick={() => setStartedAt(Date.now())}
                >
                  <Sparkles className="h-4 w-4" /> {t.t('cls.mock.worryStart')}
                </button>
              </MotionSurface>
            )}

            {mock && startedAt !== null && (
              // Mounts when the timer starts (client state) — one-shot rise.
              <MotionSurface id="curriculum.page" className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">
                    {t.t('cls.mock.paperTitle', {
                      title: mock.title,
                      count: mock.questions.length,
                    })}
                  </div>
                  <MockClock limitMinutes={mock.minutes} startedAt={startedAt} />
                </div>
                {mock.questions.map((q) => {
                  const exercise = mockQuestionExercise(q)
                  const answered = isAnswerReady(exercise, answers[q.index])
                  return (
                    <div
                      key={q.index}
                      className="space-y-2 rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-tertiary">
                          {t.t('cls.mock.question', { n: q.index + 1 })}
                        </span>
                        {!answered && (
                          <Badge tone="warning" data-testid="unanswered-marker">
                            {t.t('cls.mock.unanswered')}
                          </Badge>
                        )}
                      </div>
                      <Markdown>{q.prompt}</Markdown>
                      <ExerciseInput
                        exercise={exercise}
                        value={answers[q.index]}
                        disabled={submitMock.isPending}
                        onChange={(v) => setAnswers((a) => ({ ...a, [q.index]: v }))}
                      />
                    </div>
                  )
                })}
                <button
                  className="btn"
                  onClick={() => submitMock.mutate()}
                  disabled={submitMock.isPending}
                >
                  {t.t('cls.mock.submit')}
                </button>
              </MotionSurface>
            )}
            {mockResult && (
              // Client-state mount (only exists after submitting the mock) —
              // never in SSR output — so the pop cannot mismatch the server
              // HTML; the celebrate panel pops in on the clay spring, gated by
              // `motionOK` (see ClayPop below).
              <MotionSurface id="curriculum.client-state" className="space-y-3">
                <div className="celebrate rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-status-success-text">
                  {t.t('cls.mock.result', {
                    correct: mockResult.correct,
                    scored: mockResult.scored,
                    pKnown: mockResult.pKnownPct,
                  })}
                </div>
                {mockResult.rows.length > 0 && (
                  <div className="space-y-1" data-testid="mock-breakdown">
                    <div className="label">{t.t('cls.mock.breakdown.title')}</div>
                    <ul className="space-y-1">
                      {mockResult.rows.map((row) => (
                        <li
                          key={row.cardId}
                          className="flex items-start gap-2 text-xs"
                          data-correct={row.correct ? 'true' : 'false'}
                        >
                          <span
                            aria-hidden
                            className={
                              row.correct
                                ? 'font-semibold text-status-success-text'
                                : 'font-semibold text-status-danger-text'
                            }
                          >
                            {row.correct ? '✓' : '✗'}
                          </span>
                          <span className="text-faint">{row.prompt}</span>
                          <span className="sr-only">
                            {t.t(
                              row.correct
                                ? 'cls.mock.breakdown.correct'
                                : 'cls.mock.breakdown.wrong',
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="space-y-2" data-testid="mock-next-steps">
                  <div className="label">{t.t('cls.mock.nextTitle')}</div>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/review" className="btn-ghost [@media(pointer:coarse)]:min-h-11">
                      {t.t('cls.mock.nextReview')}
                    </Link>
                    <a
                      href="#weakness-radar"
                      className="btn-ghost inline-flex items-center [@media(pointer:coarse)]:min-h-11"
                    >
                      {t.t('cls.mock.nextWeak')}
                    </a>
                    <button
                      className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                      onClick={() => {
                        setMockResult(null)
                        startMock.mutate()
                      }}
                      disabled={startMock.isPending}
                    >
                      {t.t('cls.mock.nextAgain')}
                    </button>
                  </div>
                </div>
              </MotionSurface>
            )}
          </div>
        </section>
      </MotionSurface>
    </MotionSurface>
  )
}
