'use client'

/**
 * The workspace's standing discount (DSC-001 rule 3, spec 15.69).
 *
 * Read-only on purpose: a standing discount is attached and ended by our team, so this screen shows
 * what is in force, why, and until when - and offers no control that would let a workspace grant
 * itself a price (rule 2).
 *
 * It renders nothing at all when the workspace has never carried one, so a workspace without a
 * discount does not get an empty panel explaining a feature it does not use.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { Badge, Callout, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './billing-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface DiscountRow {
  id: string
  kind: 'percent' | 'fixed'
  value: number
  currency: string
  reason: string
  endsAt: string | null
  attachedAt: string
  endedAt: string | null
  endedReason: string | null
  ownerLine: string
}

export function StandingDiscountPanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useAppTranslator()
  const [discounts, setDiscounts] = useState<DiscountRow[]>([])
  const [active, setActive] = useState<DiscountRow | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<{ active: DiscountRow | null; discounts: DiscountRow[] }>(
        `/api/billing/standing-discount?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setActive(payload.active)
      setDiscounts(payload.discounts)
      setFailed(null)
    } catch (err) {
      setFailed(writeFailureText(err, t))
    }
  }, [t, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  if (failed === null && discounts.length === 0) return null

  return (
    <Panel title={t('billing.discount.title')} description={t('billing.discount.intro')}>
      {failed ? (
        <Callout tone="danger" title={t('billing.discount.failed')}>
          {failed}
        </Callout>
      ) : null}
      {active ? (
        <p className="text-sm">
          <Badge tone="success">{t('billing.discount.active')}</Badge>{' '}
          <span className="ms-2">{active.ownerLine}</span>
        </p>
      ) : (
        <p className="text-sm text-muted">{t('billing.discount.none')}</p>
      )}
      <ul className="mt-4 divide-y divide-line">
        {discounts.map((row) => (
          <li key={row.id} className="py-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {row.kind === 'percent'
                  ? `${row.value}%`
                  : `${(row.value / 100).toFixed(2)} ${row.currency}`}
              </span>
              <span className="text-muted">{row.reason}</span>
              <span className="text-muted">
                {t('billing.discount.attached')} {row.attachedAt.slice(0, 10)}
              </span>
              {row.endsAt ? (
                <span className="text-muted">
                  {t('billing.discount.ends')} {row.endsAt}
                </span>
              ) : null}
              {row.endedAt ? (
                <Badge tone="neutral">
                  {t('billing.discount.ended')} {row.endedAt.slice(0, 10)}
                </Badge>
              ) : null}
            </div>
            {row.endedReason ? <p className="text-muted">{row.endedReason}</p> : null}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
