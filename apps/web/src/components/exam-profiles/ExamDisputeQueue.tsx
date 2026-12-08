'use client'

/**
 * The grader's dispute queue (spec 24.60 ARE-470, 24.74 ARE-554, 24.85 ARE-622).
 *
 * Every dispute waiting on someone in this workspace, oldest first, with the claim and the decision
 * on the row. A decision needs a reason and a credit, and a second review of an appeal needs a
 * different person: both are refused by the state machine and the refusal is said on the row, so the
 * screen never silently drops a decision.
 *
 * A decision is taken in two presses: the first draws the decision that is about to be filed, the
 * second sends it, so a refusal is never one stray click away. A row that is already decided or
 * withdrawn says so instead of offering the button, and a queue that did not load can be asked again.
 */
import React, { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Dispute, DisputeOutcome } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { SelectField, TextArea, TextField } from '@/ui/Field'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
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
const OUTCOME_KEY: Record<DisputeOutcome, string> = {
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
  const [errorParams, setErrorParams] = useState<Record<string, string | number> | undefined>()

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
      setErrorParams(undefined)
      void queryClient.invalidateQueries({ queryKey: ['exam-dispute-queue'] })
    },
    onError: (err: unknown) => {
      const refusal = refusalKey(err)
      setError(refusal.key)
      setErrorParams(refusal.params)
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
      {error && <Callout tone="warning">{t(error, errorParams)}</Callout>}
      {rows.map((row) => (
        <DisputeRow
          // Keyed on state as well, so a row remounts when its dispute moves and the typed reason
          // does not outlive the decision it was written for.
          key={`${row.dispute.id}-${row.dispute.state}`}
          row={row}
          pending={act.isPending}
          onAct={(input) => act.mutate({ id: row.dispute.id, ...input })}
        />
      ))}
    </div>
  )
}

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
    'not_the_grader',
    'illegal_transition',
    'already_decided',
    'same_decider',
    'reason_required',
    'bad_credit',
  ]
  return {
    key: known.includes(code) ? `exam.dispute.code.${code}` : 'exam.disputeQueue.failed',
    params: known.includes(code) ? params : undefined,
  }
}

type DecisionOutcome = 'upheld' | 'rejected' | 'partially_upheld'

/**
 * One dispute's decision form, with its own answer.
 *
 * The reason, outcome and credit used to live on the queue, so every row on screen shared them: a
 * grader who typed a reason on the second row was typing it into the first row's form, and a decision
 * could be filed with another dispute's credit. Per-row state is the fix, and it is the whole fix -
 * the rows, the mutation and the refusal copy are unchanged.
 */
function DisputeRow({
  row,
  pending,
  onAct,
}: {
  row: QueueRow
  pending: boolean
  onAct: (input: {
    action: 'begin_review' | 'decide'
    outcome: DecisionOutcome
    credit: number
    reason: string
  }) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Intl directly, as the sibling exam components do. '@/lib/format' imports the whole core barrel,
  // which put ~1 MB on this route's eager path.
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }),
    [locale],
  )
  const [outcome, setOutcome] = useState<DecisionOutcome>('upheld')
  const [credit, setCredit] = useState('1')
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState(false)
  const open = canDecide(row.dispute.state)
  const send = (action: 'begin_review' | 'decide') =>
    onAct({ action, outcome, credit: Number(credit), reason })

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
          date: dateFormat.format(new Date(row.dispute.openedAt)),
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
            {t('exam.disputeQueue.confirmBody', { outcome: t(OUTCOME_KEY[outcome]), credit })}
          </Callout>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => send('decide')} disabled={pending || !open}>
              {t('exam.disputeQueue.confirmDecide')}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={pending}>
              {t('exam.disputeQueue.cancelDecide')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          onClick={() => setConfirming(true)}
          disabled={pending || !open || reason.trim() === ''}
        >
          {t('exam.disputeQueue.decide')}
        </Button>
      )}
    </Panel>
  )
}
