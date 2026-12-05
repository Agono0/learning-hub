'use client'

/**
 * The grader's dispute queue (spec 24.60 ARE-470, 24.74 ARE-554, 24.85 ARE-622).
 *
 * Every dispute waiting on someone in this workspace, oldest first, with the claim and the decision
 * on the row. A decision needs a reason and a credit, and a second review of an appeal needs a
 * different person: both are refused by the state machine and the refusal is said on the row, so the
 * screen never silently drops a decision.
 *
 * The form belongs to the row it is drawn in, so words typed against one learner are never sent
 * against another. A decision is taken in two presses, and a row that is already decided or
 * withdrawn says so instead of offering the button.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Dispute } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { formatAppDate } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
} from '@/ui'
import './exam-profiles-lane-catalogs'

interface QueueRow {
  dispute: Dispute
  attemptId: number
  cardId: number
}

const STATE_KEY: Record<Dispute['state'], string> = {
  open: 'exam.dispute.state.open',
  in_review: 'exam.dispute.state.inReview',
  decided: 'exam.dispute.state.decided',
  withdrawn: 'exam.dispute.state.withdrawn',
  escalated: 'exam.dispute.state.escalated',
}

/** The stored token is a storage value; the row shows the words the same lookup gives the picker. */
const OUTCOME_KEY: Record<DecisionOutcome, string> = {
  upheld: 'exam.dispute.outcome.upheld',
  partially_upheld: 'exam.dispute.outcome.partiallyUpheld',
  rejected: 'exam.dispute.outcome.rejected',
}

/** A decided or withdrawn dispute is closed to the queue; the state machine refuses the rest. */
function canDecide(state: Dispute['state']): boolean {
  return state !== 'decided' && state !== 'withdrawn'
}

export function ExamDisputeQueue() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  // The row whose decision is waiting for its second press; cleared when the write settles.
  const [confirming, setConfirming] = useState<number | null>(null)

  const q = useQuery({
    queryKey: ['exam-dispute-queue'],
    queryFn: () => apiGet<{ queue: QueueRow[] }>('/api/exam-attempts/disputes', { queue: 1 }),
    refetchOnWindowFocus: false,
  })

  const act = useMutation({
    mutationFn: (input: {
      id: number
      action: 'begin_review' | 'decide'
      outcome: DecisionOutcome
      credit: number
      reason: string
    }) =>
      apiSend<{ dispute: Dispute }>(`/api/exam-attempts/disputes/${input.id}`, 'POST', {
        action: input.action,
        as: 'grader',
        outcome: input.outcome,
        reason: input.reason,
        credit: input.credit,
      }),
    onSuccess: () => {
      setError('')
      setConfirming(null)
      void queryClient.invalidateQueries({ queryKey: ['exam-dispute-queue'] })
    },
    onError: (err: unknown) => {
      setConfirming(null)
      setError(refusalKey(err))
    },
  })

  const header = <PageHeader title={t('exam.disputeQueue.title')} />
  if (q.isLoading) {
    return (
      <div className="space-y-4">
        {header}
        <Skeleton className="h-40" />
      </div>
    )
  }
  if (q.isError || !q.data) {
    return (
      <div className="space-y-4">
        {header}
        <Callout tone="warning">{t('exam.disputeQueue.failed')}</Callout>
        <Button
          variant="secondary"
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
          data-testid="exam-dispute-queue-retry"
        >
          {t('exam.disputeQueue.retry')}
        </Button>
      </div>
    )
  }
  const rows = q.data.queue
  if (rows.length === 0) {
    return (
      <div className="space-y-4">
        {header}
        <EmptyState
          title={t('exam.disputeQueue.empty')}
          description={t('exam.disputeQueue.emptyBody')}
        />
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="exam-dispute-queue">
      {header}
      {error && <Callout tone="warning">{t(error)}</Callout>}
      {rows.map((row) => (
        <DisputeRow
          // Keyed on state as well, so a row remounts when its dispute moves and the typed reason
          // does not outlive the decision it was written for.
          key={`${row.dispute.id}-${row.dispute.state}`}
          row={row}
          pending={act.isPending}
          confirming={confirming === row.dispute.id}
          onConfirm={(next) => setConfirming(next ? row.dispute.id : null)}
          onAct={(input) => act.mutate({ id: row.dispute.id, ...input })}
        />
      ))}
    </div>
  )
}

