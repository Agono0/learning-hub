'use client'

/**
 * The learner's side of a dispute (spec 24/14 ARE-166..172, 24.38 ARE-330).
 *
 * What it shows: the questions they flagged while sitting, every dispute they opened with its state
 * and the decision if there is one, and how long the result can still be disputed. What it does: open
 * a dispute on one question with a reason, or withdraw one nobody has decided yet.
 *
 * Two rules the copy keeps: the original score is never hidden by a decision (a decision that moved
 * credit says what it moved from and to), and a closed window is explained rather than the action
 * being hidden.
 */
import React, { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Dispute, QuestionFlag } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { SelectField, TextArea } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import './exam-profiles-lane-catalogs'

interface DisputesView {
  flags: QuestionFlag[]
  disputes: Dispute[]
  summary: {
    total: number
    open: number
    inReview: number
    decided: number
    withdrawn: number
    escalated: number
    regraded: number
  }
  appeal: {
    state: 'open' | 'closed' | 'no_limit'
    closesAtMs: number | null
    daysLeft: number | null
  }
}

export interface DisputeQuestion {
  cardId: number
  /** The question's number on the paper, as the review numbers it. */
  index: number
  prompt: string
}

const STATE_KEY: Record<Dispute['state'], string> = {
  open: 'exam.dispute.state.open',
  in_review: 'exam.dispute.state.inReview',
  decided: 'exam.dispute.state.decided',
  withdrawn: 'exam.dispute.state.withdrawn',
  escalated: 'exam.dispute.state.escalated',
}

const KIND_KEY: Record<QuestionFlag['kind'], string> = {
  unclear: 'exam.dispute.kind.unclear',
  suspected_key: 'exam.dispute.kind.suspectedKey',
  check_later: 'exam.dispute.kind.checkLater',
}

const OUTCOME_KEY: Record<string, string> = {
  upheld: 'exam.dispute.outcome.upheld',
  rejected: 'exam.dispute.outcome.rejected',
  partially_upheld: 'exam.dispute.outcome.partiallyUpheld',
}

/** One refusal code, said in the reader's language instead of as a code. */
/** The sentence a refusal asks for, with the numbers the server sent beside its code. */
function refusalKey(err: unknown): {
  key: string
  params?: Record<string, string | number>
} {
  const shaped = err as { code?: unknown; detail?: { params?: unknown } } | null
  const code = typeof shaped?.code === 'string' ? shaped.code : ''
  const raw = shaped?.detail?.params
  const params =
    raw && typeof raw === 'object' ? (raw as Record<string, string | number>) : undefined
  const known = [
    'sitting_open',
    'window_closed',
    'reason_required',
    'unknown_question',
    'duplicate_open',
    'not_the_learner',
    'not_the_grader',
    'illegal_transition',
    'already_decided',
    'same_decider',
    'bad_credit',
    'bad_flag_kind',
    'actor_required',
  ]
  return {
    key: known.includes(code) ? `exam.dispute.code.${code}` : 'exam.dispute.failed',
    params: known.includes(code) ? params : undefined,
  }
}

