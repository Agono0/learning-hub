'use client'

/**
 * Plan and limits (ENT-001 to ENT-003, LIM-002, LIM-003, spec 15.2 and 15.10).
 *
 * The panel is read only on purpose: a plan change is a billing action that does not exist in this
 * build, so nothing here pretends to move a plan. What it does show is the truth an owner needs:
 * which entitlement set is in force and how current it is, every limit with its free and paid value
 * and what happens when it is hit, which areas are over their limit today and the stated ways out,
 * and the history of limit changes, with a reduction marked because a reduction is what
 * grandfathering protects.
 */
import { useEffect, useState } from 'react'
import { Gauge } from 'lucide-react'
import { Badge, Button, Callout, Panel, Sheet, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import { freshness, isReduction, limitValueLabel } from '@/lib/workspace-admin-controller'
import './workspace-admin-lane-catalogs'

interface CurrentResponse {
  plan?: string
  limits?: Record<string, number | string>
  features?: Record<string, boolean>
  restricted?: string[]
  source?: string
  resolvedAt?: string
  cacheWindowSeconds?: number
}

interface LimitRow {
  key: string
  unit: string
  free: number | string
  paid: number | string
  hard: boolean
  behavior: string
  hosted: boolean
  status: string
}

interface LimitsResponse {
  version?: string
  limits?: LimitRow[]
  changes?: { key?: string; oldValue?: number | string; newValue?: number | string; at?: string }[]
}

interface OverLimitResponse {
  overLimit?: boolean
  areas?: { limitKey: string; used?: number; limit?: number | string }[]
  waysOut?: { limitKey: string; ways: string[] }[]
  clearWindowSeconds?: number
}

interface HistoryResponse {
  history?: {
    limitKey: string
    versions: {
      value: number | string
      effectiveFrom: string
      effectiveTo: string | null
      note: string
    }[]
  }[]
}

interface DowngradePreview {
  toPlan: string
  constrained: { limitKey: string; usage: number; newLimit: number; difference: number }[]
  stops: string[]
  stays: string[]
  effective: { at: string; periodLabel: string }
  confirm: { ownerOnly: boolean; reason: string }
  generatedAt: string
}

export function PlanLimitsPanel({ t }: PanelProps) {
  const [current, setCurrent] = useState<CurrentResponse | null>(null)
  const [table, setTable] = useState<LimitsResponse | null>(null)
  const [over, setOver] = useState<OverLimitResponse | null>(null)
  const [failed, setFailed] = useState(false)
  // The history and the downgrade sheet are reads of their own: a failure of either says so in its
  // own place and never takes the limit table down with it.
  const [history, setHistory] = useState<HistoryResponse | 'failed' | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [preview, setPreview] = useState<DowngradePreview | 'failed' | null>(null)

  const openPreview = () => {
    setSheetOpen(true)
    setPreview(null)
    apiGet<DowngradePreview>('/api/plans/downgrade-preview?to=free')
      .then(setPreview)
      .catch(() => setPreview('failed'))
  }

  useEffect(() => {
    let alive = true
    apiGet<HistoryResponse>('/api/plans/limits/history')
      .then((h) => alive && setHistory(h))
      .catch(() => alive && setHistory('failed'))
    Promise.all([
      apiGet<CurrentResponse>('/api/plans/current'),
      apiGet<LimitsResponse>('/api/plans/limits'),
      apiGet<OverLimitResponse>('/api/plans/over-limit'),
    ])
      .then(([c, l, o]) => {
        if (!alive) return
        setCurrent(c)
        setTable(l)
        setOver(o)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  if (failed) return <Callout tone="danger">{t('l7.admin.common.error')}</Callout>
  if (current === null || table === null || over === null)
    return <Skeleton className="h-64 w-full" />

  const fresh = freshness({
    source: current.source ?? 'unknown',
    resolvedAt: current.resolvedAt ?? new Date().toISOString(),
    now: new Date().toISOString(),
    cacheWindowSeconds: current.cacheWindowSeconds ?? 0,
  })
  const waysByKey = new Map((over.waysOut ?? []).map((row) => [row.limitKey, row.ways]))

  return (
    <div className="space-y-4">
      <Panel
        title={t('l7.admin.plan.current.title')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {current.plan === 'paid' ? (
              <Button variant="secondary" onClick={openPreview}>
                {t('billing.plans.downgrade.open')}
              </Button>
            ) : null}
            <Badge tone={fresh.stale ? 'warning' : 'success'}>{current.plan ?? 'unknown'}</Badge>
          </div>
        }
      >
        <p className="text-sm text-secondary">
          {t('l7.admin.plan.current.freshness', {
            source: current.source ?? 'unknown',
            seconds: current.cacheWindowSeconds ?? 0,
          })}
        </p>
        <p className="text-xs text-tertiary">
          {t('l7.admin.plan.current.resolved', { at: current.resolvedAt ?? 'unknown' })}
        </p>
        {(current.restricted ?? []).length > 0 && (
          <Callout tone="warning">
            {t('l7.admin.plan.current.restricted', {
              list: (current.restricted ?? []).join(', '),
            })}
          </Callout>
        )}
      </Panel>

      <Panel
        title={t('l7.admin.plan.over.title')}
        actions={
          <Badge tone={over.overLimit ? 'danger' : 'success'}>
            {over.overLimit ? t('l7.admin.plan.over.yes') : t('l7.admin.plan.over.no')}
          </Badge>
        }
      >
        {(over.areas ?? []).length === 0 ? (
          <p className="text-sm text-secondary">{t('l7.admin.plan.over.none')}</p>
        ) : (
          <ul className="space-y-3">
            {(over.areas ?? []).map((area) => (
              <li key={area.limitKey} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{area.limitKey}</span>
                  <span className="text-xs text-tertiary">
                    {t('l7.admin.plan.over.used', {
                      used: String(area.used ?? 0),
                      limit: limitValueLabel(area.limit ?? 'unlimited'),
                    })}
                  </span>
                </div>
                <p className="text-xs text-secondary">
                  {t('l7.admin.plan.over.waysOut', {
                    ways: (waysByKey.get(area.limitKey) ?? []).join(', '),
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-tertiary">
          {t('l7.admin.plan.over.clearWindow', { seconds: over.clearWindowSeconds ?? 0 })}
        </p>
      </Panel>

      <Panel title={t('l7.admin.plan.limits.title')} actions={<Badge>{table.version ?? ''}</Badge>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-xs text-tertiary">
                <th className="py-1 text-start">{t('l7.admin.plan.limits.key')}</th>
                <th className="py-1 text-start">{t('l7.admin.plan.limits.unit')}</th>
                <th className="py-1 text-start">{t('l7.admin.plan.limits.free')}</th>
                <th className="py-1 text-start">{t('l7.admin.plan.limits.paid')}</th>
                <th className="py-1 text-start">{t('l7.admin.plan.limits.behavior')}</th>
              </tr>
            </thead>
            <tbody>
              {(table.limits ?? []).map((row) => (
                <tr key={row.key} className="border-t border-subtle">
                  <td className="py-1 font-mono text-xs">{row.key}</td>
                  <td className="py-1 text-xs text-tertiary">{row.unit}</td>
                  <td className="py-1">{limitValueLabel(row.free)}</td>
                  <td className="py-1">{limitValueLabel(row.paid)}</td>
                  <td className="py-1 text-xs text-secondary">{row.behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t('l7.admin.plan.changes.title')}>
        {(table.changes ?? []).length === 0 ? (
          <p className="text-sm text-secondary">{t('l7.admin.plan.changes.none')}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {(table.changes ?? []).map((change, index) => {
              const reduction =
                change.oldValue !== undefined &&
                change.newValue !== undefined &&
                isReduction(change.oldValue, change.newValue)
              return (
                <li
                  key={`${change.key ?? 'change'}-${index}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  <Gauge className="h-3.5 w-3.5 text-tertiary" />
                  <span className="font-mono text-xs">{change.key ?? ''}</span>
                  <span className="text-xs text-tertiary">
                    {limitValueLabel(change.oldValue ?? 0)} →{' '}
                    {limitValueLabel(change.newValue ?? 0)}
                  </span>
                  {reduction && (
                    <Badge tone="warning">{t('l7.admin.plan.changes.reduction')}</Badge>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Panel title={t('billing.plans.history.title')}>
        {history === 'failed' ? (
          <Callout tone="danger">{t('billing.plans.history.error')}</Callout>
        ) : history === null ? (
          <Skeleton className="h-16 w-full" />
        ) : (history.history ?? []).every((entry) => entry.versions.length < 2) ? (
          <p className="text-sm text-secondary">{t('billing.plans.history.none')}</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {(history.history ?? [])
              .filter((entry) => entry.versions.length > 1)
              .map((entry) => (
                <li key={entry.limitKey} className="space-y-1">
                  <span className="font-mono text-xs">{entry.limitKey}</span>
                  <ul className="space-y-0.5">
                    {entry.versions.map((version) => (
                      <li key={version.effectiveFrom} className="text-xs text-secondary">
                        {t('billing.plans.history.row', {
                          value: limitValueLabel(version.value),
                          from: version.effectiveFrom.slice(0, 10),
                          until: version.effectiveTo
                            ? version.effectiveTo.slice(0, 10)
                            : t('billing.plans.history.open'),
                        })}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
          </ul>
        )}
      </Panel>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        closeLabel={t('billing.plans.downgrade.close')}
        title={t('billing.plans.downgrade.title', { plan: 'free' })}
      >
        {preview === null ? (
          <p className="text-sm text-secondary">{t('billing.plans.downgrade.loading')}</p>
        ) : preview === 'failed' ? (
          <Callout tone="danger">{t('billing.plans.downgrade.error')}</Callout>
        ) : (
          <div className="space-y-3 text-sm">
            {preview.constrained.length === 0 ? (
              <p>{t('billing.plans.downgrade.none')}</p>
            ) : (
              <ul className="space-y-1">
                {preview.constrained.map((area) => (
                  <li key={area.limitKey}>
                    {t('billing.plans.downgrade.area', {
                      name: area.limitKey,
                      used: String(area.usage),
                      limit: String(area.newLimit),
                      over: String(area.difference),
                    })}
                  </li>
                ))}
              </ul>
            )}
            {preview.stops.length > 0 ? (
              <div>
                <h4 className="font-medium">{t('billing.plans.downgrade.stops')}</h4>
                <ul className="list-disc ps-5">
                  {preview.stops.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div>
              <h4 className="font-medium">{t('billing.plans.downgrade.stays')}</h4>
              <ul className="list-disc ps-5">
                {preview.stays.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <p>{t('billing.plans.downgrade.effective', { when: preview.effective.periodLabel })}</p>
            <p className="text-xs text-tertiary">
              {t('billing.plans.downgrade.generated', { at: preview.generatedAt })}
            </p>
            <p className="text-xs text-tertiary">{t('billing.plans.downgrade.owner')}</p>
          </div>
        )}
      </Sheet>
    </div>
  )
}
