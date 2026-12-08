'use client'

/**
 * The billing screen (spec 15, BIL-001, BIL-003, IVL-001, YBS-001): the standalone /billing surface.
 *
 * It says what it is in every state a person can land in: loading, refused because the screen is the
 * owner's (IVL-003), no invoice recorded yet, no invoice matching the filters, a failed read with a
 * retry, and the list itself. The year's totals come from the stored rows through the core's
 * roll-up, so the screen and the invoices cannot disagree, and a correction or a dispute is its own
 * line instead of a silent adjustment. The roll-up hands back minor units with their currency and
 * this screen formats each figure with the same formatter as an invoice row, so a total reads in the
 * reader's digits and in the same shape as the row above it (spec 13.11).
 *
 * It is records only: no provider, no checkout, no card field anywhere, and the line under the title
 * says so before anyone goes looking for a Pay button.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { useBillingFormat } from '@/components/billing/billing-format'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, SelectField, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import { BillingTaxPanel } from '@/components/BillingTaxPanel'
import { BillingRecordsPanel } from '@/components/billing/BillingRecordsPanel'
import { PromoCodePanel } from '@/components/billing/PromoCodePanel'
import { SpendingCapPanel } from '@/components/billing/SpendingCapPanel'
import { RefundRequestPanel } from '@/components/billing/RefundRequestPanel'
import { DisputePanel } from '@/components/billing/DisputePanel'
import { PriceChangePanel } from '@/components/billing/PriceChangePanel'
import { StandingDiscountPanel } from '@/components/billing/StandingDiscountPanel'
import { BillingSettlePanel } from '@/components/BillingSettlePanel'
import '@/ui/lane-catalogs/subsets/src-components--l20-billing'
import '@/ui/lane-catalogs/subsets/src-components--l5s-billing-settle'
import '@/ui/lane-catalogs/subsets/src-components--s40-billing-copy'

const WORKSPACE_KEY = 'pages-active-workspace'

interface SummaryPayload {
  workspaceId: string
  year: number
  /** The year of the oldest stored invoice, so the year list reaches it. Null when none is stored. */
  earliestYear: number | null
  role: 'owner' | 'admin' | 'member'
  canRead: boolean
  plan: string
  currency: string
  timeZone: string
  seats: { used: number; limit: number | null }
  counts: { invoices: number; paid: number; due: number; overdue: number }
  nextDueOn: string | null
  recordOnly: boolean
  summary:
    | {
        ok: true
        year: number
        subtotals: {
          currency: string
          /** Minor units, with the currency: the digits are the reader's, so this screen formats them. */
          netMinor: number
          taxMinor: number
          grossMinor: number
          invoiceCount: number
        }[]
        splitByCurrency: boolean
        emptyLine: string | null
      }
    | { ok: false; reason: string }
    | null
  corrections: string[]
}

interface InvoiceRow {
  number: string
  issuedOn: string
  status: string
  buyerReference: string | null
  amountMinor: number
  currency: string | null
  dueOn: string | null
  kind: string
  disputeOpen: boolean
  invoiceId: string | null
  handSettledOn: string | null
  paymentState: { state: 'paid' | 'due' | 'overdue'; daysOverdue: number } | null
}

interface InvoiceListPayload {
  rows: InvoiceRow[]
  totalCount: number
  page: number
  pageCount: number
  timeZone: string
}

/** One cell: a plain table cell on wide screens, a labelled block inside the invoice card on phones. */
const CELL =
  'py-1 max-sm:py-0 max-sm:before:block max-sm:before:text-xs max-sm:before:text-secondary max-sm:before:content-[attr(data-label)]'

const STATUSES = ['draft', 'open', 'paid', 'void', 'corrected', 'past-due'] as const

/**
 * The summary route writes each correction as an English sentence (`correctionLines` in core). The
 * three shapes it writes are keyed here so an Arabic page reads Arabic; a line that matches none is
 * shown as the route wrote it.
 */
