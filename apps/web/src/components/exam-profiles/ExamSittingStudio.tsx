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
import { formatAppElapsed, formatAppPercent } from '@/lib/format'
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
  examKeyAction,
  mapStateSummary,
  navigationAnnouncement,
  resolveExamAids,
  submitControl,
  type ExamAid,
} from '@learning-hub/core/exam-sim/accessibility'
import {
  carriesTashkeel,
  tashkeelView,
  type TashkeelMode,
} from '@learning-hub/core/exam-sim/tashkeel'
import { timerView } from '@learning-hub/core/exam-sim/timing'
import * as examRules from '@learning-hub/core/exam-rules'
import type { ExamAnswerRecord, PaperScore } from '@learning-hub/core/exam-profiles'
import { plainMathText } from '@learning-hub/core/notation'
import { leaveFromTimestamps, oralSurfaceState } from '@learning-hub/core/exam-profiles'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { isSpeechAvailable, speak } from '@/lib/speech'
import { useStoredSetting } from '@/lib/settings-store'
import { readAidPrefs, writeAidPrefs } from '@/lib/exam-a11y-prefs'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { Sheet } from '@/ui/Sheet'
import { Toggle } from '@/ui/Toggle'
import { ExamReviewPanel } from './ExamReviewPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'
import './exam-profiles-lane-catalogs'
import { recorderOptions } from '@learning-hub/core/audio/recording-quality'
import { readStoredSetting } from '@/lib/settings-store'
import { trackEvent } from '@/lib/analytics'
import { bucketPercent } from '@learning-hub/core/telemetry'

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
  return formatAppElapsed(Math.max(0, Math.ceil(ms / 1000)))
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

/** What `/api/exam-attempts/[id]/integrity` returns, narrowed to what this screen reads. */
interface IntegrityResponse {
  mode: 'allow' | 'warn' | 'end'
  asksConsent: boolean
  disclosureVersion: string
  collected: string[]
  neverCollected: string[]
  statement: { required: boolean; text: string }
  consent: 'granted' | 'declined' | null
  summary: { leaves: number; totalAwayMs: number; longestAwayMs: number }
}

/** What `/api/exam-attempts/[id]/oral` returns. */
interface OralResponse {
  oralSectionIds: string[]
  defaultRubric: OralRubricView
  answers: OralAnswerView[]
  summary: { answers: number; marked: number; awaitingMark: number; averageFraction: number | null }
}

/**
 * True for a reply this screen can use as its oral answers.
 *
 * A reply without the section list is not one: `oral.oralSectionIds.includes` throws on it, and a
 * sitting that throws while drawing a question loses the paper the learner was answering. The guard
 * is a named predicate so the rule can be tested without booting the whole studio.
 */
