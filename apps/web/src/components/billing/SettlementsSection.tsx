'use client'

/**
 * Settlements by hand (MKP-001 to MKP-003, spec 15.64).
 *
 * The owner asserts that an unpaid invoice was settled outside the provider, with the method, the date
 * and the actor on the record. The section says what the mark does and what it does not do: it ends
 * overdue counting at the date given, and it tells no provider, changes no document and touches no
 * subscription. Removing the mark appends a reversal, so both events stay.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { SelectField, TextField } from '@/ui/Field'
import { formatAppMoney } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface InvoiceRow {
  id: string
  number: string
  status: 'issued' | 'void'
  totalMinor: number
  currency: string
  currencyExponent: number
  issuedAt: string
}

const METHODS = ['bank-transfer', 'cash', 'cheque', 'other'] as const

export function SettlementsSection({ locale: fixedLocale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId } = useBillingWorkspace()

  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [invoiceId, setInvoiceId] = useState('')
  const [method, setMethod] = useState<(typeof METHODS)[number]>('bank-transfer')
  const [settledOn, setSettledOn] = useState(new Date().toISOString().slice(0, 10))
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')
  const [reauthenticated, setReauthenticated] = useState(false)
  const [payState, setPayState] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!workspaceId) return
    apiGet<{ invoices: InvoiceRow[] }>('/api/billing/invoices', { workspaceId })
      .then((body) => {
        const unpaid = body.invoices.filter((i) => i.status === 'issued')
        setInvoices(unpaid)
        setInvoiceId((current) => current || (unpaid[0]?.id ?? ''))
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
      const result = await apiSend<{ state?: { payState?: string } }>(
        '/api/billing/settlements',
        'POST',
        body,
      )
      setNotice(done)
      setPayState(result.state?.payState ?? null)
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
        <EmptyState title={t('billing.c5b.settle.heading')}>
          {t('billing.c5b.error.load', { message: failed })}
        </EmptyState>
      </section>
    )
  }

  if (!invoices) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  // A greyed-out destructive control with no explanation is a dead end: say which requirement it is
  // waiting for, in the order the form asks for them.
  const reverseBlocked = busy !== null || !reauthenticated || reason.trim() === '' || invoiceId === ''
  const reverseHint =
    invoiceId === ''
      ? t('billing.c5b.settle.reverse.needInvoice')
      : !reauthenticated
        ? t('billing.c5b.settle.reverse.needReauth')
        : t('billing.c5b.settle.reverse.needReason')

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-c5b-settle">
      <h2 id="billing-c5b-settle" className="text-lg font-semibold text-strong">
        {t('billing.c5b.settle.heading')}
      </h2>
      <p className="text-sm text-secondary">{t('billing.c5b.settle.body')}</p>
      {notice ? <Callout tone="accent">{notice}</Callout> : null}
      {payState ? (
        <p className="text-xs text-tertiary">
          {t('billing.c5b.settle.state')}:{' '}
          {payState === 'hand-settled'
            ? t('billing.c5b.settle.handSettled')
            : payState === 'void'
              ? t('billing.c5b.settle.void')
              : t('billing.c5b.settle.unpaid')}
        </p>
      ) : null}

      {invoices.length === 0 ? (
        <p className="text-xs text-tertiary">{t('billing.c5b.settle.none')}</p>
      ) : (
        <>
          <SelectField
            label={t('billing.c5b.settle.invoice')}
            value={invoiceId}
            onChange={(e) => setInvoiceId(e.target.value)}
          >
            {invoices.map((i) => (
              <option key={i.id} value={i.id}>
                {i.number} · {formatAppMoney(i.totalMinor, i.currency, i.currencyExponent)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('billing.c5b.settle.method')}
            value={method}
            onChange={(e) => {
              const next = e.target.value
              setMethod(
                (METHODS as readonly string[]).includes(next)
                  ? (next as (typeof METHODS)[number])
                  : 'other',
              )
            }}
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('billing.c5b.settle.settledOn')}
            value={settledOn}
            onChange={(e) => setSettledOn(e.target.value)}
          />
          <TextField
            label={t('billing.c5b.settle.reference')}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input
              type="checkbox"
              checked={reauthenticated}
              onChange={(e) => setReauthenticated(e.target.checked)}
            />
            {t('billing.c5b.settle.reauth')}
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy !== null || !reauthenticated || invoiceId === ''}
              onClick={() =>
                act(
                  'mark',
                  {
                    action: 'mark',
                    workspaceId,
                    invoiceId,
                    method,
                    settledOn,
                    reauthenticated,
                    ...(reference.trim() === '' ? {} : { referenceNote: reference }),
                  },
                  t('billing.c5b.settle.marked'),
                )
              }
            >
              {t('billing.c5b.settle.mark')}
            </Button>
          </div>
          <div className="space-y-2 border-t border-subtle pt-3">
            <TextField
              label={t('billing.c5b.settle.reason')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <Button
              variant="secondary"
              disabled={reverseBlocked}
              onClick={() =>
                act(
                  'reverse',
                  {
                    action: 'reverse',
                    workspaceId,
                    invoiceId,
                    reason,
                    reauthenticated,
                  },
                  t('billing.c5b.settle.reversed'),
                )
              }
            >
              {t('billing.c5b.settle.reverse')}
            </Button>
            {reverseBlocked && busy === null ? (
              <p className="text-xs text-tertiary">{reverseHint}</p>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}
