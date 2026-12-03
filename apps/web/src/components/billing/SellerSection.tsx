'use client'

/**
 * The seller block (SEL-001 to SEL-003, spec 15.73).
 *
 * Who issues the invoice, read from one configuration source and shown exactly as configured. Nothing
 * here writes it: the block is configuration, and a change is a deliberate recorded act outside the
 * product. When a required element is missing the section shows the refusal that names it, because an
 * invoice that does not say who charges is not a valid document.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Callout, EmptyState, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface SellerPayload {
  configured: boolean
  block: {
    legalName: string
    address: string
    registration: string
    contact: string
    region?: string
  } | null
  refusal: string | null
  missing: string[]
  changePath: {
    editableInUi: false
    source: string
    recorded: boolean
    affectsIssuedInvoices: boolean
  }
  regionsConfigured: string[]
}

export function SellerSection({
  locale: fixedLocale,
  initial,
}: {
  locale?: string
  /** Fixed payload, so a behaviour test mounts the section with the props the page passes. */
  initial?: SellerPayload
}) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId } = useBillingWorkspace()
  const [data, setData] = useState<SellerPayload | null>(initial ?? null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    if (initial || !workspaceId) return
    let alive = true
    apiGet<SellerPayload>('/api/billing/seller', { workspaceId })
      .then((body) => {
        if (alive) setData(body)
      })
      .catch((err: Error) => {
        if (alive) setFailed(err.message)
      })
    return () => {
      alive = false
    }
  }, [workspaceId])

  if (failed) {
    return (
      <section className="card p-4">
        <EmptyState title={t('billing.c5b.seller.heading')}>
          {t('billing.c5b.error.load', { message: failed })}
        </EmptyState>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  return (
    <section className="card space-y-3 p-4" aria-labelledby="billing-c5b-seller">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="billing-c5b-seller" className="text-lg font-semibold text-strong">
          {t('billing.c5b.seller.heading')}
        </h2>
        <Badge tone={data.configured ? 'success' : 'warning'}>{data.changePath.source}</Badge>
      </div>
      <p className="text-sm text-secondary">{t('billing.c5b.seller.body')}</p>

      {data.configured && data.block ? (
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-tertiary">{t('billing.c5b.seller.legalName')}</dt>
            <dd className="text-strong">{data.block.legalName}</dd>
          </div>
          <div>
            <dt className="text-xs text-tertiary">{t('billing.c5b.seller.address')}</dt>
            <dd className="text-strong">{data.block.address}</dd>
          </div>
          <div>
            <dt className="text-xs text-tertiary">{t('billing.c5b.seller.registration')}</dt>
            <dd className="text-strong">{data.block.registration}</dd>
          </div>
          <div>
            <dt className="text-xs text-tertiary">{t('billing.c5b.seller.contact')}</dt>
            <dd className="text-strong">{data.block.contact}</dd>
          </div>
        </dl>
      ) : (
        <Callout tone="warning">
          {t('billing.c5b.seller.refusal', { fields: data.missing.join(', ') })}
        </Callout>
      )}

      <p className="text-xs text-tertiary">
        {t('billing.c5b.seller.regions', {
          regions:
            data.regionsConfigured.length === 0
              ? t('billing.c5b.seller.none')
              : data.regionsConfigured.join(', '),
        })}
      </p>
    </section>
  )
}