export function isOralReply(data: unknown): data is OralResponse {
  const reply = data as Partial<OralResponse> | null | undefined
  return !!reply && Array.isArray(reply.oralSectionIds) && Array.isArray(reply.answers)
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
  // The two things this sitting grew: its integrity disclosure and its oral answers.
  // Both are read after mount rather than during render, so the sitting still renders
  // without them and a failed read leaves the screen exactly as it was before.
  const [integrity, setIntegrity] = useState<IntegrityResponse | null>(null)
  const [consentBusy, setConsentBusy] = useState(false)
  const [oral, setOral] = useState<OralResponse | null>(null)
  const [oralGradeError, setOralGradeError] = useState(false)
  /** Why the last oral save did not land: the sitting ran out of time, in the one case we can name. */
  const [oralSaveNotice, setOralSaveNotice] = useState<string | null>(null)
  const [oralDraft, setOralDraft] = useState<{
    transcript: string
    retention: 'keep' | 'after_grading' | 'days'
    recording: boolean
    hasTake: boolean
    saved: boolean
  }>({ transcript: '', retention: 'keep', recording: false, hasTake: false, saved: false })
  const [speechAvailable, setSpeechAvailable] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  /** Where this device keeps each take; the row stores the id, never the audio. */
  const takesRef = useRef<Map<number, string>>(new Map())
  const takeUrlsRef = useRef<Map<string, string>>(new Map())
  const leftAtRef = useRef<number | null>(null)
  /** The question on screen, for the handlers that were written before it was known. */
  const draftCardRef = useRef<number | null>(null)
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

  // The disclosure, read after mount: a failed read leaves the sitting exactly as it was before
  // this screen grew this responsibility.
  useEffect(() => {
    if (attemptId === null) return
    let cancelled = false
    apiGet<IntegrityResponse>(`/api/exam-attempts/${attemptId}/integrity`)
      .then((data) => {
        // A reply without the disclosure fields is not a disclosure: leave the sitting as it was.
        if (!cancelled && data && typeof data.mode === 'string') setIntegrity(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [attemptId])

  // The oral answers. Which sections are oral comes only from this read, so when it fails the
  // sitting cannot tell an oral question from a typed one: it says so (`oralFailed`) and offers a
  // retry, instead of drawing the typed box where the oral one belongs (#2565).
  const [oralFailed, setOralFailed] = useState<{ error: unknown } | null>(null)
  const [oralTry, setOralTry] = useState(0)
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void oralTry
    if (attemptId === null) return
    let cancelled = false
    setOralFailed(null)
    apiGet<OralResponse>(`/api/exam-attempts/${attemptId}/oral`)
      .then((data) => {
        if (cancelled) return
        // `oral.oralSectionIds.includes` below throws on a reply that has no such list.
        if (isOralReply(data)) setOral(data)
        else setOralFailed({ error: new Error('unusable oral reply') })
      })
      .catch((error: unknown) => {
        if (!cancelled) setOralFailed({ error })
      })
    return () => {
      cancelled = true
    }
  }, [attemptId, oralTry])

  useEffect(() => {
    setSpeechAvailable(isSpeechAvailable())
  }, [])

  /** Answer the disclosure. The server writes the decline too, and nothing else after it. */
  const answerConsent = async (granted: boolean) => {
    if (attemptId === null) return
    setConsentBusy(true)
    try {
      const res = await apiSend<{
        consent: 'granted' | 'declined' | null
        summary: IntegrityResponse['summary']
      }>(`/api/exam-attempts/${attemptId}/integrity`, 'POST', {
        consent: { granted, version: integrity?.disclosureVersion },
      })
      setIntegrity((prev) =>
        prev ? { ...prev, consent: res.consent, summary: res.summary } : prev,
      )
    } catch {
      /* the sheet stays up: an unanswered disclosure records nothing */
    } finally {
      setConsentBusy(false)
    }
  }

  // ARE-196: a leave counts once it is longer than the threshold, and the client's
  // decision is the core function so it is tested without a real focus change.
  useEffect(() => {
    if (!running || !integrity || integrity.consent !== 'granted' || integrity.mode === 'allow')
      return
    if (attemptId === null) return
    const send = (durationMs: number) => {
      void apiSend<{ summary: IntegrityResponse['summary'] }>(
        `/api/exam-attempts/${attemptId}/integrity`,
        'POST',
        { events: [{ kind: 'leave', durationMs }] },
      )
        .then((res) => {
          if (res?.summary)
            setIntegrity((prev) => (prev ? { ...prev, summary: res.summary } : prev))
        })
        .catch(() => {})
    }
    const leave = () => {
      if (leftAtRef.current === null) leftAtRef.current = Date.now()
    }
    const back = () => {
      const leftAt = leftAtRef.current
      leftAtRef.current = null
      if (leftAt === null) return
      const decided = leaveFromTimestamps({ leftAtMs: leftAt, returnedAtMs: Date.now() })
      if (decided.counts) send(decided.durationMs)
    }
    const onVisibility = () => (document.visibilityState === 'hidden' ? leave() : back())
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', leave)
    window.addEventListener('focus', back)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', back)
    }
  }, [running, integrity, attemptId])

  const startRecording = async () => {
    const cardId = draftCardRef.current
    if (
      cardId === null ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // An oral take is listened back to and may be re-encoded, so it records at the quality the
      // person chose rather than at whatever the browser defaults to.
      const recorder = new MediaRecorder(
        stream,
        recorderOptions(readStoredSetting<string>('audio.recording-quality')),
      )
      const chunks: Blob[] = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop())
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
        const ref = `oral/${attemptId ?? 0}/${cardId}`
        takeUrlsRef.current.set(ref, URL.createObjectURL(blob))
        takesRef.current.set(cardId, ref)
        setOralDraft((prev) => ({ ...prev, recording: false, hasTake: true, saved: false }))
      }
      recorderRef.current = recorder
      recorder.start()
      setOralDraft((prev) => ({ ...prev, recording: true, saved: false }))
    } catch {
      /* no microphone: the learner types instead, and the panel already says so */
    }
  }

  const stopRecording = () => {
    recorderRef.current?.stop()
    recorderRef.current = null
  }

  /** Save this question's oral answer. A take is a reference; the audio stays on the device. */
  const saveOralAnswer = async () => {
    if (attemptId === null || !current) return
    const mediaRef = takesRef.current.get(current.cardId) ?? null
    const transcript = oralDraft.transcript.trim()
    if (mediaRef === null && transcript === '') return
    const kind: 'recording' | 'transcript' = mediaRef ? 'recording' : 'transcript'
    try {
      const res = await apiSend<{ summary: OralResponse['summary'] }>(
        `/api/exam-attempts/${attemptId}/oral`,
        'POST',
        {
          action: 'answer',
          cardId: current.cardId,
          sectionId: current.sectionId,
          kind,
          transcript,
          ...(mediaRef ? { mediaRef } : {}),
          retention: { kind: oralDraft.retention },
        },
      )
      const cardId = current.cardId
      const sectionId = current.sectionId
      setOralDraft((prev) => ({ ...prev, saved: true }))
      setOralSaveNotice(null)
      setOral((prev) =>
        prev
          ? {
              ...prev,
              summary: res.summary,
              answers: [
                ...prev.answers.filter((row) => row.cardId !== cardId),
                {
                  cardId,
                  sectionId,
                  kind,
                  transcript,
                  mediaRef,
                  durationMs: null,
                  retention: { kind: oralDraft.retention },
                  mark: null,
                  graderId: null,
                  comment: '',
                  mediaDeletedAt: null,
                },
              ],
            }
          : prev,
      )
    } catch (err) {
      // The box keeps what was typed: a save that failed must not look saved. When the sitting has
      // run out of time the learner has to hear it - a silent failure at that moment reads as a
      // lost answer with no reason, which is worse than the refusal itself.
      const key = oralSaveNoticeKey(err instanceof HubApiError ? err.code : undefined)
      setOralSaveNotice(key ? t(key) : null)
    }
  }

  /** Mark one oral answer against the rubric. Server-side arithmetic, stored with its rubric. */
  const gradeOralAnswer = async (
    cardId: number,
    picks: Array<{ criterionId: string; levelId: string; comment?: string }>,
    comment: string,
  ) => {
    if (attemptId === null || !oral) return
    try {
      const res = await apiSend<{ mark: OralAnswerView['mark']; summary: OralResponse['summary'] }>(
        `/api/exam-attempts/${attemptId}/oral`,
        'POST',
        { action: 'grade', cardId, rubric: oral.defaultRubric, picks, comment },
      )
      setOral((prev) =>
        prev
          ? {
              ...prev,
              summary: res.summary,
              answers: prev.answers.map((row) =>
                row.cardId === cardId ? { ...row, mark: res.mark, comment } : row,
              ),
            }
          : prev,
      )
    } catch {
      // The mark was not recorded. Say so: the panel would otherwise keep showing the
      // previous mark, and the grader would read that as their own decision.
      setOralGradeError(true)
    }
  }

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
      // One sitting, one event: the question count and the score as a band, because a raw percentage
      // here would be a row about one person's paper rather than a pass rate.
      void trackEvent('exam.submitted', '/exam/sitting', {
        questions: res.lines.length,
        scoreBucket: bucketPercent(res.attempt.score.fraction * 100),
      })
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
      if (!saveTimer.current) return
      clearTimeout(saveTimer.current)
      saveTimer.current = null
      // Navigation must not discard the last stretch of typing: the debounce is flushed on
      // the way out instead of only cancelled, so the save that was waiting still goes.
      saveRef.current(decorate(Object.values(answersRef.current)))
    },
    [decorate],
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

  // The oral answer this question already has, loaded into the box when it is opened.
  const draftSectionId = current?.sectionId ?? null
  draftCardRef.current = currentCardId
  useEffect(() => {
    if (!oral || currentCardId === null || draftSectionId === null) return
    if (!oral.oralSectionIds.includes(draftSectionId)) return
    const stored = oral.answers.find((row) => row.cardId === currentCardId)
    const kind = stored?.retention?.kind
    setOralDraft({
      transcript: stored?.transcript ?? '',
      retention: kind === 'after_grading' ? 'after_grading' : kind === 'days' ? 'days' : 'keep',
      recording: false,
      hasTake: Boolean(stored?.mediaRef) || takesRef.current.has(currentCardId),
      saved: Boolean(stored),
    })
  }, [oral, currentCardId, draftSectionId])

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
      <div className="container max-w-3xl px-4 space-y-6 py-6">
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
                    prefetch={false}
                    href={`/exam-sim/sitting?attempt=${sitting.attemptId}`}
                    className="font-medium text-ac-text underline"
                  >
                    {t('exam.sitting.recentReview', { id: sitting.attemptId })}
                  </Link>
                  <span className="tabular-nums text-tertiary">
                    {sitting.day}
                    {sitting.fraction === null ? '' : ` · ${formatAppPercent(sitting.fraction)}`}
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
      <div className="container max-w-3xl px-4 space-y-4 py-6" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (sittingQ.isError || !sitting) {
    return (
      <div className="container max-w-3xl px-4 space-y-6 py-6">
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
  const finalScore: PaperScore | null = result?.attempt?.score ?? sitting.attempt.score
  const closed = !running

  if (closed) {
    const bandName = result
      ? arabicUi
        ? (result.attempt?.bandNameAr ?? result.attempt?.bandNameEn)
        : (result.attempt?.bandNameEn ?? result.attempt?.bandNameAr)
      : arabicUi
        ? (sitting.attempt.bandNameAr ?? sitting.attempt.bandNameEn)
        : (sitting.attempt.bandNameEn ?? sitting.attempt.bandNameAr)
    const passed = result ? result.attempt?.passed : sitting.attempt.passed
    const percent = finalScore ? Math.round(finalScore.fraction * 100) : 0
    const late = result?.excludedCardIds?.length ?? 0
    const perSection = finalScore?.perSection ?? []

    return (
      <div className="container max-w-3xl px-4 space-y-5 py-6" data-testid="exam-result">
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
          {(() => {
            const passText =
              passed === null
                ? t('exam.result.noPassRule')
                : passed
                  ? t('exam.result.passed')
                  : t('exam.result.failed')
            // A band such as "Pass" already says it; do not print "Band: Pass" and then "Passed".
            const bandCarriesPass =
              !!bandName && bandName.toLowerCase().startsWith(passText.toLowerCase().slice(0, 4))
            return bandCarriesPass ? null : <div className="text-sm font-medium">{passText}</div>
          })()}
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
                    · {formatAppPercent(line.fraction)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {attemptId !== null && <ExamReviewPanel attemptId={attemptId} />}

        {oral && oral.answers.length > 0 && (
          <>
            <OralGradingPanel
              answers={oral.answers}
              rubric={oral.defaultRubric}
              sectionName={sectionName}
              onGrade={(cardId, picks, comment) => void gradeOralAnswer(cardId, picks, comment)}
            />
            {oralGradeError && (
              <p role="alert" className="text-sm text-status-danger-text">
                {t('exam.oral.grading.failed')}
              </p>
            )}
          </>
        )}

        {integrity && integrity.mode !== 'allow' && (
          <IntegrityNotice consent={integrity.consent} summary={integrity.summary} />
        )}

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
      <div className="container max-w-3xl px-4 space-y-6 py-6">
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
      <div className="container max-w-3xl px-4 space-y-4 py-4" data-testid="exam-sitting">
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

        {integrity?.asksConsent && integrity.consent === null && (
          <IntegrityConsentSheet
            disclosure={{
              mode: integrity.mode,
              collected: integrity.collected,
              neverCollected: integrity.neverCollected,
              statement: integrity.statement,
            }}
            busy={consentBusy}
            onAnswer={(granted) => void answerConsent(granted)}
          />
        )}

        {integrity && integrity.mode !== 'allow' && (
          <IntegrityNotice consent={integrity.consent} summary={integrity.summary} />
        )}

        {oralFailed && !oral && (
          <LocalizedLoadFailure
            error={oralFailed.error}
            what={t('failure.what.oralAnswers')}
            onRetry={() => setOralTry((n) => n + 1)}
          />
        )}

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
              <span role="alert" className="text-danger-text">
                {t('exam.sitting.saveFailed')}
              </span>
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

          {oral && oral.oralSectionIds.includes(current.sectionId) && (
            <OralAnswerBox
              question={{ cardId: current.cardId, prompt: current.prompt }}
              state={oralSurfaceState({
                speechAvailable,
                recording: oralDraft.recording,
                hasTake: oralDraft.hasTake,
                hasTranscript: oralDraft.transcript.trim() !== '',
              })}
              transcript={oralDraft.transcript}
              retention={oralDraft.retention}
              mediaAvailable={oralDraft.hasTake}
              saved={oralDraft.saved}
              notice={oralSaveNotice}
              onStart={() => void startRecording()}
              onStop={stopRecording}
              onTranscript={(value) =>
                setOralDraft((prev) => ({ ...prev, transcript: value, saved: false }))
              }
              onRetention={(value) =>
                setOralDraft((prev) => ({ ...prev, retention: value, saved: false }))
              }
              onSave={() => void saveOralAnswer()}
              onSpeak={() => {
                if (arabicUi) speak(current.prompt, 'ar-EG')
                else speak(current.prompt, 'en-US')
              }}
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
              <li key={row.aid}>
                {/* The app's own switch, so the control sits with its label and is styled in dark. */}
                <Toggle
                  label={t(row.labelKey)}
                  checked={aidActive(row.aid)}
                  onChange={() => toggleAid(row.aid)}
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

// ── Integrity: the disclosure, the consent, and the counts ──────────────────
//
// Spec 24/18 ARE-196 to ARE-202 and 24/72 ARE-540 to ARE-543. The sheet lists
// what this sitting records and, in the same breath, what it never records, so
// the two lists cannot drift: both come from `integrity.ts`. Nothing is
// recorded before the learner answers it, and a decline writes nothing but the
// decline itself, which the sitting then states in plain words.

export interface IntegrityDisclosureView {
  mode: 'allow' | 'warn' | 'end'
  collected: string[]
  neverCollected: string[]
  statement: { required: boolean; text: string }
}

/** The pre-start disclosure and its two answers (ARE-540, ARE-541). */
export function IntegrityConsentSheet({
  disclosure,
  busy,
  onAnswer,
}: {
  disclosure: IntegrityDisclosureView
  busy: boolean
  onAnswer: (granted: boolean) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div
      className="space-y-4 rounded-2xl border border-neutral-200 bg-(--glass-bg) p-5 dark:border-(--hub-border)"
      data-testid="exam-integrity-sheet"
    >
      <div>
        <h2 className="text-base font-semibold text-strong">{t('exam.integrity.sheet.title')}</h2>
        <p className="mt-1 text-sm text-secondary">
          {t(
            disclosure.mode === 'end'
              ? 'exam.integrity.mode.end'
              : disclosure.mode === 'warn'
                ? 'exam.integrity.mode.warn'
                : 'exam.integrity.mode.allow',
          )}
        </p>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">
          {t('exam.integrity.sheet.collectedTitle')}
        </h3>
        <ul className="mt-1 list-disc ps-5 text-sm text-secondary">
          {disclosure.collected.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">
          {t('exam.integrity.sheet.neverTitle')}
        </h3>
        <ul
          className="mt-1 list-disc ps-5 text-sm text-secondary"
          data-testid="exam-integrity-never"
        >
          {disclosure.neverCollected.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </div>

      {disclosure.statement.required && (
        <p className="rounded-lg bg-neutral-50 p-3 text-sm text-secondary dark:bg-neutral-900/60">
          {disclosure.statement.text || t('exam.integrity.statement.default')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => onAnswer(true)} loading={busy}>
          {t('exam.integrity.consent.agree')}
        </Button>
        <Button variant="ghost" onClick={() => onAnswer(false)} disabled={busy}>
          {t('exam.integrity.consent.decline')}
        </Button>
      </div>
      <p className="text-xs text-tertiary">{t('exam.integrity.sheet.noPressure')}</p>
    </div>
  )
}

/** What the sitting says about its own signals once the learner has answered. */
export function IntegrityNotice({
  consent,
  summary,
}: {
  consent: 'granted' | 'declined' | null
  summary: { leaves: number; totalAwayMs: number } | null
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  if (consent === 'declined') {
    return (
      <p
        className="rounded-xl bg-neutral-50 px-3 py-2 text-xs text-secondary dark:bg-neutral-900/60"
        data-testid="exam-integrity-notice"
      >
        {t('exam.integrity.declinedNotice')}
      </p>
    )
  }
  if (consent !== 'granted') return null
  return (
    <p
      className="rounded-xl bg-neutral-50 px-3 py-2 text-xs text-secondary dark:bg-neutral-900/60"
      data-testid="exam-integrity-notice"
    >
      {t('exam.integrity.notice.recording', { count: summary?.leaves ?? 0 })} ·{' '}
      {t('exam.integrity.signalsNotProof')}
    </p>
  )
}

// ── Oral answers: the recorder, the transcript, and the rubric ──────────────
//
// Spec 24/15 ARE-174, ARE-177, ARE-178, ARE-181. The recorder starts only when
// the learner presses start and never stops itself on silence (rule 4). When the
// browser has no speech at all, the panel says so and the learner types instead
// (rule 3). The rubric is filled by a person next to the answer, one level per
// criterion, and an unmarked criterion is left missing rather than scored zero.

export interface OralAnswerView {
  cardId: number
  sectionId: string
  kind: string
  transcript: string
  mediaRef: string | null
  durationMs: number | null
  retention: { kind: string; days?: number }
  mark: {
    total: number
    maximum: number
    fraction: number | null
    missing: string[]
    picks: Array<{ criterionId: string; levelId: string; points: number; comment: string }>
  } | null
  graderId: string | null
  comment: string
  mediaDeletedAt: string | null
}

export interface OralRubricView {
  id: string
  titleEn: string
  titleAr: string
  criteria: Array<{
    id: string
    labelEn: string
    labelAr: string
    weight: number
    levels: Array<{ id: string; labelEn: string; labelAr: string; fraction: number }>
  }>
}

const RETENTION_OPTIONS: ReadonlyArray<{
  kind: 'keep' | 'after_grading' | 'days'
  labelKey: string
}> = [
  { kind: 'keep', labelKey: 'exam.oral.retention.keep' },
  { kind: 'after_grading', labelKey: 'exam.oral.retention.afterGrading' },
]

/** The answer box for one question of an oral section. */
/**
 * The message a failed oral save shows, from the error code the route answered with.
 *
 * `sitting_expired` and `sitting_closed` are different states and say different things: a learner
 * who ran out of time needs to hear that, and "this sitting is over" is the answer for every other
 * closed case. An unmapped code returns null, and the box keeps what was typed without a claim.
 */
export function oralSaveNoticeKey(code: string | undefined): string | null {
  if (code === 'sitting_expired') return 'exam.sitting.deadlinePassed'
  return null
}

export function OralAnswerBox({
  question,
  state,
  transcript,
  retention,
  mediaAvailable,
  saved,
  notice,
  onStart,
  onStop,
  onTranscript,
  onRetention,
  onSave,
  onSpeak,
}: {
  question: { cardId: number; prompt: string }
  state: 'unavailable' | 'idle' | 'recording' | 'recorded' | 'typed'
  transcript: string
  retention: 'keep' | 'after_grading' | 'days'
  mediaAvailable: boolean
  saved: boolean
  /** Why the last save did not land, when it did not. Rendered above the controls. */
  notice?: string | null
  onStart: () => void
  onStop: () => void
  onTranscript: (value: string) => void
  onRetention: (value: 'keep' | 'after_grading' | 'days') => void
  onSave: () => void
  onSpeak: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div
      className="space-y-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
      data-testid="exam-oral-answer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-faint">
          {t('exam.oral.title')}
        </span>
        <Button variant="ghost" onClick={onSpeak} disabled={state === 'unavailable'}>
          {t('exam.oral.speakQuestion')}
        </Button>
      </div>

      {notice ? (
        <p className="text-sm text-status-danger-text" role="status" data-testid="exam-oral-notice">
          {notice}
        </p>
      ) : null}

      {state === 'unavailable' ? (
        <p className="text-sm text-secondary" data-testid="exam-oral-unavailable">
          {t('exam.oral.unavailable')}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {state === 'recording' ? (
            <Button variant="secondary" onClick={onStop}>
              {t('exam.oral.stop')}
            </Button>
          ) : (
            <Button variant="secondary" onClick={onStart}>
              {state === 'recorded' ? t('exam.oral.rerecord') : t('exam.oral.record')}
            </Button>
          )}
          <span className="text-xs text-tertiary">
            {state === 'recording'
              ? t('exam.oral.state.recording')
              : state === 'recorded'
                ? t('exam.oral.state.recorded')
                : t('exam.oral.state.idle')}
          </span>
          {mediaAvailable && (
            <span className="text-xs text-status-success-text">{t('exam.oral.playable')}</span>
          )}
        </div>
      )}

      <label className="block text-xs text-tertiary">
        {t('exam.oral.transcript')}
        <textarea
          value={transcript}
          onChange={(event) => onTranscript(event.target.value)}
          rows={3}
          className="mt-1 w-full rounded-lg border border-neutral-300 bg-white p-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-(--hub-border) dark:bg-(--hub-panel)"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-tertiary">{t('exam.oral.retention.title')}</span>
        {RETENTION_OPTIONS.map((option) => (
          <button
            key={option.kind}
            type="button"
            onClick={() => onRetention(option.kind)}
            aria-pressed={retention === option.kind}
            className={`rounded-full px-3 py-1 font-medium ${
              retention === option.kind
                ? 'bg-indigo-50 text-ac-text ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'bg-neutral-100 text-secondary dark:bg-neutral-800'
            }`}
          >
            {t(option.labelKey)}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={onSave} disabled={state === 'recording'}>
          {t('exam.oral.save')}
        </Button>
        {saved && (
          <span className="text-xs text-status-success-text" data-testid="exam-oral-saved">
            {t('exam.oral.saved')}
          </span>
        )}
        <span className="text-xs text-tertiary">
          {t('exam.oral.neverAudio', { id: question.cardId })}
        </span>
      </div>
    </div>
  )
}

/** The grader's surface: the answer beside the rubric, one level per criterion. */
export function OralGradingPanel({
  answers,
  rubric,
  sectionName,
  onGrade,
}: {
  answers: OralAnswerView[]
  rubric: OralRubricView
  sectionName: (id: string) => string
  onGrade: (
    cardId: number,
    picks: Array<{ criterionId: string; levelId: string; comment?: string }>,
    comment: string,
  ) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabic = locale.startsWith('ar')
  const [picks, setPicks] = useState<Record<number, Record<string, string>>>({})
  const [comments, setComments] = useState<Record<number, string>>({})
  if (answers.length === 0) return null
  const marked = answers.filter((a) => a.mark && a.mark.missing.length === 0).length
  return (
    <Panel className="space-y-4 p-5" data-testid="exam-oral-grading">
      <div>
        <h2 className="text-sm font-semibold text-strong">{t('exam.oral.grading.title')}</h2>
        <p className="text-xs text-tertiary">
          {t('exam.oral.grading.summary', { marked, total: answers.length })}
        </p>
      </div>
      <ul className="space-y-4">
        {answers.map((answer) => {
          const chosen = picks[answer.cardId] ?? {}
          return (
            <li
              key={answer.cardId}
              className="space-y-2 border-t border-neutral-100 pt-3 dark:border-(--hub-border)"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tertiary">
                <span>{sectionName(answer.sectionId)}</span>
                <span>{t('exam.oral.grading.question', { id: answer.cardId })}</span>
              </div>
              <p className="text-sm text-secondary">
                {answer.transcript || t('exam.oral.grading.noTranscript')}
              </p>
              {answer.mediaDeletedAt ? (
                <p className="text-xs text-tertiary" data-testid="exam-oral-media-gone">
                  {t('exam.oral.grading.mediaGone')}
                </p>
              ) : answer.mediaRef ? (
                <p className="text-xs text-tertiary">{t('exam.oral.grading.mediaHere')}</p>
              ) : null}
              <div className="grid gap-2 sm:grid-cols-2">
                {rubric.criteria.map((criterion) => (
                  <label key={criterion.id} className="block text-xs text-tertiary">
                    {arabic ? criterion.labelAr || criterion.labelEn : criterion.labelEn}
                    <select
                      value={chosen[criterion.id] ?? ''}
                      onChange={(event) =>
                        setPicks((prev) => ({
                          ...prev,
                          [answer.cardId]: {
                            ...(prev[answer.cardId] ?? {}),
                            [criterion.id]: event.target.value,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-neutral-300 bg-white p-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                    >
                      <option value="">{t('exam.oral.grading.choose')}</option>
                      {criterion.levels.map((level) => (
                        <option key={level.id} value={level.id}>
                          {arabic ? level.labelAr || level.labelEn : level.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label className="block text-xs text-tertiary">
                {t('exam.oral.grading.comment')}
                <input
                  value={comments[answer.cardId] ?? ''}
                  onChange={(event) =>
                    setComments((prev) => ({ ...prev, [answer.cardId]: event.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white p-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  onClick={() =>
                    onGrade(
                      answer.cardId,
                      Object.entries(chosen)
                        .filter(([, levelId]) => levelId !== '')
                        .map(([criterionId, levelId]) => ({
                          criterionId,
                          levelId,
                          comment: comments[answer.cardId] ?? '',
                        })),
                      comments[answer.cardId] ?? '',
                    )
                  }
                >
                  {t('exam.oral.grading.save')}
                </Button>
                {answer.mark && (
                  <span className="text-xs text-secondary" data-testid="exam-oral-mark">
                    {t('exam.oral.grading.mark', {
                      points: Math.round(answer.mark.total * 100) / 100,
                      max: Math.round(answer.mark.maximum * 100) / 100,
                    })}
                    {answer.mark.missing.length > 0
                      ? ` · ${t('exam.oral.grading.incomplete')}`
                      : ''}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-tertiary">{t('exam.oral.grading.notAutomatic')}</p>
    </Panel>
  )
}
