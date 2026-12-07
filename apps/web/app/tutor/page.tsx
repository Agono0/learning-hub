'use client'

import { useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'

/**
 * Socratic tutor chat — streaming via fetch + ReadableStream reader (no
 * useChat, avoiding AI SDK UI version coupling). Guardrail UI: the "reveal"
 * button stays disabled until the student has made at least one attempt in
 * this session, mirroring the server-side SOCRATIC_SYSTEM ladder.
 *
 * Provider 'none' (the default) never dead-ends: the page switches to
 * self-explain mode — the same escalation ladder as structured self-questioning
 * prompts, no AI calls — with the prompt-transport flow alongside for users
 * who have an external chatbot.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { History, Lightbulb, RotateCcw, Save, Send, Settings2, Sparkles, X } from 'lucide-react'
import { TransportPanel, useAiStatus } from '@/components/TransportPanel'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import type { ManualModeInfo } from '@/components/TransportPanel'
import { apiGet, apiSend, apiStream } from '@/lib/transport'
import { IconButton, PageHeader } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { queryKeys } from '@/lib/query-keys'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'

import { useStoredSetting } from '@/lib/settings-store'
import { MathText } from '@/ui/MathText'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { MotionSurface } from '@/motion'
import '../shell-lane-catalogs'

interface Msg {
  role: 'user' | 'assistant'
  content: string
}

type LadderStep = 'nudge' | 'hint' | 'worked-example' | 'solution'

// `prompt` is the sentence sent to the tutor as a model prompt, not UI text: it stays English, and the
// page recognises a ladder rung by comparing the sent text to it. Only `labelKey` is translated.
const LADDER: { step: LadderStep; labelKey: string; prompt: string }[] = [
  {
    step: 'nudge',
    labelKey: 'tutorChat.ladder.nudge',
    prompt: "I'm stuck — give me a nudge in the right direction (no answer).",
  },
  {
    step: 'hint',
    labelKey: 'tutorChat.ladder.hint',
    prompt: 'Still stuck — give me a conceptual hint (still no answer).',
  },
  {
    step: 'worked-example',
    labelKey: 'tutorChat.ladder.workedExample',
    prompt:
      'Please walk through an analogous example step by step, then hand the next step back to me.',
  },
  {
    step: 'solution',
    labelKey: 'tutorChat.ladder.solution',
    prompt:
      'I have made a genuine attempt and the ladder has not worked — please show the full solution.',
  },
]

interface NoteRow {
  id: number
  title: string
}

interface SessionRow {
  id: number
  title: string
  contextType: string | null
  contextId: number | null
  hintsUsed: number | null
  createdAt: string
}

interface SessionSummary {
  summary: string
  understood: string[]
  gaps: string[]
  cards: { front: string; back: string }[]
}

interface DeckRow {
  id: number
  name: string
}

/** The self-explain manual mode comes from the transport endpoint (same source the docs use). */
function useManualMode(feature: string, enabled: boolean) {
  return useQuery<{ manual: ManualModeInfo | null }>({
    queryKey: ['ai-transport-manual', feature],
    queryFn: () =>
      apiGet<{ manual: ManualModeInfo | null }>(`/api/ai/transport?feature=${feature}`),
    enabled,
    staleTime: 60_000,
  })
}

/**
 * The turn a failed reply left behind: an empty assistant bubble and the user message it belongs to.
 * A retry drops both and re-adds one copy, so the same words are never sent twice.
 */
function dropFailedTurn(messages: Msg[], content: string): Msg[] {
  const copy = [...messages]
  if (copy.length && copy[copy.length - 1].role === 'assistant' && !copy[copy.length - 1].content) {
    copy.pop()
  }
  if (
    copy.length &&
    copy[copy.length - 1].role === 'user' &&
    copy[copy.length - 1].content === content
  ) {
    copy.pop()
  }
  return copy
}

export default function TutorPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [kind] = useState<'tutor'>('tutor')
  const [contextType, setContextType] = useState<'note' | 'lesson' | null>(null)
  const [contextId, setContextId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [attempts, setAttempts] = useState(0) // student attempts made
  const [ladderStep, setLadderStep] = useState(0) // escalation ladder position
  const [error, setError] = useState<string | null>(null)
  /** The message whose reply failed, so the error box can offer that turn again. */
  const [retryText, setRetryText] = useState<string | null>(null)
  // The raw failure, so a refused AI request (plan limit) can be shown as its own named state.
  const [failure, setFailure] = useState<unknown>(null)
  const fail = (e: unknown, message: string) => {
    setFailure(e)
    setError(message)
  }
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [scratchpad, setScratchpad] = useState('')
  const [summary, setSummary] = useState<(SessionSummary & { usedAI: boolean }) | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryDeck, setSummaryDeck] = useState<number | null>(null)
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const streamBoxRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  const { data: aiStatus } = useAiStatus()
  const manual = aiStatus?.configured === false // provider 'none' → self-explain mode
  const { data: manualData } = useManualMode('tutor-grade', Boolean(manual))
  // Rule 9 (F-09): the summary's manual mode — its guided steps render when
  // the AI summary degrades (provider none / needsSetup) instead of only the
  // raw transcript excerpt.
  const { data: summaryManualData } = useManualMode('tutor-session-summary', true)

  const notesQuery = useQuery<{ notes: NoteRow[] }>({
    queryKey: ['notes-for-tutor'],
    queryFn: () => apiGet<{ notes: NoteRow[] }>('/api/notes'),
  })

  interface LessonOpt {
    id: number
    title: string
    course: string
  }
  const lessonsQuery = useQuery<{ lessons: LessonOpt[] }>({
    queryKey: ['curriculum-tree-for-tutor'],
    queryFn: async () => {
      const tree = await apiGet<{
        tracks: Array<{
          courses: Array<{
            title?: string
            units: Array<{ lessons: Array<{ id: number; title: string }> }>
          }>
        }>
      }>('/api/curriculum')
      const lessons: LessonOpt[] = []
      for (const track of tree.tracks ?? []) {
        for (const course of track.courses ?? []) {
          for (const unit of course.units ?? []) {
            for (const lesson of unit.lessons ?? []) {
              lessons.push({ id: lesson.id, title: lesson.title, course: course.title ?? '' })
            }
          }
        }
      }
      return { lessons }
    },
    staleTime: 60_000,
  })

  const decksQuery = useQuery<{ decks: DeckRow[] }>({
    queryKey: ['decks-for-tutor'],
    queryFn: () => apiGet<{ decks: DeckRow[] }>('/api/decks'),
  })

  const {
    data: sessionsData,
    isError: sessionsFailed,
    error: sessionsError,
    refetch: refetchSessions,
  } = useQuery<{ sessions: SessionRow[] }>({
    queryKey: ['tutor-sessions'],
    queryFn: () => apiGet<{ sessions: SessionRow[] }>('/api/ai/chat/sessions'),
    enabled: sessionsOpen,
  })

  const send = async (text: string, retry = false) => {
    const content = text.trim()
    if (!content || streaming) return
    setError(null)
    setRetryText(null)
    const history = retry ? dropFailedTurn(messages, content) : messages
    const next: Msg[] = [...history, { role: 'user', content }]
    setMessages(next)
    setInput('')
    setStreaming(true)
    // a sent message that is NOT a ladder prompt counts as an attempt
    if (!LADDER.some((l) => l.prompt === content)) setAttempts((a) => a + 1)
    setMessages((m) => [...m, { role: 'assistant', content: '' }])
    try {
      await apiStream(
        '/api/ai/chat',
        { sessionId: sessionId ?? undefined, kind, contextType, contextId, messages: next },
        (chunk) => {
          setMessages((m) => {
            const copy = [...m]
            const last = copy[copy.length - 1]
            if (last?.role === 'assistant')
              copy[copy.length - 1] = { ...last, content: last.content + chunk }
            return copy
          })
          streamBoxRef.current?.scrollTo({ top: streamBoxRef.current.scrollHeight })
        },
        (sid) => setSessionId(Number(sid)),
      )
    } catch (e) {
      // Fixed copy, never e.message: the transport builds that from the response body, which can
      // be a fragment of the server's HTML error page.
      // Translated here (this branch's job), and main's retry text kept: the retry chip and the
      // message are two different behaviours and both belong.
      fail(e, t('tutorChat.error.reply'))
      setRetryText(content)
    } finally {
      setStreaming(false)
      // the server created/updated this session — keep the sessions list current
      void queryClient.invalidateQueries({ queryKey: ['tutor-sessions'] })
    }
  }

  const loadSession = async (id: number) => {
    setError(null)
    setSummary(null)
    try {
      const res = await apiGet<{
        ok: boolean
        session: {
          id: number
          contextType: string | null
          contextId: number | null
          messages: Msg[]
        }
      }>(`/api/ai/chat/sessions?id=${id}`)
      setSessionId(res.session.id)
      setContextType((res.session.contextType as 'note' | 'lesson' | null) ?? null)
      setContextId(res.session.contextId)
      setMessages(
        (res.session.messages ?? []).filter(
          (m) => m && (m.role === 'user' || m.role === 'assistant'),
        ),
      )
      setAttempts(1)
      setLadderStep(1)
      setSessionsOpen(false)
    } catch (e) {
      // Fixed copy, never e.message: see the note in send() above.
      fail(e, t('tutorChat.error.session'))
    }
  }

  const runSummary = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error(t('tutorChat.summary.needSession'))
      setSummaryLoading(true)
      return apiSend<SessionSummary & { ok: boolean; usedAI: boolean; needsSetup?: boolean }>(
        '/api/ai/chat/summary',
        'POST',
        { sessionId },
      )
    },
    onSuccess: (data) => {
      setSummary({
        summary: data.summary,
        understood: data.understood ?? [],
        gaps: data.gaps ?? [],
        cards: data.cards ?? [],
        usedAI: data.usedAI,
      })
    },
    onError: (e) => fail(e, t('tutorChat.error.summary')),
    onSettled: () => setSummaryLoading(false),
  })

  const saveSummaryCards = useMutation({
    mutationFn: async () => {
      if (!summaryDeck || !summary) throw new Error(t('tutorChat.summary.needDeck'))
      const items = summary.cards.map((c) => ({
        type: 'basic',
        content: { basic: { front: c.front, back: c.back } },
        tags: ['tutor', 'gap'],
      }))
      return apiSend('/api/cards?bulk=1', 'PUT', { deckId: summaryDeck, items })
    },
    onSuccess: () => {
      setSummary(null)
      void queryClient.invalidateQueries({ queryKey: queryKeys.decks })
    },
    onError: (e) => fail(e, t('tutorChat.error.cards')),
  })

  const climbLadder = (idx: number) => {
    setLadderStep(Math.max(ladderStep, idx + 1))
    void send(LADDER[idx]!.prompt)
  }

  // GSAP moment for this page: existing chat messages rise in with a capped
  // stagger when the stream scrolls into view (the panel wrapper is the framer
  // Reveal's node; the inner message rows are a different element).
  const messagesRevealRef = useGsapReveal<HTMLDivElement>()
  const canReveal = attempts >= 1 // guardrail: no reveal without an attempt

  // The context lists load on mount. The failure keeps the error itself, not its message: a
  // non-JSON 5xx makes the transport build that message from the response body, so rendering it
  // printed a fragment of the server's error page as body text. LoadFailure classifies the error
  // and never echoes it.
  const contextLoadError = notesQuery.error ?? lessonsQuery.error ?? decksQuery.error
  const retryContextLoad = () => {
    void notesQuery.refetch()
    void lessonsQuery.refetch()
    void decksQuery.refetch()
  }

  return (
    <div className="space-y-4">
      {/* Page entrance + panel reveals only. The chat transcript is NEVER
          staggered: messages re-render on every stream chunk and historical
          messages must not animate on mount (chat UX). SSR-safe — the motion
          components render the final state server-side and animate
          client-side only when motionOK() allows. */}
      <MotionSurface id="tutor.page">
        <PageHeader
          title={t('tutorChat.title')}
          subtitle={manual ? t('tutorChat.subtitle.manual') : t('tutorChat.subtitle.ai')}
          actions={
            !manual && (
              <div className="flex items-center gap-2">
                <select
                  className="input w-44"
                  value={contextType ?? ''}
                  onChange={(e) => {
                    const v = e.target.value as 'note' | 'lesson' | ''
                    setContextType(v || null)
                    setContextId(null)
                  }}
                >
                  <option value="">{t('tutorChat.context.none')}</option>
                  <option value="note">{t('tutorChat.context.note')}</option>
                  <option value="lesson">{t('tutorChat.context.lesson')}</option>
                </select>
                {contextType === 'note' && (
                  <select
                    className="input w-52"
                    value={contextId ?? ''}
                    onChange={(e) => setContextId(Number(e.target.value) || null)}
                  >
                    <option value="">{t('tutorChat.context.pickNote')}</option>
                    {(notesQuery.data?.notes ?? []).map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                )}
                {contextType === 'lesson' && (
                  <select
                    className="input w-52"
                    value={contextId ?? ''}
                    onChange={(e) => setContextId(Number(e.target.value) || null)}
                  >
                    <option value="">{t('tutorChat.context.pickLesson')}</option>
                    {(lessonsQuery.data?.lessons ?? []).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.course ? `${l.course} — ${l.title}` : l.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )
          }
        />
      </MotionSurface>

      {contextLoadError ? (
        <LoadFailure
          error={contextLoadError}
          what="failure.what.tutorContextLists"
          onRetry={retryContextLoad}
        />
      ) : null}

      {manual ? (
        <>
          <MotionSurface id="tutor.page" delayS={staggerDelay(1)}>
            <div className="panel space-y-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tertiary">
                <Lightbulb className="h-3.5 w-3.5" />{' '}
                {t('tutorChat.manual.heading', {
                  title: manualData?.manual?.title ?? t('tutorChat.manual.defaultTitle'),
                })}
              </div>
              <ol className="list-decimal space-y-1.5 ps-5 text-sm text-secondary">
                {(manualData?.manual?.steps ?? [t('tutorChat.manual.loading')]).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <textarea
                className="input min-h-40"
                placeholder={t('tutorChat.manual.placeholder', {
                  keywords: 'RESTATE, INVENTORY, PREDICT, ATTEMPT',
                })}
                value={scratchpad}
                onChange={(e) => setScratchpad(e.target.value)}
              />
              <p className="text-xs text-tertiary">
                {t('tutorChat.manual.note', { logStep: 10, logWord: 'LOG', revealStep: 9 })}
              </p>
            </div>
          </MotionSurface>
          <TransportPanel
            feature="tutor-grade"
            params={{ topic: input || undefined, attempt: scratchpad.slice(0, 500) || undefined }}
            defaultOpen={false}
          />
        </>
      ) : (
        <MotionSurface id="tutor.page" when="view">
          <div className="panel flex h-[55vh] flex-col">
            {/* GSAP moment: existing messages rise in with a capped stagger on
                scroll into view; new messages append un-animated (chat UX). The
                panel wrapper is the framer Reveal's node — one owner per
                element. */}
            <div ref={streamBoxRef} className="flex-1 space-y-3 overflow-y-auto pe-1">
              {messages.length === 0 && (
                <div className="grid h-full place-items-center text-center text-sm text-tertiary">
                  <div>
                    <Settings2 className="mx-auto mb-2 h-6 w-6 opacity-40" />
                    {t('tutorChat.empty')}
                  </div>
                </div>
              )}
              <div ref={messagesRevealRef} className="space-y-3">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'ms-auto bg-indigo-600 text-white'
                        : 'bg-neutral-100 dark:bg-(--hub-panel-2)'
                    }`}
                  >
                    {m.content || '…'}
                  </div>
                ))}
              </div>
            </div>
            {error &&
              (planLimitRefusal(failure) ? (
                <div className="mt-2">
                  <PlanLimitNotice error={failure} />
                </div>
              ) : (
                <div
                  dir="auto"
                  className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-status-warning-text"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span>{error}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {retryText && (
                        <IconButton
                          label={t('tutorChat.error.retry')}
                          type="button"
                          disabled={streaming}
                          onClick={() => void send(retryText, true)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </IconButton>
                      )}
                      <IconButton
                        label={t('tutorChat.error.dismiss')}
                        type="button"
                        onClick={() => {
                          setError(null)
                          setRetryText(null)
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void send(input)
              }}
            >
              <input
                className="input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('tutorChat.input.placeholder')}
                disabled={streaming}
              />
              <IconButton
                label={t('tutorChat.send')}
                type="submit"
                variant="primary"
                disabled={streaming || !input.trim()}
              >
                <Send className="h-4 w-4" />
              </IconButton>
            </form>
          </div>
        </MotionSurface>
      )}

      {sessionId != null && messages.length >= 2 && (
        // Provider-none users get this too: the summary POST has an explicit
        // manual mode (raw transcript structured for self-review) and the
        // guided steps render beneath it (rule 9, F-09).
        <MotionSurface id="tutor.page">
          <div className="panel space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tertiary">
                <Sparkles className="h-3.5 w-3.5" /> {t('tutorChat.summary.heading')}
              </div>
              <button
                type="button"
                className="btn text-xs"
                disabled={summaryLoading}
                onClick={() => runSummary.mutate()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {summaryLoading ? t('tutorChat.summary.running') : t('tutorChat.summary.run')}
              </button>
            </div>

            {summary && (
              <div className="space-y-3 text-sm">
                <p className="text-neutral-600 dark:text-secondary">{summary.summary}</p>
                {summary.usedAI === false && summaryManualData?.manual && (
                  <div className="rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)">
                    <div className="label mb-1">
                      {t('tutorChat.summary.byHand', { title: summaryManualData.manual.title })}
                    </div>
                    <p className="mb-2 text-xs text-tertiary">{summaryManualData.manual.summary}</p>
                    <ol className="list-decimal space-y-1 ps-5 text-xs text-tertiary">
                      {summaryManualData.manual.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {summary.gaps.length > 0 && (
                  <div>
                    <div className="label mb-1">{t('tutorChat.summary.gaps')}</div>
                    <ul className="list-disc space-y-0.5 ps-5 text-xs">
                      {summary.gaps.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {summary.understood.length > 0 && (
                  <div>
                    <div className="label mb-1">{t('tutorChat.summary.understood')}</div>
                    <ul className="list-disc space-y-0.5 ps-5 text-xs text-tertiary">
                      {summary.understood.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {summary.cards.length > 0 && (
                  <div className="space-y-2">
                    <div className="label">
                      {t('tutorChat.summary.cards', { count: summary.cards.length })}
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {summary.cards.map((c, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-neutral-200 p-2 text-xs dark:border-(--hub-border)"
                        >
                          <span className="block font-medium">
                            <MathText text={c.front} />
                          </span>
                          <span className="text-tertiary">
                            <MathText text={c.back} />
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="input w-48"
                        value={summaryDeck ?? ''}
                        onChange={(e) => setSummaryDeck(Number(e.target.value) || null)}
                        aria-label={t('tutorChat.summary.deckLabel')}
                      >
                        <option value="">{t('tutorChat.summary.deckPlaceholder')}</option>
                        {(decksQuery.data?.decks ?? []).map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn text-xs"
                        disabled={!summaryDeck || saveSummaryCards.isPending}
                        onClick={() => saveSummaryCards.mutate()}
                      >
                        <Save className="h-3.5 w-3.5" />{' '}
                        {t('tutorChat.summary.save', { count: summary.cards.length })}
                      </button>
                      {!summary.usedAI && (
                        <span className="text-xs text-faint">
                          {t('tutorChat.summary.noProvider')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </MotionSurface>
      )}

      {!manual && (
        <MotionSurface id="tutor.page" when="view">
          <div className="panel">
            <button
              type="button"
              className="flex w-full items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tertiary"
              onClick={() => setSessionsOpen((v) => !v)}
            >
              <History className="h-3.5 w-3.5" /> {t('tutorChat.sessions.heading')}
              {sessionId != null && (
                <span className="ms-1 normal-case text-faint">
                  {t('tutorChat.sessions.current', { id: sessionId })}
                </span>
              )}
              <span className="ms-auto">{sessionsOpen ? '−' : '+'}</span>
            </button>
            {/* The list is this read. A failed read fell through to the empty state below, so a
                reader with a year of past sessions was told they had none. */}
            {sessionsOpen && (
              <ul className="mt-2 space-y-1">
                {(sessionsData?.sessions ?? []).map((s2) => (
                  <li key={s2.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                      onClick={() => void loadSession(s2.id)}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {s2.title || t('tutorChat.sessions.untitled', { id: s2.id })}
                      </span>
                      <span className="ms-2 shrink-0 text-xs text-faint">
                        {formatMoment(new Date(s2.createdAt), currentAppLocale(), 'date') ?? ''}
                      </span>
                    </button>
                  </li>
                ))}
                {!sessionsFailed && (sessionsData?.sessions ?? []).length === 0 && (
                  <li className="px-2 py-1 text-xs text-faint">{t('tutorChat.sessions.none')}</li>
                )}
                {sessionsFailed && (
                  <li className="pt-1">
                    <LocalizedLoadFailure
                      error={sessionsError}
                      what={t('failure.what.history')}
                      onRetry={() => void refetchSessions()}
                    />
                  </li>
                )}
              </ul>
            )}
          </div>
        </MotionSurface>
      )}

      {!manual && (
        <MotionSurface id="tutor.page" when="view">
          <div className="panel">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tertiary">
              <Lightbulb className="h-3.5 w-3.5" /> {t('tutorChat.hints.heading')}
              {!canReveal && (
                <span className="ms-auto normal-case text-faint">
                  {t('tutorChat.hints.locked')}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {LADDER.map((l, i) => {
                const locked = i === LADDER.length - 1 && !canReveal
                return (
                  <button
                    key={l.step}
                    className="btn-ghost text-xs"
                    disabled={streaming || locked || i > ladderStep}
                    onClick={() => climbLadder(i)}
                    title={locked ? t('tutorChat.hints.lockedTitle') : undefined}
                  >
                    {t(l.labelKey, { n: i + 1 })}
                  </button>
                )
              })}
            </div>
          </div>
        </MotionSurface>
      )}
    </div>
  )
}
