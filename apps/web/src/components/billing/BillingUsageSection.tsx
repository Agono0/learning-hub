'use client'

/**
 * The usage section of /billing (B6, spec 15: USE-001, USE-004, LMT-001, LMT-002).
 *
 * One row per meter with what was used, the limit that is enforced, the state and the reset date;
 * over and near first, and "not measured" as its own state so a meter with no data never shows a
 * confident zero. The rows come from `GET /api/usage`, which reads the meter and the resolved
 * entitlements the limit is enforced from, and this file prints them: it recomputes no count and no
 * limit. The approaching-limit warnings from `GET /api/usage/warnings` sit above the rows, and a
 * dismissal goes to the dismiss route, so it stays dismissed for its window.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  usageRows,
  bytesLabel,
  type UsageMeterInput,
  type UsageRow,
} from '@learning-hub/core/billing/usage-rows'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, ProgressBar, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useBillingFormat } from './billing-format'

interface UsagePayload {
  plan: string
  meters: readonly UsageMeterInput[]
}

interface WarningRow {
  limitKey: string
  share: number
  cycle: string
  usage: number
  limit: number
  visible: boolean
}

const TONE = {
  'not-measured': 'neutral',
  under: 'success',
  near: 'warning',
  over: 'danger',
} as const

export function BillingUsageSection() {
  const { t } = useAppTranslator()
  const format = useBillingFormat()
  const [rows, setRows] = useState<UsageRow[] | null>(null)
  const [warnings, setWarnings] = useState<WarningRow[]>([])
  const [failed, setFailed] = useState(false)
  const [dismissFailed, setDismissFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const [usage, warned] = await Promise.all([
        apiGet<UsagePayload>('/api/usage'),
        apiGet<{ warnings: WarningRow[] }>('/api/usage/warnings'),
      ])
      if (!Array.isArray(usage?.meters)) throw new Error('shape')
      setRows(usageRows(usage.meters))
      setWarnings((warned?.warnings ?? []).filter((warning) => warning.visible))
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const nameOf = (limitKey: string): string => {
    const key = `billing.usage.meter.${limitKey}`
    const named = t(key)
    return named === key ? limitKey : named
  }

  const amount = (unit: string, value: number): string => {
    if (unit !== 'bytes') return format.number(value)
    const label = bytesLabel(value)
    return t('billing.usage.bytes', {
      value: label.value,
      unit: t(`billing.usage.unit.${label.unit}`),
    })
  }

  const dismiss = async (warning: WarningRow) => {
    setDismissFailed(false)
    try {
      await apiSend('/api/usage/warnings/dismiss', 'POST', {
        limitKey: warning.limitKey,
        share: warning.share,
        cycle: warning.cycle,
      })
      setWarnings((current) =>
        current.filter((w) => !(w.limitKey === warning.limitKey && w.share === warning.share)),
      )
    } catch {
      setDismissFailed(true)
    }
  }

  return (
    <section id="usage" aria-label={t('billing.usage.title')}>
      <Panel title={t('billing.usage.title')} description={t('billing.usage.subtitle')}>
        {failed ? (
          <div className="space-y-2">
            <Callout tone="danger">{t('billing.usage.error')}</Callout>
            <Button variant="ghost" onClick={() => void load()}>
              {t('billing.usage.retry')}
            </Button>
          </div>
        ) : rows === null ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="space-y-4">
            {warnings.length > 0 ? (
              <div className="space-y-2" aria-label={t('billing.usage.warnings.title')}>
                {warnings.map((warning) => (
                  <Callout
                    key={`${warning.limitKey}-${warning.share}`}
                    tone="warning"
                    title={t('billing.usage.warnings.title')}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {t('billing.usage.warning', {
                          name: nameOf(warning.limitKey),
                          used: format.number(warning.usage),
                          limit: format.number(warning.limit),
                          percent: format.number(Math.round(warning.share * 100)),
                        })}
                      </span>
                      <Button
                        variant="ghost"
                        aria-label={t('billing.usage.warning.dismiss.aria', {
                          name: nameOf(warning.limitKey),
                        })}
                        onClick={() => void dismiss(warning)}
                      >
                        {t('billing.usage.warning.dismiss')}
                      </Button>
                    </div>
                  </Callout>
                ))}
                {dismissFailed ? (
                  <Callout tone="danger">{t('billing.usage.warning.dismiss.failed')}</Callout>
                ) : null}
              </div>
            ) : null}
            {rows.length === 0 ? (
              <EmptyState title={t('billing.usage.empty')} />
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
                {rows.map((row) => (
                  <li key={row.limitKey} className="space-y-1.5 py-3" data-state={row.kind}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{nameOf(row.limitKey)}</span>
                      <Badge tone={TONE[row.kind]}>{t(`billing.usage.state.${row.kind}`)}</Badge>
                    </div>
                    {row.kind === 'not-measured' ? (
                      <p className="text-sm text-neutral-600 dark:text-secondary">
                        {t('billing.usage.not-measured.detail')}
                        {row.limit === null
                          ? ` ${t('billing.usage.limit.unlimited')}`
                          : ` ${t('billing.usage.limit.value', { limit: amount(row.unit, row.limit) })}`}
                      </p>
                    ) : (
                      <>
                        <p className="text-sm">
                          {row.limit === null
                            ? t('billing.usage.used.unlimited', {
                                used: amount(row.unit, row.used ?? 0),
                              })
                            : t('billing.usage.used', {
                                used: amount(row.unit, row.used ?? 0),
                                limit: amount(row.unit, row.limit),
                              })}
                        </p>
                        {row.share !== null ? (
                          <ProgressBar value={row.share} label={nameOf(row.limitKey)} />
                        ) : null}
                      </>
                    )}
                    <p className="text-xs text-neutral-500 dark:text-secondary">
                      {row.resetAt === null
                        ? t('billing.usage.no-reset')
                        : t('billing.usage.resets', { date: format.day(row.resetAt) })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>
    </section>
  )
}
