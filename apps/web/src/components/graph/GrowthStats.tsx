'use client'

/**
 * Growth statistics panel (spec 05.23 KNW-373): pages, links and average
 * links per page at monthly points, with the links-added-per-week rate.
 * Points before the log start draw hollow and are noted (rule 4). The
 * chart has a table view with the same numbers (rule 5) and the table
 * exports as CSV (rule 6). At most 24 months (rule 7); numbers are exact
 * (rule 8).
 */
import React, { useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import './graph-lane-catalogs'

export interface GrowthPointRow {
  month: string
  pages: number
  links: number
  avgLinksPerPage: number
  linksAddedThisWeek: number
  incomplete: boolean
}

export interface GrowthStatsProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  points: GrowthPointRow[]
  /** Called for the CSV export; the route serves the file. */
  onExportCsv: () => void
}

const W = 560
const H = 160
const PAD = 24

function path(points: GrowthPointRow[], pick: (p: GrowthPointRow) => number, max: number): string {
  if (points.length === 0) return ''
  const scale = Math.max(1, max)
  return points
    .map((p, i) => {
      const x = PAD + (i / Math.max(1, points.length - 1)) * (W - 2 * PAD)
      const y = H - PAD - (pick(p) / scale) * (H - 2 * PAD)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function GrowthStats({ t, points, onExportCsv }: GrowthStatsProps) {
  const [table, setTable] = useState(false)
  // One scale for both series. Each line used to be normalised to its own maximum, so the two
  // crossed wherever their shapes happened to and the picture claimed a comparison the numbers
  // did not make.
  const max = Math.max(1, ...points.map((p) => Math.max(p.links, p.pages)))
  return (
    <section
      aria-label={t('graph.stats.title')}
      className="text-sm"
      data-testid="graph-growth-stats"
    >
      <div className="flex items-center gap-2">
        <span className="font-medium">{t('graph.stats.title')}</span>
        <button
          type="button"
          onClick={() => setTable((v) => !v)}
          aria-pressed={table}
          className="rounded border border-gray-300 px-2 py-0.5 dark:border-gray-700"
        >
          {table ? t('graph.stats.chart') : t('graph.stats.table')}
        </button>
        <button
          type="button"
          onClick={onExportCsv}
          className="rounded border border-gray-300 px-2 py-0.5 dark:border-gray-700"
        >
          {t('graph.stats.export-csv')}
        </button>
      </div>

      {table ? (
        <table className="mt-2 w-full text-xs" data-testid="graph-growth-table">
          <thead>
            <tr>
              <th className="text-start">{t('graph.stats.month')}</th>
              <th className="text-end">{t('graph.stats.pages')}</th>
              <th className="text-end">{t('graph.stats.links')}</th>
              <th className="text-end">{t('graph.stats.avg')}</th>
              <th className="text-end">{t('graph.stats.week')}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.month} className={p.incomplete ? 'opacity-60' : undefined}>
                <td>
                  {p.month}
                  {p.incomplete ? ` ${t('graph.stats.incomplete-mark')}` : ''}
                </td>
                <td className="text-end">{formatAppNumber(p.pages)}</td>
                <td className="text-end">{formatAppNumber(p.links)}</td>
                <td className="text-end">{formatAppNumber(p.avgLinksPerPage)}</td>
                <td className="text-end">{formatAppNumber(p.linksAddedThisWeek)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mt-2 w-full max-w-xl rounded border border-gray-200 dark:border-gray-800"
          role="img"
          aria-label={t('graph.stats.title')}
        >
          <path
            d={path(points, (p) => p.links, max)}
            fill="none"
            stroke="var(--ac-text)"
            strokeWidth={2}
          />
          <path
            d={path(points, (p) => p.pages, max)}
            fill="none"
            stroke="var(--status-success-text)"
            strokeWidth={2}
          />
          {points.map((p, i) => {
            const x = PAD + (i / Math.max(1, points.length - 1)) * (W - 2 * PAD)
            const y = H - PAD - (p.links / max) * (H - 2 * PAD)
            // Incomplete points draw hollow (rule 4).
            return (
              <circle
                key={p.month}
                cx={x}
                cy={y}
                r={3}
                fill={p.incomplete ? 'none' : 'var(--ac-text)'}
                stroke="var(--ac-text)"
              >
                <title>{`${p.month}: ${formatAppNumber(p.links)}`}</title>
              </circle>
            )
          })}
        </svg>
      )}
      <p className="mt-1 text-xs text-gray-500" role="note">
        {t('graph.stats.legend')}
      </p>
    </section>
  )
}
