'use client'

/**
 * Free Recall: paste a passage, study it, hide it, write what you remember,
 * then see recalled, partial and missed ideas. Missed ideas can be sent to the
 * Elaborative Interrogation bank. Data flows through @/lib/transport only.
 */
import React, { useState } from 'react'
import { Brain } from 'lucide-react'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { handoffState, scoreBody, suggestedWaitLabel } from '@/lib/free-recall-round'
import { passageFingerprint, readDraft, writeDraft } from '@/lib/free-recall-draft'
import { canStartStudy, MIN_PASSAGE_LENGTH } from '@/lib/free-recall-passage'
import { EmptyState, PageHeader, Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import type { EiFact } from '@learning-hub/core/elaborative-interrogation'
import type { RecallReport, UnitResult } from '@learning-hub/core/free-recall'

const API = '/api/free-recall'

interface ScoreResponse {
  report: RecallReport
  gaps: UnitResult[]
  eiFacts: EiFact[]
  next: { action: 'retry' | 'explain' | 'done'; reason: string }
  delayMinutes: number
  round: number
}

type Phase = 'edit' | 'study' | 'recall' | 'result'

export default function FreeRecallPage() {
  // The retry note is copy, not a sentence typed here: it lives in the lane catalog so a copy
  // change reaches it, and the Arabic surface gets it too.
  const { t } = useAppTranslator()
  const [phase, setPhase] = useState<Phase>('edit')
  const [passage, setPassage] = useState('')
  const [recall, setRecall] = useState('')
  const [history, setHistory] = useState<number[]>([])
  const [result, setResult] = useState<ScoreResponse | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  // The route is stateless, so the draft lives on the device: the passage and the rounds it has been
  // through come back on the next visit instead of the page starting over.
  React.useEffect(() => {
    const draft = readDraft()
    if (!draft) return
    setPassage(draft.passage)
    setHistory(draft.history)
  }, [])
  // A failed request keeps the error itself plus the retry that can fix it, never its message:
  // a non-JSON 5xx makes the transport build that message from the response body, so rendering
  // it printed a fragment of the server's error page as body text. LoadFailure classifies the
  // error and never echoes it.
  const [failure, setFailure] = useState<{
    error: unknown
    what: string
    onRetry: () => void
    /** One line under the failure, for a retry whose safety the person would otherwise guess. */
    note?: string
  } | null>(null)

  async function score() {
    setBusy(true)
    setFailure(null)
    try {
      const r = await apiSend<ScoreResponse>(API, 'POST', scoreBody(passage, recall, history))
      const nextHistory = [...history, r.report.recallScore]
      setResult(r)
      setHistory(nextHistory)
      writeDraft(passage, nextHistory)
      setPhase('result')
      setSent(false)
    } catch (e) {
      setFailure({ error: e, what: 'failure.what.freeRecallScore', onRetry: () => void score() })
    } finally {
      setBusy(false)
    }
  }

  async function sendGaps() {
    if (!result) return
    setBusy(true)
    // A retry that works must not leave the failure it answered on screen.
    setFailure(null)
    try {
      // One request per fact, and a retry sends them all again. That is safe because the bank's
      // `add` is idempotent: addEiFactIfNew drops a statement already in the active bank and answers
      // `duplicate: true`, so a fact sent before the failure is not stored twice.
      for (const f of result.eiFacts) {
        await apiSend(`/api/elaborative-interrogation/bank`, 'POST', {
          action: 'add',
          statement: f.statement,
          keyTerms: f.keyTerms,
          priorKnowledge: f.priorKnowledge,
        })
      }
      setSent(true)
    } catch (e) {
      setFailure({
        error: e,
        what: 'failure.what.freeRecallHandoff',
        onRetry: () => void sendGaps(),
        note: t('freeRecall.retryNote'),
      })
    } finally {
      setBusy(false)
    }
  }

  const btn = 'rounded bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-50'
  const handoff = handoffState({ gapCount: result?.eiFacts.length ?? 0, sent, busy, t })

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('s4.page.free-recall.title')}
        subtitle={t('s4.page.free-recall.subtitle')}
      />
      {failure ? (
        <div className="space-y-1">
          <LoadFailure error={failure.error} what={failure.what} onRetry={failure.onRetry} />
          {failure.note ? (
            <p
              role="note"
              className="text-sm text-neutral-600"
              data-testid="free-recall-retry-note"
            >
              {failure.note}
            </p>
          ) : null}
        </div>
      ) : null}

      {phase === 'edit' ? (
        <Panel>
          <label htmlFor="fr-passage" className="text-sm font-medium">
            {t('s4.el.freeRecall.passageLabel', { count: MIN_PASSAGE_LENGTH })}
          </label>
          <textarea
            id="fr-passage"
            className="mt-2 w-full rounded border p-2 text-sm"
            rows={8}
            value={passage}
            onChange={(e) => {
              const next = e.target.value
              // A score belongs to the passage it was measured against: a different passage starts
              // its round chain over.
              if (passageFingerprint(next) !== passageFingerprint(passage)) setHistory([])
              setPassage(next)
            }}
          />
          <button
            type="button"
            className={`${btn} mt-2`}
            disabled={!canStartStudy(passage)}
            onClick={() => {
              writeDraft(passage, history)
              setPhase('study')
            }}
          >
            {t('s4.el.freeRecall.start')}
          </button>
        </Panel>
      ) : null}

      {phase === 'study' ? (
        <Panel>
          <p className="whitespace-pre-wrap text-sm">{passage}</p>
          <button
            type="button"
            className={`${btn} mt-3`}
            onClick={() => {
              setRecall('')
              setPhase('recall')
            }}
          >
            {t('s4.el.freeRecall.hide')}
          </button>
        </Panel>
      ) : null}

      {phase === 'recall' ? (
        <Panel>
          <label htmlFor="fr-recall" className="text-sm font-medium">
            {t('s4.el.freeRecall.recallLabel')}
          </label>
          <textarea
            id="fr-recall"
            className="mt-2 w-full rounded border p-2 text-sm"
            rows={8}
            value={recall}
            onChange={(e) => setRecall(e.target.value)}
          />
          <button
            type="button"
            className={`${btn} mt-2`}
            disabled={busy}
            onClick={() => void score()}
          >
            {t('s4.el.freeRecall.check')}
          </button>
        </Panel>
      ) : null}

      {phase === 'result' && result ? (
        <Panel>
          <div className="space-y-3" aria-live="polite">
            <p className="text-sm font-medium">
              {t('s4.el.freeRecall.round', {
                round: result.round,
                score: result.report.recallScore,
                band: result.report.band,
                recalled: result.report.recalled,
                partial: result.report.partial,
                missed: result.report.missed,
              })}
            </p>
            <ul className="space-y-1 text-sm">
              {result.report.units.map((u) => (
                <li key={u.unit.id}>
                  <span className="font-mono text-xs">[{u.status}]</span> {u.unit.text}
                </li>
              ))}
            </ul>
            {result.report.intrusions.length > 0 ? (
              <div>
                <p className="text-sm font-medium">{t('s4.el.freeRecall.checkSentences')}</p>
                <ul className="list-disc ps-5 text-sm">
                  {result.report.intrusions.map((i) => (
                    <li key={i.text}>{i.text}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <ul className="list-disc ps-5 text-sm">
              {result.report.feedback.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="text-sm text-neutral-500">
              {t('s4.el.freeRecall.next', {
                action: result.next.action,
                reason: result.next.reason,
                wait: suggestedWaitLabel(result.delayMinutes, t),
              })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded border px-3 py-1.5 text-sm"
                onClick={() => setPhase('study')}
              >
                {t('s4.el.freeRecall.reread')}
              </button>
              {handoff.visible ? (
                <button
                  type="button"
                  className="rounded border px-3 py-1.5 text-sm disabled:opacity-50"
                  disabled={handoff.disabled}
                  onClick={() => void sendGaps()}
                >
                  {handoff.label}
                </button>
              ) : null}
            </div>
          </div>
        </Panel>
      ) : null}

      {phase === 'edit' && passage.trim().length === 0 ? (
        <EmptyState
          icon={<Brain className="h-6 w-6" />}
          title={t('s4.el.freeRecall.emptyTitle')}
        />
      ) : null}
    </div>
  )
}
