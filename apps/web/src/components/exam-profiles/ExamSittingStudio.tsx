'use client'

/**
 * /exam-sim/sitting?attempt=N — one sitting of an exam profile
 * (spec 24/03 ARE-020 to ARE-026).
 *
 * The paper, its clock and its answer key all live on the server: this screen
 * shows the questions the server released, counts down to the server's own end
 * instant, saves answers as they are written, and asks the server to grade.
 * Nothing here decides a score and no answer key ever reaches the client.
 *
 * Section locking (ARE-022): a section the profile marks `lockOnLeave` closes
 * behind the reader. Moving out of it locks it and its questions stop being
 * reachable from the map; answers already saved stay saved.
 *
 * The clock reads the wall clock every tick rather than counting down from a
 * stored number, so a throttled or sleeping tab cannot make the sitting run
 * long (ARE-024), and the countdown is compared against the server's `endsAt`.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import {
  Accessibility,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Send,
  ShieldAlert,
} from 'lucide-react'
import {
  EXAM_AIDS,
  announceEvent,
  carriesTashkeel,
  examKeyAction,
  mapStateSummary,
  navigationAnnouncement,
  resolveExamAids,
  submitControl,
  tashkeelView,
  timerView,
  examRules,
  type ExamAid,
  type TashkeelMode,
} from '@learning-hub/core'
import type { ExamAnswerRecord, PaperScore } from '@learning-hub/core/exam-profiles'
import { plainMathText } from '@learning-hub/core/notation'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { readAidPrefs, writeAidPrefs } from '@/lib/exam-a11y-prefs'
import { Button, Callout, EmptyState, PageHeader, Panel, Sheet, Skeleton } from '@/ui'
import { ExamReviewPanel } from './ExamReviewPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'

interface PublicQuestion {
  cardId: number
  sectionId: string
  type: string
  prompt: string
  options?: string[]
}

interface SittingSection {
  id: string
  nameEn: string
  nameAr: string
  lockOnLeave: boolean
}

interface SittingResponse {
  attempt: {
    id: number
    profileId: number
    profileVersion: number
    status: string
    startedAt: string
    endsAt: string
    submittedAt: string | null
    score: PaperScore | null
    passed: boolean | null
    bandNameEn: string | null
    bandNameAr: string | null
    answers: ExamAnswerRecord[]
  }
  profile: { nameEn: string; nameAr: string; language: 'en' | 'ar' } | null
  sections: SittingSection[]
  paper: {
    seed: number
    order: string[]
    sections: Array<{ id: string; questions: PublicQuestion[] }>
    report: unknown
  }
}

interface SubmitResponse {
  attempt: {
    id: number
    status: string
    score: PaperScore
    passed: boolean | null
    bandNameEn: string | null
    bandNameAr: string | null
  }
  lines: Array<{
    cardId: number
    sectionId: string
    answered: boolean
    correct: boolean
  }>
  excludedCardIds: number[]
}

/**
 * The aids this screen can turn on itself (ARE-122). Everything else in
 * `EXAM_AIDS` is either always in force here (screen-reader announcements, one
 * question per screen, 44 pixel targets) or set by the exam rather than by the
 * learner (extra time), and the panel says so instead of offering a switch that
 * would do nothing.
 */
const AID_ROWS: ReadonlyArray<{ aid: ExamAid; labelKey: string }> = [
  { aid: 'reading_support', labelKey: 'exam.sitting.readingSupport' },
  { aid: 'tashkeel_display', labelKey: 'exam.sitting.tashkeel' },
  { aid: 'simplified_results', labelKey: 'exam.sitting.simplifiedResults' },
]

/** The documented submit shortcut (ARE-121 rule 3); the confirm sheet is what makes it safe. */
const SUBMIT_CONTROL = submitControl('Ctrl+Enter')

/** How long before the end the time warning is spoken (ARE-120 rule 3). */
const WARNING_WINDOW_MS = 120_000

