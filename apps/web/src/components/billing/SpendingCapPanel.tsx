'use client'

/**
 * The spending cap (SCP-001 to SCP-003, spec 15.51).
 *
 * The owner sets one amount, sees the two fixed warning thresholds and whether variable charges are
 * paused. Every figure and every sentence comes from the route, which reads it from the rule module:
 * this file does not decide what a cap change is called, and it cannot carry a number over a
 * currency change because the core refuses that.
 *
 * The panel states the spend figure it is given, including that there is no ledger of variable
 * charges yet, rather than showing a zero that looks like a measurement.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { readerTodayKey } from '@/lib/reader-day'

interface CapSnapshot {
  cap: { capMinor: number | null; currency: string }
  stored: boolean
  period: { start: string; end: string }
  thresholds: readonly number[]
  toldThisPeriod: readonly number[]
  spentMinor: number
  spendNote: string
  /** Where the missing ledger is tracked; the note above is its headline. */
  spendIssue: string
  view: { visible: boolean; paused: boolean; pausedUntil: string | null }
}

/**
 * The billing period this cap is measured over: the calendar month the reader is in, by their own
 * day. The route stores it with the alert state, so a row written last month reads as nothing-told.
 */
function currentPeriod(today: string): { start: string; end: string } {
  const [year, month] = today.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year!, month!, 0)).getUTCDate()
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    start: `${year}-${pad(month!)}-01`,
    end: `${year}-${pad(month!)}-${pad(lastDay)}`,
  }
}

export function SpendingCapPanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const { start: periodStart, end: periodEnd } = currentPeriod(readerTodayKey())
  const [snapshot, setSnapshot] = useState<CapSnapshot | null>(null)
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<CapSnapshot>(
        `/api/billing/spending-cap?workspaceId=${encodeURIComponent(workspaceId)}&periodStart=${periodStart}&periodEnd=${periodEnd}`,
      )
      setSnapshot(payload)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [periodEnd, periodStart, t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const save = useCallback(
    async (capMinor: number | null) => {
      setBusy(true)
      setNotice(null)
      try {
        await apiSend('/api/billing/spending-cap', 'POST', {
          action: 'set',
          workspaceId,
          capMinor,
          periodStart,
          periodEnd,
          confirmed: true,
        })
        setAmount('')
        setNotice(t('billing.cap.saved'))
        await load()
      } catch (err) {
        setFailed(writeFailureText(err, t))
      } finally {
        setBusy(false)
      }
    },
    [load, periodEnd, periodStart, t, workspaceId],
  )

  const cap = snapshot?.cap ?? { capMinor: null, currency: '' }

  return (
    <Panel title={t('billing.cap.title')} description={t('billing.cap.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.cap.failed')}>
          {failed}
        </Callout>
      ) : null}
      {notice ? <Callout tone="success" title={notice} /> : null}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">
          {cap.capMinor === null
            ? t('billing.cap.none')
            : `${cap.currency} ${(cap.capMinor / 100).toFixed(2)}`}
        </span>
        {snapshot ? (
          <Badge tone={snapshot.view.paused ? 'warning' : 'neutral'}>
            {snapshot.view.paused ? t('billing.cap.paused') : t('billing.cap.notPaused')}
          </Badge>
        ) : null}
      </div>

      {snapshot ? (
        <>
          <p className="mt-2 text-sm text-muted">
            {t('billing.cap.thresholds')}: {snapshot.thresholds.map((share) => `${share * 100}%`).join(' · ')}
          </p>
          <p className="mt-1 text-sm text-muted">
            {snapshot.spendNote}{' '}
            <a
              className="underline"
              href={snapshot.spendIssue}
              target="_blank"
              rel="noreferrer"
            >
              {t('billing.cap.spendIssue')}
            </a>
          </p>
        </>
      ) : null}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <TextField
          label={t('billing.cap.amount')}
          value={amount}
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
        />
        <Button
          onClick={() => void save(Math.round(Number(amount) * 100))}
          disabled={busy || amount.trim() === ''}
        >
          {t('billing.cap.save')}
        </Button>
        {cap.capMinor === null ? null : (
          <Button variant="ghost" onClick={() => void save(null)} disabled={busy}>
            {t('billing.cap.remove')}
          </Button>
        )}
      </div>
    </Panel>
  )
}
