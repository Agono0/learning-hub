'use client'

/**
 * Price change announcements (PCN-001 and PCN-002, spec 15.99).
 *
 * The owner records what a subscriber is being told: the plan, the two amounts, the currency, the
 * announcement instant, the notice given and where to cancel. Everything the screen then shows is the
 * module's answer, not this file's arithmetic - the instant the change takes effect, the first renewal
 * that pays it, whether the upcoming-price line shows, and what a renewal on the next renewal date
 * would pay.
 *
 * This panel never answers "what does this plan cost". The announcement states its own before and
 * after, and there is no price to look up anywhere in this tree (PLN-005).
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface ChangeRow {
  id: string
  plan: string
  oldMinor: number
  newMinor: number
  currency: string
  rise: boolean
  announcedAt: string
  noticeDays: number
  effectiveFrom: string
  firstAffectedRenewal: string | null
  upcomingLine: boolean
  chargeOnNextRenewalMinor: number | null
  missingNoticeFields: string[]
}

export function PriceChangePanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const [changes, setChanges] = useState<ChangeRow[]>([])
  const [plan, setPlan] = useState('')
  const [oldPrice, setOldPrice] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [cancelUrl, setCancelUrl] = useState('')
  const [noticeDays, setNoticeDays] = useState('30')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<{ changes: ChangeRow[] }>(
        `/api/billing/price-changes?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setChanges(payload.changes)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const announce = useCallback(async () => {
    setBusy(true)
    setNotice(null)
    try {
      await apiSend('/api/billing/price-changes', 'POST', {
        action: 'announce',
        workspaceId,
        plan,
        oldMinor: Math.round(Number(oldPrice) * 100),
        newMinor: Math.round(Number(newPrice) * 100),
        currency,
        announcedAt: new Date().toISOString(),
        noticeDays: Number(noticeDays),
        cancelUrl,
        confirmed: true,
      })
      setNotice(t('billing.priceChange.announced'))
      setPlan('')
      setOldPrice('')
      setNewPrice('')
      setCancelUrl('')
      await load()
    } catch (err) {
      setFailed(writeFailureText(err, t))
    } finally {
      setBusy(false)
    }
  }, [cancelUrl, currency, load, newPrice, noticeDays, oldPrice, plan, t, workspaceId])

  const ready =
    plan.trim() !== '' && oldPrice.trim() !== '' && newPrice.trim() !== '' && cancelUrl.trim() !== ''

  return (
    <Panel title={t('billing.priceChange.title')} description={t('billing.priceChange.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.priceChange.failed')}>
          {failed}
        </Callout>
      ) : null}
      {notice ? <Callout tone="success" title={notice} /> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <TextField
          label={t('billing.priceChange.plan')}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <TextField
          label={t('billing.priceChange.old')}
          value={oldPrice}
          inputMode="decimal"
          onChange={(event) => setOldPrice(event.target.value)}
        />
        <TextField
          label={t('billing.priceChange.new')}
          value={newPrice}
          inputMode="decimal"
          onChange={(event) => setNewPrice(event.target.value)}
        />
        <TextField
          label={t('billing.priceChange.currency')}
          value={currency}
          onChange={(event) => setCurrency(event.target.value.toUpperCase())}
        />
        <TextField
          label={t('billing.priceChange.noticeDays')}
          value={noticeDays}
          inputMode="numeric"
          onChange={(event) => setNoticeDays(event.target.value)}
        />
        <TextField
          label={t('billing.priceChange.cancelUrl')}
          value={cancelUrl}
          onChange={(event) => setCancelUrl(event.target.value)}
        />
      </div>
      <div className="mt-3">
        <Button disabled={busy || !ready} onClick={() => void announce()}>
          {t('billing.priceChange.announce')}
        </Button>
      </div>

      <div className="mt-6">
        {changes.length === 0 ? (
          <EmptyState
            title={t('billing.priceChange.empty')}
            description={t('billing.priceChange.emptyHint')}
          />
        ) : (
          <ul className="divide-y divide-line">
            {changes.map((row) => (
              <li key={row.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{row.plan}</span>
                  <Badge tone={row.rise ? 'neutral' : 'success'}>
                    {t(row.rise ? 'billing.priceChange.rise' : 'billing.priceChange.drop')}
                  </Badge>
                  <span className="text-sm">
                    {(row.oldMinor / 100).toFixed(2)} → {(row.newMinor / 100).toFixed(2)}{' '}
                    {row.currency}
                  </span>
                  <span className="text-sm text-muted">
                    {t('billing.priceChange.effective')} {row.effectiveFrom.slice(0, 10)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {row.firstAffectedRenewal
                    ? `${t('billing.priceChange.firstRenewal')} ${row.firstAffectedRenewal.slice(0, 10)}`
                    : t('billing.priceChange.noRenewal')}
                </p>
                {row.chargeOnNextRenewalMinor !== null ? (
                  <p className="mt-1 text-sm text-muted">
                    {t('billing.priceChange.nextCharge')}{' '}
                    {(row.chargeOnNextRenewalMinor / 100).toFixed(2)} {row.currency}
                  </p>
                ) : null}
                {row.upcomingLine ? (
                  <p className="mt-1 text-sm text-muted">{t('billing.priceChange.upcoming')}</p>
                ) : null}
                {row.missingNoticeFields.length > 0 ? (
                  <p className="mt-1 text-sm text-danger">
                    {t('billing.priceChange.missing')}: {row.missingNoticeFields.join(', ')}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  )
}
