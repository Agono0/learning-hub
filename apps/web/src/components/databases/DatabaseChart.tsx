'use client'
import React, { useEffect, useState } from 'react'
import type { DatabaseState, DatabaseView } from '@learning-hub/core/databases/index'
import type { ChartResult, ChartSettings, ChartGroup } from '@learning-hub/core/databases/chart'
import { queryDatabaseChart } from '@/lib/databases-api'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
const colors = [
  'var(--ac-strong)',
  'var(--color-blue-600)',
  'var(--color-emerald-600)',
  'var(--color-violet-600)',
  'var(--color-amber-600)',
  'var(--color-rose-600)',
  'var(--color-cyan-600)',
  'var(--color-orange-600)',
  'var(--n-500)',
]
export function DatabaseChart({
  database,
  view,
  search,
  revision,
  configure,
}: {
  database: DatabaseState
  view: DatabaseView
  search: string
  revision: number
  configure: (chart: ChartSettings) => void
}) {
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    { t } = useAppTranslator(locale)
  const settings = view.config.chart ?? {
    chartType: 'bar' as const,
    groupPropertyId: null,
    metricPropertyId: null,
    aggregation: 'count' as const,
    dateGranularity: 'month' as const,
  }
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone),
    [result, setResult] = useState<ChartResult | null>(null),
    [error, setError] = useState(''),
    [table, setTable] = useState(false)
  const property = database.properties.find(
    (p) => p.id === settings.metricPropertyId && p.type === 'number' && p.deletedAt === null,
  )
  const setup =
    (settings.chartType === 'number' || !!settings.groupPropertyId) &&
    (settings.aggregation === 'count' || !!property)
  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void revision
    setResult(null)
    setError('')
    if (!setup) return
    let alive = true
    queryDatabaseChart(database.id, database.workspaceId, view.id, view.config, {
      timeZone: zone,
      locale: locale.startsWith('ar') ? 'ar' : 'en',
      search,
    })
      .then((data) => {
        if (alive) {
          setResult(data)
          setError('')
        }
      })
      .catch((err) => {
        if (alive) setError(writeFailureText(err, 'failure.what.databaseRows'))
      })
    return () => {
      alive = false
    }
  }, [
    database.id,
    database.workspaceId,
    view.id,
    view.config,
    setup,
    zone,
    locale,
    search,
    revision,
  ])
  const format = (value: number | null) =>
    value === null
      ? '—'
      : fmt.number(
          value,
          settings.aggregation === 'count'
            ? { maximumFractionDigits: 0 }
            : property?.config.format === 'currency'
              ? {
                  style: 'currency',
                  currency: property.config.currency ?? 'USD',
                  maximumFractionDigits: property.config.decimals ?? 2,
                }
              : property?.config.format === 'percent'
                ? { style: 'percent', maximumFractionDigits: property.config.decimals ?? 2 }
                : { maximumFractionDigits: property?.config.decimals ?? 2 },
        )
  const label = (group: ChartGroup) =>
    group.key === 'other:'
      ? t('database.chart.other')
      : group.key === 'empty:'
        ? t('database.chart.noValue')
        : group.key === 'all'
          ? t('database.chart.all')
          : group.label
  const update = (patch: Partial<ChartSettings>) => configure({ ...settings, ...patch })
  const values = result?.groups?.map((group) => group.value ?? 0) ?? [],
    min = Math.min(0, ...values),
    max = Math.max(0, ...values),
    span = max - min || 1
  const chartTable = (groups: ChartGroup[]) => (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="p-2 text-start">{t('database.chart.dataTable')}</caption>
        <thead>
          <tr>
            <th className="p-2 text-start">{t('database.chart.group')}</th>
            <th className="p-2 text-start">{t('database.chart.value')}</th>
            <th className="p-2 text-start">{t('database.chart.rows')}</th>
            <th className="p-2 text-start">{t('database.chart.nonempty')}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <tr key={group.key} className="border-t">
              <th scope="row" className="max-w-64 break-words p-2 text-start">
                <bdi>{label(group)}</bdi>
              </th>
              <td className="p-2">
                <bdi dir="ltr">{format(group.value)}</bdi>
              </td>
              <td className="p-2">{fmt.number(group.rowCount)}</td>
              <td className="p-2">{fmt.number(group.numericCount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <section
      aria-label={t('database.chart.title')}
      className="min-w-0 space-y-3 rounded-xl border p-3"
    >
      <h2 className="font-semibold">{t('database.chart.title')}</h2>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          {t('database.chart.type')}
          <select
            className={control}
            aria-label={t('database.chart.type')}
            value={settings.chartType}
            onChange={(e) => update({ chartType: e.target.value as ChartSettings['chartType'] })}
          >
            {(['bar', 'line', 'donut', 'number'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {t(`database.chart.${kind}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('database.chart.group')}
          <select
            className={control}
            aria-label={t('database.chart.group')}
            value={settings.groupPropertyId ?? ''}
            onChange={(e) => update({ groupPropertyId: e.target.value || null })}
          >
            <option value="">{t('database.chart.choose')}</option>
            {database.properties
              .filter(
                (p) =>
                  p.deletedAt === null &&
                  [
                    'title',
                    'text',
                    'number',
                    'checkbox',
                    'select',
                    'multi_select',
                    'date',
                  ].includes(p.type),
              )
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('database.chart.aggregate')}
          <select
            className={control}
            aria-label={t('database.chart.aggregate')}
            value={settings.aggregation}
            onChange={(e) =>
              update({ aggregation: e.target.value as ChartSettings['aggregation'] })
            }
          >
            {(['count', 'sum', 'average', 'min', 'max'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {t(`database.chart.${kind}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('database.chart.metric')}
          <select
            className={control}
            aria-label={t('database.chart.metric')}
            value={settings.metricPropertyId ?? ''}
            onChange={(e) => update({ metricPropertyId: e.target.value || null })}
          >
            <option value="">{t('database.chart.choose')}</option>
            {database.properties
              .filter((p) => p.deletedAt === null && p.type === 'number')
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('database.chart.granularity')}
          <select
            className={control}
            aria-label={t('database.chart.granularity')}
            value={settings.dateGranularity}
            onChange={(e) =>
              update({ dateGranularity: e.target.value as ChartSettings['dateGranularity'] })
            }
          >
            {(['day', 'week', 'month', 'year'] as const).map((kind) => (
              <option key={kind} value={kind}>
                {t(`database.chart.${kind}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          {t('database.chart.zone')}
          <input
            className={control}
            aria-label={t('database.chart.zone')}
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          />
        </label>
      </div>
      <p className="text-xs opacity-75">{t('database.chart.zoneNote')}</p>
      {!setup ? (
        <p role="status">{t('database.chart.setup')}</p>
      ) : result ? (
        <>
          <button className={control} onClick={() => setTable(!table)}>
            {t(table ? 'database.chart.showChart' : 'database.chart.showTable')}
          </button>
          {result.multiMembership && (
            <p role="status" className="text-sm">
              {t('database.chart.multi')}
            </p>
          )}
          {result.rowCount === 0 ? (
            <p role="status">{t('database.chart.empty')}</p>
          ) : (
            <>
              {result.allEmpty && <p role="status">{t('database.chart.allEmpty')}</p>}
              {table ? (
                chartTable(result.table)
              ) : settings.chartType === 'number' ? (
                <div className="rounded border p-4">
                  <p className="text-sm">{t(`database.chart.${settings.aggregation}`)}</p>
                  <p
                    className="break-words text-3xl font-semibold"
                    aria-label={t('database.chart.total')}
                  >
                    {format(result.total)}
                  </p>
                </div>
              ) : settings.chartType === 'donut' && !result.donutAllowed ? (
                <p role="alert">{t('database.chart.negativeDonut')}</p>
              ) : (
                <div className="space-y-3">
                  {settings.chartType === 'bar' ? (
                    <div
                      aria-label={t('database.chart.barPlot')}
                      dir="ltr"
                      className="space-y-3 rounded border p-3"
                    >
                      {result.groups.map((group) => {
                        const value = group.value ?? 0,
                          left = (Math.min(0, value) - min) / span,
                          width = Math.abs(value) / span
                        return (
                          <div key={group.key}>
                            <p className="flex justify-between gap-2 text-sm">
                              <bdi className="break-words">{label(group)}</bdi>
                              <bdi dir="ltr">{format(group.value)}</bdi>
                            </p>
                            <div className="relative h-7 rounded bg-neutral-100 dark:bg-neutral-900">
                              <span
                                className="absolute inset-y-0 border-s border-neutral-500"
                                style={{ left: `${(-min / span) * 100}%` }}
                              />
                              <span
                                className="absolute top-1 h-5 rounded"
                                style={{
                                  left: `${left * 100}%`,
                                  width: `${width * 100}%`,
                                  minWidth: value === 0 ? '2px' : undefined,
                                  background: colors[group.colorIndex],
                                }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : settings.chartType === 'line' ? (
                    <div dir="ltr" className="overflow-x-auto rounded border p-2">
                      <svg
                        role="img"
                        aria-label={t('database.chart.linePlot')}
                        viewBox="0 0 720 300"
                        className="min-w-[600px] w-full"
                      >
                        <title>{t('database.chart.linePlot')}</title>
                        <line x1="45" y1="260" x2="695" y2="260" stroke="currentColor" />
                        {result.groups.map((group, index) => {
                          const x = 55 + (index * 620) / Math.max(result.groups.length - 1, 1),
                            y = 245 - (((group.value ?? 0) - min) / span) * 200,
                            prior = result.groups[index - 1],
                            px = 55 + ((index - 1) * 620) / Math.max(result.groups.length - 1, 1),
                            py = 245 - (((prior?.value ?? 0) - min) / span) * 200
                          return (
                            <g key={group.key}>
                              <title>
                                {label(group)}: {format(group.value)}
                              </title>
                              {index > 0 &&
                                prior.value !== null &&
                                group.value !== null &&
                                group.key !== 'other:' &&
                                result.table.findIndex((g) => g.key === group.key) ===
                                  result.table.findIndex((g) => g.key === prior.key) + 1 && (
                                  <line
                                    x1={px}
                                    y1={py}
                                    x2={x}
                                    y2={y}
                                    stroke="var(--ac-text)"
                                    strokeWidth="2"
                                  />
                                )}
                              {group.value !== null && (
                                <circle cx={x} cy={y} r="4" fill="var(--ac-text)" />
                              )}
                              <text
                                x={x}
                                y="280"
                                textAnchor="middle"
                                fontSize="10"
                                fill="currentColor"
                              >
                                {label(group).slice(0, 16)}
                              </text>
                            </g>
                          )
                        })}
                      </svg>
                    </div>
                  ) : (
                    <div className="mx-auto max-w-sm">
                      <svg
                        role="img"
                        aria-label={t('database.chart.donutPlot')}
                        viewBox="0 0 240 240"
                        className="mx-auto w-64 max-w-full"
                      >
                        <title>{t('database.chart.donutPlot')}</title>
                        <circle
                          cx="120"
                          cy="120"
                          r="80"
                          fill="none"
                          stroke="var(--heat-0)"
                          strokeWidth="28"
                        />
                        {(() => {
                          const scale = Math.max(1, ...result.groups.map((g) => g.value ?? 0))
                          const total = result.groups.reduce(
                            (sum, g) => sum + (g.value ?? 0) / scale,
                            0,
                          )
                          let offset = 0
                          return result.groups.map((group) => {
                            const fraction = total ? (group.value ?? 0) / scale / total : 0,
                              start = offset
                            offset += fraction
                            return (
                              <circle
                                key={group.key}
                                cx="120"
                                cy="120"
                                r="80"
                                fill="none"
                                stroke={colors[group.colorIndex]}
                                strokeWidth="28"
                                strokeDasharray={`${fraction * 502.6548} 502.6548`}
                                strokeDashoffset={-start * 502.6548}
                                transform="rotate(-90 120 120)"
                              >
                                <title>
                                  {label(group)}: {format(group.value)}
                                </title>
                              </circle>
                            )
                          })
                        })()}
                        <text x="120" y="120" textAnchor="middle" fontSize="14" fill="currentColor">
                          {format(result.total)}
                        </text>
                      </svg>
                      {result.groups.every((g) => !g.value) && (
                        <p role="status">{t('database.chart.zeroDonut')}</p>
                      )}
                    </div>
                  )}
                  <ul className="flex flex-wrap gap-3 text-sm">
                    {result.groups.map((group) => (
                      <li key={group.key} className="max-w-full break-words">
                        <span
                          aria-hidden="true"
                          className="me-1 inline-block h-3 w-3 rounded"
                          style={{ background: colors[group.colorIndex] }}
                        />
                        <span className="inline-flex items-baseline gap-1" dir="ltr">
                          <bdi>{label(group)}</bdi>
                          <span aria-hidden="true">:</span>
                          <bdi dir="ltr">{format(group.value)}</bdi>
                        </span>
                        {group.members && (
                          <details>
                            <summary className="min-h-11 cursor-pointer">
                              {t('database.chart.otherDetails', { count: group.members.length })}
                            </summary>
                            <ul>
                              {group.members.map((key) => {
                                const member = result.table.find((g) => g.key === key)!
                                return (
                                  <li key={key}>
                                    <span className="inline-flex items-baseline gap-1" dir="ltr">
                                      <bdi>{label(member)}</bdi>
                                      <span aria-hidden="true">:</span>
                                      <bdi dir="ltr">{format(member.value)}</bdi>
                                    </span>
                                  </li>
                                )
                              })}
                            </ul>
                          </details>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        !error && <p role="status">{t('database.chart.loading')}</p>
      )}
      {error && (
        <p dir="auto" role="alert" className="break-words text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
      <p className="text-xs opacity-70">{t('database.chart.limits')}</p>
    </section>
  )
}