function refusalKey(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : ''
  const known = [
    'not_the_grader',
    'illegal_transition',
    'already_decided',
    'same_decider',
    'reason_required',
    'bad_credit',
  ]
  return known.includes(code) ? `exam.dispute.code.${code}` : 'exam.disputeQueue.failed'
}

type DecisionOutcome = 'upheld' | 'rejected' | 'partially_upheld'

/**
 * One dispute's decision form, with its own answer.
 *
 * The reason, outcome and credit used to live on the queue, so every row on screen shared them: a
 * grader who typed a reason on the second row was typing it into the first row's form, and a decision
 * could be filed with another dispute's credit. Per-row state is the fix for that: the row owns its
 * answer, and the queue owns only which row is waiting for its second press.
 */
function DisputeRow({
  row,
  pending,
  confirming,
  onConfirm,
  onAct,
}: {
  row: QueueRow
  pending: boolean
  confirming: boolean
  onConfirm: (next: boolean) => void
  onAct: (input: {
    action: 'begin_review' | 'decide'
    outcome: DecisionOutcome
    credit: number
    reason: string
  }) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [outcome, setOutcome] = useState<DecisionOutcome>('upheld')
  const [credit, setCredit] = useState('1')
  const [reason, setReason] = useState('')
  const send = (action: 'begin_review' | 'decide') =>
    onAct({ action, outcome, credit: Number(credit), reason })
  const open = canDecide(row.dispute.state)

  return (
    <Panel className="space-y-2 p-4" data-testid="exam-dispute-queue-row">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {t('exam.disputeQueue.row', {
            attempt: row.attemptId,
            question: row.cardId,
          })}
        </p>
        <span className="text-xs font-semibold">{t(STATE_KEY[row.dispute.state])}</span>
      </div>
      <p className="text-sm text-secondary">{row.dispute.reason}</p>
      <p className="text-xs text-tertiary">
        {t('exam.disputeQueue.openedByLearner', {
          date: formatAppDate(new Date(row.dispute.openedAt)),
        })}
      </p>
      {row.dispute.decisions.length > 0 && (
        <p className="text-xs text-tertiary">
          {t('exam.disputeQueue.firstDecision', {
            who: row.dispute.decisions[0]!.decidedBy,
            outcome: t(OUTCOME_KEY[row.dispute.decisions[0]!.outcome]),
          })}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-3">
        <SelectField
          label={t('exam.disputeQueue.outcome')}
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as DecisionOutcome)}
        >
          <option value="upheld">{t('exam.dispute.outcome.upheld')}</option>
          <option value="partially_upheld">{t('exam.dispute.outcome.partiallyUpheld')}</option>
          <option value="rejected">{t('exam.dispute.outcome.rejected')}</option>
        </SelectField>
        <TextField
          label={t('exam.disputeQueue.credit')}
          type="number"
          min={0}
          max={1}
          step={0.5}
          value={credit}
          onChange={(e) => setCredit(e.target.value)}
        />
        <div className="flex items-end">
          <Button
            variant="secondary"
            onClick={() => send('begin_review')}
            disabled={pending || row.dispute.state !== 'open'}
          >
            {t('exam.disputeQueue.claim')}
          </Button>
        </div>
      </div>
      <TextArea
        label={t('exam.disputeQueue.reason')}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
      />
      {!open && (
        <p className="text-xs text-tertiary">
          {t('exam.disputeQueue.closed', { state: t(STATE_KEY[row.dispute.state]) })}
        </p>
      )}
      {confirming ? (
        <div className="space-y-2" data-testid="exam-dispute-queue-confirm">
          <Callout tone="warning">
            {t('exam.disputeQueue.confirmBody', {
              outcome: t(OUTCOME_KEY[outcome]),
              credit,
            })}
          </Callout>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => send('decide')} disabled={pending || !open}>
              {t('exam.disputeQueue.confirmDecide')}
            </Button>
            <Button variant="secondary" onClick={() => onConfirm(false)} disabled={pending}>
              {t('exam.disputeQueue.cancelDecide')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          onClick={() => onConfirm(true)}
          disabled={pending || !open || reason.trim() === ''}
        >
          {t('exam.disputeQueue.decide')}
        </Button>
      )}
    </Panel>
  )
}
