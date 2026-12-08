'use client'

import { HighlightLinkRow, ManualHighlightForm } from '@/components/reading/HighlightLinks'
import React from 'react'

/**
 * Reading Studio — Incremental Reading + Guided SQ3R Mode + Multi-Format Ingestion:
 * - Ingest PDF, EPUB, Markdown/TXT files, Web Article URLs, YouTube transcripts,
 *   or pasted Markdown via a calm `@/ui` Sheet (zero `window.prompt`/`window.alert`)
 * - Real SQLite highlight IDs in the triage queue (`keep` / `discard` / `→ cards`)
 * - Full SQ3R workflow (Survey → Question → Read → Recite → Review → 1-click FSRS cards)
 *
 * CLIENT component — uses `@/lib/transport` and `<Markdown>` exclusively (Hard Rules #1, #11).
 */
import Link from 'next/link'
import { formatAppNumber } from '@/lib/format'
import { localizedRecovery } from '@/lib/localized-failure'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Highlighter,
  Columns2,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react'
import { readingGlossList } from '@/lib/reading-gloss'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'
import { ReadingTypographyPanel } from '@/components/reading/ReadingTypographyPanel'
import { useKeepScreenOn } from '@/components/reading/use-keep-screen-on'
import { ReadingEmptyState } from '@/components/reading/ReadingEmptyState'
import { useReadingAppearance } from '@/components/reading/use-reading-appearance'
import { ReadingDeviceData } from '@/components/reading/ReadingDeviceData'

import {
  IDLE_ANSWER_TIMEOUT_MS,
  noteReaderActivity,
  readingSessionSummary,
  resolveReadingGap,
  startReadingSession,
  tickReadingSession,
  focusLockSuppressesIdle,
} from '@learning-hub/core/reading-session'
import { type IdleClassification } from '@learning-hub/core/tasks/idle'
import type { ReadingSession } from '@learning-hub/core/reading-session'
import {
  COVERAGE_ZONE_HIGH,
  COVERAGE_ZONE_LOW,
  PROMOTION_MIN_DAYS,
  PROMOTION_MIN_ENCOUNTERS,
  tokenizeText,
} from '@learning-hub/core/exposure'
import { YOUTUBE_SECTION_SECONDS } from '@learning-hub/core/ingest'
import { useAiStatus } from '@/components/TransportPanel'
import { CardMinerSheet } from '@/components/CardMinerSheet'
import { IdleClassifyDialog } from '@/components/tasks/IdleClassifyDialog'
import { useReaderActivity } from '@/lib/reading-activity'
import { useLibrarySources } from '@/lib/reading-library-query'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend, apiUpload } from '@/lib/transport'
import { loadCachedRead, type CachedReadState } from '@/lib/offline-reads'
import { StaleDataNotice } from '@/components/ui/stale-data-notice'
import { Badge, Button, PageHeader, Sheet, Slider } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { Markdown } from '@/ui/Markdown'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'
import { queryKeys } from '@/lib/query-keys'
import { ReadingLibraryPanel } from '@/components/reading/ReadingLibraryPanel'
import { LibraryProgressPanel } from '@/components/reading/LibraryProgressPanel'
import { ReadingPrivacyPanel } from '@/components/reading/ReadingPrivacyPanel'
import { EpubImportCheck } from '@/components/reading/EpubImportCheck'
import { ReadingSourceTools } from '@/components/reading/ReadingSourceTools'
import { SourceTrashPanel } from '@/components/reading/SourceTrashPanel'
import { GuestSessionBar } from '@/components/reading/GuestSessionBar'
import {
  libraryRequestUrl,
  mergeLibraryPages,
  normalizeLibraryScope,
  type LibraryScope,
  type LibraryPage,
} from '@/lib/reading-library-state'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure } from '@/lib/write-failure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import { useDirectionParam, useSourceParam } from '@/lib/direction-preview'
import { ReadingDirections } from '@/components/reading/ReadingDirections'
import { useConfirm } from '@/components/ui/use-confirm'

interface Source {
  id: number
  kind: string
  title: string
  url?: string | null
  content: string
  priority: number
  position: number
  status: string
}

interface Highlight {
  id: number
  sourceId: number
  text: string
  triaged: number
  strength: number
  note?: string | null
  cardId?: number | null
}

interface Fragment {
  text: string
  nextPosition: number
  done: boolean
  words: number
}

interface Sq3rQuestion {
  id: string
  question: string
  answer: string
  cardId?: number
}

interface Sq3rSession {
  id: number
  sourceId: number
  surveyHeadings: string[]
  questions: Sq3rQuestion[]
  reciteNotes: string
  completedSteps: ('survey' | 'question' | 'read' | 'recite' | 'review')[]
  updatedAt: string
}

type IngestTab = 'file' | 'url' | 'youtube' | 'markdown'
type StudyMode = 'incremental' | 'sq3r' | 'exposure'
type Sq3rStep = 'survey' | 'question' | 'read' | 'recite' | 'review'

function manualGhostHint(
  mode: 'define' | 'simplify' | 'flashcard',
  selected: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const quote = selected.trim()
    ? `"${selected.trim().slice(0, 120)}…"`
    : t('l6rs.ghost.theFragment')
  switch (mode) {
    case 'define':
      return t('l6rs.ghost.define', { quote })
    case 'simplify':
      return t('l6rs.ghost.simplify', { quote })
    case 'flashcard':
      return t('l6rs.ghost.flashcard', { quote })
  }
}

/** Response of GET /api/reading/exposure (+ coverage from POST action 'analyze'). */
type ExposureLedger = {
  ok: boolean
  words: Array<{
    normalized: string
    sampleToken: string
    encounterCount: number
    distinctDays: number
    eligibleForPromotion: boolean
    isAlreadyCard: boolean
  }>
  coverageAnalysis?: {
    totalTokens: number
    knownCount: number
    coveragePercent: number
    zone: 'optimal' | 'frustration' | 'effortless'
    unknownTokens: Array<{ token: string; count: number }>
  } | null
}

