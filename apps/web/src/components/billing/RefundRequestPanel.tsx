'use client'

/**
 * Refund requests (RFD-001 to RFD-003, spec 15.66).
 *
 * The owner files a request against a paid or hand-settled invoice, and approves or refuses one with
 * a reason. Every sentence and every figure comes from the route, which reads it from the rule
 * module: this file does not decide what may be refunded, and it cannot offer an invoice the core
 * would refuse - the route lists only the invoices a request may be filed against.
 *
 * A refusal needs its own reason because the module's rule is that a re-ask after a refusal must
 * state a new one, so the field is not optional and the route refuses a blank.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface RequestRow {
  id: string
  invoiceId: string
  invoiceNumber: string
  state: 'open' | 'approved' | 'refused'
  reason: string
  requestedMinor: number | null
  approvedMinor: number | null
  refusalReason?: string
  filedAt: string
}

interface InvoiceRow {
  id: string
  number: string
  currency: string
  chargedMinor: number
  refundedMinor: number
  remainingMinor: number
}

export function RefundRequestPanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [invoiceId, setInvoiceId] = useState('')
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState('')
  const [refusing, setRefusing] = useState<string | null>(null)
  const [refusal, setRefusal] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<{ requests: RequestRow[]; invoices: InvoiceRow[] }>(
        `/api/billing/refund-requests?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setRequests(payload.requests)
      setInvoices(payload.invoices)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const send = useCallback(
    async (body: Record<string, unknown>, done: string) => {
      setBusy(true)
      setNotice(null)
      try {
        await apiSend('/api/billing/refund-requests', 'POST', { ...body, workspaceId, confirmed: true })
        setNotice(done)
        await load()
      } catch (err) {
        setFailed(writeFailureText(err, t))
      } finally {
        setBusy(false)
      }
    },
    [load, t, workspaceId],
  )

  return (
    <Panel title={t('billing.refund.title')} description={t('billing.refund.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.refund.failed')}>
          {failed}
        </Callout>
      ) : null}
      {notice ? <Callout tone="success" title={notice} /> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('billing.refund.invoice')}</span>
          <select
            className="rounded-md border border-line bg-surface px-3 py-2 text-sm"
            value={invoiceId}
            onChange={(event) => setInvoiceId(event.target.value)}
          >
            <option value="">{t('billing.refund.choose')}</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                {invoice.number} · {(invoice.remainingMinor / 100).toFixed(2)} {invoice.currency}
              </option>
            ))}
          </select>
        </label>
        <TextField
          label={t('billing.refund.reason')}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <TextField
          label={t('billing.refund.amount')}
          value={amount}
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
          hint={t('billing.refund.amountHint')}
        />
      </div>
      <div className="mt-3">
        <Button
          disabled={busy || invoiceId === '' || reason.trim() === ''}
          onClick={() => {
            void send(
              {
                action: 'file',
                invoiceId,
                reason,
                requestedMinor: amount.trim() === '' ? null : Math.round(Number(amount) * 100),
              },
              t('billing.refund.filed'),
            ).then(() => {
              setReason('')
              setAmount('')
            })
          }}
        >
          {t('billing.refund.file')}
        </Button>
      </div>

      <div className="mt-6">
        {requests.length === 0 ? (
          <EmptyState title={t('billing.refund.empty')} description={t('billing.refund.emptyHint')} />
        ) : (
          <ul className="divide-y divide-line">
            {requests.map((row) => (
              <li key={row.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{row.invoiceNumber}</span>
                  <Badge
                    tone={
                      row.state === 'refused' ? 'danger' : row.state === 'approved' ? 'success' : 'neutral'
                    }
                  >
                    {t(`billing.refund.state.${row.state}`)}
                  </Badge>
                  <span className="text-sm text-muted">{row.reason}</span>
                  {row.state === 'open' ? (
                    <>
                      <Button
                        disabled={busy}
                        onClick={() =>
                          void send(
                            { action: 'approve', requestId: row.id, approvedMinor: null },
                            t('billing.refund.approved'),
                          )
                        }
                      >
                        {t('billing.refund.approve')}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setRefusing(refusing === row.id ? null : row.id)}
                      >
                        {t('billing.refund.refuse')}
                      </Button>
                    </>
                  ) : null}
                </div>
                {row.refusalReason ? (
                  <p className="mt-1 text-sm text-muted">{row.refusalReason}</p>
                ) : null}
                {refusing === row.id ? (
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <TextField
                      label={t('billing.refund.refuseReason')}
                      value={refusal}
                      onChange={(event) => setRefusal(event.target.value)}
                    />
                    <Button
                      variant="danger"
                      disabled={busy || refusal.trim() === ''}
                      onClick={() =>
                        void send(
                          { action: 'refuse', requestId: row.id, reason: refusal },
                          t('billing.refund.refused'),
                        ).then(() => {
                          setRefusing(null)
                          setRefusal('')
                        })
                      }
                    >
                      {t('billing.refund.refuseConfirm')}
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  )
}
