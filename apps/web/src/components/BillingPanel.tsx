'use client'

/**
 * The billing screen (unit C5, spec 15.41-15.98).
 *
 * One page a person opens from Settings: the plan they are on, the card the provider reports, the
 * period and currency they are billed in, the invoices they can open, the year's totals, and how long
 * the records are kept. Every sentence about a rule comes from `@learning-hub/core/billing`, and this
 * component never computes a tax figure, a proration or a number: it shows the module's answer and
 * posts the act back to /api/billing.
 *
 * The honest gaps are on the screen, not hidden behind a dead control:
 * - the app has no billing-provider integration, so proration and the price book arrive as what the
 *   provider quoted and what the person types, and the panel says that in one line;
 * - a provider that does not offer pausing gets the "not offered" note instead of a disabled switch;
 * - a tax line the provider could not assess reads "not assessed", never a silent zero.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createTranslator } from '@learning-hub/core'
import { CreditCard, Receipt, ShieldCheck, Wallet } from 'lucide-react'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  SelectField,
  Skeleton,
  TextField,
} from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { formatAppDate, formatAppMoney } from '@/lib/format'
import { BillingOwnerSections } from '@/components/billing/BillingOwnerSections'
import { PlanChangeSection } from '@/components/billing/PlanChangeSection'
import { useBillingWorkspace } from '@/components/billing/useBillingWorkspace'
import { SectionBoundary } from '@/components/SectionBoundary'

interface InvoiceLineView {
  description: string
  quantity: number
  unit: string
  amountMinor: number
  period: 'one-time' | { start: string; end: string }
}

interface InvoiceDisputeView {
  state: 'open' | 'won' | 'lost' | 'withdrawn'
  reasonCategory: string
  openedOn: string
  deadlineOn: string
  amountMinor: number
  providerEventId: string
  outcome?: 'won' | 'lost' | 'withdrawn'
  closedOn?: string
}

interface InvoiceView {
  id: string
  number: string
  kind: 'invoice' | 'credit_note' | 'void'
  status: 'issued' | 'void'
  issuedAt: string
  currency: string
  /** Decimal places the amounts are stored in; absent until the invoice payload carries it. */
  currencyExponent?: number
  subtotalMinor: number
  taxMinor: number
  totalMinor: number
  taxAssessed: boolean
  taxRatePercent: number | null
  taxBasisNote: string
  lines: InvoiceLineView[]
  voidedAt: string | null
  voidReason: string | null
  dispute: InvoiceDisputeView | null
}

interface Overview {
  workspaceId: string
  now: string
  plan: {
    plan: string
    limits: Record<string, number | null>
    source: string
    resolvedAt: string
    warnings: string[]
  }
  profile: {
    currency: string
    /** Decimal places planAmountMinor is stored in; absent until the profile payload carries it. */
    currencyExponent?: number
    period: 'monthly' | 'annual'
    planAmountMinor: number
    pausedUntil: string | null
    lastCurrencyChangeOn: string | null
    retentionYears: number
    retentionSourceNote: string
  }
  method: {
    row: { present: boolean; line: string; note: string; neverShows: readonly string[] }
    expiry: { warning: boolean; banner: string; mail: boolean }
    neverShows: readonly string[]
  }
  period: { current: 'monthly' | 'annual'; annualToMonthlyNote: string }
  currency: {
    note: string
    boundaries: {
      changesIssuedInvoices: false
      changesBillingTimezone: false
      changesMidPeriod: false
    }
  }
  pause: { offerControl: boolean; note: string | null; pausedUntil: string | null }
  retention: {
    legalMinimum: readonly string[]
    deletion: {
      deletesContentOnSchedule: true
      deletesBillingRecords: false
      stripsContentReferences: true
      showsKeptUntilLine: true
    }
    dataRequest: {
      erasesContentPersonalData: true
      keepsBillingMinimum: readonly string[]
      reportSaysSo: true
    }
    voided: { kept: true; reason: string; keepUntilUnchanged: true }
    years: number
    sourceNote: string
  }
  invoices: InvoiceView[]
  summary: {
    year: number
    empty: boolean
    lines: {
      number: string
      issuedOn: string
      kind: string
      currency: string
      /** Decimal places the amounts are stored in; absent until the summary carries it. */
      currencyExponent?: number
      netMinor: number
      taxMinor: number
      grossMinor: number
      effectMinor: number
      disputed: boolean
    }[]
    subtotals: {
      currency: string
      netMinor: number
      taxMinor: number
      grossMinor: number
      correctionsMinor: number
    }[]
    splitByCurrency: boolean
    note: string
  }
  summaryDownload: { allowed: boolean; reason: string }
  gaps: { gaps: { number: string; reason: string; recordedOn: string }[]; unexplained: number[] }
}