function isAnswered(record: ExamAnswerRecord | undefined): boolean {
  if (!record || record.value === null) return false
  return String(record.value).trim() !== ''
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** What the history endpoint returns, narrowed to what this screen reads. */
interface HistoryResponse {
  timeline: Array<{
    month: string
    events: Array<{ attemptId: number; kind: string; day: string; fraction: number | null }>
  }>
}

/**
 * The sittings a learner can still open a review for, newest first. A review
 * exists for a closed sitting that has a score, so a `started` event and a
 * sitting with no fraction are both left out: linking to one of those would be a
 * link to a screen that cannot show it.
 */
export function reviewableSittings(
  data: HistoryResponse | undefined,
  limit = 5,
): Array<{ attemptId: number; day: string; fraction: number | null }> {
  const events = (data?.timeline ?? []).flatMap((month) => month.events ?? [])
  return events
    .filter((event) => event.kind !== 'started' && event.fraction !== null)
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.attemptId - a.attemptId))
    .slice(0, limit)
    .map(({ attemptId, day, fraction }) => ({ attemptId, day, fraction }))
}

export function ExamSittingStudio({ attemptId }: { attemptId: number | null }) {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabicUi = locale.startsWith('ar')

  const sittingQ = useQuery({
    queryKey: ['exam-attempt', attemptId],
    queryFn: () => apiGet<SittingResponse>(`/api/exam-attempts?id=${attemptId}`),
    enabled: attemptId !== null,
    refetchOnWindowFocus: false,
  })

  // The bare screen used to say "not found" and nothing else, so a learner who
  // had just sat a paper had no path back to its review unless they went through
  // history. The sitting screen now offers the sittings they can still review.
  const tzOffset = useMemo(() => new Date().getTimezoneOffset(), [])
  const recentQ = useQuery({
    queryKey: ['exam-recent-sittings', tzOffset],
    queryFn: () => apiGet<HistoryResponse>(`/api/exam-attempts?tzOffset=${tzOffset}`),
    enabled: attemptId === null,
    refetchOnWindowFocus: false,
  })

  const [answers, setAnswers] = useState<Record<number, ExamAnswerRecord>>({})
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [lockedSections, setLockedSections] = useState<Set<string>>(new Set())
  const [index, setIndex] = useState(0)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState<SubmitResponse | null>(null)
  const [aidPrefs, setAidPrefs] = useState<string[]>(() => readAidPrefs())
  const [aidsOpen, setAidsOpen] = useState(false)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [polite, setPolite] = useState('')
  const [assertive, setAssertive] = useState('')
  const [hideTashkeel, setHideTashkeel] = useState(false)
  const lastAutosaveAt = useRef<number | null>(null)
  const warned = useRef(false)
  const mapRef = useRef<HTMLDivElement | null>(null)

  const answersRef = useRef(answers)
  answersRef.current = answers
  // When each question first appeared on screen, on this device's clock, and the
  // value the server last had for each answer. A question's time is the gap
  // between the two, so clock skew cancels; a question never opened keeps no
  // time at all rather than a zero (ARE-407). A change is counted once per save
  // when the saved value differs from what the server had, so typing a word does
  // not read as twenty changed answers (ARE-409).
  const firstSeen = useRef<Map<number, number>>(new Map())
  const savedValues = useRef<Map<number, string | number | null>>(new Map())
  const changeCounts = useRef<Map<number, number>>(new Map())
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const submittedRef = useRef(false)

  const sitting = sittingQ.data
  const running = sitting?.attempt.status === 'running' && result === null

  // Restore what the server already has for a resumed sitting.
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current || !sitting) return
    restored.current = true
    const stored: Record<number, ExamAnswerRecord> = {}
    for (const record of sitting.attempt.answers ?? []) {
      stored[record.cardId] = record
      savedValues.current.set(record.cardId, record.value)
      changeCounts.current.set(record.cardId, record.changes ?? 0)
      if (typeof record.firstSeenAtMs === 'number') {
        firstSeen.current.set(record.cardId, record.firstSeenAtMs)
      }
    }
    if (Object.keys(stored).length > 0) setAnswers(stored)
  }, [sitting])

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const endsAtMs = sitting ? new Date(sitting.attempt.endsAt).getTime() : null
  const remainingMs =
    endsAtMs === null ? 0 : Math.max(0, timerView({ endsAtMs, skewMs: 0 }, nowMs).remainingMs)

  const save = useMutation({
    mutationFn: (records: ExamAnswerRecord[]) =>
      apiSend<{ saved: number }>(`/api/exam-attempts?id=${attemptId}`, 'PATCH', {
        answers: records,
      }),
    onMutate: () => setSaveState('saving'),
    onSuccess: (_res, records) => {
      // What the server now holds: the next save compares against this, not
      // against the value the previous save replaced.
      for (const record of records) {
        savedValues.current.set(record.cardId, record.value)
        changeCounts.current.set(record.cardId, record.changes ?? 0)
      }
      setSaveState('saved')
      // ARE-120 rule 3: a confirmation is polite and spoken at most once a
      // minute, because a chatty announcer is worse than a silent one.
      const said = announceEvent('autosave', lastAutosaveAt.current, Date.now())
      if (!said.deduped) {
        lastAutosaveAt.current = Date.now()
        setPolite(said.keys.map((key) => t(key, said.params)).join('. '))
      }
    },
    onError: () => setSaveState('failed'),
  })
  const saveRef = useRef(save.mutate)
  saveRef.current = save.mutate

  const submit = useMutation({
    mutationFn: () =>
      apiSend<SubmitResponse>(`/api/exam-attempts?id=${attemptId}`, 'POST', {
        answers: decorate(Object.values(answersRef.current)),
        // Arabic papers grade with diacritics and hamza folded (ARE-041); the
        // server records the policy that decided each typed answer.
        diacriticsPolicy:
          sitting?.profile?.language === 'ar' ? 'ignore-diacritics-and-hamza' : 'ignore-diacritics',
      }),
    onSuccess: (res) => {
      setResult(res)
      setConfirmOpen(false)
      setSaveState('saved')
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: () => {
      submittedRef.current = false
      setSaveState('failed')
    },
  })
  const submitRef = useRef(submit.mutate)
  submitRef.current = submit.mutate

  /** Stamp the timing fields on the way out: they are recorded, never invented later. */
  const decorate = useCallback((records: ExamAnswerRecord[]): ExamAnswerRecord[] => {
    return records.map((record) => {
      const last = savedValues.current.get(record.cardId)
      const changed =
        last !== undefined && last !== null && record.value !== null && last !== record.value
      const changes =
        (changeCounts.current.get(record.cardId) ?? record.changes ?? 0) + (changed ? 1 : 0)
      const seenAt = record.firstSeenAtMs ?? firstSeen.current.get(record.cardId)
      return {
        ...record,
        changes,
        ...(typeof seenAt === 'number' ? { firstSeenAtMs: seenAt } : {}),
      }
    })
  }, [])

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null
      saveRef.current(decorate(Object.values(answersRef.current)))
    }, 1200)
  }, [])

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    },
    [],
  )

  const setAnswer = (cardId: number, value: string | number | null) => {
    const now = Date.now()
    const seenAt = firstSeen.current.get(cardId) ?? now
    setAnswers((prev) => ({
      ...prev,
      [cardId]: { cardId, value, savedAtMs: now, firstSeenAtMs: seenAt },
    }))
    setSaveState('idle')
    scheduleSave()
  }

  // Time is up: submit once, from the server's own end instant (ARE-026).
  useEffect(() => {
    if (!running || submittedRef.current) return
    if (endsAtMs === null || remainingMs > 0) return
    submittedRef.current = true
    submitRef.current()
  }, [running, endsAtMs, remainingMs])

  const sectionsById = useMemo(() => {
    const map = new Map<string, SittingSection>()
    for (const section of sitting?.sections ?? []) map.set(section.id, section)
    return map
  }, [sitting])

  const sectionName = useCallback(
    (id: string) => {
      const section = sectionsById.get(id)
      if (!section) return id
      const preferred = arabicUi ? section.nameAr : section.nameEn
      const fallback = arabicUi ? section.nameEn : section.nameAr
      return (preferred || fallback || id).trim()
    },
    [sectionsById, arabicUi],
  )

  // Questions in the order the paper presents them (ARE-002 rule 1).
  const questions = useMemo(() => {
    if (!sitting) return [] as Array<PublicQuestion & { sectionName: string }>
    const bySection = new Map(sitting.paper.sections.map((s) => [s.id, s.questions]))
    const ordered: Array<PublicQuestion & { sectionName: string }> = []
    for (const sectionId of sitting.paper.order) {
      for (const question of bySection.get(sectionId) ?? []) {
        ordered.push({ ...question, sectionName: sectionName(sectionId) })
      }
    }
    return ordered
  }, [sitting, sectionName])

  const current = questions[index]
  const currentSection = current?.sectionId ?? null

  // The question on screen now is the one whose clock starts.
  const currentCardId = current?.cardId ?? null
  useEffect(() => {
    if (currentCardId === null) return
    if (!firstSeen.current.has(currentCardId)) firstSeen.current.set(currentCardId, Date.now())
  }, [currentCardId])

  // ARE-122 to ARE-125: the aids this sitting may turn on. The profile carries
  // no aid lock yet, so every aid the exam knows is allowed; a lock arrives with
  // the profile field and this call already takes it.
  const aids = resolveExamAids({ profileAllowed: EXAM_AIDS, userPrefs: aidPrefs })
  const aidActive = (aid: ExamAid) => aids.active.includes(aid)
  const toggleAid = (aid: ExamAid) => {
    const next = aidActive(aid) ? aidPrefs.filter((pref) => pref !== aid) : [...aidPrefs, aid]
    setAidPrefs(next)
    writeAidPrefs(next)
  }

  // ARE-120 rule 4: the map's state as counts, so it never rests on colour.
  const mapSummary = mapStateSummary(
    questions.map((question) => ({
      answered: isAnswered(answers[question.cardId]),
      flagged: flagged.has(question.cardId),
    })),
  )

  const say = useCallback(
    (keys: readonly string[], params: Record<string, string | number>) =>
      keys.map((key) => t(key, params)).join('. '),
    [t],
  )

  /** The group label on the question panel (ARE-120 rule 1). */
  const groupLabel = current
    ? say(
        [
          'exam.a11y.question.position',
          isAnswered(answers[current.cardId])
            ? 'exam.a11y.question.answered'
            : 'exam.a11y.question.unanswered',
          ...(flagged.has(current.cardId) ? ['exam.a11y.question.flagged'] : []),
        ],
        { index: index + 1, total: questions.length },
      )
    : ''

  const goTo = (next: number) => {
    if (!current) return
    const target = questions[next]
    if (!target) return
    if (target.sectionId !== current.sectionId) {
      const leaving = sectionsById.get(current.sectionId)
      if (leaving?.lockOnLeave) {
        setLockedSections((prev) => {
          const copy = new Set(prev)
          copy.add(current.sectionId)
          return copy
        })
      }
    }
    setIndex(next)
    // ARE-120 rule 2: a move announces the question arrived at, never the one left.
    const arrived = navigationAnnouncement({
      index: next + 1,
      total: questions.length,
      answered: isAnswered(answers[target.cardId]),
      flagged: flagged.has(target.cardId),
    })
    setPolite(say(arrived.keys, arrived.params))
  }

  // ARE-120 rule 3: the time warning interrupts, once, when the last two
  // minutes start.
  useEffect(() => {
    if (!running || warned.current || remainingMs > WARNING_WINDOW_MS) return
    warned.current = true
    const said = announceEvent('time_warning', null, Date.now())
    setAssertive(say(said.keys, said.params))
  }, [running, remainingMs, say])

  /** ARE-121 rule 2: F flags the question on screen. */
  const toggleFlag = useCallback(() => {
    if (currentCardId === null) return
    setFlagged((prev) => {
      const copy = new Set(prev)
      if (copy.has(currentCardId)) copy.delete(currentCardId)
      else copy.add(currentCardId)
      return copy
    })
  }, [currentCardId])

  /** M puts the keyboard on the question map, where Enter jumps. */
  const focusMap = useCallback(() => {
    const selected = mapRef.current?.querySelector<HTMLElement>(
      '[role="tab"][aria-selected="true"]',
    )
    ;(selected ?? mapRef.current?.querySelector<HTMLElement>('[role="tab"]'))?.focus()
  }, [])

  // ARE-121: the documented keys, and nothing that steals a typing key. The
  // rule module decides which key does what; this only carries it out, and it
  // does nothing at all inside a text answer.
  useEffect(() => {
    if (!running) return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName ?? ''
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable === true
      const onMap = target?.getAttribute('role') === 'tab'
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault()
        setConfirmOpen(true)
        return
      }
      const action = examKeyAction(event.key, inField ? 'text_answer' : onMap ? 'map' : 'question')
      if (action === 'flag') {
        event.preventDefault()
        toggleFlag()
      } else if (action === 'next') {
        event.preventDefault()
        goTo(Math.min(questions.length - 1, index + 1))
      } else if (action === 'previous') {
        event.preventDefault()
        goTo(Math.max(0, index - 1))
      } else if (action === 'open_map') {
        event.preventDefault()
        focusMap()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [running, goTo, index, questions.length, toggleFlag, focusMap])

  const Back = arabicUi ? ChevronRight : ChevronLeft
  const Forward = arabicUi ? ChevronLeft : ChevronRight

  const answeredCount = questions.filter((q) => isAnswered(answers[q.cardId])).length
  const flaggedCount = flagged.size

  if (attemptId === null) {
    const reviewable = reviewableSittings(recentQ.data)
    return (
      <div className="container max-w-3xl space-y-6 py-6">
        <PageHeader title={t('exam.sitting.title')} />
        {reviewable.length > 0 ? (
          <Panel className="space-y-3 p-5">
            <div>
              <h2 className="text-sm font-semibold">{t('exam.sitting.recentTitle')}</h2>
              <p className="text-xs text-tertiary">{t('exam.sitting.recentHint')}</p>
            </div>
            <ul className="space-y-1.5">
              {reviewable.map((sitting) => (
                <li
                  key={sitting.attemptId}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <Link
                    href={`/exam-sim/sitting?attempt=${sitting.attemptId}`}
                    className="font-medium text-ac-text underline"
                  >
                    {t('exam.sitting.recentReview', { id: sitting.attemptId })}
                  </Link>
                  <span className="tabular-nums text-tertiary">
                    {sitting.day}
                    {sitting.fraction === null ? '' : ` · ${Math.round(sitting.fraction * 100)}%`}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : (
          <EmptyState title={t('exam.sitting.notFound')} />
        )}
      </div>
    )
  }

  if (sittingQ.isLoading) {
    return (
      <div className="container max-w-3xl space-y-4 py-6" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (sittingQ.isError || !sitting) {
    return (
      <div className="container max-w-3xl space-y-6 py-6">
        <PageHeader title={t('exam.sitting.title')} />
        <Callout tone="danger" title={t('exam.sitting.notFound')}>
          <div className="mt-2 flex items-center gap-3">
            <Button variant="secondary" onClick={() => void sittingQ.refetch()}>
              {t('exam.result.again')}
            </Button>
            <Link className="text-sm underline" href="/exam-sim/profiles">
              {t('exam.result.back')}
            </Link>
          </div>
        </Callout>
      </div>
    )
  }

  const profileName = sitting.profile
    ? (arabicUi ? sitting.profile.nameAr : sitting.profile.nameEn) ||
      sitting.profile.nameEn ||
      sitting.profile.nameAr
    : ''

  // ── Closed sitting: the result the server recorded ───────────────────────
  const finalScore: PaperScore | null = result?.attempt.score ?? sitting.attempt.score
  const closed = !running

  if (closed) {
    const bandName = result
      ? arabicUi
        ? (result.attempt.bandNameAr ?? result.attempt.bandNameEn)
        : (result.attempt.bandNameEn ?? result.attempt.bandNameAr)
      : arabicUi
        ? (sitting.attempt.bandNameAr ?? sitting.attempt.bandNameEn)
        : (sitting.attempt.bandNameEn ?? sitting.attempt.bandNameAr)
    const passed = result ? result.attempt.passed : sitting.attempt.passed
    const percent = finalScore ? Math.round(finalScore.fraction * 100) : 0
    const late = result?.excludedCardIds.length ?? 0
    const perSection = finalScore?.perSection ?? []

    return (
      <div className="container max-w-3xl space-y-5 py-6" data-testid="exam-result">
        <PageHeader title={t('exam.result.title')} subtitle={profileName || undefined} />

        <Panel className="space-y-3 p-6 text-center">
          <div className="text-4xl font-extrabold tabular-nums">{percent}%</div>
          {finalScore && (
            <div className="text-sm text-secondary">
              {t('exam.result.score', {
                points: Math.round(finalScore.points * 100) / 100,
                max: Math.round(finalScore.maxPoints * 100) / 100,
              })}
            </div>
          )}
          {bandName && (
            <div className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-ac-text dark:bg-indigo-950/60 dark:text-indigo-300">
              {t('exam.result.band')}: {bandName}
            </div>
          )}
          <div className="text-sm font-medium">
            {passed === null
              ? t('exam.result.noPassRule')
              : passed
                ? t('exam.result.passed')
                : t('exam.result.failed')}
          </div>
          {result?.attempt.status === 'expired' && (
            <Callout tone="warning">{t('exam.sitting.expired')}</Callout>
          )}
        </Panel>

        {late > 0 && <Callout tone="warning">{t('exam.result.late', { count: late })}</Callout>}

        {/* ARE-124 rule 3 / examResultsView: with the short result chosen, the
            breakdown stays one tap away rather than arriving with the score. */}
        {perSection.length > 0 && aidActive('simplified_results') && !showBreakdown && (
          <Button variant="secondary" onClick={() => setShowBreakdown(true)}>
            {t('exam.sitting.showBreakdown')}
          </Button>
        )}

        {perSection.length > 0 && (!aidActive('simplified_results') || showBreakdown) && (
          <Panel className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">{t('exam.result.perSection')}</h2>
            <ul className="space-y-2">
              {perSection.map((line) => (
                <li key={line.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-secondary">{sectionName(line.id)}</span>
                  <span className="tabular-nums text-tertiary">
                    {t('exam.result.score', {
                      points: Math.round(line.score * 100) / 100,
                      max: Math.round(line.max * 100) / 100,
                    })}{' '}
                    · {Math.round(line.fraction * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {attemptId !== null && <ExamReviewPanel attemptId={attemptId} />}

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/exam-sim/profiles">
            <Button>{t('exam.result.back')}</Button>
          </Link>
          <Link href="/exam-sim">
            <Button variant="ghost">{t('exam.result.again')}</Button>
          </Link>
        </div>
      </div>
    )
  }

  // ── Running sitting ──────────────────────────────────────────────────────
  if (!current) {
    return (
      <div className="container max-w-3xl space-y-6 py-6">
        <PageHeader title={t('exam.sitting.title')} subtitle={profileName || undefined} />
        <EmptyState title={t('exam.sitting.noQuestions')} />
      </div>
    )
  }

  const urgent = remainingMs < WARNING_WINDOW_MS
  const answer = answers[current.cardId]
  const readingSupport = aidActive('reading_support')
  const tashkeelMode: TashkeelMode = hideTashkeel ? 'none' : 'original'
  const promptHasTashkeel = carriesTashkeel(current.prompt)
  const promptText = promptHasTashkeel
    ? tashkeelView(current.prompt, tashkeelMode).text
    : current.prompt

  return (
    <MotionSurface id="exam.in-progress" className="contents">
      <div className="container max-w-3xl space-y-4 py-4" data-testid="exam-sitting">
        <PageHeader
          title={profileName || t('exam.sitting.title')}
          subtitle={t('exam.sitting.answered', { answered: answeredCount })}
          actions={
            <Button variant="secondary" onClick={() => setAidsOpen(true)}>
              <Accessibility className="me-1 size-4" aria-hidden />
              {t('exam.sitting.aids')}
            </Button>
          }
        />

        <Panel className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-faint">
              {current.sectionName}
            </span>
            <span className="text-xs text-secondary">
              {t('exam.sitting.question', { index: index + 1, total: questions.length })}
            </span>
            <span
              role="timer"
              aria-label={t('exam.sitting.timeLeft')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-base font-bold tabular-nums ${
                urgent
                  ? 'bg-rose-100 text-danger-text dark:bg-rose-950/60'
                  : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200'
              }`}
            >
              <Clock className="size-4" aria-hidden />
              {formatClock(remainingMs)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-faint">
            {saveState === 'saving' && <span>{t('exam.sitting.saving')}</span>}
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1 text-status-success-text">
                <Check className="size-3.5" aria-hidden /> {t('exam.sitting.saved')}
              </span>
            )}
            {saveState === 'failed' && (
              <span className="text-danger-text">{t('exam.sitting.saveFailed')}</span>
            )}
            <span>{t('exam.sitting.flagged', { count: flaggedCount })}</span>
          </div>

          <div
            ref={mapRef}
            role="tablist"
            aria-label={t('exam.sitting.title')}
            className="flex flex-wrap gap-1.5"
          >
            {questions.map((question, i) => {
              const answered = isAnswered(answers[question.cardId])
              const isFlagged = flagged.has(question.cardId)
              const isCurrent = i === index
              const locked =
                lockedSections.has(question.sectionId) && question.sectionId !== currentSection
              return (
                <button
                  key={question.cardId}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`${i + 1}${answered ? ', ✓' : ''}${isFlagged ? ', ⚑' : ''}`}
                  aria-disabled={locked || undefined}
                  disabled={locked}
                  tabIndex={isCurrent ? 0 : -1}
                  onClick={() => goTo(i)}
                  onKeyDown={(event) => {
                    const forward = arabicUi ? 'ArrowLeft' : 'ArrowRight'
                    const back = arabicUi ? 'ArrowRight' : 'ArrowLeft'
                    let next: number | null = null
                    if (event.key === forward) next = Math.min(questions.length - 1, i + 1)
                    else if (event.key === back) next = Math.max(0, i - 1)
                    else if (event.key === 'Home') next = 0
                    else if (event.key === 'End') next = questions.length - 1
                    if (next === null) return
                    event.preventDefault()
                    goTo(next)
                    const tabs =
                      event.currentTarget.parentElement?.querySelectorAll<HTMLElement>(
                        '[role="tab"]',
                      )
                    tabs?.[next]?.focus()
                  }}
                  style={{
                    minWidth: examRules.aids.MIN_TARGET_PX,
                    minHeight: examRules.aids.MIN_TARGET_PX,
                  }}
                  className={`relative rounded-xl text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-indigo-50 font-bold text-ac-text ring-2 ring-indigo-500 dark:bg-indigo-950/80 dark:text-indigo-300'
                      : locked
                        ? 'cursor-not-allowed bg-neutral-100 text-neutral-400 opacity-50 dark:bg-neutral-900'
                        : isFlagged
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-status-warning-text'
                          : answered
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-status-success-text'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-faint'
                  }`}
                >
                  {i + 1}
                  {isFlagged && <Flag className="absolute -top-1 end-0 size-3" aria-hidden />}
                </button>
              )
            })}
          </div>

          <p className="text-xs text-tertiary" data-testid="exam-map-summary">
            {t(mapSummary.key, mapSummary.params)}
          </p>

          {lockedSections.has(currentSection ?? '') && (
            <p className="inline-flex items-center gap-1.5 text-xs text-status-warning-text">
              <ShieldAlert className="size-3.5" aria-hidden />
              {t('exam.sitting.locked')}
            </p>
          )}
        </Panel>

        <Panel className="space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2 dark:border-(--hub-border)">
            <span className="text-xs font-semibold uppercase tracking-wide text-faint">
              {current.type}
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={`flex items-center gap-1 text-xs font-medium ${
                flagged.has(current.cardId)
                  ? 'text-status-warning-text'
                  : 'text-faint hover:text-secondary'
              }`}
            >
              <Flag className="size-3.5" aria-hidden />
              {flagged.has(current.cardId) ? t('exam.sitting.unflag') : t('exam.sitting.flag')}
            </button>
          </div>

          <div role="group" aria-label={groupLabel} data-testid="exam-question-group">
            <p
              className={`font-medium text-strong ${
                readingSupport ? 'text-lg leading-loose tracking-wide' : 'text-base leading-relaxed'
              }`}
            >
              <MathText text={promptText} />
            </p>
            {promptHasTashkeel && aidActive('tashkeel_display') && (
              <button
                type="button"
                onClick={() => setHideTashkeel((prev) => !prev)}
                className="mt-1 text-xs font-medium text-ac-text underline"
              >
                {hideTashkeel ? t('exam.sitting.tashkeelShow') : t('exam.sitting.tashkeelHide')}
              </button>
            )}
          </div>

          {current.options && current.options.length > 0 ? (
            <div
              className="space-y-2 pt-1"
              role="radiogroup"
              aria-label={plainMathText(current.prompt)}
            >
              {current.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                    answer?.value === optionIndex
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                      : 'border-neutral-200 hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-neutral-900/40'
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${current.cardId}`}
                    checked={answer?.value === optionIndex}
                    onChange={() => setAnswer(current.cardId, optionIndex)}
                    className="accent-indigo-500"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          ) : (
            <textarea
              value={typeof answer?.value === 'string' ? answer.value : ''}
              onChange={(event) => setAnswer(current.cardId, event.target.value)}
              rows={4}
              className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-(--hub-border) dark:bg-(--hub-panel)"
            />
          )}

          <div className="flex items-center justify-between border-t border-neutral-100 pt-4 dark:border-(--hub-border)">
            <Button
              variant="ghost"
              disabled={index === 0}
              onClick={() => goTo(Math.max(0, index - 1))}
            >
              <Back className="me-1 size-4" aria-hidden />
              {t('exam.sitting.prev')}
            </Button>
            <span className="text-xs text-faint">
              {t('exam.sitting.answered', { answered: answeredCount })}
            </span>
            <Button
              disabled={index >= questions.length - 1}
              onClick={() => goTo(Math.min(questions.length - 1, index + 1))}
            >
              {t('exam.sitting.next')}
              <Forward className="ms-1 size-4" aria-hidden />
            </Button>
          </div>

          {/* ARE-121 rule 3: submit sits at the end of the tab order, and the
              documented shortcut opens the same confirm rather than sending. */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4 dark:border-(--hub-border)">
            <p className="text-xs text-tertiary">{t('exam.sitting.keysHint')}</p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-tertiary">
                {t('exam.sitting.submitShortcut', { shortcut: SUBMIT_CONTROL.shortcut })}
              </span>
              <Button onClick={() => setConfirmOpen(true)} data-testid="exam-submit">
                <Send className="me-1 size-4" aria-hidden />
                {t('exam.sitting.submit')}
              </Button>
            </div>
          </div>
        </Panel>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          data-testid="exam-announcer-polite"
        >
          {polite}
        </div>
        <div
          aria-live="assertive"
          aria-atomic="true"
          className="sr-only"
          data-testid="exam-announcer-assertive"
        >
          {assertive}
        </div>

        <Sheet open={aidsOpen} onClose={() => setAidsOpen(false)} title={t('exam.sitting.aids')}>
          <p className="text-sm text-secondary">{t('exam.sitting.aidsHint')}</p>
          <ul className="mt-4 space-y-3">
            {AID_ROWS.map((row) => (
              <li key={row.aid} className="flex items-center justify-between gap-3">
                <label htmlFor={`exam-aid-${row.aid}`} className="text-sm">
                  {t(row.labelKey)}
                </label>
                <input
                  id={`exam-aid-${row.aid}`}
                  type="checkbox"
                  checked={aidActive(row.aid)}
                  onChange={() => toggleAid(row.aid)}
                  className="size-5 accent-indigo-500"
                />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-tertiary">{t('exam.sitting.aidsAlwaysOn')}</p>
          <p className="mt-1 text-xs text-tertiary">{t('exam.sitting.aidsExtraTime')}</p>
        </Sheet>

        <Sheet
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title={t('exam.sitting.confirmTitle')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                {t('exam.sitting.keepWorking')}
              </Button>
              <Button
                loading={submit.isPending}
                onClick={() => {
                  if (saveTimer.current) clearTimeout(saveTimer.current)
                  submittedRef.current = true
                  submit.mutate()
                }}
              >
                {t('exam.sitting.submit')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-secondary">{t('exam.sitting.submitConfirm')}</p>
          <p className="mt-2 text-sm text-tertiary">
            {t('exam.sitting.answered', { answered: answeredCount })} ·{' '}
            {t('exam.sitting.question', { index: index + 1, total: questions.length })}
          </p>
        </Sheet>
      </div>
    </MotionSurface>
  )
}