function correctionText(line: string, t: (key: string, params?: Record<string, string>) => string) {
  const m =
    /^(\S+): (disputed, shown at its issued amounts|credit note, shown with its effect on the totals|voided invoice, shown with its effect on the totals)$/.exec(
      line,
    )
  if (!m) return { text: line, keyed: false }
  const key = m[2].startsWith('disputed')
    ? 'billing.corrections.disputed'
    : m[2].startsWith('credit')
      ? 'billing.corrections.credit-note'
      : 'billing.corrections.void'
  return { text: t(key, { number: m[1] }), keyed: true }
}

/**
 * A keyed line is a sentence in the page's language (the translator isolates the number), so it
 * takes the page direction. A line shown as the route wrote it is English whatever the page is, so
 * it is its own isolate and its full stop stays with it.
 */
function renderCorrection(
  line: string,
  t: (key: string, params?: Record<string, string>) => string,
) {
  const { text, keyed } = correctionText(line, t)
  return keyed ? text : <bdi dir="auto">{text}</bdi>
}

/** The current year as the billing timezone sees it, falling back to the device clock. */
function billingYear(timeZone?: string): number {
  if (!timeZone) return new Date().getFullYear()
  try {
    return Number(
      new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric' }).format(new Date()),
    )
  } catch {
    return new Date().getFullYear()
  }
}

