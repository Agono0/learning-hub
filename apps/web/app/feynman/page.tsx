'use client'

import React from 'react'

/**
 * Feynman teach-back: pick a concept → explain it → the AI plays a confused
 * 12-year-old (2-3 follow-ups) → grade → coverage, misconceptions, and the
 * gap-cards it generated (.celebrate).
 *
 * Provider 'none' (the default) never dead-ends: manual mode = teach a real
 * person (or a rubber duck) + the self-assessment rubric the user fills in
 * themselves (coverage / misconceptions / gaps / gap-cards), with the
 * prompt-transport flow for any external chatbot. Gap-cards save via the
 * regular bulk card endpoint — no AI involved.
 */
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { GraduationCap, Send, Sparkles } from 'lucide-react'
import { type FeynmanDiagnosticReport } from '@learning-hub/core/feynman'
import { TransportPanel, useAiStatus, type ManualModeInfo } from '@/components/TransportPanel'
import { apiGet, apiSend, apiStream } from '@/lib/transport'
import { FeynmanExplanationCard, IconButton, PageHeader } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { FeynmanSocraticStudio } from '@/components/FeynmanSocraticStudio'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { MathText } from '@/ui/MathText'
import { MotionSurface } from '@/motion'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'

interface Msg {
  /** stable client-side identity — the message list grows during a session */
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface GradeResult {
  coverage: number
  misconceptions: string[]
  gaps: string[]
}

/**
 * Why a gap card could not be saved: the decks read failed, or it answered with no decks. Shown
 * where the save was pressed, because a save that quietly does nothing reads as a save that worked.
 */
function GapCardSaveFailure({
  failure,
}: {
  failure: { error: unknown; onRetry: () => void } | { message: string }
}) {
  return (
    <div className="mt-2">
      {'message' in failure ? (
        <p className="text-xs text-status-warning-text">{failure.message}</p>
      ) : (
        <LoadFailure error={failure.error} what="your decks" onRetry={failure.onRetry} />
      )}
    </div>
  )
}

function useManualMode(feature: string, enabled: boolean, sessionId?: number | null) {
  return useQuery<{ manual: ManualModeInfo | null }>({
    queryKey: ['ai-transport-manual', feature, sessionId ?? null],
    queryFn: () =>
      apiGet<{ manual: ManualModeInfo | null }>(
        `/api/ai/transport?feature=${feature}${sessionId ? `&sessionId=${sessionId}` : ''}`,
      ),
    enabled,
    staleTime: 60_000,
  })
}

/**
 * GSAP count-up for the teach-back coverage score (the page's headline
 * number). SSR and reduced-motion render the final number.
 */
function CountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return <span ref={ref}>{value}</span>
}

