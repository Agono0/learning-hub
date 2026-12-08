'use client'

/**
 * Disputed charges (CBK-001 to CBK-003, spec 15.97).
 *
 * A dispute arrives from the provider's event, so this panel never opens one: it shows what is open
 * with the deadline that loses by default when missed, says what we send ourselves and that the owner
 * is asked for nothing they already gave us, and records how it ended.
 *
 * Two warnings are the core's answers, shown rather than recomputed here: a second dispute while one
 * was open is a fraud signal kept for review, and a refund or credit note already in flight has to be
 * reconciled before evidence goes out, because contradicting our own refund is how a winnable dispute
 * is lost.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface DisputeRow {
  id: string
  invoiceId: string
  invoiceNumber: string
  state: 'open' | 'won' | 'lost' | 'withdrawn'
  amountMinor: number
  currency: string
  reasonCategory: string
  openedOn: string
  evidenceDeadlineOn: string
  repeatFlag: boolean
  refundOrCreditInFlight: boolean
  outcome: string | null
  money: string | null
  closedAt: string | null
  evidence: { fromOurselves: readonly string[]; askOwnerFor: readonly string[] } | null
}

const OUTCOMES = ['won', 'lost', 'withdrawn'] as const

export function DisputePanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const [disputes, setDisputes] = useState<DisputeRow[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<{ disputes: DisputeRow[] }>(
        `/api/billing/disputes?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setDisputes(payload.disputes)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const close = useCallback(
    async (disputeId: string, outcome: (typeof OUTCOMES)[number]) => {
      setBusy(true)
      setNotice(null)
      try {
        await apiSend('/api/billing/disputes', 'POST', {
          action: 'close',
          workspaceId,
          disputeId,
          outcome,
          confirmed: true,
        })
        setNotice(t('billing.dispute.closed'))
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
    <Panel title={t('billing.dispute.title')} description={t('billing.dispute.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.dispute.failed')}>
          {failed}
        </Callout>
      ) : null}
      {notice ? <Callout tone="success" title={notice} /> : null}

      {disputes.length === 0 ? (
        <EmptyState title={t('billing.dispute.empty')} description={t('billing.dispute.emptyHint')} />
      ) : (
        <ul className="divide-y divide-line">
          {disputes.map((row) => (
            <li key={row.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold">{row.invoiceNumber}</span>
                <Badge
                  tone={
                    row.state === 'lost' ? 'danger' : row.state === 'won' ? 'success' : 'neutral'
                  }
                >
                  {t(`billing.dispute.state.${row.state}`)}
                </Badge>
                <span className="text-sm">
                  {(row.amountMinor / 100).toFixed(2)} {row.currency}
                </span>
                <span className="text-sm text-muted">{row.reasonCategory}</span>
                <span className="text-sm text-muted">
                  {t('billing.dispute.deadline')} {row.evidenceDeadlineOn.slice(0, 10)}
                </span>
              </div>
              {row.repeatFlag ? (
                <p className="mt-1 text-sm text-danger">{t('billing.dispute.repeat')}</p>
              ) : null}
              {row.state === 'open' && row.refundOrCreditInFlight ? (
                <p className="mt-1 text-sm text-muted">{t('billing.dispute.reconcile')}</p>
              ) : null}
              {row.state === 'open' && row.evidence ? (
                <p className="mt-1 text-sm text-muted">{t('billing.dispute.evidence')}</p>
              ) : null}
              {row.state === 'open' ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {OUTCOMES.map((outcome) => (
                    <Button
                      key={outcome}
                      variant={outcome === 'lost' ? 'danger' : 'secondary'}
                      disabled={busy}
                      onClick={() => void close(row.id, outcome)}
                    >
                      {t(`billing.dispute.state.${outcome}`)}
                    </Button>
                  ))}
                </div>
              ) : row.money ? (
                <p className="mt-1 text-sm text-muted">{row.money}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
