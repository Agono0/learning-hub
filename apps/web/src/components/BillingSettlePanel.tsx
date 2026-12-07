'use client'

/**
 * Invoices settled by hand (spec 15.64, MKP-001 to MKP-003), a panel on /billing.
 *
 * The owner says an unpaid invoice was paid outside the provider: the method, the day and a note go
 * on the record. The panel says what that does and what it does not do before the button, because the
 * button changes how the invoice reads everywhere: it ends overdue counting at the day given, and it
 * tells no provider, changes no document and touches no plan. Removing a mark asks why and appends a
 * reversal, so both events stay on the record.
 *
 * Marking and reversing are money state. What stands in front of them in 0.1: the route answers only
 * the workspace's owner, a key has to hold `billing.manage`, and each write carries the explicit
 * `confirmed` yes this panel collects below. There is no fresh proof of identity in front of them:
 * step-up is out of 0.1 because nothing in this tree can verify a credential (#3127), and the panel
 * says that instead of offering a field whose answer could only ever be refused.
 *
 * A control that is switched off says which thing it is waiting for, in the order the form asks.
 */
import { useCallback, useMemo, useState } from 'react'
import {
  SETTLEMENT_METHODS,
  type SettlementMethod,
} from '@learning-hub/core/billing/settle-by-hand'
import { Button, Callout, Panel, SelectField, TextField } from '@/ui'
import { MotionSurface } from '@/motion'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/l5s-billing-settle'
import { readerTodayKey } from '@/lib/reader-day'

export interface SettleRow {
  number: string
  invoiceId: string | null
  kind: string
  currency: string | null
  amountMinor: number
  handSettledOn: string | null
  paymentState: { state: 'paid' | 'due' | 'overdue'; daysOverdue: number } | null
}

function today(): string {
  return readerTodayKey()
}

export function BillingSettlePanel({
  workspaceId,
  locale,
  rows,
  money,
  onChanged,
}: {
  workspaceId: string
  locale: string
  rows: SettleRow[]
  money: (minor: number, currency: string | null) => string
  onChanged: () => void
}) {
  const { t } = useAppTranslator(locale)
  const open = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.invoiceId &&
          r.kind === 'invoice' &&
          !r.handSettledOn &&
          r.paymentState?.state !== 'paid',
      ),
    [rows],
  )
  const settled = useMemo(() => rows.filter((r) => r.invoiceId && r.handSettledOn), [rows])

  const [pick, setPick] = useState('')
  const [method, setMethod] = useState<SettlementMethod>('bank-transfer')
  const [settledOn, setSettledOn] = useState(today())
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [undoId, setUndoId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null)

  const invoiceId = open.some((r) => r.invoiceId === pick) ? pick : (open[0]?.invoiceId ?? '')

  const send = useCallback(
    async (body: Record<string, unknown>, done: string) => {
      setBusy(true)
      setResult(null)
      try {
        await apiSend('/api/billing/settlements', 'POST', { workspaceId, ...body })
        setResult({ tone: 'accent', text: done })
        setConfirmed(false)
        setNote('')
        setReason('')
        setUndoId(null)
        onChanged()
      } catch (err) {
        setResult({ tone: 'danger', text: (err as Error).message })
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, onChanged],
  )

  const dateInFuture = settledOn > today()
  const dateInvalid = !/^\d{4}-\d{2}-\d{2}$/.test(settledOn)
  const markHint =
    invoiceId === ''
      ? t('billing.settle.need.invoice')
      : dateInvalid || dateInFuture
        ? t('billing.settle.need.date')
        : !confirmed
          ? t('billing.settle.need.confirm')
          : null

  return (
    <MotionSurface id="settings.form" className="flex flex-col gap-4">
      <Panel className="space-y-3" aria-labelledby="billing-settle-title">
        <div>
          <h2 id="billing-settle-title" className="text-base font-semibold">
            {t('billing.settle.title')}
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {t('billing.settle.body')}
          </p>
        </div>
        <p className="text-xs text-neutral-500">{t('billing.settle.effect')}</p>
        {result ? <Callout tone={result.tone}>{result.text}</Callout> : null}

        {open.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('billing.settle.none')}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('billing.settle.invoice')}
              value={invoiceId}
              onChange={(e) => setPick(e.target.value)}
            >
              {open.map((r) => (
                <option key={r.invoiceId} value={r.invoiceId ?? ''}>
                  {r.number} · {money(r.amountMinor, r.currency)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('billing.settle.method')}
              value={method}
              onChange={(e) => {
                const next = SETTLEMENT_METHODS.find((m) => m === e.target.value)
                if (next) setMethod(next)
              }}
            >
              {SETTLEMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {t(`billing.settle.method.${m}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              type="date"
              label={t('billing.settle.date')}
              value={settledOn}
              max={today()}
              onChange={(e) => setSettledOn(e.target.value)}
            />
            <TextField
              label={t('billing.settle.note')}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
            />
            <label className="flex items-start gap-2 text-sm sm:col-span-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="mt-1"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span>{t('billing.settle.confirm')}</span>
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Button
                disabled={busy || markHint !== null}
                onClick={() =>
                  void send(
                    {
                      action: 'mark',
                      invoiceId,
                      method,
                      settledOn,
                      confirmed,
                      ...(note.trim() === '' ? {} : { referenceNote: note.trim() }),
                    },
                    t('billing.settle.marked'),
                  )
                }
              >
                {t('billing.settle.mark')}
              </Button>
              {markHint && !busy ? <p className="text-xs text-neutral-500">{markHint}</p> : null}
            </div>
          </div>
        )}

        {settled.length > 0 ? (
          <div className="space-y-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
            <h3 className="text-sm font-medium">{t('billing.settle.settled')}</h3>
            <ul className="space-y-2">
              {settled.map((r) => (
                <li key={r.invoiceId} className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {r.number} · {t('billing.settle.on', { date: r.handSettledOn ?? '' })}
                    </span>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        setUndoId(undoId === r.invoiceId ? null : r.invoiceId)
                        setReason('')
                      }}
                    >
                      {t('billing.settle.undo')}
                    </Button>
                  </div>
                  {undoId === r.invoiceId ? (
                    <div className="space-y-2">
                      <TextField
                        label={t('billing.settle.reason')}
                        hint={t('billing.settle.reason.hint')}
                        value={reason}
                        maxLength={500}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <label className="flex items-start gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={confirmed}
                          onChange={(e) => setConfirmed(e.target.checked)}
                        />
                        <span>{t('billing.settle.confirmUndo')}</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="secondary"
                          disabled={busy || reason.trim() === '' || !confirmed}
                          onClick={() =>
                            void send(
                              {
                                action: 'reverse',
                                invoiceId: r.invoiceId,
                                reason: reason.trim(),
                                confirmed,
                              },
                              t('billing.settle.reversed'),
                            )
                          }
                        >
                          {t('billing.settle.undoGo')}
                        </Button>
                        {!busy && (reason.trim() === '' || !confirmed) ? (
                          <p className="text-xs text-neutral-500">
                            {reason.trim() === ''
                              ? t('billing.settle.need.reason')
                              : t('billing.settle.need.confirm')}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Panel>
    </MotionSurface>
  )
}