export function BillingScreen() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const router = useRouter()

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [summary, setSummary] = useState<SummaryPayload | null>(null)
  const [list, setList] = useState<InvoiceListPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // The records panel reads on its own. When that read fails, this screen must not keep telling the
  // reader that nothing has been recorded: the empty prose below is a statement of fact and a failed
  // read is not one (#2688).
  const [recordsFailed, setRecordsFailed] = useState(false)
  const [year, setYear] = useState(new Date().getFullYear())
  const [status, setStatus] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [search, setSearch] = useState('')
  // Typing used to fetch on every keystroke, one request per letter and out of order (#2564): the
  // term settles here first and the fetch keys off the settled value.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchTerm), 250)
    return () => clearTimeout(timer)
  }, [searchTerm])
  const [page, setPage] = useState(1)
  // The owner-only state named nobody and offered no way to ask (#2564). The names come from the
  // member list when this person may read it; the link goes to the page where access is granted.
  const [owners, setOwners] = useState<string[]>([])

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
  }, [])

  useEffect(() => {
    if (!workspaceId || !summary || summary.canRead) {
      setOwners([])
      return
    }
    let live = true
    apiGet<{
      members: { id: string; role: string; displayName?: string | null; email?: string | null }[]
    }>('/api/admin/members', { workspaceId })
      .then((payload) => {
        if (!live) return
        setOwners(
          payload.members
            .filter((member) => member.role === 'owner')
            .map((member) => member.displayName || member.email || member.id),
        )
      })
      // Someone without the member list still gets the state and the link; the names are the extra.
      .catch(() => {
        if (live) setOwners([])
      })
    return () => {
      live = false
    }
  }, [workspaceId, summary])

  const filtered = Boolean(status || searchTerm)

  // `quiet` refreshes the numbers without swapping the screen for the loading state, so a panel that
  // just changed something keeps its own confirmation on screen.
  const load = useCallback(
    async (quiet = false) => {
      if (!workspaceId) {
        setLoading(false)
        return
      }
      if (!quiet) setLoading(true)
      setError(null)
      try {
        const summaryPayload = await apiGet<SummaryPayload>('/api/billing/summary', {
          workspaceId,
          year: String(year),
        })
        setSummary(summaryPayload)
        if (summaryPayload.canRead) {
          const query: Record<string, string | undefined> = {
            workspaceId,
            year: String(year),
            page: String(page),
          }
          if (status) query.status = status
          if (search) query.search = search
          setList(await apiGet<InvoiceListPayload>('/api/billing/invoices', query))
        }
      } catch {
        setError(t('billing.error'))
      } finally {
        setLoading(false)
      }
    },
    [workspaceId, year, status, search, page, t],
  )

  useEffect(() => {
    void load()
  }, [load])

  // The billing formatter the records and settle panels already share, so this screen's rows and
  // its totals cannot format an amount two ways: it carries the reader's locale and numeral
  // preference, and the amount comes back isolated so a Latin currency code keeps its side of the
  // number.
  const { money, day } = useBillingFormat()
  const amount = useCallback(
    (minor: number, currency: string | null) =>
      money(minor, currency ?? summary?.currency ?? 'USD'),
    [money, summary?.currency],
  )

  // From this year down to the oldest invoice the workspace has, so a long-standing workspace can
  // still open its first invoices, and the current year stays first.
  const years = useMemo(() => {
    // The year an invoice is filed under is decided in the billing timezone the
    // server reports, not by the device clock: for the hours between the two
    // new years, the device clock offers a year no invoice will be filed under.
    const now = billingYear(summary?.timeZone)
    const earliest = summary?.earliestYear ?? null
    const floor = earliest === null ? now - 3 : Math.min(now - 3, earliest)
    const list: number[] = []
    for (let y = now; y >= floor; y -= 1) list.push(y)
    return list
  }, [summary?.timeZone, summary?.earliestYear])

  if (loading) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.title')} subtitle={t('billing.subtitle')} />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <p className="text-sm text-secondary">{t('billing.loading')}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.title')} subtitle={t('billing.subtitle')} />
        <Callout tone="danger" title={t('billing.error')}>
          <Button variant="secondary" onClick={() => void load()}>
            {t('billing.retry')}
          </Button>
        </Callout>
      </div>
    )
  }

  if (summary && !summary.canRead) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('billing.title')} subtitle={t('billing.subtitle')} />
        <EmptyState
          title={t('billing.owner-only')}
          description={
            owners.length > 0
              ? t('billing.owner-only.names', { owners: owners.join(', ') })
              : t('billing.owner-only.hint')
          }
          action={
            <Button variant="secondary" onClick={() => router.push('/workspace-members')}>
              {t('billing.owner-only.members')}
            </Button>
          }
        />
      </div>
    )
  }

  const rows = list?.rows ?? []
  const totals = summary?.summary && summary.summary.ok ? summary.summary : null
  // A 200 is not a payload: `counts` and `seats` are what this screen prints, so a body without
  // them (a proxy, a partial deploy, a handler answering `{}`) says the summary could not be read
  // instead of printing a zero, which is the other way a failed read lies.
  const counts =
    summary?.counts && typeof summary.counts.invoices === 'number' ? summary.counts : null
  const seats = summary?.seats && typeof summary.seats.used === 'number' ? summary.seats : null
  const invoiceCount = counts?.invoices ?? null

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('billing.title')}
        subtitle={t('billing.subtitle')}
        actions={
          <Badge>
            {invoiceCount === null
              ? t('billing.usage.error')
              : invoiceCount === 0
                ? t('billing.count.invoices.zero')
                : invoiceCount === 1
                  ? t('billing.count.invoices.one')
                  : t('billing.count.invoices', { count: invoiceCount })}
          </Badge>
        }
      />

      {summary?.recordOnly ? <Callout tone="neutral">{t('billing.record-only')}</Callout> : null}

      <Panel className="space-y-2">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-secondary">{t('billing.currency')}</dt>
            <dd className="font-medium">{summary?.currency}</dd>
          </div>
          <div>
            <dt className="text-secondary">{t('billing.timezone')}</dt>
            <dd className="font-medium">{summary?.timeZone}</dd>
          </div>
          <div>
            <dt className="text-secondary">{t('billing.plan')}</dt>
            <dd className="font-medium">
              {summary?.plan === 'paid' ? t('billing.plan.paid') : t('billing.plan.free')}
            </dd>
          </div>
          <div>
            <dt className="text-secondary">{t('billing.seats')}</dt>
            <dd className="font-medium">
              {!seats
                ? t('billing.usage.error')
                : seats.limit === null
                  ? t('billing.seats.unlimited', { used: seats.used })
                  : t('billing.seats.value', { used: seats.used, limit: seats.limit })}
            </dd>
          </div>
          <div>
            <dt className="text-secondary">{t('billing.next-due')}</dt>
            <dd className="font-medium">
              {summary?.nextDueOn ? day(summary.nextDueOn) : t('billing.next-due.none')}
            </dd>
          </div>
          <div>
            <dt className="text-secondary">{t('billing.filter.status')}</dt>
            <dd className="font-medium">
              {t('billing.count.due', { count: summary?.counts.due ?? 0 })} ·{' '}
              {t('billing.count.overdue', { count: summary?.counts.overdue ?? 0 })}
            </dd>
          </div>
        </dl>
        <Link className="text-sm underline" href="/settings/billing">
          {t('billing.settings.title')}
        </Link>
      </Panel>

      <Panel className="space-y-2">
        <div className="flex flex-wrap items-end gap-2">
          <SelectField
            label={t('billing.year')}
            className="w-auto"
            value={year}
            onChange={(event) => {
              setPage(1)
              setYear(Number(event.target.value))
            }}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('billing.filter.status')}
            className="w-auto"
            value={status}
            onChange={(event) => {
              setPage(1)
              setStatus(event.target.value)
            }}
          >
            <option value="">{t('billing.filter.all-statuses')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`billing.status.${s}`)}
              </option>
            ))}
          </SelectField>
          <label className="flex min-w-48 flex-1 items-center gap-2">
            <Search aria-hidden className="size-4 text-neutral-400" />
            <input
              aria-label={t('billing.search')}
              className="input"
              placeholder={t('billing.search.placeholder')}
              value={searchTerm}
              onChange={(event) => {
                setPage(1)
                setSearchTerm(event.target.value)
              }}
            />
          </label>
          {filtered ? (
            <Button
              variant="ghost"
              onClick={() => {
                setStatus('')
                setSearchTerm('')
                setSearch('')
                setPage(1)
              }}
            >
              <X aria-hidden className="size-4" /> {t('billing.clear-filters')}
            </Button>
          ) : null}
        </div>
      </Panel>

      {totals ? (
        <Panel className="space-y-2">
          <h2 className="text-sm font-medium">{t('billing.totals')}</h2>
          {totals.subtotals.length === 0 ? (
            <p className="text-sm text-secondary">{t('billing.totals.none')}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {totals.subtotals.map((subtotal) => (
                <li key={subtotal.currency} className="flex flex-wrap gap-4">
                  <span>
                    {t('billing.totals.net')}: {amount(subtotal.netMinor, subtotal.currency)}
                  </span>
                  <span>
                    {t('billing.totals.tax')}: {amount(subtotal.taxMinor, subtotal.currency)}
                  </span>
                  <span className="font-medium">
                    {t('billing.totals.gross')}: {amount(subtotal.grossMinor, subtotal.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {summary && summary.corrections.length > 0 ? (
            <div className="space-y-1">
              <h3 className="text-sm font-medium">{t('billing.corrections')}</h3>
              <ul className="list-disc space-y-1 ps-5 text-sm text-neutral-600 dark:text-neutral-300">
                {summary.corrections.map((line) => (
                  <li key={line}>{renderCorrection(line, t)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      ) : null}

      <MotionSurface id="billing.invoices" as="section">
        {rows.length === 0 && !recordsFailed ? (
          <EmptyState
            title={filtered ? t('billing.filtered-empty') : t('billing.empty')}
            description={filtered ? t('billing.filtered-empty.hint') : t('billing.empty.hint')}
            action={
              filtered ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStatus('')
                    setSearchTerm('')
                    setSearch('')
                    setPage(1)
                  }}
                >
                  {t('billing.clear-filters')}
                </Button>
              ) : null
            }
          />
        ) : (
          <Panel className="overflow-x-auto">
            {/* The minimum width lives on this wrapper, not on the table: globals.css sets
                `.panel table { min-width: 100% }` outside Tailwind's layers, so a min-w utility on the
                table loses to it and the columns get crushed at 360px instead of scrolling. */}
            {/* Wide screens keep the table and its sideways scroll. At phone width each invoice is a
                card of labelled cells (the header row stays for assistive tech), so the status and the
                amount are on screen without scrolling. Roles are explicit because display: block
                would otherwise drop the table semantics. */}
            <div className="sm:min-w-[34rem]">
              <table role="table" className="w-full text-sm max-sm:block">
                <thead role="rowgroup" className="max-sm:sr-only">
                  <tr role="row" className="text-start text-secondary">
                    <th role="columnheader" scope="col" className="py-1 text-start">
                      {t('billing.col.number')}
                    </th>
                    <th role="columnheader" scope="col" className="py-1 text-start">
                      {t('billing.col.issued')}
                    </th>
                    <th role="columnheader" scope="col" className="py-1 text-start">
                      {t('billing.col.status')}
                    </th>
                    <th role="columnheader" scope="col" className="py-1 text-start">
                      {t('billing.col.due')}
                    </th>
                    <th role="columnheader" scope="col" className="py-1 text-end">
                      {t('billing.col.amount')}
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="max-sm:block">
                  {rows.map((row) => (
                    <tr
                      key={row.number}
                      role="row"
                      className="border-t border-neutral-100 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-3 max-sm:gap-y-1 max-sm:py-2 dark:border-neutral-800"
                    >
                      <td
                        role="cell"
                        data-label={t('billing.col.number')}
                        className={`${CELL} font-medium max-sm:col-span-2`}
                      >
                        {row.number}
                      </td>
                      <td role="cell" data-label={t('billing.col.issued')} className={CELL}>
                        {day(row.issuedOn)}
                      </td>
                      <td role="cell" data-label={t('billing.col.status')} className={CELL}>
                        {row.paymentState
                          ? row.paymentState.state === 'overdue'
                            ? t('billing.payment.overdueDays', {
                                days: row.paymentState.daysOverdue,
                              })
                            : row.paymentState.state === 'paid'
                              ? row.handSettledOn
                                ? t('billing.settle.badge', { date: day(row.handSettledOn) })
                                : t('billing.payment.paid')
                              : t('billing.payment.due')
                          : t(`billing.status.${row.status}`)}
                      </td>
                      <td role="cell" data-label={t('billing.col.due')} className={CELL}>
                        {row.dueOn ? day(row.dueOn) : '—'}
                      </td>
                      <td
                        role="cell"
                        data-label={t('billing.col.amount')}
                        className={`${CELL} sm:text-end`}
                      >
                        {amount(row.amountMinor, row.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {list && list.pageCount > 1 ? (
              <div className="flex items-center justify-between pt-2 text-sm">
                <Button
                  variant="ghost"
                  disabled={list.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  ‹
                </Button>
                <span>
                  <bdi dir="ltr">
                    {list.page} / {list.pageCount}
                  </bdi>
                </span>
                <Button
                  variant="ghost"
                  disabled={list.page >= list.pageCount}
                  onClick={() => setPage((p) => p + 1)}
                >
                  ›
                </Button>
              </div>
            ) : null}
          </Panel>
        )}
      </MotionSurface>

      {workspaceId && summary?.role === 'owner' && rows.length > 0 ? (
        <BillingSettlePanel
          workspaceId={workspaceId}
          locale={locale}
          rows={rows}
          money={money}
          onChanged={() => void load(true)}
        />
      ) : null}

      <BillingTaxPanel />

      {workspaceId ? (
        <BillingRecordsPanel workspaceId={workspaceId} onReadState={setRecordsFailed} />
      ) : null}

      {workspaceId && summary?.role === 'owner' ? <PromoCodePanel workspaceId={workspaceId} /> : null}
      {workspaceId && summary?.role === 'owner' ? <SpendingCapPanel workspaceId={workspaceId} /> : null}
      {workspaceId && summary?.role === 'owner' ? <RefundRequestPanel workspaceId={workspaceId} /> : null}
      {workspaceId && summary?.role === 'owner' ? <DisputePanel workspaceId={workspaceId} /> : null}
      {workspaceId && summary?.role === 'owner' ? <PriceChangePanel workspaceId={workspaceId} /> : null}
      {workspaceId && summary?.role === 'owner' ? <StandingDiscountPanel workspaceId={workspaceId} /> : null}
    </div>
  )
}