function money(minor: number, currency: string, exponent?: number | null): string {
  return formatAppMoney(minor, currency, exponent)
}

/** A day as the machine writes it, for inputs and payloads. Never for the reader. */
function day(iso: string): string {
  return iso.slice(0, 10)
}

/** The same day as the reader reads it. */
function dayLabel(iso: string): string {
  const when = new Date(iso.includes('T') ? iso : `${iso}T00:00:00`)
  if (Number.isNaN(when.getTime())) return iso
  return formatAppDate(when, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function BillingPanel({
  locale: fixedLocale,
  initial,
}: {
  locale?: string
  /** Fixed payload, so a behaviour test mounts the panel with the props the page passes. */
  initial?: Overview
}) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)

  const [data, setData] = useState<Overview | null>(initial ?? null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // The same read the sections make, through the same cache: the panel used to fetch this itself,
  // and because the effect depended on the translator object it re-ran on every render.
  const { workspaceId, error: workspaceError } = useBillingWorkspace()
  useEffect(() => {
    if (workspaceError !== null) setFailed(t('billing.error.workspaces'))
  }, [workspaceError, t])

  const load = useCallback(() => {
    if (initial || !workspaceId) return
    apiGet<Overview>(`/api/billing/overview?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then((body) => {
        setData(body)
        setFailed(null)
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId, initial])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const act = useCallback(async (key: string, path: string, body: unknown, done: string) => {
    setBusy(key)
    setNotice(null)
    try {
      const result = await apiSend<Record<string, unknown>>(path, 'POST', body)
      const extra = typeof result.note === 'string' ? result.note : ''
      setNotice(extra || done)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
    }
  }, [])

  const invoices = data?.invoices ?? []
  const yearLines = data?.summary.lines ?? []
  const taxTotal = useMemo(() => invoices.reduce((n, i) => n + i.taxMinor, 0), [invoices])

  if (failed && !data) {
    return (
      <div className="mx-auto w-full max-w-3xl p-6">
        <EmptyState title={t('billing.error.title')}>{failed}</EmptyState>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('billing.title')}
        subtitle={t('billing.subtitle')}
        icon={<Wallet className="h-5 w-5" />}
        actions={
          <Badge tone={data.plan.plan === 'free' ? 'neutral' : 'success'}>
            {t('billing.plan.badge', { plan: data.plan.plan })}
          </Badge>
        }
      />

      {notice ? <Callout tone="accent">{notice}</Callout> : null}

      {/* ── Plan ─────────────────────────────────────────────────────────── */}
      <section className="card space-y-3 p-4" aria-labelledby="billing-plan">
        <h2 id="billing-plan" className="text-lg font-semibold text-strong">
          {t('billing.plan.heading')}
        </h2>
        <p className="text-sm text-secondary">{t('billing.plan.body')}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-tertiary">{t('billing.plan.current')}</dt>
            <dd className="font-semibold text-strong">{data.plan.plan}</dd>
          </div>
          <div>
            <dt className="text-tertiary">{t('billing.plan.period')}</dt>
            <dd className="font-semibold text-strong">
              {t(`billing.period.${data.profile.period}`)}
            </dd>
          </div>
          <div>
            <dt className="text-tertiary">{t('billing.plan.price')}</dt>
            <dd className="font-semibold text-strong">
              {money(data.profile.planAmountMinor, data.profile.currency, data.profile.currencyExponent)}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-tertiary">{t('billing.plan.more')}</p>
        {data.profile.pausedUntil ? (
          <Callout tone="warning">
            {t('billing.pause.paused', { date: data.profile.pausedUntil })}
          </Callout>
        ) : null}
      </section>

      {/* ── Payment method ───────────────────────────────────────────────── */}
      <PaymentMethodSection
        data={data}
        busy={busy}
        t={t}
        onDone={(done) => {
          setNotice(done)
          setReloadKey((k) => k + 1)
        }}
        act={act}
        workspaceId={workspaceId}
      />

      {/* ── Billing period ───────────────────────────────────────────────── */}
      <PeriodSection data={data} busy={busy} t={t} act={act} workspaceId={workspaceId} />

      {/* ── Currency ─────────────────────────────────────────────────────── */}
      <CurrencySection data={data} busy={busy} t={t} act={act} workspaceId={workspaceId} />

      {/* ── Pause ────────────────────────────────────────────────────────── */}
      <PauseSection data={data} busy={busy} t={t} act={act} workspaceId={workspaceId} />

      {/* ── Invoices ─────────────────────────────────────────────────────── */}
      <section className="card space-y-3 p-4" aria-labelledby="billing-invoices">
        <h2 id="billing-invoices" className="text-lg font-semibold text-strong">
          {t('billing.invoices.heading')}
        </h2>
        <p className="text-sm text-secondary">
          {t('billing.invoices.body', {
            tax: money(taxTotal, data.profile.currency),
          })}
        </p>
        <IssueInvoiceForm busy={busy} t={t} act={act} workspaceId={workspaceId} />
        {invoices.length === 0 ? (
          <EmptyState title={t('billing.invoices.empty.title')}>
            {t('billing.invoices.empty.body')}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {invoices.map((invoice) => (
              <InvoiceRow
                key={invoice.id}
                invoice={invoice}
                busy={busy}
                t={t}
                act={act}
                workspaceId={workspaceId}
              />
            ))}
          </ul>
        )}
        {data.gaps.gaps.length > 0 || data.gaps.unexplained.length > 0 ? (
          <p className="text-xs text-tertiary">
            {t('billing.invoices.gaps', {
              recorded: data.gaps.gaps.length,
              unexplained: data.gaps.unexplained.length,
            })}
          </p>
        ) : null}
      </section>

      {/* ── Year summary ─────────────────────────────────────────────────── */}
      <section className="card space-y-3 p-4" aria-labelledby="billing-year">
        <h2 id="billing-year" className="text-lg font-semibold text-strong">
          {t('billing.year.heading', { year: data.summary.year })}
        </h2>
        <p className="text-sm text-secondary">{data.summary.note}</p>
        {yearLines.length === 0 ? null : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-tertiary">
                <th className="text-start font-medium">{t('billing.year.number')}</th>
                <th className="text-start font-medium">{t('billing.year.issued')}</th>
                <th className="text-end font-medium">{t('billing.year.net')}</th>
                <th className="text-end font-medium">{t('billing.year.tax')}</th>
                <th className="text-end font-medium">{t('billing.year.gross')}</th>
              </tr>
            </thead>
            <tbody>
              {yearLines.map((line) => (
                <tr key={`${line.number}-${line.kind}`}>
                  <td className="py-1 pe-1 align-top">
                    {line.number}
                    {line.kind !== 'invoice' ? <Badge tone="neutral">{line.kind}</Badge> : null}
                    {line.disputed ? (
                      <Badge tone="warning">{t('billing.year.disputed')}</Badge>
                    ) : null}
                  </td>
                  <td className="py-1 ps-1 align-top whitespace-nowrap">{dayLabel(line.issuedOn)}</td>
                  <td className="py-1 align-top ps-1 text-end whitespace-nowrap">{money(line.netMinor, line.currency, line.currencyExponent)}</td>
                  <td className="py-1 align-top ps-1 text-end whitespace-nowrap">{money(line.taxMinor, line.currency, line.currencyExponent)}</td>
                  <td className="py-1 align-top ps-1 text-end whitespace-nowrap">{money(line.grossMinor, line.currency, line.currencyExponent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data.summary.subtotals.map((subtotal) => (
          <p key={subtotal.currency} className="text-sm text-secondary">
            {t('billing.year.subtotal', {
              currency: subtotal.currency,
              net: money(subtotal.netMinor, subtotal.currency),
              tax: money(subtotal.taxMinor, subtotal.currency),
              gross: money(subtotal.grossMinor, subtotal.currency),
              corrections: money(subtotal.correctionsMinor, subtotal.currency),
            })}
          </p>
        ))}
        <p className="text-xs text-tertiary">
          {data.summaryDownload.allowed
            ? t('billing.year.download.allowed')
            : data.summaryDownload.reason}
        </p>
      </section>

      {/* ── Records and retention ────────────────────────────────────────── */}
      <section className="card space-y-3 p-4" aria-labelledby="billing-retention">
        <h2
          id="billing-retention"
          className="flex items-center gap-2 text-lg font-semibold text-strong"
        >
          <ShieldCheck className="h-4 w-4" />
          {t('billing.retention.heading')}
        </h2>
        <ul className="space-y-1 text-sm text-secondary">
          <li>
            {t('billing.retention.keeps', { fields: data.retention.legalMinimum.join(', ') })}
          </li>
          <li>
            {data.retention.years > 0
              ? t('billing.retention.current', {
                  years: data.retention.years,
                  // The note is a sentence of its own and the template ends with a period.
                  source: data.retention.sourceNote.replace(/\.\s*$/, ''),
                })
              : t('billing.retention.unset')}
          </li>
          <li>{t('billing.retention.deletion')}</li>
          <li>
            {t('billing.retention.dataRequest', {
              fields: data.retention.dataRequest.keepsBillingMinimum.join(', '),
            })}
          </li>
          <li>{t('billing.retention.voided')}</li>
        </ul>
        <RetentionForm data={data} busy={busy} t={t} act={act} workspaceId={workspaceId} />
      </section>

      {/* Lane B's five sections: the plan and what each limit counts, quotes, settlements by hand,
          exemption claims and the seller block. The plan-change ask and decide live there, once. */}
      <SectionBoundary name="The plan, quotes and settlement sections">
        <BillingOwnerSections {...(locale === undefined ? {} : { locale })} />
      </SectionBoundary>
      {/* The plan-change ask and its decision, once: the section that shows the price difference before
          anyone commits. Mounted here, in lane A's own file, so lane B's components stay untouched. */}
      <SectionBoundary name="The plan-change section">
        <PlanChangeSection {...(locale === undefined ? {} : { locale })} />
      </SectionBoundary>
    </div>
  )
}

type T = ReturnType<typeof createTranslator>['t']

function PaymentMethodSection({
  data,
  busy,
  t,
  act,
  workspaceId,
  onDone,
}: {
  data: Overview
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
  onDone: (done: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [brand, setBrand] = useState('')
  const [last4, setLast4] = useState('')
  const [expMonth, setExpMonth] = useState('')
  const [expYear, setExpYear] = useState('')

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-method">
      <h2 id="billing-method" className="flex items-center gap-2 text-lg font-semibold text-strong">
        <CreditCard className="h-4 w-4" />
        {t('billing.method.heading')}
      </h2>
      <p className="text-sm text-strong">{data.method.row.line}</p>
      <p className="text-xs text-tertiary">{data.method.row.note}</p>
      {data.method.expiry.warning ? (
        <Callout tone="warning">{data.method.expiry.banner}</Callout>
      ) : null}
      {!open ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            {t('billing.method.change')}
          </Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-md border border-[var(--border)] p-3">
          <p className="text-xs text-secondary">{t('billing.method.formHint')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('billing.method.brand')}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              autoComplete="off"
            />
            <TextField
              label={t('billing.method.last4')}
              value={last4}
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              autoComplete="off"
            />
            <TextField
              label={t('billing.method.expMonth')}
              value={expMonth}
              inputMode="numeric"
              maxLength={2}
              onChange={(e) => setExpMonth(e.target.value.replace(/\D/g, '').slice(0, 2))}
            />
            <TextField
              label={t('billing.method.expYear')}
              value={expYear}
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => setExpYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={busy === 'method'}
              disabled={brand.trim() === '' || last4.length !== 4 || !expMonth || !expYear}
              onClick={async () => {
                await act(
                  'method',
                  '/api/billing/profile',
                  {
                    workspaceId,
                    action: 'payment-method',
                    completed: true,
                    method: {
                      providerName: 'provider',
                      brand: brand.trim(),
                      last4,
                      expMonth: Number(expMonth),
                      expYear: Number(expYear),
                    },
                  },
                  t('billing.method.saved'),
                )
                setOpen(false)
                onDone(t('billing.method.saved'))
              }}
            >
              {t('billing.method.save')}
            </Button>
            <Button
              variant="ghost"
              loading={busy === 'method-abandon'}
              onClick={async () => {
                await act(
                  'method-abandon',
                  '/api/billing/profile',
                  { workspaceId, action: 'payment-method', completed: false },
                  t('billing.method.abandoned'),
                )
                setOpen(false)
              }}
            >
              {t('billing.method.cancel')}
            </Button>
          </div>
        </div>
      )}
      <p className="text-xs text-tertiary">
        {t('billing.method.never', { fields: data.method.neverShows.join(', ') })}
      </p>
    </section>
  )
}

function PeriodSection({
  data,
  busy,
  t,
  act,
  workspaceId,
}: {
  data: Overview
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [to, setTo] = useState<'monthly' | 'annual'>(
    data.profile.period === 'monthly' ? 'annual' : 'monthly',
  )
  const [price, setPrice] = useState('')
  const [credit, setCredit] = useState('')
  const [charge, setCharge] = useState('')
  const [startsOn, setStartsOn] = useState(day(data.now))

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-period">
      <h2 id="billing-period" className="text-lg font-semibold text-strong">
        {t('billing.period.heading')}
      </h2>
      <p className="text-sm text-secondary">
        {t('billing.period.current', { period: t(`billing.period.${data.profile.period}`) })}
      </p>
      {data.profile.period === 'annual' ? (
        <p className="text-xs text-tertiary">{data.period.annualToMonthlyNote}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('billing.period.to')}
          value={to}
          onChange={(e) => setTo(e.target.value as 'monthly' | 'annual')}
        >
          <option value="monthly">{t('billing.period.monthly')}</option>
          <option value="annual">{t('billing.period.annual')}</option>
        </SelectField>
        <TextField
          label={t('billing.period.price')}
          hint={t('billing.period.priceHint')}
          value={price}
          inputMode="decimal"
          onChange={(e) => setPrice(e.target.value)}
        />
        <TextField
          label={t('billing.period.credit')}
          value={credit}
          inputMode="decimal"
          onChange={(e) => setCredit(e.target.value)}
        />
        <TextField
          label={t('billing.period.charge')}
          value={charge}
          inputMode="decimal"
          onChange={(e) => setCharge(e.target.value)}
        />
        <TextField
          label={t('billing.period.startsOn')}
          type="date"
          value={startsOn}
          onChange={(e) => setStartsOn(e.target.value)}
        />
      </div>
      <p className="text-xs text-tertiary">{t('billing.period.source')}</p>
      <Button
        loading={busy === 'period'}
        disabled={price.trim() === '' || to === data.profile.period}
        onClick={() =>
          act(
            'period',
            '/api/billing/profile',
            {
              workspaceId,
              action: 'period',
              to,
              newAmountMinor: Math.round(Number(price) * 100),
              currency: data.profile.currency,
              newPeriodStartsOn: startsOn,
              creditMinor: Math.round(Number(credit || '0') * 100),
              chargeMinor: Math.round(Number(charge || '0') * 100),
              annualRemainderNote: null,
              actorIsBillingContact: false,
            },
            t('billing.period.saved'),
          )
        }
      >
        {t('billing.period.confirm')}
      </Button>
    </section>
  )
}

function CurrencySection({
  data,
  busy,
  t,
  act,
  workspaceId,
}: {
  data: Overview
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [next, setNext] = useState('')
  const [price, setPrice] = useState('')
  const [renewal, setRenewal] = useState(day(data.now))

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-currency">
      <h2 id="billing-currency" className="text-lg font-semibold text-strong">
        {t('billing.currency.heading')}
      </h2>
      <p className="text-sm text-secondary">{data.currency.note}</p>
      <p className="text-xs text-tertiary">
        {t('billing.currency.boundaries', {
          currency: data.profile.currency,
        })}
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField
          label={t('billing.currency.next')}
          value={next}
          maxLength={3}
          onChange={(e) => setNext(e.target.value.toUpperCase().slice(0, 3))}
        />
        <TextField
          label={t('billing.currency.price')}
          hint={t('billing.currency.priceHint')}
          value={price}
          inputMode="decimal"
          onChange={(e) => setPrice(e.target.value)}
        />
        <TextField
          label={t('billing.currency.renewal')}
          type="date"
          value={renewal}
          onChange={(e) => setRenewal(e.target.value)}
        />
      </div>
      <Button
        loading={busy === 'currency'}
        disabled={next.length !== 3 || next === data.profile.currency || price.trim() === ''}
        onClick={() =>
          act(
            'currency',
            '/api/billing/profile',
            {
              workspaceId,
              action: 'currency',
              nextCurrency: next,
              supportedCurrencies: [data.profile.currency, next],
              priceInNewCurrencyMinor: Math.round(Number(price) * 100),
              today: day(data.now),
              nextRenewalOn: renewal,
            },
            t('billing.currency.saved'),
          )
        }
      >
        {t('billing.currency.confirm')}
      </Button>
    </section>
  )
}

function PauseSection({
  data,
  busy,
  t,
  act,
  workspaceId,
}: {
  data: Overview
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [resumeOn, setResumeOn] = useState('')
  const [maxDays, setMaxDays] = useState('')

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-pause">
      <h2 id="billing-pause" className="text-lg font-semibold text-strong">
        {t('billing.pause.heading')}
      </h2>
      {!data.pause.offerControl ? (
        <p className="text-sm text-secondary">{data.pause.note}</p>
      ) : data.profile.pausedUntil ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-secondary">
            {t('billing.pause.paused', { date: data.profile.pausedUntil })}
          </p>
          <Button
            variant="secondary"
            loading={busy === 'resume'}
            onClick={() =>
              act(
                'resume',
                '/api/billing/profile',
                { workspaceId, action: 'resume', today: day(data.now) },
                t('billing.pause.resumed'),
              )
            }
          >
            {t('billing.pause.resume')}
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-secondary">{t('billing.pause.body')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('billing.pause.resumeOn')}
              type="date"
              value={resumeOn}
              onChange={(e) => setResumeOn(e.target.value)}
            />
            <TextField
              label={t('billing.pause.maxDays')}
              hint={t('billing.pause.maxDaysHint')}
              value={maxDays}
              inputMode="numeric"
              onChange={(e) => setMaxDays(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </div>
          <Button
            variant="secondary"
            loading={busy === 'pause'}
            disabled={!resumeOn || maxDays === ''}
            onClick={() =>
              act(
                'pause',
                '/api/billing/profile',
                {
                  workspaceId,
                  action: 'pause',
                  today: day(data.now),
                  resumeOn,
                  providerSupportsPause: true,
                  providerMaxPauseDays: Number(maxDays),
                  resumesAmountMinor: data.profile.planAmountMinor,
                },
                t('billing.pause.saved'),
              )
            }
          >
            {t('billing.pause.confirm')}
          </Button>
        </>
      )}
    </section>
  )
}

function IssueInvoiceForm({
  busy,
  t,
  act,
  workspaceId,
}: {
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [taxRate, setTaxRate] = useState('')
  const [taxAmount, setTaxAmount] = useState('')

  if (!open) {
    return (
      <div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t('billing.invoices.issue')}
        </Button>
      </div>
    )
  }

  const amountMinor = Math.round(Number(amount) * 100)
  const taxMinor = Math.round(Number(taxAmount || '0') * 100)

  return (
    <div className="space-y-3 rounded-md border border-[var(--border)] p-3">
      <p className="text-xs text-secondary">{t('billing.invoices.issueHint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('billing.invoices.description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <TextField
          label={t('billing.invoices.amount')}
          value={amount}
          inputMode="decimal"
          onChange={(e) => setAmount(e.target.value)}
        />
        <TextField
          label={t('billing.invoices.reason')}
          hint={t('billing.invoices.reasonHint')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <TextField
          label={t('billing.invoices.taxRate')}
          hint={t('billing.invoices.taxHint')}
          value={taxRate}
          inputMode="decimal"
          onChange={(e) => setTaxRate(e.target.value)}
        />
        <TextField
          label={t('billing.invoices.taxAmount')}
          value={taxAmount}
          inputMode="decimal"
          onChange={(e) => setTaxAmount(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          loading={busy === 'issue'}
          disabled={description.trim() === '' || reason.trim() === '' || !(amountMinor > 0)}
          onClick={async () => {
            await act(
              'issue',
              '/api/billing/invoices',
              {
                workspaceId,
                description: description.trim(),
                amountMinor,
                reason: reason.trim(),
                placement: 'own-invoice',
                providerTax:
                  taxRate.trim() === ''
                    ? null
                    : {
                        ratePercent: Number(taxRate),
                        baseMinor: amountMinor,
                        amountMinor: taxMinor,
                      },
              },
              t('billing.invoices.issued'),
            )
            setOpen(false)
            setDescription('')
            setAmount('')
            setReason('')
          }}
        >
          {t('billing.invoices.confirm')}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {t('billing.invoices.cancel')}
        </Button>
      </div>
    </div>
  )
}

function InvoiceRow({
  invoice,
  busy,
  t,
  act,
  workspaceId,
}: {
  invoice: InvoiceView
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [open, setOpen] = useState(false)
  const [voidReason, setVoidReason] = useState('')
  const [reauthenticated, setReauthenticated] = useState(false)
  const [eventId, setEventId] = useState('')
  const [disputeAmount, setDisputeAmount] = useState('')
  const [deadline, setDeadline] = useState('')
  const path = `/api/billing/invoices/${encodeURIComponent(invoice.id)}`

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-medium text-strong">
            <Receipt className="h-4 w-4" aria-hidden />
            {invoice.number}
            {invoice.status === 'void' ? (
              <Badge tone="neutral">{t('billing.invoices.voidBadge')}</Badge>
            ) : null}
            {invoice.dispute ? (
              <Badge tone="warning">{t(`billing.dispute.state.${invoice.dispute.state}`)}</Badge>
            ) : null}
          </p>
          <p className="text-xs text-tertiary">
            {dayLabel(invoice.issuedAt)} · {invoice.lines.map((l) => l.description).join(', ')}
          </p>
        </div>
        <div className="text-end">
          <p className="font-semibold text-strong">{money(invoice.totalMinor, invoice.currency, invoice.currencyExponent)}</p>
          <p className="text-xs text-tertiary">
            {invoice.taxAssessed
              ? t('billing.invoices.taxLine', {
                  rate: invoice.taxRatePercent ?? 0,
                  amount: money(invoice.taxMinor, invoice.currency, invoice.currencyExponent),
                })
              : t('billing.invoices.notAssessed')}
          </p>
        </div>
        <Button variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? t('billing.invoices.close') : t('billing.invoices.open')}
        </Button>
      </div>

      {open ? (
        <div className="mt-3 space-y-3 rounded-md border border-[var(--border)] p-3 text-sm">
          <p className="text-xs text-secondary">{invoice.taxBasisNote}</p>
          <ul className="space-y-1">
            {invoice.lines.map((line, i) => (
              <li key={`${line.description}-${i}`} className="flex justify-between gap-3">
                <span>
                  {line.description}
                  <span className="text-tertiary">
                    {' '}
                    ·{' '}
                    {line.period === 'one-time'
                      ? t('billing.invoices.oneTime')
                      : `${line.period.start} → ${line.period.end}`}
                  </span>
                </span>
                <span>{money(line.amountMinor, invoice.currency, invoice.currencyExponent)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-3 border-t border-[var(--border)] pt-2">
            <span>{t('billing.invoices.subtotal')}</span>
            <span>{money(invoice.subtotalMinor, invoice.currency, invoice.currencyExponent)}</span>
          </p>

          {invoice.status === 'issued' ? (
            <div className="space-y-2 border-t border-[var(--border)] pt-2">
              <p className="text-xs text-tertiary">{t('billing.invoices.voidHint')}</p>
              <TextField
                label={t('billing.invoices.voidReason')}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={reauthenticated}
                  onChange={(e) => setReauthenticated(e.target.checked)}
                />
                {t('billing.invoices.reauthenticated')}
              </label>
              <Button
                variant="danger"
                loading={busy === `void-${invoice.id}`}
                disabled={voidReason.trim() === '' || !reauthenticated}
                onClick={() =>
                  act(
                    `void-${invoice.id}`,
                    path,
                    {
                      workspaceId,
                      action: 'void',
                      reason: voidReason.trim(),
                      reauthenticated,
                    },
                    t('billing.invoices.voided'),
                  )
                }
              >
                {t('billing.invoices.void')}
              </Button>
            </div>
          ) : (
            <p className="text-xs text-tertiary">
              {t('billing.invoices.voidedLine', { reason: invoice.voidReason ?? '' })}
            </p>
          )}

          {invoice.dispute ? (
            <div className="space-y-2 border-t border-[var(--border)] pt-2">
              <p className="text-xs text-secondary">
                {t('billing.invoices.disputeOpen', {
                  category: invoice.dispute.reasonCategory,
                  deadline: invoice.dispute.deadlineOn,
                  amount: money(invoice.dispute.amountMinor, invoice.currency, invoice.currencyExponent),
                })}
              </p>
              {invoice.dispute.state === 'open' ? (
                <div className="flex flex-wrap gap-2">
                  {(['won', 'lost', 'withdrawn'] as const).map((outcome) => (
                    <Button
                      key={outcome}
                      variant="secondary"
                      loading={busy === `dispute-${outcome}-${invoice.id}`}
                      onClick={() =>
                        act(
                          `dispute-${outcome}-${invoice.id}`,
                          path,
                          {
                            workspaceId,
                            action: 'dispute-close',
                            outcome,
                            creditNoteAlreadyIssued: false,
                          },
                          t('billing.invoices.disputeClosed', { outcome }),
                        )
                      }
                    >
                      {t(`billing.invoices.outcome.${outcome}`)}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2 border-t border-[var(--border)] pt-2">
              <p className="text-xs text-tertiary">{t('billing.invoices.disputeHint')}</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <TextField
                  label={t('billing.invoices.disputeEvent')}
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                />
                <TextField
                  label={t('billing.invoices.disputeAmount')}
                  value={disputeAmount}
                  inputMode="decimal"
                  onChange={(e) => setDisputeAmount(e.target.value)}
                />
                <TextField
                  label={t('billing.invoices.disputeDeadline')}
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
              <Button
                variant="secondary"
                loading={busy === `dispute-open-${invoice.id}`}
                disabled={eventId.trim() === '' || !(Number(disputeAmount) > 0) || !deadline}
                onClick={() =>
                  act(
                    `dispute-open-${invoice.id}`,
                    path,
                    {
                      workspaceId,
                      action: 'dispute-open',
                      providerEventId: eventId.trim(),
                      chargeReference: invoice.number,
                      amountMinor: Math.round(Number(disputeAmount) * 100),
                      reasonCategory: 'provider-notice',
                      openedOn: day(new Date().toISOString()),
                      evidenceDeadlineOn: deadline,
                      refundOrCreditInFlight: false,
                    },
                    t('billing.invoices.disputeRecorded'),
                  )
                }
              >
                {t('billing.invoices.disputeRecord')}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </li>
  )
}

function RetentionForm({
  data,
  busy,
  t,
  act,
  workspaceId,
}: {
  data: Overview
  busy: string | null
  t: T
  act: (key: string, path: string, body: unknown, done: string) => Promise<void>
  workspaceId: string
}) {
  const [years, setYears] = useState(String(data.retention.years || ''))
  const [note, setNote] = useState(data.retention.sourceNote)

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('billing.retention.years')}
          value={years}
          inputMode="numeric"
          onChange={(e) => setYears(e.target.value.replace(/\D/g, '').slice(0, 2))}
        />
        <TextField
          label={t('billing.retention.note')}
          hint={t('billing.retention.noteHint')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <Button
        variant="secondary"
        loading={busy === 'retention'}
        disabled={years === '' || note.trim() === ''}
        onClick={() =>
          act(
            'retention',
            '/api/billing/profile',
            { workspaceId, action: 'retention', nextYears: Number(years), sourceNote: note.trim() },
            t('billing.retention.saved'),
          )
        }
      >
        {t('billing.retention.save')}
      </Button>
    </div>
  )
}

/** The account screen's row into the billing screen (the done row's "linked from /settings/account"). */
export function BillingLinkRow({ locale: fixedLocale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(fixedLocale ?? stored)
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-strong">
          <Wallet className="h-4 w-4" />
          {t('billing.link.title')}
        </h2>
        <p className="text-sm text-secondary">{t('billing.link.body')}</p>
      </div>
      <Link className="btn-secondary" href="/settings/billing">
        {t('billing.link.action')}
      </Link>
    </section>
  )
}
