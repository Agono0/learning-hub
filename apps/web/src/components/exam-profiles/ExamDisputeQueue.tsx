'use client'

/**
 * The grader's dispute queue (spec 24.60 ARE-470, 24.74 ARE-554, 24.85 ARE-622).
 *
 * Every dispute waiting on someone in this workspace, oldest first, with the claim and the decision
 * on the row. A decision needs a reason and a credit, and a second review of an appeal needs a
 * different person: both are refused by the state machine and the refusal is said on the row, so the
 * screen never silently drops a decision.
 *
 * The form belongs to the row it is drawn in: a draft is keyed by dispute id, so words typed against
 * one learner are never sent against another. A decision is taken in two presses, and a row that is
 * already decided or withdrawn says so instead of offering the button.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Dispute, DisputeOutcome } from '@learning-hub/core/exam-profiles'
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
const OUTCOME_KEY: Record<DisputeOutcome, string> = {
  upheld: 'exam.dispute.outcome.upheld',
  partially_upheld: 'exam.dispute.outcome.partiallyUpheld',
  rejected: 'exam.dispute.outcome.rejected',
}

interface Draft {
  reason: string
  outcome: DisputeOutcome
  credit: string
}

const BLANK_DRAFT: Draft = { reason: '', outcome: 'upheld', credit: '1' }

/** A decided or withdrawn dispute is closed to the queue; the state machine refuses the rest. */
function canDecide(state: Dispute['state']): boolean {
  return state !== 'decided' && state !== 'withdrawn'
}

export function ExamDisputeQueue() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Record<number, Draft>>({})
  const [confirming, setConfirming] = useState<number | null>(null)

  const draftFor = (id: number): Draft => drafts[id] ?? BLANK_DRAFT
  const patchDraft = (id: number, next: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...(prev[id] ?? BLANK_DRAFT), ...next } }))

  const q = useQuery({
    queryKey: ['exam-dispute-queue'],
    queryFn: () => apiGet<{ queue: QueueRow[] }>('/api/exam-attempts/disputes', { queue: 1 }),
    refetchOnWindowFocus: false,
  })

  const act = useMutation({
    mutationFn: (input: { id: number; action: 'begin_review' | 'decide'; draft: Draft }) =>
      apiSend<{ dispute: Dispute }>(`/api/exam-attempts/disputes/${input.id}`, 'POST', {
        action: input.action,
        as: 'grader',
        outcome: input.draft.outcome,
        reason: input.draft.reason,
        credit: Number(input.draft.credit),
      }),
    onSuccess: (_data, input) => {
      setError('')
      setConfirming(null)
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[input.id]
        return next
      })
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
      {rows.map((row) => {
        const draft = draftFor(row.dispute.id)
        const open = canDecide(row.dispute.state)
        const first = row.dispute.decisions[0]
        return (
          <Panel key={row.dispute.id} className="space-y-2 p-4" data-testid="exam-dispute-queue-row">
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
            {first && (
              <p className="text-xs text-tertiary">
                {t('exam.disputeQueue.firstDecision', {
                  who: first.decidedBy,
                  outcome: t(OUTCOME_KEY[first.outcome]),
                })}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-3">
              <SelectField
                label={t('exam.disputeQueue.outcome')}
                value={draft.outcome}
                onChange={(e) =>
                  patchDraft(row.dispute.id, { outcome: e.target.value as DisputeOutcome })
                }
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
                value={draft.credit}
                onChange={(e) => patchDraft(row.dispute.id, { credit: e.target.value })}
              />
              <div className="flex items-end">
                <Button
                  variant="secondary"
                  onClick={() =>
                    act.mutate({ id: row.dispute.id, action: 'begin_review', draft })
                  }
                  disabled={act.isPending || row.dispute.state !== 'open'}
                >
                  {t('exam.disputeQueue.claim')}
                </Button>
              </div>
            </div>
            <TextArea
              label={t('exam.disputeQueue.reason')}
              value={draft.reason}
              onChange={(e) => patchDraft(row.dispute.id, { reason: e.target.value })}
              rows={2}
            />
            {!open && (
              <p className="text-xs text-tertiary">
                {t('exam.disputeQueue.closed', { state: t(STATE_KEY[row.dispute.state]) })}
              </p>
            )}
            {confirming === row.dispute.id ? (
              <div className="space-y-2" data-testid="exam-dispute-queue-confirm">
                <Callout tone="warning">
                  {t('exam.disputeQueue.confirmBody', {
                    outcome: t(OUTCOME_KEY[draft.outcome]),
                    credit: draft.credit,
                  })}
                </Callout>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() =>
                      act.mutate({ id: row.dispute.id, action: 'decide', draft })
                    }
                    disabled={act.isPending || !open}
                  >
                    {t('exam.disputeQueue.confirmDecide')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setConfirming(null)}
                    disabled={act.isPending}
                  >
                    {t('exam.disputeQueue.cancelDecide')}
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                onClick={() => setConfirming(row.dispute.id)}
                disabled={act.isPending || !open || draft.reason.trim() === ''}
              >
                {t('exam.disputeQueue.decide')}
              </Button>
            )}
          </Panel>
        )
      })}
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