export default function FeynmanPage() {
  // GSAP moment for this page: the manual self-assessment rubric rows rise in
  // with a capped stagger on scroll into view (rows carry no framer animation
  // of their own — the page beats are ClayIn's).
  const rubricRevealRef = useGsapReveal<HTMLDivElement>()
  const { data: aiStatus } = useAiStatus()
  const manual = aiStatus?.configured === false
  const { data: studentManual } = useManualMode('feynman-student', manual)

  const [viewMode, setViewMode] = useState<'studio' | 'dialogue'>('studio')
  const [concept, setConcept] = useState('')
  const [explanation, setExplanation] = useState('')
  const [started, setStarted] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [sessionId, setSessionId] = useState<number | null>(null)
  // The grader envelope is built from a chat session, so it is only requested once one exists
  // (without a sessionId the server answers 400 on every page load).
  const { data: graderManual } = useManualMode('feynman-grader', manual && !!sessionId, sessionId)
  const [grade, setGrade] = useState<GradeResult | null>(null)
  const [gapCards, setGapCards] = useState<{ front: string; back: string }[]>([])
  // A failed request keeps the error itself plus the retry that can fix it, never its message:
  // a non-JSON 5xx makes the transport build that message from the response body, so rendering
  // it printed a fragment of the server's error page as body text. LoadFailure classifies the
  // error and never echoes it.
  const [failure, setFailure] = useState<{
    error: unknown
    what: string
    onRetry: () => void
  } | null>(null)
  const [grading, setGrading] = useState(false)
  // manual-mode self-assessment state
  const [selfCoverage, setSelfCoverage] = useState<number | ''>('')
  const [selfMisconceptions, setSelfMisconceptions] = useState('')
  const [selfGaps, setSelfGaps] = useState('')
  const [selfCards, setSelfCards] = useState('')
  const [savedCards, setSavedCards] = useState<number | null>(null)
  const [followUps, setFollowUps] = useState(0)

  const [deckId, setDeckId] = useState<number | ''>('')
  const [initialConfidence, setInitialConfidence] = useState(4)
  const [feynmanReport, setFeynmanReport] = useState<FeynmanDiagnosticReport | null>(null)
  // Saving a gap card needs a deck from this read. It runs wherever that save can happen, not only
  // inside the manual grade panel, so an answer exists by the time the card button is pressed.
  const decksQuery = useQuery<{ decks: { id: number; name: string }[] }>({
    queryKey: ['decks-for-teachback'],
    queryFn: () => apiGet<{ decks: { id: number; name: string }[] }>('/api/decks'),
    enabled: (manual && started) || Boolean(feynmanReport),
  })
  const decksData = decksQuery.data
  // The gap-card save's own answer, when it could not choose a deck: the read failed, or it came
  // back with none. Kept apart from `failure`, which belongs to the grading panel.
  const [gapCardSaveFailure, setGapCardSaveFailure] = useState<
    { error: unknown; onRetry: () => void } | { message: string } | null
  >(null)

  const runEvaluation = async (c: string, e: string, conf: number) => {
    if (!c.trim() || !e.trim()) return
    try {
      const res = await apiSend<{ ok?: boolean; report?: FeynmanDiagnosticReport }>(
        '/api/cognitive/feynman-eval',
        'POST',
        {
          concept: c.trim(),
          explanation: e.trim(),
          initialConfidence: conf,
        },
      )
      if (res.ok && res.report) {
        setFeynmanReport(res.report)
      }
    } catch {
      // ignore
    }
  }

  const handleSaveCard = async (card: { front: string; back: string; tags: string[] }) => {
    setGapCardSaveFailure(null)
    // The chosen deck, or the first deck of an answer. `?? 1` used to stand behind this and put the
    // card in deck 1 when the read never answered - a deck the person never chose, written to
    // silently. Nothing is written now unless a read names the deck.
    let dId = typeof deckId === 'number' ? deckId : decksData?.decks?.[0]?.id
    if (dId === undefined) {
      const retry = await decksQuery.refetch()
      dId = retry.data?.decks?.[0]?.id
      if (dId === undefined) {
        const error = retry.error ?? decksQuery.error
        setGapCardSaveFailure(
          error
            ? { error, onRetry: () => void decksQuery.refetch() }
            : { message: 'No deck to save into yet. Create one, then save the card again.' },
        )
        return
      }
    }
    try {
      await apiSend('/api/cards?bulk=1', 'PUT', {
        deckId: dId,
        items: [
          {
            type: 'basic',
            content: { basic: { front: card.front, back: card.back } },
            tags: card.tags,
          },
        ],
      })
    } catch {
      // ignore
    }
  }

  const start = () => {
    if (!concept.trim() || !explanation.trim()) return
    const first: Msg = {
      id: crypto.randomUUID(),
      role: 'user',
      content: `Let me explain "${concept.trim()}": ${explanation.trim()}`,
    }
    setStarted(true)
    setMessages([first])
    void runEvaluation(concept, explanation, initialConfidence)
    if (manual) {
      // no AI: the explanation sits in the transcript; follow-ups are self-asked
      setFollowUps(0)
      return
    }
    void chat([first])
  }

  const chat = async (history: Msg[]) => {
    setStreaming(true)
    setFailure(null)
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'assistant', content: '' }])
    try {
      await apiStream(
        '/api/ai/chat',
        {
          sessionId: sessionId ?? undefined,
          kind: 'feynman',
          contextType: 'concept',
          // send only the wire shape — ids are a client-side rendering concern
          messages: history.map(({ role, content }) => ({ role, content })),
        },
        (chunk) => {
          setMessages((m) => {
            const copy = [...m]
            const last = copy[copy.length - 1]
            if (last?.role === 'assistant')
              copy[copy.length - 1] = { ...last, content: last.content + chunk }
            return copy
          })
        },
        (sid) => setSessionId(Number(sid)),
      )
      setFollowUps((n) => n + 1)
    } catch (e) {
      setFailure({
        error: e,
        what: "the student's follow-up",
        onRetry: () => void chat(history),
      })
    } finally {
      setStreaming(false)
    }
  }

  const send = async () => {
    const content = input.trim()
    if (!content || streaming) return
    const next: Msg[] = [...messages, { id: crypto.randomUUID(), role: 'user', content }]
    setMessages(next)
    setInput('')
    if (manual) {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content:
            '(Manual mode — that answer is for your listener. Note where you hesitated: it goes in the rubric below.)',
        },
      ])
      setFollowUps((n) => n + 1)
      return
    }
    await chat(next)
  }

  const saveGapCards = useMutation({
    mutationFn: async () => {
      const items = selfCards
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [front, back] = line.split('::')
          return {
            type: 'basic',
            content: { basic: { front: (front ?? '').trim(), back: (back ?? '').trim() } },
            tags: ['teachback', 'gap', 'manual'],
          }
        })
        .filter((i) => i.content.basic.front && i.content.basic.back)
      const body = await apiSend<{ ok?: boolean; created?: number; error?: string }>(
        '/api/cards?bulk=1',
        'PUT',
        {
          deckId: Number(deckId),
          items,
        },
      )
      if (!body.ok) throw new Error(body.error ?? 'saving cards failed')
      return body.created ?? 0 // the bulk route returns a count (ids are in cardIds)
    },
    onSuccess: (n) => setSavedCards(n),
    onError: (e) =>
      setFailure({
        error: e,
        what: 'saving the gap cards',
        onRetry: () => saveGapCards.mutate(),
      }),
  })

  const doGrade = async () => {
    if (!sessionId) return
    setGrading(true)
    setFailure(null)
    try {
      const body = await apiSend<{
        ok?: boolean
        score?: GradeResult & { suggestedCards?: { front: string; back: string }[] }
        error?: string
      }>('/api/ai/feynman/grade', 'POST', { sessionId })
      if (!body.ok) {
        setFailure({
          error: new Error(body.error ?? 'grading failed'),
          what: 'the grade',
          onRetry: () => void doGrade(),
        })
        return
      }
      setGrade({
        coverage: body.score!.coverage,
        misconceptions: body.score!.misconceptions,
        gaps: body.score!.gaps,
      })
      setGapCards(body.score!.suggestedCards ?? [])
      void runEvaluation(concept, explanation, initialConfidence)
    } catch (e) {
      setFailure({ error: e, what: 'the grade', onRetry: () => void doGrade() })
    } finally {
      setGrading(false)
    }
  }

  const applySelfGrade = () => {
    setGrade({
      coverage: typeof selfCoverage === 'number' ? selfCoverage : 0,
      misconceptions: selfMisconceptions
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      gaps: selfGaps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    })
    setGapCards([])
    void runEvaluation(concept, explanation, initialConfidence)
  }

  const resetAll = () => {
    setStarted(false)
    setMessages([])
    setGrade(null)
    setSessionId(null)
    setConcept('')
    setExplanation('')
    setSelfCoverage('')
    setSelfMisconceptions('')
    setSelfGaps('')
    setSelfCards('')
    setSavedCards(null)
    setFollowUps(0)
    setFeynmanReport(null)
    setInitialConfidence(4)
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Entrance beats: header → the working panel. SSR-safe — ClayIn
            renders the final state server-side and animates client-side only
            when motionOK() allows (reduced-motion / e-ink never see it). */}
        <MotionSurface id="feynman.page">
          <PageHeader
            title="Feynman Teach-back"
            subtitle={
              viewMode === 'studio'
                ? 'Self-explanation & Socratic reflection: simplify concepts for children or novices, detect jargon, and bridge gaps.'
                : manual
                  ? 'Manual mode: no AI configured — explain to a real person (or a rubber duck), then grade yourself with the rubric below.'
                  : 'Explain a concept as if to a 12-year-old. A confused student will ask follow-ups, then you get graded on coverage, misconceptions, and gaps.'
            }
            actions={
              <div className="flex rounded-lg bg-neutral-200/70 p-1 dark:bg-neutral-800">
                <button
                  type="button"
                  onClick={() => setViewMode('studio')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    viewMode === 'studio'
                      ? 'bg-white font-semibold text-strong shadow-xs dark:bg-neutral-700'
                      : 'text-secondary hover:text-strong dark:text-faint dark:hover:text-neutral-200'
                  }`}
                >
                  Socratic Studio
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('dialogue')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    viewMode === 'dialogue'
                      ? 'bg-white font-semibold text-strong shadow-xs dark:bg-neutral-700'
                      : 'text-secondary hover:text-strong dark:text-faint dark:hover:text-neutral-200'
                  }`}
                >
                  AI Dialogue
                </button>
              </div>
            }
          />
        </MotionSurface>

        {viewMode === 'studio' ? (
          <MotionSurface id="feynman.page" delayS={staggerDelay(1)}>
            <FeynmanSocraticStudio
              initialConcept={concept || undefined}
              initialExplanation={explanation || undefined}
            />
          </MotionSurface>
        ) : (
          <MotionSurface id="feynman.page" delayS={staggerDelay(1)}>
            <div className="panel space-y-3">
              <div>
                <label className="label mb-1 block">Concept you're teaching</label>
                <input
                  className="input"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="e.g. Bayesian updating"
                />
              </div>
              <div>
                <label className="label mb-1 block">
                  Your explanation (start here — the student will interrupt)
                </label>
                <textarea
                  className="input min-h-40"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain it plainly. Jargon will be questioned…"
                />
              </div>
              <div className="space-y-1.5">
                <label className="label mb-1 block">
                  Pre-Explanation Confidence (Rozenblit & Keil Calibration)
                </label>
                <div className="grid grid-cols-5 gap-1.5 text-xs">
                  {[
                    { val: 1, label: '1 - Clueless' },
                    { val: 2, label: '2 - Novice' },
                    { val: 3, label: '3 - Familiar' },
                    { val: 4, label: '4 - Confident' },
                    { val: 5, label: '5 - Expert' },
                  ].map(({ val, label }) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInitialConfidence(val)}
                      className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                        initialConfidence === val
                          ? 'border-indigo-500 bg-indigo-500/15 font-semibold text-ac-text dark:text-indigo-300'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:text-faint'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className="btn"
                  onClick={start}
                  disabled={!concept.trim() || !explanation.trim()}
                >
                  <GraduationCap className="h-4 w-4" /> Start teaching
                </button>
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => void runEvaluation(concept, explanation, initialConfidence)}
                  disabled={!concept.trim() || !explanation.trim()}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Analyze Readability & Jargon
                </button>
              </div>
            </div>
          </MotionSurface>
        )}

        {viewMode !== 'studio' && feynmanReport && (
          <MotionSurface id="feynman.page" delayS={staggerDelay(2)}>
            <FeynmanExplanationCard report={feynmanReport} onSaveGapCard={handleSaveCard} />
            {gapCardSaveFailure && <GapCardSaveFailure failure={gapCardSaveFailure} />}
          </MotionSurface>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Teaching view: header → dialogue panel rise on start; the grade
          "celebrate" panel rises in once grading lands. Messages inside the
          transcript are never animated (chat UX). SSR-safe via the foundation. */}
      <MotionSurface id="feynman.page">
        <PageHeader
          title={`Teaching: ${concept}`}
          subtitle={
            manual
              ? 'Answer your listener from memory. Every stumble is rubric data.'
              : "Answer the student's questions. One question at a time — just like they'd ask."
          }
          actions={
            !manual && (
              <button
                className="btn"
                onClick={doGrade}
                disabled={grading || streaming || !sessionId}
              >
                <Sparkles className="h-4 w-4" /> {grading ? 'Grading…' : 'Grade my teach-back'}
              </button>
            )
          }
        />
      </MotionSurface>

      <MotionSurface id="feynman.page">
        <div className="panel flex h-[45vh] flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto pe-1">
            {manual && (
              <div className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 p-3 text-xs text-ac-text">
                {studentManual?.manual?.title ?? 'Teach a real 12-year-old'}:{' '}
                {(studentManual?.manual?.steps ?? []).map((s, i) => (
                  <div key={i}>{s}</div>
                ))}
              </div>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ms-auto bg-ac-fill text-white'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2)'
                }`}
              >
                {m.content || '…'}
              </div>
            ))}
          </div>
          {failure ? (
            <div className="mt-2">
              {planLimitRefusal(failure.error) ? (
                <PlanLimitNotice error={failure.error} />
              ) : (
                <LoadFailure error={failure.error} what={failure.what} onRetry={failure.onRetry} />
              )}
            </div>
          ) : null}
          {feynmanReport && feynmanReport.socraticProbes.length > 0 && !grade && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-2 dark:border-(--hub-border)">
              <span className="text-xs font-medium text-faint">Socratic probes:</span>
              {feynmanReport.socraticProbes.slice(0, 2).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setInput(p.prompt)}
                  className="max-w-[260px] truncate rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs text-neutral-600 hover:border-indigo-400 hover:text-ac-text dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:text-secondary"
                  title={p.prompt}
                >
                  {p.prompt}
                </button>
              ))}
            </div>
          )}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <input
              className="input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                manual ? 'Log your answers + the questions you got asked…' : 'Explain further…'
              }
              disabled={streaming || Boolean(grade)}
            />
            <IconButton
              label="Send teach-back"
              type="submit"
              variant="primary"
              disabled={streaming || !input.trim() || Boolean(grade)}
            >
              <Send className="h-4 w-4" />
            </IconButton>
          </form>
        </div>
      </MotionSurface>

      {manual && !grade && graderManual?.manual && (
        <MotionSurface id="feynman.page">
          <div className="panel space-y-3">
            <h2 className="text-sm font-semibold">
              Self-assessment rubric — grade substance, not style
            </h2>
            <p className="text-xs text-tertiary">{graderManual.manual.summary}</p>
            <div ref={rubricRevealRef} className="space-y-3">
              {graderManual.manual.rubric?.map((r) => (
                <div key={r.key}>
                  <label className="label mb-1 block">{r.label}</label>
                  <p className="mb-1 text-xs text-tertiary">{r.hint}</p>
                  {r.key === 'coverage' ? (
                    <input
                      className="input w-32"
                      type="number"
                      min={0}
                      max={100}
                      value={selfCoverage}
                      onChange={(e) =>
                        setSelfCoverage(
                          e.target.value === ''
                            ? ''
                            : Math.max(0, Math.min(100, Number(e.target.value))),
                        )
                      }
                      placeholder="0–100"
                    />
                  ) : (
                    <textarea
                      className="input min-h-16 text-xs"
                      value={
                        r.key === 'misconceptions'
                          ? selfMisconceptions
                          : r.key === 'gaps'
                            ? selfGaps
                            : selfCards
                      }
                      onChange={(e) => {
                        if (r.key === 'misconceptions') setSelfMisconceptions(e.target.value)
                        else if (r.key === 'gaps') setSelfGaps(e.target.value)
                        else setSelfCards(e.target.value)
                      }}
                      placeholder={
                        r.key === 'suggestedCards'
                          ? 'What is ____? :: A single-idea answer'
                          : 'One per line…'
                      }
                    />
                  )}
                </div>
              ))}
            </div>
            <button className="btn text-sm" disabled={selfCoverage === ''} onClick={applySelfGrade}>
              Apply my self-grade
            </button>
          </div>
        </MotionSurface>
      )}

      {grade && (
        <MotionSurface id="feynman.page">
          <div className="celebrate panel space-y-4">
            {feynmanReport && (
              <FeynmanExplanationCard
                report={feynmanReport}
                onSelectProbe={(probe) => setInput(probe.prompt)}
                onSaveGapCard={handleSaveCard}
              />
            )}
            {gapCardSaveFailure && <GapCardSaveFailure failure={gapCardSaveFailure} />}
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-ac-text">
                <CountUp value={grade.coverage} />%
              </div>
              <div className="text-sm text-tertiary">
                {manual ? 'concept coverage (self-graded)' : 'concept coverage'}
              </div>
            </div>
            {grade.misconceptions.length > 0 && (
              <div>
                <div className="label mb-1">Misconceptions</div>
                <ul className="list-disc space-y-1 ps-5 text-sm text-danger-text">
                  {/* fixed list from one grade response — never reordered, index keys are safe */}
                  {grade.misconceptions.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {grade.gaps.length > 0 && (
              <div>
                <div className="label mb-1">Gaps</div>
                <ul className="list-disc space-y-1 ps-5 text-sm text-status-warning-text">
                  {/* fixed list from one grade response — never reordered, index keys are safe */}
                  {grade.gaps.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>
            )}

            {manual ? (
              <div className="space-y-2">
                <div className="label">Save gap-cards ({followUps} answer(s) logged)</div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="input w-52"
                    value={deckId}
                    onChange={(e) => setDeckId(Number(e.target.value) || '')}
                  >
                    <option value="">Pick a deck…</option>
                    {(decksData?.decks ?? []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    className="input min-h-16 flex-1 text-xs"
                    placeholder={'One card per line: front :: back'}
                    value={selfCards}
                    onChange={(e) => setSelfCards(e.target.value)}
                  />
                  <button
                    className="btn text-xs"
                    disabled={!deckId || saveGapCards.isPending || !selfCards.trim()}
                    onClick={() => saveGapCards.mutate()}
                  >
                    {saveGapCards.isPending ? 'Saving…' : 'Save gap-cards'}
                  </button>
                </div>
                {/* The picker has no options from a failed read, and Save needs a chosen deck, so
                    without this the panel waits forever with nothing said. */}
                {decksQuery.isError && (
                  <LoadFailure
                    error={decksQuery.error}
                    what="your decks"
                    onRetry={() => void decksQuery.refetch()}
                  />
                )}
                {savedCards !== null && (
                  <p className="celebrate text-xs text-status-success-text">
                    {savedCards} card(s) created — scheduled for review.
                  </p>
                )}
              </div>
            ) : (
              gapCards.length > 0 && (
                <div>
                  <div className="label mb-2">Gap-cards created (scheduled for review)</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {/* fixed list from one grade response — never reordered, index keys are safe */}
                    {gapCards.map((c, i) => (
                      <div
                        key={i}
                        className="celebrate rounded-lg border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                      >
                        <div className="font-medium">
                          <MathText text={c.front} />
                        </div>
                        <div className="mt-1 text-tertiary">
                          <MathText text={c.back} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
            <button className="btn-ghost" onClick={resetAll}>
              Teach another concept
            </button>
          </div>
        </MotionSurface>
      )}

      {manual && !grade && (
        <TransportPanel
          feature="feynman-grader"
          params={{ sessionId: sessionId ?? undefined }}
          onValidated={(data) => {
            const d = data as GradeResult & { suggestedCards?: { front: string; back: string }[] }
            setGrade({ coverage: d.coverage, misconceptions: d.misconceptions, gaps: d.gaps })
            setGapCards(d.suggestedCards ?? [])
          }}
          defaultOpen={false}
        />
      )}
    </div>
  )
}
