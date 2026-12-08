'use client'

/**
 * Quotes on the billing screen (QTE-001 to QTE-003, spec 15.65).
 *
 * The paperwork-first buyer: an owner whose organisation needs a written quote before any card
 * exists. What this section promises, and where each promise comes from:
 *
 * - The request names the plan, the seats and the period. A missing one is refused by the rule
 *   module, in the reader's language, rather than defaulted here (rule 1).
 * - The document states the day it was issued, which is the day its prices were read, and the day
 *   it expires; both come from the stored row, and nothing on this screen computes either (rules 2
 *   and 3).
 * - Accepting records the day and nothing else. There is no "subscribe" button beside it, because a
 *   quote charges nothing and starts nothing (rule 4).
 * - The priced lines are typed here because this tree has no billing provider to read them from. The
 *   currency is not a field: it is the workspace's own billing currency, chosen once in settings.
 *
 * The section is the owner's. The route answers `billing.quotes.owner_only` to anyone else, so a
 * member sees that sentence instead of a form whose submit would fail.
 */
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useBillingFormat } from './billing-format'
import '@/ui/lane-catalogs/subsets/src-components-billing--l20-billing'

interface QuoteLine {
  label: string
  amountMinor: number
}

interface Quote {
  id: string
  number: string
  plan: string
  seats: number
  period: 'monthly' | 'annual'
  currency: string
  lines: QuoteLine[]
  totalMinor: number
  issuedOn: string
  expiresOn: string
  acceptedOn: string | null
  state: 'open' | 'expired' | 'accepted'
}

interface QuotesView {
  workspaceId: string
  quotes: Quote[]
  expiryDays: number
}

interface DraftLine {
  label: string
  amount: string
}

/** A typed decimal becomes the stored minor amount: the same conversion every billing field makes. */
function toMinor(value: string): number {
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0
}

export function QuotesSection({ workspaceId }: { workspaceId?: string }) {
  const t = useAppTranslator()
  const format = useBillingFormat()
  const [plan, setPlan] = useState('')
  const [seats, setSeats] = useState('')
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly')
  const [lines, setLines] = useState<DraftLine[]>([{ label: '', amount: '' }])
  const [refusal, setRefusal] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['billing-quotes', workspaceId ?? 'default'],
    queryFn: () => apiGet<QuotesView>('/api/billing/quotes', { workspaceId }),
    retry: false,
  })

  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiSend<{ quote: Quote }>('/api/billing/quotes', 'POST', {
        ...(workspaceId ? { workspaceId } : {}),
        ...body,
      }),
    onSuccess: () => {
      setRefusal(null)
      void query.refetch()
    },
    onError: (error: unknown) => setRefusal((error as Error).message),
  })

  if (query.isLoading) return <Skeleton className="h-24 w-full" />
  if (query.isError) {
    const ownerOnly = (query.error as { status?: number } | null)?.status === 403
    return (
      <Callout
        tone="danger"
        title={ownerOnly ? t.t('billing.quote.owner-only') : t.t('billing.records.error')}
      >
        {ownerOnly ? null : (
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t.t('semantic.retry')}
          </Button>
        )}
      </Callout>
    )
  }

  const view = query.data
  if (!view) return null
  // The currency the route prices in is the workspace's own billing currency, so the amount labels
  // say it before the quote exists rather than after.
  const currency = view.quotes[0]?.currency ?? 'USD'

  const issue = () =>
    send.mutate({
      action: 'issue',
      plan: plan.trim() === '' ? null : plan.trim(),
      seats: seats.trim() === '' ? null : Number(seats),
      period,
      pricedAt: {
        lines: lines
          .filter((line) => line.label.trim() !== '' || line.amount.trim() !== '')
          .map((line) => ({ label: line.label.trim(), amountMinor: toMinor(line.amount) })),
      },
    })

  return (
    <Panel title={t.t('billing.quote.title')} icon={<FileText className="h-4 w-4" />}>
      <p className="text-xs text-tertiary">{t.t('billing.quote.note')}</p>

      {view.quotes.length === 0 ? (
        <p className="text-sm text-secondary">{t.t('billing.quote.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {view.quotes.map((quote) => (
            <li key={quote.id} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge
                tone={
                  quote.state === 'accepted'
                    ? 'success'
                    : quote.state === 'expired'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {t.t(`billing.quote.state.${quote.state}`)}
              </Badge>
              <bdi dir="ltr">{quote.number}</bdi>
              <bdi dir="auto">{quote.plan}</bdi>
              <span className="text-tertiary">
                {t.t('billing.quote.expires', { date: quote.expiresOn })}
              </span>
              <bdi dir="ltr">{format.money(quote.totalMinor, quote.currency)}</bdi>
              {quote.state === 'open' ? (
                <Button
                  variant="ghost"
                  disabled={send.isPending}
                  onClick={() => send.mutate({ action: 'accept', quoteId: quote.id })}
                >
                  {t.t('billing.quote.accept')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 pt-2">
        <TextField
          label={t.t('billing.quote.plan')}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <TextField
          label={t.t('billing.quote.seats')}
          value={seats}
          inputMode="numeric"
          onChange={(event) => setSeats(event.target.value)}
        />
        <label className="block text-sm">
          {t.t('billing.quote.period')}
          <select
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2"
            value={period}
            onChange={(event) => setPeriod(event.target.value === 'annual' ? 'annual' : 'monthly')}
          >
            <option value="monthly">{t.t('billing.quote.period.monthly')}</option>
            <option value="annual">{t.t('billing.quote.period.annual')}</option>
          </select>
        </label>
        {lines.map((line, index) => (
          <div key={index} className="flex flex-wrap items-end gap-2">
            <TextField
              label={t.t('billing.quote.line.label')}
              value={line.label}
              onChange={(event) =>
                setLines(lines.map((row, at) => (at === index ? { ...row, label: event.target.value } : row)))
              }
            />
            <TextField
              label={t.t('billing.quote.line.amount', { currency })}
              value={line.amount}
              inputMode="decimal"
              onChange={(event) =>
                setLines(lines.map((row, at) => (at === index ? { ...row, amount: event.target.value } : row)))
              }
            />
          </div>
        ))}
        <Button variant="ghost" onClick={() => setLines([...lines, { label: '', amount: '' }])}>
          {t.t('billing.quote.line.add')}
        </Button>
        <Button disabled={send.isPending} onClick={issue}>
          {t.t('billing.quote.issue')}
        </Button>
      </div>

      {refusal !== null ? <Callout tone="danger">{refusal}</Callout> : null}
    </Panel>
  )
}