export default function ReadingPage() {
  const { ask, confirmDialog } = useConfirm()
  // The stored first-reading choice reaches this surface: text size, contrast and motion.
  useReadingAppearance()
  const qc = useQueryClient()
  const { data: aiStatus } = useAiStatus()
  const manual = aiStatus?.configured === false

  // Reading session idle handling (spec 18.70, IDG-002/003): the session runs while the studio
  // is open, the in-page activity signal feeds it (the OS idle reader is Windows-only), and the
  // shared idle dialog — reused read-only, no tasks-file edits — asks about real gaps on return.
  const locale = useStoredSetting<string>('language.locale')
  const { t: tIdle } = useAppTranslator(locale)
  const [readingSession, setReadingSession] = useState<ReadingSession | null>(null)
  const [idlePrompt, setIdlePrompt] = useState<IdleClassification | null>(null)
  const sessionRef = useRef<ReadingSession | null>(null)
  sessionRef.current = readingSession
  // The Max Focus lock suppresses the idle question (rule 5); same query key as the notifier.
  const focusLock = useQuery({
    queryKey: ['focus-max-lock'],
    queryFn: () =>
      apiGet<{ ok: boolean; lock: { active: boolean; mode: string } | null }>('/api/focus/max'),
    refetchInterval: 30_000,
  })
  // A lock read that has not answered is not evidence that no lock is on. Until it answers the
  // session is treated as protected, so a failed read never asks the idle question in a session
  // the learner asked Max Focus to protect. See `focusLockSuppressesIdle`.
  const maxFocusActive = focusLockSuppressesIdle(focusLock.data?.lock, focusLock.status)
  useEffect(() => {
    setReadingSession(startReadingSession(new Date()))
  }, [])
  useReaderActivity(
    useCallback(() => {
      const s = sessionRef.current
      if (!s) return
      if (s.pending) {
        // The question was left open via "Later"; the next activity raises it again (rule 4).
        setIdlePrompt(s.pending.classification)
        return
      }
      const res = noteReaderActivity(s, new Date(), { maxFocusActive })
      if (res.session !== s) setReadingSession(res.session)
      if (res.prompted) setIdlePrompt(res.prompted)
    }, [maxFocusActive]),
  )
  // The 30-minute unanswered timeout (rule 6) advances on a slow tick.
  useEffect(() => {
    const timer = setInterval(() => {
      const s = sessionRef.current
      if (!s) return
      const next = tickReadingSession(s, new Date())
      if (next !== s) setReadingSession(next)
    }, 30_000)
    return () => clearInterval(timer)
  }, [])
  const idleSummary = readingSession ? readingSessionSummary(readingSession) : null

  const [libraryScope, setLibraryScope] = useState<LibraryScope>({
    query: '',
    kind: 'all',
    status: 'all',
  })
  const [titleQuery, setTitleQuery] = useState('')
  useEffect(() => {
    const timer = setTimeout(
      () => setLibraryScope((scope) => ({ ...scope, query: titleQuery })),
      250,
    )
    return () => clearTimeout(timer)
  }, [titleQuery])
  const normalizedScope = normalizeLibraryScope(libraryScope)
  const libraryKey = [
    'sources',
    'library',
    normalizedScope.query,
    normalizedScope.kind,
    normalizedScope.status,
  ]
  // The source list reads through the offline-aware cache (ODN-008): a failed call shows the last
  // good first page with its age above the list, instead of an empty screen or a silent old list.
  const [libraryRead, setLibraryRead] = useState<CachedReadState<LibraryPage<Source>> | null>(null)
  const library = useInfiniteQuery<LibraryPage<Source>>({
    queryKey: libraryKey,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const read = await loadCachedRead<LibraryPage<Source>>(
        libraryRequestUrl(normalizedScope, pageParam as number),
      )
      if (read.status === 'failed') throw read.error
      if (!('data' in read)) throw new Error('loadCachedRead resolved without data')
      if ((pageParam as number) === 0) setLibraryRead(read)
      return read.data
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextOffset : undefined),
  })
  const librarySources = mergeLibraryPages(library.data?.pages ?? [])
  // The progress and privacy panels want the whole library, not the filtered page the shelf shows,
  // so they share this one read instead of each asking for the same list (#2373).
  const libraryAll = useLibrarySources()
  const refreshLibrary = () => {
    void qc.resetQueries({ queryKey: libraryKey, exact: true })
  }

  const [activeId, setActiveId] = useState<number | null>(null)
  // `?source=<id>` opens the shelf on that source, so a reading session can be linked to.
  const linkedSource = useSourceParam()
  useEffect(() => {
    if (linkedSource !== null) setActiveId(linkedSource)
  }, [linkedSource])
  const [studyMode, setStudyMode] = useState<StudyMode>('incremental')
  const [sq3rStep, setSq3rStep] = useState<Sq3rStep>('survey')
  const [peekDuringRecite, setPeekDuringRecite] = useState(false)

  // Add Source Sheet state
  const [ingestOpen, setIngestOpen] = useState(false)
  const [ingestTab, setIngestTab] = useState<IngestTab>('file')
  const [urlInput, setUrlInput] = useState('')
  const [titleInput, setTitleInput] = useState('')
  const [markdownInput, setMarkdownInput] = useState('')
  const [priorityInput, setPriorityInput] = useState(50)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  // GSAP reveal ref for the reading-queue sidebar (see the aside below).
  const queueRevealRef = useGsapReveal<HTMLElement>()

  const {
    data: detail,
    isPending: detailPending,
    isError: detailFailed,
    error: detailError,
    refetch: refetchDetail,
  } = useQuery<{
    source: Source
    highlights: Highlight[]
    fragment: Fragment
  }>({
    queryKey: ['source', activeId],
    queryFn: () =>
      apiGet<{ source: Source; highlights: Highlight[]; fragment: Fragment }>(
        `/api/reading/${activeId}`,
      ),
    enabled: Boolean(activeId),
  })

  const sq3rQuery = useQuery<{ ok: boolean; session: Sq3rSession }>({
    queryKey: ['sq3r', activeId],
    queryFn: () =>
      apiGet<{ ok: boolean; session: Sq3rSession }>(`/api/reading/sq3r?sourceId=${activeId}`),
    enabled: Boolean(activeId) && studyMode === 'sq3r',
  })

  // Local editable SQ3R state synced with server
  const [questions, setQuestions] = useState<Sq3rQuestion[]>([])
  const [newQuestion, setNewQuestion] = useState('')
  const [reciteNotes, setReciteNotes] = useState('')
  const [completedSteps, setCompletedSteps] = useState<Sq3rStep[]>([])

  useEffect(() => {
    const s = sq3rQuery.data?.session
    if (!s) return
    setQuestions(s.questions ?? [])
    setReciteNotes(s.reciteNotes ?? '')
    setCompletedSteps((s.completedSteps ?? []) as Sq3rStep[])
  }, [sq3rQuery.data])

  // One name for the state the panel and its writes both depend on. (No digit in the name: the
  // source-literal gate reads a bare `x ? (` head with a digit in it as a sentence, #6628.)
  const sessionFailed = sq3rQuery.isError

  /**
   * The SQ3R fields to send. `questions` and `reciteNotes` here are the local copies, and a failed
   * session read leaves them at their empty defaults; the server writes every field it receives, so
   * sending them would clear a session nobody read. On that state only the field the action itself
   * changes goes out.
   */
  function sq3rPatch(patch: {
    questions?: Sq3rQuestion[]
    reciteNotes?: string
    completedSteps?: Sq3rStep[]
  }): { questions?: Sq3rQuestion[]; reciteNotes?: string; completedSteps?: Sq3rStep[] } {
    if (sessionFailed) return patch
    return { questions, reciteNotes, ...patch }
  }

  const { data: resurfaceData } = useQuery<{
    resurface: (Highlight & { sourceTitle: string | null })[]
  }>({
    queryKey: ['resurface'],
    queryFn: () =>
      apiGet<{ resurface: (Highlight & { sourceTitle: string | null })[] }>(
        '/api/reading/highlights?mode=resurface&limit=10',
      ),
  })

  const { data: vocabCards } = useQuery<{
    cards: Array<{ id: number; front?: string; back?: string; content?: Record<string, unknown> }>
  }>({
    queryKey: ['vocab-cards'],
    queryFn: () => apiGet('/api/cards?limit=200'),
  })

  const gloss = useMemo(
    () =>
      readingGlossList(
        detail?.source?.content || detail?.fragment?.text || '',
        vocabCards?.cards ?? [],
      ),
    [detail?.source?.content, detail?.fragment?.text, vocabCards?.cards],
  )

  const recordedFragmentRef = useRef<string>('')
  useEffect(() => {
    const text = detail?.fragment?.text
    if (!text || !detail?.source?.id || recordedFragmentRef.current === text) return
    recordedFragmentRef.current = text
    // Same tokenizer (incl. stop-words) the server uses for coverage, capped per fragment.
    const words = tokenizeText(text).slice(0, 100)
    if (words.length > 0) {
      void apiSend('/api/reading/exposure', 'POST', {
        action: 'record_batch',
        tokens: words,
        sourceType: 'reading',
        sourceId: detail.source.id,
        contextSnippet: text.slice(0, 200),
      })
    }
  }, [detail?.fragment?.text, detail?.source?.id])

  const exposureQuery = useQuery<ExposureLedger>({
    queryKey: ['reading-exposure', detail?.source?.id, detail?.fragment?.text?.slice(0, 50)],
    queryFn: async () => {
      const ledger = await apiGet<ExposureLedger>('/api/reading/exposure?limit=40')
      const text = detail?.fragment?.text
      if (!text) return ledger
      // POST so the whole fragment is analysed — a query string would truncate it.
      const { coverageAnalysis } = await apiSend<Pick<ExposureLedger, 'coverageAnalysis'>>(
        '/api/reading/exposure',
        'POST',
        { action: 'analyze', text },
      )
      return { ...ledger, coverageAnalysis }
    },
  })

  const promoteWord = useMutation({
    mutationFn: async ({ token, snippet }: { token: string; snippet?: string }) => {
      return apiSend('/api/reading/exposure', 'POST', {
        action: 'promote',
        token,
        contextSnippet: snippet,
      })
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reading-exposure'] })
      void qc.invalidateQueries({ queryKey: ['vocab-cards'] })
      void qc.invalidateQueries({ queryKey: ['cards'] })
      setFeedback({ kind: 'ok', text: tIdle('l6rs.fb.wordPromoted') })
    },
    onError: (e) =>
      setFeedback({
        kind: 'error',
        text: `${tIdle('l6rs.fb.cardFailed')} ${localizedRecovery(e, tIdle)}`,
      }),
  })

  const [selected, setSelected] = useState('')
  const [triageQueue, setTriageQueue] = useState<Highlight[]>([])
  const [ghostResult, setGhostResult] = useState<string | null>(null)
  // A refused AI request (plan limit) is shown as its own named state, not as a warning line.
  const [ghostLimit, setGhostLimit] = useState<unknown>(null)
  const [mineText, setMineText] = useState<string | null>(null)

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['sources'] })
    void qc.invalidateQueries({ queryKey: ['source', activeId] })
    void qc.invalidateQueries({ queryKey: ['resurface'] })
    void qc.invalidateQueries({ queryKey: ['sq3r', activeId] })
  }

  const resetIngestForm = () => {
    setUrlInput('')
    setTitleInput('')
    setMarkdownInput('')
    setPriorityInput(50)
  }

  const uploadFile = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      if (titleInput.trim()) form.append('title', titleInput.trim())
      form.append('priority', String(priorityInput))
      return apiUpload<{ ok: boolean; source: Source; chapters?: number; error?: string }>(
        '/api/reading',
        form,
      )
    },
    onSuccess: (r) => {
      invalidate()
      setActiveId(r.source.id)
      setIngestOpen(false)
      resetIngestForm()
      setFeedback({
        kind: 'ok',
        text: r.chapters
          ? tIdle('l6rs.fb.addedWithChapters', { title: r.source.title, chapters: r.chapters })
          : tIdle('l6rs.fb.added', { title: r.source.title }),
      })
    },
    onError: (e) =>
      setFeedback({
        kind: 'error',
        text: `${tIdle('l6rs.fb.uploadFailed')} ${localizedRecovery(e, tIdle)}`,
      }),
  })

  const ingestRemoteOrMarkdown = useMutation({
    mutationFn: async () => {
      if (ingestTab === 'url') {
        return apiSend<{ ok: boolean; source?: Source; error?: string }>(
          '/api/reading/ingest',
          'POST',
          {
            mode: 'url',
            url: urlInput.trim(),
            title: titleInput.trim() || undefined,
            priority: priorityInput,
          },
        )
      }
      if (ingestTab === 'youtube') {
        return apiSend<{ ok: boolean; source?: Source; error?: string }>(
          '/api/reading/ingest',
          'POST',
          {
            mode: 'youtube',
            url: urlInput.trim(),
            title: titleInput.trim() || undefined,
            priority: priorityInput,
          },
        )
      }
      return apiSend<{ ok: boolean; source?: Source; error?: string }>(
        '/api/reading/ingest',
        'POST',
        {
          mode: 'markdown',
          title: titleInput.trim() || tIdle('l6.rpage.untitledNote'),
          content: markdownInput.trim(),
          priority: priorityInput,
        },
      )
    },
    onSuccess: (r) => {
      if (!r.ok || !r.source) {
        setFeedback({ kind: 'error', text: r.error ?? tIdle('l6rs.fb.importRejected') })
        return
      }
      invalidate()
      setActiveId(r.source.id)
      setIngestOpen(false)
      resetIngestForm()
      setFeedback({ kind: 'ok', text: tIdle('l6rs.fb.imported', { title: r.source.title }) })
    },
    onError: (e) =>
      setFeedback({
        kind: 'error',
        text: `${tIdle('l6rs.fb.importFailed')} ${localizedRecovery(e, tIdle)}`,
      }),
  })

  const patchSource = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingSession'),
    mutationFn: (patch: Record<string, unknown>) =>
      apiSend(`/api/reading/${activeId}`, 'PATCH', patch),
    onSuccess: invalidate,
  })

  const extractHighlights = useMutation({
    mutationFn: async (sourceId: number) => {
      const body = await apiSend<{
        ok: boolean
        highlights?: string[]
        createdRows?: Highlight[]
        error?: string
      }>('/api/reading/highlights', 'POST', {
        sourceId,
        text: selected || undefined,
      })
      if (!body.ok) throw new Error(body.error ?? 'extract failed')
      return body
    },
    onSuccess: (r) => {
      invalidate()
      // Use real persisted SQLite highlight rows so Keep/Discard triage persists!
      const persistedRows: Highlight[] =
        r.createdRows && r.createdRows.length > 0
          ? r.createdRows
          : (r.highlights ?? []).map((text, i) => ({
              id: -1 - i,
              sourceId: activeId ?? 0,
              text,
              triaged: 0,
              strength: 0.5,
            }))
      setTriageQueue((q) => [...persistedRows, ...q])
      setSelected('')
      setFeedback({
        kind: 'ok',
        text: tIdle('l6rs.fb.extracted', { count: persistedRows.length }),
      })
    },
    onError: (e) =>
      setFeedback({
        kind: 'error',
        text: `${tIdle('l6rs.fb.extractFailed')} ${localizedRecovery(e, tIdle)}`,
      }),
  })

  const triage = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingSession'),
    mutationFn: async ({ id, action }: { id: number; action: 'keep' | 'discard' }) => {
      if (id < 0) return { action }
      return apiSend(`/api/reading/highlights`, 'PATCH', { id, action })
    },
    onSuccess: invalidate,
  })

  const markSeen = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingSession'),
    mutationFn: async (ids: number[]) => {
      if (ids.length === 0) return { ok: true, seen: [] as number[] }
      return apiSend<{ ok: boolean; seen?: number[]; error?: string }>(
        '/api/reading/highlights',
        'POST',
        { seenIds: ids },
      )
    },
    onSuccess: invalidate,
  })

  const saveSq3r = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.readingSession'),
    mutationFn: (patch: {
      questions?: Sq3rQuestion[]
      reciteNotes?: string
      completedSteps?: Sq3rStep[]
    }) =>
      apiSend<{ ok: boolean; session: Sq3rSession }>('/api/reading/sq3r', 'PUT', {
        sourceId: activeId,
        ...patch,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['sq3r', activeId] }),
  })

  const convertSq3rCards = useMutation({
    mutationFn: () =>
      apiSend<{ ok: boolean; createdCards: number; deckId: number; session: Sq3rSession }>(
        '/api/reading/sq3r',
        'POST',
        { sourceId: activeId },
      ),
    onSuccess: (res) => {
      invalidate()
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      setFeedback({
        kind: 'ok',
        text:
          res.createdCards > 0
            ? tIdle('l6rs.fb.cardsCreated', { count: res.createdCards })
            : tIdle('l6rs.fb.allLinked'),
      })
    },
    onError: (e) =>
      setFeedback({
        kind: 'error',
        text: `${tIdle('l6rs.fb.cardsFailed')} ${localizedRecovery(e, tIdle)}`,
      }),
  })

  const ghost = useMutation({
    mutationFn: async (mode: 'define' | 'simplify' | 'flashcard') => {
      const text = selected || detail?.fragment.text.slice(0, 2000) || ''
      if (mode === 'flashcard') {
        const body = await apiSend<{ ok?: boolean; cards?: number[]; error?: string }>(
          '/api/ai/generate',
          'POST',
          {
            kind: 'cloze',
            payload: { text, deckId: 1 },
          },
        )
        if (!body.ok) throw new Error(body.error ?? 'failed')
        return `Created ${body.cards!.length} cloze card(s) in deck #1.`
      }
      const prompt =
        mode === 'define'
          ? `Define the key terms in this text, one definition per line:\n"""${text.slice(0, 8000)}"""`
          : `Simplify this text for a smart 15-year-old, keeping every technical term but explaining it:\n"""${text.slice(0, 8000)}"""`
      const body = await apiSend<{ ok?: boolean; summary?: string; error?: string }>(
        '/api/ai/generate',
        'POST',
        {
          kind: 'summary',
          payload: { text: prompt },
        },
      )
      if (!body.ok) throw new Error(body.error ?? 'failed')
      return body.summary!
    },
    onSuccess: (r) => {
      setGhostLimit(null)
      setGhostResult(r)
    },
    onError: (e) => {
      if (planLimitRefusal(e)) {
        setGhostLimit(e)
        setGhostResult(null)
      } else {
        setGhostLimit(null)
        setGhostResult(`⚠ ${tIdle('l6rs.ghost.failed')} ${localizedRecovery(e, tIdle)}`)
      }
    },
  })

  const markStepDone = (step: Sq3rStep) => {
    const next = completedSteps.includes(step) ? completedSteps : [...completedSteps, step]
    setCompletedSteps(next)
    saveSq3r.mutate(sq3rPatch({ completedSteps: next }))
  }

  const addGuidingQuestion = (qText: string) => {
    const trimmed = qText.trim()
    if (!trimmed) return
    const item: Sq3rQuestion = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      question: trimmed.endsWith('?') ? trimmed : `${trimmed}?`,
      answer: '',
    }
    const next = [...questions, item]
    setQuestions(next)
    setNewQuestion('')
    saveSq3r.mutate({ questions: next })
  }

  const updateQuestionAnswer = (id: string, answer: string) => {
    const next = questions.map((q) => (q.id === id ? { ...q, answer } : q))
    setQuestions(next)
  }

  const source = detail?.source
  const fragment = detail?.fragment
  // While a text is open, the screen stays awake if the reader asked for that (settings >
  // appearance). The hook reads the stored value and does nothing when it is off.
  useKeepScreenOn(Boolean(source && fragment))
  const surveyHeadings = sq3rQuery.data?.session.surveyHeadings ?? []

  // `?direction=a|b|c` renders a redesign direction in place of the shipped body. Absent, nothing
  // below this line changes: the page a reader sees is the one that ships.
  const direction = useDirectionParam()
  if (direction) {
    return (
      <ReadingDirections
        variant={direction}
        lang={locale === 'ar' ? 'ar' : 'en'}
        sources={librarySources}
        activeId={activeId}
        detail={source && fragment ? { source, fragment } : undefined}
        mode={studyMode}
        onSelect={setActiveId}
        onMode={setStudyMode}
        onContinue={() =>
          patchSource.mutate({ position: fragment?.nextPosition ?? source?.position ?? 0 })
        }
        onAddSource={() => {
          setFeedback(null)
          setIngestOpen(true)
        }}
        t={tIdle}
      />
    )
  }

  return (
    <div className="space-y-5">
      {/* Page-level entrance: header is the first beat, the studio workspace
          reveals as one section. The Tabs (mode + SQ3R stages) are kit-animated
          (sliding pill) and the Sheet flows are untouched. SSR-safe — ClayIn /
          Reveal render the final state server-side and animate client-side only
          when motionOK() allows. */}
      <ReadingSubNav current="/reading" />
      {/* The reader's controls sit with the reading, not only in settings: same stored values,
          applied by the same resolver, previewed on the sample line inside the panel. */}
      <ReadingTypographyPanel />
      <MotionSurface id="reading.page">
        <PageHeader
          title={tIdle('l6.rpage.title')}
          subtitle={tIdle('l6.rpage.subtitle')}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/reading/studio"
                className="hidden min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 text-sm text-secondary sm:inline-flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <BookOpen className="h-4 w-4" aria-hidden /> {tIdle('l6.nav.studio')}
              </Link>
              {/* Lists are local to the device (spec 18/50), so the shelf's way in is a route of
                  its own rather than a panel that would need a list table behind it. */}
              <Link
                href="/reading/lists"
                className="hidden min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 text-sm text-secondary sm:inline-flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <ListChecks className="h-4 w-4" aria-hidden /> {tIdle('l6u.lists.title')}
              </Link>
              <Link
                href="/reading/split"
                className="hidden min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 text-sm text-secondary sm:inline-flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <Columns2 className="h-4 w-4" aria-hidden /> {tIdle('l6m.split.pageTitle')}
              </Link>
              <Button
                variant="primary"
                onClick={() => {
                  setFeedback(null)
                  setIngestOpen(true)
                }}
              >
                <Plus className="h-4 w-4" /> {tIdle('l6x.page.addSource')}
              </Button>
            </div>
          }
        />
      </MotionSurface>

      <ReadingDeviceData />
      {/* WLC-006: an empty library says what to do next, with one action, instead of leaving the
          queue and the reading pane blank under their own controls. */}
      {!library.isPending && !library.isError && librarySources.length === 0 ? (
        <ReadingEmptyState kind="library" />
      ) : null}
      {idleSummary && (idleSummary.countedMin > 0 || idleSummary.removedMin > 0) && (
        <p className="text-xs text-tertiary">
          {readingSession?.autoEnded
            ? `${tIdle('l6.idle.autoEnded', { minutes: IDLE_ANSWER_TIMEOUT_MS / 60_000 })} `
            : ''}
          {idleSummary.removedMin > 0
            ? tIdle('l6.idle.summary', {
                counted: idleSummary.countedMin,
                removed: idleSummary.removedMin,
              })
            : tIdle('l6.idle.summaryNoRemoved', { counted: idleSummary.countedMin })}
        </p>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
            feedback.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-status-success-text'
              : 'border-rose-500/40 bg-rose-500/10 text-danger-text'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label={tIdle('l6.rpage.dismiss')}
            className="rounded-lg p-1.5 opacity-70 hover:opacity-100 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      )}

      <MotionSurface id="reading.page" when="view">
        {/* The session bar is the page's own notice, not a cell of the two-column grid. As a grid
            child it took the wide column and pushed the reading pane into the 260px one at lg, so
            the pane the page is for was the narrowest thing on it (#2369). */}
        <div className="mb-4">
          <GuestSessionBar />
        </div>
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          {/* GSAP moment for this page: the reading-queue cards rise in with a
              capped stagger when they scroll into view — the aside sits inside
              the framer <MotionSurface id="reading.page" when="view"> wrapper but is not itself animated by it
              (one animation owner per element). */}
          <aside ref={queueRevealRef} className="min-w-0 space-y-2">
            <StaleDataNotice state={libraryRead ?? { status: 'loading' }} />
            <ReadingLibraryPanel
              scope={{ ...libraryScope, query: titleQuery }}
              onScope={(scope) => {
                setTitleQuery(scope.query)
                setLibraryScope((current) => ({
                  ...scope,
                  query: scope.query === '' ? '' : current.query,
                }))
              }}
              sources={librarySources}
              activeId={activeId}
              onSelect={setActiveId}
              pending={library.isPending}
              error={library.isError}
              moreError={library.isFetchNextPageError}
              fetchingMore={library.isFetchingNextPage}
              hasMore={library.hasNextPage}
              onMore={() => void library.fetchNextPage()}
              onRetry={() => void library.refetch()}
              onRefresh={refreshLibrary}
            />

            <div className="panel mt-4">
              <div className="label mb-2 flex items-center justify-between">
                <span>{tIdle('l6x.page.dailyResurfacing')}</span>
                {(resurfaceData?.resurface ?? []).length > 0 && (
                  <button
                    className="text-xs normal-case text-ac-text hover:text-ac-text dark:text-indigo-400 dark:hover:text-indigo-300"
                    onClick={() =>
                      markSeen.mutate((resurfaceData?.resurface ?? []).slice(0, 5).map((h) => h.id))
                    }
                    disabled={markSeen.isPending}
                  >
                    {tIdle('l6.rpage.markSeen')}
                  </button>
                )}
              </div>
              {(resurfaceData?.resurface ?? []).slice(0, 5).map((h) => (
                <div key={h.id} className="mb-2 border-s-2 border-indigo-500/50 ps-2 text-xs">
                  <div dir="auto" className="line-clamp-2 text-secondary">
                    {h.text}
                  </div>
                  <div dir="auto" className="mt-0.5 text-xs text-tertiary">
                    {h.sourceTitle}
                  </div>
                </div>
              ))}
              {(resurfaceData?.resurface ?? []).length === 0 && (
                <p className="text-xs text-tertiary">{tIdle('l6x.page.noResurface')}</p>
              )}
            </div>
          </aside>

          <section className="min-w-0 space-y-3">
            {source && fragment ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Tabs<StudyMode>
                    label={tIdle('l6.rpage.workflowMode')}
                    value={studyMode}
                    onChange={setStudyMode}
                    items={[
                      {
                        key: 'incremental',
                        label: tIdle('l6rs.studyTab.incremental'),
                        icon: <BookOpen className="h-3.5 w-3.5" />,
                      },
                      {
                        key: 'sq3r',
                        label: tIdle('l6rs.studyTab.sq3r'),
                        icon: <ListChecks className="h-3.5 w-3.5" />,
                      },
                      {
                        key: 'exposure',
                        label: tIdle('l6rs.studyTab.ledger'),
                        icon: <Sparkles className="h-3.5 w-3.5" />,
                      },
                    ]}
                  />
                  <div className="flex items-center gap-2">
                    <Badge>{source.kind}</Badge>
                    <Button
                      variant="ghost"
                      className="text-xs text-danger-text"
                      title={tIdle('l6.rpage.deleteSource')}
                      onClick={async () => {
                        const ok = await ask({
                          title: tIdle('destructive.reading.source.title'),
                          description: tIdle('destructive.reading.source.body'),
                          confirmLabel: tIdle('destructive.confirm.delete'),
                          cancelLabel: tIdle('destructive.confirm.cancel'),
                          destructive: true,
                        })
                        if (!ok) return
                        await apiSend(`/api/reading/${source.id}`, 'DELETE')
                        setActiveId(null)
                        invalidate()
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {studyMode === 'incremental' ? (
                  <div className="panel">
                    <h2 dir="auto" className="font-semibold">
                      {source.title}
                    </h2>
                    <div className="mt-2 flex items-center gap-3">
                      <Slider
                        className="flex-1"
                        label={tIdle('l6.rpage.position')}
                        min={0}
                        max={100}
                        value={Math.round(source.position)}
                        onChange={(position) => patchSource.mutate({ position })}
                        format={(v) => `${formatAppNumber(v)}%`}
                      />
                    </div>
                    {exposureQuery.data?.coverageAnalysis && (
                      <div className="mt-2.5 flex items-center gap-2 text-xs">
                        <span className="text-faint">{tIdle('l6.rpage.coverageLabel')}</span>
                        <span
                          className={`font-semibold px-2 py-0.5 rounded text-xs ${
                            exposureQuery.data.coverageAnalysis.zone === 'optimal'
                              ? 'bg-emerald-950/80 text-status-success-text border border-emerald-700/50'
                              : exposureQuery.data.coverageAnalysis.zone === 'frustration'
                                ? 'bg-rose-950/80 text-danger-text border border-rose-700/50'
                                : 'bg-indigo-500/15 text-ac-text dark:text-indigo-300 border border-indigo-500/40'
                          }`}
                        >
                          {tIdle('l6.rpage.coverageBand', {
                            percent: exposureQuery.data.coverageAnalysis.coveragePercent,
                            band:
                              exposureQuery.data.coverageAnalysis.zone === 'optimal'
                                ? tIdle('l6.rpage.coverageOptimal', {
                                    low: COVERAGE_ZONE_LOW,
                                    high: COVERAGE_ZONE_HIGH,
                                  })
                                : exposureQuery.data.coverageAnalysis.zone === 'frustration'
                                  ? tIdle('l6.rpage.coverageFrustration', {
                                      max: COVERAGE_ZONE_LOW,
                                    })
                                  : tIdle('l6.rpage.coverageEffortless', {
                                      min: COVERAGE_ZONE_HIGH,
                                    }),
                          })}
                        </span>
                      </div>
                    )}
                    {gloss.items.length > 0 && (
                      <div className="mt-3 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-xs">
                        <div className="flex items-center justify-between font-medium text-ac-text dark:text-indigo-300">
                          <span>{tIdle('l6.rpage.incidentalVocab')}</span>
                          <span className="text-xs opacity-75">
                            {tIdle('l6.rpage.glossInText', { count: gloss.items.length })}
                          </span>
                        </div>
                        {gloss.truncated && (
                          <p className="mt-1 text-xs text-faint">
                            {tIdle('l6.rpage.glossTruncated', { count: gloss.consideredCards })}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {gloss.items.map((item) => (
                            <span
                              key={item.word}
                              className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-2 py-0.5 text-xs"
                              title={tIdle('l6rs.gloss.definition', {
                                definition: item.definition,
                              })}
                            >
                              <span className="font-semibold text-body">{item.word}</span>
                              <span className="max-w-[120px] truncate text-xs text-faint">
                                — {item.definition}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div
                      className="mt-3 max-h-[48vh] overflow-y-auto text-sm leading-relaxed selection:bg-indigo-500/30"
                      onMouseUp={() => setSelected(window.getSelection()?.toString() ?? '')}
                    >
                      <Markdown>{fragment.text}</Markdown>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                      <Button
                        variant="primary"
                        onClick={() => patchSource.mutate({ position: fragment.nextPosition })}
                      >
                        {fragment.done ? tIdle('l6rs.read.finish') : tIdle('l6rs.read.next')}
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-xs"
                        onClick={() => extractHighlights.mutate(source.id)}
                        disabled={extractHighlights.isPending}
                      >
                        <Highlighter className="h-3.5 w-3.5" />{' '}
                        {selected ? tIdle('l6rs.read.extractSel') : tIdle('l6rs.read.extractAuto')}
                      </Button>
                      {(['define', 'simplify', 'flashcard'] as const).map((mode) => (
                        <Button
                          variant="ghost"
                          key={mode}
                          className="text-xs"
                          onClick={() =>
                            manual
                              ? setGhostResult(manualGhostHint(mode, selected, tIdle))
                              : ghost.mutate(mode)
                          }
                          title={manual ? tIdle('l6rs.ghost.manualTitle') : undefined}
                        >
                          <Sparkles className="h-3.5 w-3.5" />{' '}
                          {mode === 'flashcard'
                            ? tIdle('l6rs.mode.flashcard')
                            : tIdle(`l6rs.mode.${mode}`)}
                        </Button>
                      ))}
                    </div>
                    {ghostLimit !== null && (
                      <div className="mt-2">
                        <PlanLimitNotice error={ghostLimit} />
                      </div>
                    )}
                    {ghostResult && (
                      <div className="mt-2 rounded-lg bg-neutral-100 p-2 text-xs whitespace-pre-wrap dark:bg-(--hub-panel-2)">
                        {ghostResult}
                      </div>
                    )}
                  </div>
                ) : studyMode === 'sq3r' ? (
                  sessionFailed ? (
                    // The panel's questions, notes and steps are the session read. Drawing them empty
                    // over a session that never answered invites edits that replace it.
                    <LocalizedLoadFailure
                      error={sq3rQuery.error}
                      what={tIdle('failure.what.readingSession')}
                      onRetry={() => void sq3rQuery.refetch()}
                    />
                  ) : (
                    /* ─── Guided SQ3R Mode (Robinson 1946) ─── */
                    <div className="panel space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 dir="auto" className="font-semibold">
                            {source.title}
                          </h2>
                          <p className="text-xs text-tertiary">{tIdle('l6rs.sq3r.tagline')}</p>
                        </div>
                        <span className="text-xs text-indigo-400">
                          {tIdle('l6rs.sq3r.progress', { count: completedSteps.length })}
                        </span>
                      </div>

                      <Tabs<Sq3rStep>
                        label={tIdle('l6.rpage.sq3rStages')}
                        value={sq3rStep}
                        onChange={setSq3rStep}
                        items={(
                          [
                            ['survey', tIdle('l6rs.sq3r.step.survey')],
                            ['question', tIdle('l6rs.sq3r.step.question')],
                            ['read', tIdle('l6rs.sq3r.step.read')],
                            ['recite', tIdle('l6rs.sq3r.step.recite')],
                            ['review', tIdle('l6rs.sq3r.step.review')],
                          ] as const
                        ).map(([k, lbl]) => ({
                          key: k,
                          label: (
                            <span className="inline-flex items-center gap-1">
                              {completedSteps.includes(k) && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                              )}
                              {lbl}
                            </span>
                          ),
                        }))}
                      />

                      {sq3rStep === 'survey' && (
                        <div className="space-y-3">
                          <p className="text-xs text-faint">{tIdle('l6.rpage.surveyHint')}</p>
                          <div className="space-y-1.5">
                            {surveyHeadings.map((h, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs dark:border-(--hub-border)"
                              >
                                <span className="font-medium text-body">{h}</span>
                                <Button
                                  variant="ghost"
                                  className="px-2 py-1 text-xs"
                                  onClick={() =>
                                    addGuidingQuestion(
                                      tIdle('l6.rpage.guidingQuestion', { heading: h }),
                                    )
                                  }
                                >
                                  {tIdle('l6.rpage.addQuestion')}
                                </Button>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-end">
                            <Button
                              variant="primary"
                              onClick={() => {
                                markStepDone('survey')
                                setSq3rStep('question')
                              }}
                            >
                              {tIdle('l6rs.sq3r.surveyDone')}
                            </Button>
                          </div>
                        </div>
                      )}

                      {sq3rStep === 'question' && (
                        <div className="space-y-3">
                          <p className="text-xs text-faint">{tIdle('l6rs.sq3r.questionHint')}</p>
                          <div className="flex gap-2">
                            <input
                              className="input flex-1"
                              placeholder={tIdle('l6.rpage.questionPlaceholder', { days: 7 })}
                              value={newQuestion}
                              onChange={(e) => setNewQuestion(e.target.value)}
                              onKeyDown={(e) =>
                                e.key === 'Enter' && addGuidingQuestion(newQuestion)
                              }
                            />
                            <Button
                              variant="primary"
                              onClick={() => addGuidingQuestion(newQuestion)}
                            >
                              {tIdle('l6rs.sq3r.add')}
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {questions.map((q) => (
                              <div
                                key={q.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs dark:border-(--hub-border)"
                              >
                                <span className="text-body">{q.question}</span>
                                <button
                                  type="button"
                                  aria-label={tIdle('l6.rpage.deleteQuestion')}
                                  className="rounded-lg p-2 text-tertiary hover:text-danger-text [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                                  onClick={() => {
                                    const next = questions.filter((x) => x.id !== q.id)
                                    setQuestions(next)
                                    saveSq3r.mutate({ questions: next })
                                  }}
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden />
                                </button>
                              </div>
                            ))}
                            {questions.length === 0 && (
                              <p className="text-xs text-tertiary">
                                {tIdle('l6.rpage.noQuestions', {
                                  add: tIdle('l6.rpage.addQuestion'),
                                  heading: tIdle('l6.rpage.surveyHeading'),
                                })}
                              </p>
                            )}
                          </div>
                          <div className="flex justify-end">
                            <Button
                              variant="primary"
                              onClick={() => {
                                markStepDone('question')
                                setSq3rStep('read')
                              }}
                            >
                              {tIdle('l6rs.sq3r.startReading')}
                            </Button>
                          </div>
                        </div>
                      )}

                      {sq3rStep === 'read' && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Slider
                              className="flex-1"
                              label={tIdle('l6.rpage.position')}
                              min={0}
                              max={100}
                              value={Math.round(source.position)}
                              onChange={(position) => patchSource.mutate({ position })}
                              format={(v) => `${formatAppNumber(v)}%`}
                            />
                          </div>
                          <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-neutral-200 p-3 text-sm leading-relaxed dark:border-(--hub-border)">
                            <Markdown>{fragment.text}</Markdown>
                          </div>
                          {questions.length > 0 && (
                            <div className="space-y-2 rounded-xl bg-neutral-100 p-3 dark:bg-(--hub-panel)">
                              <div className="text-xs font-semibold text-faint">
                                {tIdle('l6.rpage.answerQuestions')}
                              </div>
                              {questions.map((q) => (
                                <div key={q.id} className="space-y-1">
                                  <div className="text-xs font-medium text-body">{q.question}</div>
                                  <textarea
                                    rows={2}
                                    className="input w-full text-xs"
                                    placeholder={tIdle('l6.rpage.answerPlaceholder')}
                                    value={q.answer}
                                    onChange={(e) => updateQuestionAnswer(q.id, e.target.value)}
                                    onBlur={() => saveSq3r.mutate({ questions })}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap justify-between gap-2">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                patchSource.mutate({ position: fragment.nextPosition })
                              }
                            >
                              {fragment.done ? tIdle('l6rs.read.atEnd') : tIdle('l6rs.read.next')}
                            </Button>
                            <Button
                              variant="primary"
                              onClick={() => {
                                setPeekDuringRecite(false)
                                markStepDone('read')
                                setSq3rStep('recite')
                              }}
                            >
                              {tIdle('l6rs.sq3r.hideAndRecite')}
                            </Button>
                          </div>
                        </div>
                      )}

                      {sq3rStep === 'recite' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-faint">
                              <strong>{tIdle('l6rs.sq3r.closedBook')}</strong>{' '}
                              {tIdle('l6rs.sq3r.closedBookBody')}
                            </p>
                            <Button
                              variant="ghost"
                              className="text-xs"
                              onClick={() => setPeekDuringRecite((p) => !p)}
                            >
                              {peekDuringRecite ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" /> {tIdle('l6rs.sq3r.hideText')}
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" /> {tIdle('l6rs.sq3r.peekText')}
                                </>
                              )}
                            </Button>
                          </div>
                          {peekDuringRecite && (
                            <div className="max-h-48 overflow-y-auto rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                              <Markdown>{fragment.text}</Markdown>
                            </div>
                          )}
                          <textarea
                            rows={6}
                            className="input w-full text-sm"
                            placeholder={tIdle('l6.rpage.recitePlaceholder')}
                            value={reciteNotes}
                            onChange={(e) => setReciteNotes(e.target.value)}
                            onBlur={() => saveSq3r.mutate({ reciteNotes })}
                          />
                          <div className="flex justify-end">
                            <Button
                              variant="primary"
                              onClick={() => {
                                markStepDone('recite')
                                setSq3rStep('review')
                              }}
                            >
                              {tIdle('l6rs.sq3r.proceedReview')}
                            </Button>
                          </div>
                        </div>
                      )}

                      {sq3rStep === 'review' && (
                        <div className="space-y-3">
                          <p className="text-xs text-faint">{tIdle('l6.rpage.reciteHint')}</p>
                          <div className="space-y-2">
                            {questions.map((q) => (
                              <div
                                key={q.id}
                                className="rounded-xl border border-neutral-200 p-3 text-xs space-y-1.5 dark:border-(--hub-border)"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-body">{q.question}</span>
                                  {q.cardId ? (
                                    <Badge tone="success">
                                      {tIdle('l6rs.sq3r.cardBadge', { id: q.cardId })}
                                    </Badge>
                                  ) : q.answer.trim() ? (
                                    <Badge>{tIdle('l6.rpage.readyToMint')}</Badge>
                                  ) : (
                                    <Badge>{tIdle('l6.rpage.needsAnswer')}</Badge>
                                  )}
                                </div>
                                <textarea
                                  rows={2}
                                  className="input w-full text-xs"
                                  placeholder={tIdle('l6.rpage.mintPlaceholder')}
                                  value={q.answer}
                                  onChange={(e) => updateQuestionAnswer(q.id, e.target.value)}
                                  onBlur={() => saveSq3r.mutate({ questions })}
                                />
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap justify-between gap-2">
                            {reciteNotes.trim() && (
                              <Button
                                variant="ghost"
                                className="text-xs"
                                onClick={() => setMineText(reciteNotes)}
                              >
                                {tIdle('l6.rpage.mineCards')}
                              </Button>
                            )}
                            <Button
                              variant="primary"
                              className="ms-auto"
                              disabled={
                                convertSq3rCards.isPending ||
                                questions.filter((q) => !q.cardId && q.answer.trim()).length === 0
                              }
                              onClick={async () => {
                                await saveSq3r.mutateAsync(sq3rPatch({}))
                                convertSq3rCards.mutate()
                              }}
                            >
                              <Sparkles className="h-4 w-4" />{' '}
                              {convertSq3rCards.isPending
                                ? tIdle('l6rs.sq3r.creating')
                                : tIdle('l6rs.sq3r.convert')}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  /* ─── Ambient Exposure Ledger & Lexical Coverage ─── */
                  <div className="panel space-y-4">
                    <div>
                      <h2 className="font-semibold text-strong flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-status-warning-text" />
                        {tIdle('l6.rpage.ambientTitle')}
                      </h2>
                      <p className="mt-1 text-xs text-faint">
                        {tIdle('l6.rpage.ambientNote', {
                          encounters: PROMOTION_MIN_ENCOUNTERS,
                          days: PROMOTION_MIN_DAYS,
                        })}
                      </p>
                    </div>

                    {exposureQuery.isError && !exposureQuery.data && (
                      <LocalizedLoadFailure
                        error={exposureQuery.error}
                        what={tIdle('failure.what.exposure')}
                        onRetry={() => void exposureQuery.refetch()}
                      />
                    )}

                    {exposureQuery.data?.coverageAnalysis && (
                      <div className="rounded-xl border border-(--glass-border) bg-(--glass-bg) p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-body">
                            {tIdle('l6.rpage.lexicalCoverage')}
                          </span>
                          <span className="font-bold text-strong">
                            {formatAppNumber(exposureQuery.data.coverageAnalysis.coveragePercent)}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-neutral-200 overflow-hidden dark:bg-(--hub-border)">
                          <div
                            style={{
                              width: `${Math.min(100, exposureQuery.data.coverageAnalysis.coveragePercent)}%`,
                            }}
                            className={`h-full ${
                              exposureQuery.data.coverageAnalysis.zone === 'optimal'
                                ? 'bg-emerald-500'
                                : exposureQuery.data.coverageAnalysis.zone === 'frustration'
                                  ? 'bg-rose-500'
                                  : 'bg-indigo-500'
                            }`}
                          />
                        </div>
                        <p className="text-xs text-faint">
                          {exposureQuery.data.coverageAnalysis.zone === 'optimal'
                            ? tIdle('l6.rpage.zoneOptimalNote', {
                                low: COVERAGE_ZONE_LOW,
                                high: COVERAGE_ZONE_HIGH,
                              })
                            : exposureQuery.data.coverageAnalysis.zone === 'frustration'
                              ? tIdle('l6.rpage.zoneFrustrationNote', { max: COVERAGE_ZONE_LOW })
                              : tIdle('l6.rpage.zoneEffortlessNote', { min: COVERAGE_ZONE_HIGH })}
                        </p>
                      </div>
                    )}

                    {exposureQuery.data && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-secondary">
                          <span>
                            {tIdle('l6.rpage.wordsYouKeepMeeting', {
                              count: exposureQuery.data?.words?.length ?? 0,
                            })}
                          </span>
                          <span className="text-xs text-tertiary">
                            {tIdle('l6.rpage.threshold', {
                              encounters: PROMOTION_MIN_ENCOUNTERS,
                              days: PROMOTION_MIN_DAYS,
                            })}
                          </span>
                        </div>

                        {(exposureQuery.data?.words ?? []).length === 0 ? (
                          <p className="py-6 text-center text-xs text-tertiary">
                            {tIdle('l6.rpage.noEncounters')}
                          </p>
                        ) : (
                          <div className="divide-y divide-neutral-200 rounded-xl border border-(--glass-border) bg-neutral-50 dark:divide-(--hub-border) dark:bg-(--hub-sunken)">
                            {(exposureQuery.data?.words ?? []).map((word) => (
                              <div
                                key={word.normalized}
                                className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold text-body">
                                      {word.normalized}
                                    </span>
                                    {word.eligibleForPromotion ? (
                                      <span className="rounded bg-amber-500/20 text-status-warning-text border border-amber-500/40 px-1.5 py-0.5 text-xs font-medium">
                                        {tIdle('l6rs.ledger.readyForSrs', {
                                          count: word.encounterCount,
                                          days: word.distinctDays,
                                        })}
                                      </span>
                                    ) : (
                                      <span className="text-xs text-tertiary">
                                        {tIdle('l6rs.ledger.encounters', {
                                          count: word.encounterCount,
                                          days: word.distinctDays,
                                        })}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {word.isAlreadyCard ? (
                                  <span className="text-xs text-status-success-text">
                                    {tIdle('l6.rpage.alreadyCard')}
                                  </span>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    disabled={promoteWord.isPending}
                                    onClick={() =>
                                      promoteWord.mutate({
                                        token: word.normalized,
                                        snippet: `Encountered ${word.encounterCount} times across reading.`,
                                      })
                                    }
                                    className="text-xs flex items-center gap-1 border border-(--glass-border) hover:border-indigo-500/60"
                                  >
                                    <Plus className="h-3.5 w-3.5 text-indigo-400" />
                                    {tIdle('l6.rpage.turnIntoCard')}
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {triageQueue.length > 0 && (
                  <div className="panel space-y-3">
                    <div className="label">
                      {tIdle('l6rs.triage.title', { count: triageQueue.length })}
                    </div>
                    {triageQueue.slice(0, 3).map((h) => (
                      <div
                        key={h.id}
                        className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                      >
                        <p dir="auto" className="text-secondary">
                          {h.text}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <Button
                            variant="primary"
                            className="text-xs"
                            onClick={() => {
                              if (h.id > 0) triage.mutate({ id: h.id, action: 'keep' })
                              setTriageQueue((q) => q.filter((x) => x.id !== h.id))
                            }}
                          >
                            {tIdle('l6rs.triage.keep')}
                          </Button>
                          <Button
                            variant="ghost"
                            className="text-xs"
                            onClick={() => setMineText(h.text)}
                          >
                            {tIdle('l6rs.triage.toCards')}
                          </Button>
                          <Button
                            variant="ghost"
                            className="text-xs text-danger-text"
                            onClick={() => {
                              if (h.id > 0) triage.mutate({ id: h.id, action: 'discard' })
                              setTriageQueue((q) => q.filter((x) => x.id !== h.id))
                            }}
                          >
                            {tIdle('l6rs.triage.discard')}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="panel">
                  <div className="label mb-2">{tIdle('l6.rpage.highlightsOfSource')}</div>
                  <Link href="/reading/highlights" className="mb-2 inline-block text-xs underline">
                    {tIdle('l6.rpage.allHighlights')}
                  </Link>
                  {(detail?.highlights ?? []).map((h) => (
                    <div key={h.id}>
                      <div className="mb-2 flex items-center gap-2 text-sm">
                        <span
                          className={`h-2 w-2 rounded-full ${h.triaged === 1 ? 'bg-emerald-500' : h.triaged === 2 ? 'bg-rose-500' : 'bg-neutral-400'}`}
                        />
                        <span dir="auto" className="flex-1 truncate text-secondary">
                          {h.text}
                        </span>
                        <Button
                          variant="ghost"
                          className="px-2 py-1 text-xs"
                          onClick={() => setMineText(h.text)}
                        >
                          {tIdle('l6rs.triage.toCards')}
                        </Button>
                        <span className="text-xs text-tertiary">
                          {tIdle('l6rs.triage.strength', { percent: Math.round(h.strength * 100) })}
                        </span>
                      </div>
                      <HighlightLinkRow h={h} onChanged={invalidate} />
                    </div>
                  ))}
                  {(detail?.highlights ?? []).length === 0 && (
                    <p className="text-xs text-tertiary">{tIdle('l6.rpage.noHighlightsYet')}</p>
                  )}
                  {detail && (
                    <ManualHighlightForm sourceId={detail.source.id} onAdded={invalidate} />
                  )}
                  {detail && (
                    <ReadingSourceTools
                      source={detail.source}
                      highlights={detail.highlights}
                      onChanged={invalidate}
                      onDeleted={() => {
                        invalidate()
                        setActiveId(null)
                      }}
                    />
                  )}
                </div>
              </>
            ) : activeId !== null && detailPending ? (
              <div className="panel h-24" aria-hidden />
            ) : activeId !== null && detailFailed ? (
              /* A source is picked and its read failed. The else below used to catch this case and
                 tell the reader to pick a source, which is the one thing they had already done. */
              <LocalizedLoadFailure
                error={detailError}
                what={tIdle('failure.what.readingSource')}
                onRetry={() => void refetchDetail()}
              />
            ) : (
              <div className="panel text-sm text-tertiary">
                {tIdle('l6x.page.pickPrefix')} <strong>{tIdle('l6x.page.addSource')}</strong>{' '}
                {tIdle('l6x.page.pickSuffix')}
                {tIdle('l6.rpage.epubOr')}
              </div>
            )}
          </section>
        </div>
      </MotionSurface>

      {/* 18/30 PRG-001 + PRG-008: how far each source got, and the progress export built from the
          same rows. 18/09 RDX-002 + RDX-005: the statistics and retention policies behind them. */}
      <LibraryProgressPanel
        className="panel p-4"
        variant="export"
        sources={libraryAll.isPending ? null : (libraryAll.data ?? [])}
        sourcesFailed={libraryAll.isError}
      />
      <SourceTrashPanel className="panel p-4" onRestored={invalidate} />
      <ReadingPrivacyPanel
        className="panel p-4"
        sources={libraryAll.isPending ? null : (libraryAll.data ?? [])}
      />

      {/* Multi-Format Ingestion Sheet */}
      <Sheet
        open={ingestOpen}
        onClose={() => setIngestOpen(false)}
        title={tIdle('l6.rpage.addSource')}
        footer={
          ingestTab !== 'file' ? (
            <>
              <Button variant="ghost" onClick={() => setIngestOpen(false)}>
                {tIdle('l6.rpage.cancel')}
              </Button>
              <Button
                variant="primary"
                disabled={
                  ingestRemoteOrMarkdown.isPending ||
                  (ingestTab === 'markdown' ? !markdownInput.trim() : !urlInput.trim())
                }
                onClick={() => ingestRemoteOrMarkdown.mutate()}
              >
                {ingestRemoteOrMarkdown.isPending
                  ? tIdle('l6rs.ingest.importing')
                  : tIdle('l6rs.ingest.import')}
              </Button>
            </>
          ) : undefined
        }
      >
        <div className="space-y-4">
          <Tabs<IngestTab>
            label={tIdle('l6.rpage.importFormat')}
            value={ingestTab}
            onChange={setIngestTab}
            items={[
              {
                key: 'file',
                label: tIdle('l6rs.ingest.tabFile'),
                icon: <Upload className="h-3.5 w-3.5" />,
              },
              {
                key: 'url',
                label: tIdle('l6rs.ingest.tabUrl'),
                icon: <Globe className="h-3.5 w-3.5" />,
              },
              {
                key: 'youtube',
                label: tIdle('l6rs.ingest.tabYoutube'),
                icon: <Video className="h-3.5 w-3.5" />,
              },
              {
                key: 'markdown',
                label: tIdle('l6rs.ingest.tabMarkdown'),
                icon: <FileText className="h-3.5 w-3.5" />,
              },
            ]}
          />

          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <label className="space-y-1 text-xs">
              <span className="text-faint">{tIdle('l6rs.ingest.customTitle')}</span>
              <input
                className="input w-full"
                placeholder={tIdle('l6.rpage.autoDetect')}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-faint">{tIdle('l6rs.ingest.priority')}</span>
              <input
                type="number"
                min={0}
                max={100}
                className="input w-full"
                value={priorityInput}
                onChange={(e) => setPriorityInput(Number(e.target.value))}
              />
            </label>
          </div>

          {ingestTab === 'file' && (
            <EpubImportCheck
              busy={uploadFile.isPending}
              onAccepted={(file) => uploadFile.mutate(file)}
            />
          )}

          {ingestTab === 'url' && (
            <label className="block space-y-1 text-xs">
              <span className="text-faint">{tIdle('l6rs.ingest.articleUrl')}</span>
              <input
                type="url"
                className="input w-full"
                placeholder={tIdle('l6.rpage.urlPlaceholder')}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
              <span className="block text-xs text-tertiary">{tIdle('l6.rpage.webHint')}</span>
            </label>
          )}

          {ingestTab === 'youtube' && (
            <label className="block space-y-1 text-xs">
              <span className="text-faint">{tIdle('l6rs.ingest.youtubeUrl')}</span>
              <input
                className="input w-full"
                placeholder={tIdle('l6.rpage.youtubeUrlPlaceholder')}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
              <span className="block text-xs text-tertiary">
                {tIdle('l6.rpage.youtubeHint', { minutes: YOUTUBE_SECTION_SECONDS / 60 })}
              </span>
            </label>
          )}

          {ingestTab === 'markdown' && (
            <label className="block space-y-1 text-xs">
              <span className="text-faint">{tIdle('l6rs.ingest.markdownText')}</span>
              <textarea
                rows={8}
                className="input w-full font-mono text-xs"
                placeholder={tIdle('l6.rpage.pastePlaceholder')}
                value={markdownInput}
                onChange={(e) => setMarkdownInput(e.target.value)}
              />
            </label>
          )}
        </div>
      </Sheet>

      <CardMinerSheet
        open={mineText !== null}
        initialText={mineText ?? ''}
        onClose={() => setMineText(null)}
      />

      {/* IDG-001/003: the shared idle dialog, reused read-only; the question only ever suggests. */}
      <IdleClassifyDialog
        open={idlePrompt !== null}
        onClose={() => setIdlePrompt(null)}
        classification={
          idlePrompt ?? { verdict: 'active', idleMs: 0, subtractMs: 0, suppressedBy: null }
        }
        taskTitle={tIdle('l6.idle.sessionTitle')}
        onResolve={(action) => {
          const s = sessionRef.current
          if (s) setReadingSession(resolveReadingGap(s, action))
          setIdlePrompt(null)
        }}
      />
      {confirmDialog}
    </div>
  )
}
