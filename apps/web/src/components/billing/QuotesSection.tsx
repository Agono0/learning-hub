'use client'

/**
 * Quotes (QTE-001 to QTE-003, spec 15.65).
 *
 * A written quote for an owner whose organisation needs paperwork before any card exists. The section
 * keeps the two documents apart in words as well as in data: a quote charges nothing, starts no
 * subscription and no trial, and it expires. The numbers come from the billing system with the day they
 * were read, and a quote with no priced lines is refused rather than issued at zero.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { SelectField, TextField } from '@/ui/Field'
import { formatAppDate, formatAppMoney } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface QuoteRow {
  id: string
  number: string
  plan: string
  seats: number
  period: 'monthly' | 'annual'
  currency: string
  /** Decimal places the total is stored in: 2 for USD, 0 for JPY. Sent by the quotes route. */
  currencyExponent: number
  totalMinor: number
  pricedOn: string
  issuedOn: string
  expiresOn: string
  state: 'open' | 'expired' | 'accepted'
  statement: string
}

/**
 * A quote's day is stored as a day key (`2026-03-15`), and printed as the reader's own date. Printing
 * the key is what a raw ISO string looks like on the screen: 2026-03-15 instead of Mar 15, 2026.
 */
function quoteDay(key: string): string {
  const when = key.includes('T') ? new Date(key) : new Date(`${key}T00:00:00`)
  return formatAppDate(when, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function QuotesSection({ locale: fixedLocale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId } = useBillingWorkspace()

  const [quotes, setQuotes] = useState<QuoteRow[] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [plan, setPlan] = useState('paid')
  const [seats, setSeats] = useState('5')
  const [period, setPeriod] = useState<'monthly' | 'annual'>('annual')
  const [currency, setCurrency] = useState('USD')
  const [label, setLabel] = useState('Annual plan')
  const [amount, setAmount] = useState('')
  const [pricedOn, setPricedOn] = useState(new Date().toISOString().slice(0, 10))

  const load = useCallback(() => {
    if (!workspaceId) return
    apiGet<{ quotes: QuoteRow[] }>('/api/billing/quotes', { workspaceId })
      .then((body) => {
        setQuotes(body.quotes)
        setFailed(null)
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const act = useCallback(async (key: string, body: unknown, done: string) => {
    setBusy(key)
    setNotice(null)
    try {
      await apiSend('/api/billing/quotes', 'POST', body)
      setNotice(done)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
    }
  }, [])

  if (failed) {
    return (
      <section className="card p-4">
        <EmptyState title={t('billing.c5b.quotes.heading')}>
          {t('billing.c5b.error.load', { message: failed })}
        </EmptyState>
      </section>
    )
  }

  if (!quotes) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-c5b-quotes">
      <h2 id="billing-c5b-quotes" className="text-lg font-semibold text-strong">
        {t('billing.c5b.quotes.heading')}
      </h2>
      <p className="text-sm text-secondary">{t('billing.c5b.quotes.body')}</p>
      {notice ? <Callout tone="accent">{notice}</Callout> : null}

      {quotes.length === 0 ? (
        <p className="text-xs text-tertiary">{t('billing.c5b.quotes.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {quotes.map((q) => (
            <li key={q.id} className="rounded border border-subtle p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={q.state === 'open' ? 'success' : 'neutral'}>{q.state}</Badge>
                <span className="font-medium text-strong">{q.number}</span>
                <span className="text-xs text-tertiary">
                  {t('billing.c5b.quotes.expires')}: {quoteDay(q.expiresOn)}
                </span>
                <span className="text-xs text-tertiary">
                  {t('billing.c5b.quotes.pricedOn')}: {quoteDay(q.pricedOn)}
                </span>
              </div>
              <p className="mt-1 text-secondary">
                {q.plan} · {q.seats} {t('billing.c5b.quotes.seats')} · {q.period} ·{' '}
                {t('billing.c5b.quotes.total')}:{' '}
                {formatAppMoney(q.totalMinor, q.currency, q.currencyExponent)}
              </p>
              {q.state === 'open' ? (
                <Button
                  className="mt-2"
                  disabled={busy !== null}
                  onClick={() =>
                    act(
                      `accept-${q.id}`,
                      { action: 'accept', workspaceId, quoteId: q.id },
                      t('billing.c5b.quotes.accepted'),
                    )
                  }
                >
                  {t('billing.c5b.quotes.accept')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 border-t border-subtle pt-3">
        <SelectField
          label={t('billing.c5b.quotes.plan')}
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
        >
          <option value="free">free</option>
          <option value="paid">paid</option>
        </SelectField>
        <TextField
          label={t('billing.c5b.quotes.seats')}
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
        />
        <SelectField
          label={t('billing.c5b.quotes.period')}
          value={period}
          onChange={(e) => setPeriod(e.target.value === 'annual' ? 'annual' : 'monthly')}
        >
          <option value="monthly">monthly</option>
          <option value="annual">annual</option>
        </SelectField>
        <TextField
          label={t('billing.c5b.quotes.currency')}
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
        />
        <TextField
          label={t('billing.c5b.quotes.lineLabel')}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <TextField
          label={t('billing.c5b.quotes.lineAmount')}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <TextField
          label={t('billing.c5b.quotes.pricedOn')}
          value={pricedOn}
          onChange={(e) => setPricedOn(e.target.value)}
        />
        <Button
          disabled={busy !== null || amount.trim() === ''}
          onClick={() =>
            act(
              'issue',
              {
                action: 'issue',
                workspaceId,
                plan,
                seats: Number(seats),
                period,
                pricedAt: {
                  currency,
                  pricedOn,
                  lines: [{ label, amountMinor: Math.round(Number(amount)) }],
                },
              },
              t('billing.c5b.quotes.issued'),
            )
          }
        >
          {t('billing.c5b.quotes.issue')}
        </Button>
      </div>
    </section>
  )
}
