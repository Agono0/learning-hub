'use client'

/**
 * Plan-change requests on the billing screen (PLC-001 to PLC-003, spec 15.36).
 *
 * The two-key case: a member who hits a limit asks, and the owner who pays decides. What this
 * section promises, and where each promise comes from:
 *
 * - The ask names the limit that fired, a one-line reason and the plan that would lift it; a missing
 *   one is refused by the repo, and the refusal is shown as the server's own sentence rather than
 *   defaulted here (rule 2).
 * - The line beside the form says the ask promises nothing and the price is the current one (rule 5).
 * - Approving and declining go to the decision routes, which record the decision and hand off to the
 *   ordinary change flow. Nothing here changes a plan (PLC-002 rule 2).
 * - Money facts print only when the billing system supplied them. While this tree has no billing
 *   provider they are null, and the row says "price not available" instead of inventing a number
 *   (PLC-002 rule 1, PLN-005).
 *
 * The decide controls appear only when the route says this caller may decide, so a member never sees
 * a button whose only outcome is a refusal.
 */
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { PLAN_IDS } from '@learning-hub/core/plans/resolve'
import { apiGet, apiSend } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { Badge, Button, Callout, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useBillingFormat } from './billing-format'
import '@/ui/lane-catalogs/subsets/src-components-billing--l20-billing'

interface PriceFacts {
  currency: string | null
  priceDifferenceMinor: number | null
  prorationMinor: number | null
  nextInvoiceDate: string | null
}

interface PlanRequestRow {
  id: string
  limitKey: string
  reason: string
  planTo: string
  state: 'open' | 'approved' | 'declined' | 'expired' | 'moot'
  createdAt: string
  expiresAt: string
  decisionNote: string | null
  decisionFacts: PriceFacts | null
}

interface RequestsView {
  requests: PlanRequestRow[]
  canDecide: boolean
}

const TONE = {
  open: 'neutral',
  approved: 'success',
  declined: 'warning',
  expired: 'neutral',
  moot: 'neutral',
} as const

export function PlanRequestsSection({ workspaceId }: { workspaceId?: string } = {}) {
  const { t } = useAppTranslator()
  const format = useBillingFormat()
  const [ws, setWs] = useState(workspaceId ?? '')
  const [limitKey, setLimitKey] = useState('')
  const [planTo, setPlanTo] = useState<string>(PLAN_IDS[PLAN_IDS.length - 1])
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [refusal, setRefusal] = useState<string | null>(null)
  const [asked, setAsked] = useState(false)

  const query = useQuery({
    queryKey: ['billing-plan-requests', workspaceId ?? 'active'],
    queryFn: async () => {
      const id = workspaceId ?? (await loadActiveWorkspaceId())
      if (id === '') throw new Error(t.t('billing.planreq.error.workspace'))
      setWs(id)
      return apiGet<RequestsView>('/api/workspaces/plan-requests', { workspaceId: id })
    },
    retry: false,
  })

  const ask = useMutation({
    mutationFn: (body: { limitKey: string; planTo: string; reason: string }) =>
      apiSend<{ request: PlanRequestRow }>('/api/workspaces/plan-requests', 'POST', {
        workspaceId: ws,
        ...body,
      }),
    onSuccess: () => {
      setRefusal(null)
      setAsked(true)
      setReason('')
      setLimitKey('')
      void query.refetch()
    },
    onError: (error: unknown) => {
      setAsked(false)
      setRefusal((error as Error).message)
    },
  })

  const decide = useMutation({
    mutationFn: (input: { requestId: string; outcome: 'approve' | 'decline' }) =>
      apiSend<{ request: PlanRequestRow }>(
        `/api/workspaces/plan-requests/${input.outcome}`,
        'POST',
        { workspaceId: ws, requestId: input.requestId, ...(note.trim() === '' ? {} : { note: note.trim() }) },
      ),
    onSuccess: () => {
      setRefusal(null)
      setNote('')
      void query.refetch()
    },
    onError: (error: unknown) => setRefusal((error as Error).message),
  })

  if (query.isLoading) return <Skeleton className="h-24 w-full" />
  if (query.isError) {
    return (
      <Callout tone="danger" title={t.t('billing.records.error')}>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {t.t('semantic.retry')}
        </Button>
      </Callout>
    )
  }

  const view = query.data
  if (!view) return null

  const money = (row: PlanRequestRow): string | null => {
    const facts = row.decisionFacts
    if (!facts || facts.priceDifferenceMinor === null || !facts.currency) return null
    return format.money(facts.priceDifferenceMinor, facts.currency)
  }

  return (
    <Panel title={t.t('billing.planreq.title')} icon={<ArrowUpRight className="h-4 w-4" />}>
      <p className="text-xs text-tertiary">{t.t('billing.planreq.note')}</p>

      {view.requests.length === 0 ? (
        <p className="text-sm text-secondary">{t.t('billing.planreq.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {view.requests.map((row) => {
            const difference = money(row)
            return (
              <li key={row.id} className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TONE[row.state]}>{t.t(`billing.planreq.state.${row.state}`)}</Badge>
                  <bdi dir="ltr">{row.limitKey}</bdi>
                  <span className="text-tertiary">&#8594;</span>
                  <bdi dir="auto">{t.t(`billing.plan.${row.planTo}`)}</bdi>
                  <span className="text-tertiary">
                    {t.t('billing.planreq.expires', { date: row.expiresAt.slice(0, 10) })}
                  </span>
                  <span className="text-tertiary">
                    {difference === null
                      ? t.t('billing.planreq.price.missing')
                      : t.t('billing.planreq.price.difference', { amount: difference })}
                  </span>
                </div>
                <bdi dir="auto" className="block text-secondary">
                  {row.reason}
                </bdi>
                {row.decisionNote === null ? null : (
                  <bdi dir="auto" className="block text-xs text-tertiary">
                    {row.decisionNote}
                  </bdi>
                )}
                {view.canDecide && row.state === 'open' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ requestId: row.id, outcome: 'approve' })}
                    >
                      {t.t('billing.planreq.approve')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ requestId: row.id, outcome: 'decline' })}
                    >
                      {t.t('billing.planreq.decline')}
                    </Button>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <div className="space-y-2 pt-2">
        <TextField
          label={t.t('billing.planreq.limit')}
          value={limitKey}
          onChange={(event) => setLimitKey(event.target.value)}
        />
        <label className="block text-sm">
          {t.t('billing.planreq.plan')}
          <select
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2"
            value={planTo}
            onChange={(event) => setPlanTo(event.target.value)}
          >
            {PLAN_IDS.map((id) => (
              <option key={id} value={id}>
                {t.t(`billing.plan.${id}`)}
              </option>
            ))}
          </select>
        </label>
        <TextField
          label={t.t('billing.planreq.reason')}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <p className="text-xs text-tertiary">{t.t('billing.planreq.promise')}</p>
        <Button
          disabled={ask.isPending}
          onClick={() => ask.mutate({ limitKey: limitKey.trim(), planTo, reason: reason.trim() })}
        >
          {t.t('billing.planreq.ask')}
        </Button>
        {asked ? <p className="text-xs text-secondary">{t.t('billing.planreq.asked')}</p> : null}
      </div>

      {view.canDecide ? (
        <div className="space-y-2 border-t border-neutral-200 pt-2">
          <p className="text-xs text-tertiary">{t.t('billing.planreq.decide.hint')}</p>
          <TextField
            label={t.t('billing.planreq.decide.note')}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      ) : null}

      {refusal !== null ? <Callout tone="danger">{refusal}</Callout> : null}
    </Panel>
  )
}
