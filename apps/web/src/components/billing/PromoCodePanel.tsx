'use client'

/**
 * Promo codes (PCM-001 to PCM-003, spec 15.67).
 *
 * The owner issues a code with its terms, sees which codes are frozen because they have been
 * redeemed, and withdraws one with a recorded reason. Every sentence comes from the API, which reads
 * it from the rule module: this file does not compute a discount or invent a refusal, and it cannot
 * issue a code whose terms are incomplete, because the route refuses that before the row exists.
 *
 * A frozen code is shown as frozen rather than hidden, and its revoke button stays: a code that was
 * redeemed can still be withdrawn, it just cannot be edited. That is `canEditCode` and `decideRevoke`
 * answering two different questions, and the screen keeps them apart.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface CodeRow {
  id: string
  code: {
    code: string
    offer: { kind: string; percent?: number; amountMinor?: number; periods?: number }
    eligiblePlans: readonly string[]
    expiresAt: string
    perCustomerLimit: number
    totalLimit: number | null
    redemptions: number
    revokedAt: string | null
    revokedReason: string | null
  }
  redemptions: number
  editable: boolean
}

type Kind = 'percent' | 'fixed' | 'free-period'

export function PromoCodePanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const [rows, setRows] = useState<CodeRow[]>([])
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [kind, setKind] = useState<Kind>('percent')
  const [value, setValue] = useState('')
  const [plans, setPlans] = useState('')
  const [perCustomer, setPerCustomer] = useState('1')
  const [totalLimit, setTotalLimit] = useState('')
  const [expiresOn, setExpiresOn] = useState('')
  const [revoking, setRevoking] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<{ codes: CodeRow[] }>(
        `/api/billing/promo-codes?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setRows(payload.codes)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const issue = useCallback(async () => {
    setBusy(true)
    setNotice(null)
    try {
      const parsed = Number(value)
      const offer =
        kind === 'percent'
          ? { kind, percent: parsed }
          : kind === 'fixed'
            ? { kind, amountMinor: Math.round(parsed * 100) }
            : { kind, periods: parsed }
      await apiSend('/api/billing/promo-codes', 'POST', {
        action: 'issue',
        workspaceId,
        code,
        offer,
        eligiblePlans: plans
          .split(',')
          .map((plan) => plan.trim())
          .filter((plan) => plan.length > 0),
        perCustomerLimit: Number(perCustomer),
        totalLimit: totalLimit.trim() === '' ? null : Number(totalLimit),
        expiresOn,
        confirmed: true,
      })
      setCode('')
      setValue('')
      setNotice(t('billing.promo.issued'))
      await load()
    } catch (err) {
      setFailed(writeFailureText(err, t))
    } finally {
      setBusy(false)
    }
  }, [code, expiresOn, kind, load, perCustomer, plans, t, totalLimit, value, workspaceId])

  const revoke = useCallback(
    async (codeId: string) => {
      setBusy(true)
      setNotice(null)
      try {
        await apiSend('/api/billing/promo-codes', 'POST', {
          action: 'revoke',
          workspaceId,
          codeId,
          reason,
          confirmed: true,
        })
        setRevoking(null)
        setReason('')
        setNotice(t('billing.promo.revoked'))
        await load()
      } catch (err) {
        setFailed(writeFailureText(err, t))
      } finally {
        setBusy(false)
      }
    },
    [load, reason, t, workspaceId],
  )

  return (
    <Panel title={t('billing.promo.title')} description={t('billing.promo.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.promo.failed')}>
          {failed}
        </Callout>
      ) : null}
      {notice ? <Callout tone="success" title={notice} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('billing.promo.code')}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          hint={t('billing.promo.codeHint')}
        />
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('billing.promo.kind')}</span>
          <select
            className="rounded-md border border-line bg-surface px-3 py-2 text-sm"
            value={kind}
            onChange={(event) => setKind(event.target.value as Kind)}
          >
            <option value="percent">{t('billing.promo.kind.percent')}</option>
            <option value="fixed">{t('billing.promo.kind.fixed')}</option>
            <option value="free-period">{t('billing.promo.kind.free')}</option>
          </select>
        </label>
        <TextField
          label={
            kind === 'percent'
              ? t('billing.promo.value.percent')
              : kind === 'fixed'
                ? t('billing.promo.value.fixed')
                : t('billing.promo.value.periods')
          }
          value={value}
          inputMode="numeric"
          onChange={(event) => setValue(event.target.value)}
        />
        <TextField
          label={t('billing.promo.plans')}
          value={plans}
          onChange={(event) => setPlans(event.target.value)}
          hint={t('billing.promo.plansHint')}
        />
        <TextField
          label={t('billing.promo.perCustomer')}
          value={perCustomer}
          inputMode="numeric"
          onChange={(event) => setPerCustomer(event.target.value)}
        />
        <TextField
          label={t('billing.promo.totalLimit')}
          value={totalLimit}
          inputMode="numeric"
          onChange={(event) => setTotalLimit(event.target.value)}
          hint={t('billing.promo.totalLimitHint')}
        />
        <TextField
          label={t('billing.promo.expires')}
          type="date"
          value={expiresOn}
          onChange={(event) => setExpiresOn(event.target.value)}
        />
      </div>
      <div className="mt-3">
        <Button onClick={() => void issue()} disabled={busy}>
          {t('billing.promo.issue')}
        </Button>
      </div>

      <div className="mt-6">
        {rows.length === 0 ? (
          <EmptyState title={t('billing.promo.empty')} description={t('billing.promo.emptyHint')} />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{row.code.code}</span>
                  <Badge tone={row.code.revokedAt ? 'danger' : 'neutral'}>
                    {row.code.revokedAt
                      ? t('billing.promo.state.revoked')
                      : row.editable
                        ? t('billing.promo.state.open')
                        : t('billing.promo.state.frozen')}
                  </Badge>
                  <span className="text-sm text-muted">
                    {t('billing.promo.redemptions')}: {row.redemptions}
                  </span>
                  <span className="text-sm text-muted">
                    {t('billing.promo.until')}: {row.code.expiresAt}
                  </span>
                  {row.code.revokedAt ? null : (
                    <Button
                      variant="ghost"
                      onClick={() => setRevoking(revoking === row.id ? null : row.id)}
                    >
                      {t('billing.promo.revoke')}
                    </Button>
                  )}
                </div>
                {row.code.revokedReason ? (
                  <p className="mt-1 text-sm text-muted">{row.code.revokedReason}</p>
                ) : null}
                {revoking === row.id ? (
                  <div className="mt-2 flex flex-wrap items-end gap-2">
                    <TextField
                      label={t('billing.promo.reason')}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                    />
                    <Button onClick={() => void revoke(row.id)} disabled={busy || !reason.trim()}>
                      {t('billing.promo.revokeConfirm')}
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