export function ExamDisputeSection({
  attemptId,
  questions,
}: {
  attemptId: number
  questions: readonly DisputeQuestion[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [cardId, setCardId] = useState<string>(questions[0] ? String(questions[0].cardId) : '')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [errorParams, setErrorParams] = useState<Record<string, string | number> | undefined>()

  const q = useQuery({
    queryKey: ['exam-disputes', attemptId],
    queryFn: () => apiGet<DisputesView>('/api/exam-attempts/disputes', { attemptId }),
    refetchOnWindowFocus: false,
  })

  const open = useMutation({
    mutationFn: (input: { cardId: number; reason: string }) =>
      apiSend<{ dispute: Dispute }>('/api/exam-attempts/disputes', 'POST', {
        attemptId,
        action: 'open',
        cardId: input.cardId,
        reason: input.reason,
      }),
    onSuccess: () => {
      setReason('')
      setError('')
      setErrorParams(undefined)
      void queryClient.invalidateQueries({ queryKey: ['exam-disputes', attemptId] })
    },
    onError: (err: unknown) => {
      const refusal = refusalKey(err)
      setError(refusal.key)
      setErrorParams(refusal.params)
    },
  })

  const withdraw = useMutation({
    mutationFn: (disputeId: number) =>
      apiSend<{ dispute: Dispute }>(`/api/exam-attempts/disputes/${disputeId}`, 'POST', {
        action: 'withdraw',
        as: 'learner',
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['exam-disputes', attemptId] }),
    onError: (err: unknown) => {
      const refusal = refusalKey(err)
      setError(refusal.key)
      setErrorParams(refusal.params)
    },
  })

  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }),
    [locale],
  )

  if (q.isLoading) return <Skeleton className="h-32" />
  if (q.isError || !q.data) return <Callout tone="warning">{t('exam.dispute.failed')}</Callout>
  const { flags, disputes, summary, appeal } = q.data
  const windowClosed = appeal.state === 'closed'
  const canOpen = !windowClosed && questions.length > 0

  return (
    <Panel className="space-y-4 p-5" data-testid="exam-dispute-section">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-sm font-semibold">{t('exam.dispute.title')}</h2>
        <span className="text-xs text-tertiary" data-testid="exam-dispute-summary">
          {t('exam.dispute.summary', {
            open: summary.open + summary.inReview + summary.escalated,
            decided: summary.decided,
          })}
        </span>
      </div>

      <p className="text-xs text-tertiary" data-testid="exam-dispute-window">
        {windowClosed
          ? t('exam.dispute.windowClosed')
          : appeal.state === 'no_limit'
            ? t('exam.dispute.windowNoLimit')
            : t('exam.dispute.windowOpen', {
                date: appeal.closesAtMs ? dateFormat.format(new Date(appeal.closesAtMs)) : '',
              })}
      </p>

      {summary.regraded > 0 && (
        <Callout tone="info" title={t('exam.dispute.regradedTitle')}>
          {t('exam.dispute.regradedBody', { count: summary.regraded })}
        </Callout>
      )}

      {flags.length > 0 && (
        <div className="space-y-1" data-testid="exam-dispute-flags">
          <p className="text-xs font-medium text-secondary">{t('exam.dispute.flags')}</p>
          <ul className="space-y-1 text-xs text-tertiary">
            {flags.map((flag, i) => (
              <li key={`${flag.cardId}-${i}`} className="flex flex-wrap gap-x-2">
                <span dir="ltr" className="tabular-nums">
                  {numberOf(questions, flag.cardId)}
                </span>
                <span>{t(KIND_KEY[flag.kind])}</span>
                {flag.note && <span className="text-secondary">{flag.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {disputes.length === 0 ? (
        <EmptyState title={t('exam.dispute.empty')} description={t('exam.dispute.emptyBody')} />
      ) : (
        <ul className="space-y-2" data-testid="exam-dispute-list">
          {disputes.map((dispute) => {
            const decision = dispute.decisions[dispute.decisions.length - 1]
            return (
              <li
                key={dispute.id}
                className="space-y-1 rounded-lg border border-subtle p-3"
                data-testid="exam-dispute-row"
                data-state={dispute.state}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    <span dir="ltr" className="tabular-nums">
                      {numberOf(questions, dispute.cardId)}
                    </span>
                  </p>
                  <span className="text-xs font-semibold">{t(STATE_KEY[dispute.state])}</span>
                </div>
                <p className="text-sm text-secondary">{dispute.reason}</p>
                {decision && (
                  <p className="text-xs text-tertiary" data-testid="exam-dispute-decision">
                    {t('exam.dispute.decision', {
                      outcome: t(OUTCOME_KEY[decision.outcome] ?? 'exam.dispute.outcome.rejected'),
                      from: Math.round(decision.creditBefore * 100),
                      to: Math.round(decision.credit * 100),
                    })}
                    {' · '}
                    {t('exam.dispute.decidedBy', {
                      who: decision.decidedBy,
                      date: dateFormat.format(new Date(decision.decidedAt)),
                    })}
                  </p>
                )}
                {decision?.reason && <p className="text-xs text-tertiary">{decision.reason}</p>}
                {(dispute.state === 'open' || dispute.state === 'in_review') && (
                  <Button
                    variant="ghost"
                    onClick={() => withdraw.mutate(dispute.id)}
                    disabled={withdraw.isPending}
                  >
                    {t('exam.dispute.withdraw')}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {canOpen && (
        <div
          className="space-y-2 rounded-xl border border-subtle p-3"
          data-testid="exam-dispute-open"
        >
          <p className="text-xs font-medium text-secondary">{t('exam.dispute.openTitle')}</p>
          <SelectField
            label={t('exam.dispute.question')}
            value={cardId}
            onChange={(e) => setCardId(e.target.value)}
          >
            {questions.map((question) => (
              <option key={question.cardId} value={question.cardId}>
                {question.index}. {question.prompt.slice(0, 80)}
              </option>
            ))}
          </SelectField>
          <TextArea
            label={t('exam.dispute.reason')}
            hint={t('exam.dispute.reasonHint')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
          {error && <Callout tone="warning">{t(error, errorParams)}</Callout>}
          <Button
            onClick={() => open.mutate({ cardId: Number(cardId), reason })}
            disabled={open.isPending || reason.trim() === ''}
          >
            {t('exam.dispute.submit')}
          </Button>
        </div>
      )}
    </Panel>
  )
}

function numberOf(questions: readonly DisputeQuestion[], cardId: number): string {
  const found = questions.find((q) => q.cardId === cardId)
  return found ? String(found.index) : String(cardId)
}

