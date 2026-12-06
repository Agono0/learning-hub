'use client'

/**
 * The harness report (spec 19 MKT-1800). Pure props, so the markup is rendered and checked in a test.
 *
 * It shows the counts, every finding with its check, token and detail, and the two statements a
 * publisher needs before publishing: nothing was uploaded, and the token diff was skipped when it could
 * not run. A failure names the token that failed rather than only counting failures.
 */
import React from 'react'
import './themes-lane-catalogs'

export interface HarnessFindingView {
  check: string
  fixture: string | null
  mode: string | null
  status: 'pass' | 'warn' | 'fail' | 'skipped'
  token: string | null
  detail: string
}

export interface HarnessReportView {
  findings: HarnessFindingView[]
  counts: { pass: number; warn: number; fail: number; skipped: number }
  uploaded: false
  diffSkipped: boolean
  notes: string[]
}

export interface HarnessReportPanelProps {
  report: HarnessReportView | null
  running: boolean
  onRun: () => void
  t: { t: (key: string, vars?: Record<string, string | number>) => string }
}

export function HarnessReportPanel({ report, running, onRun, t }: HarnessReportPanelProps) {
  return (
    <section className="mt-6" aria-label={t.t('l9.harness.title')}>
      {/* The page's h1 already carries the title; the section keeps it as its accessible name. */}
      <button
        type="button"
        className="rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50"
        onClick={onRun}
        disabled={running}
      >
        {t.t('l9.harness.run')}
      </button>

      {report ? (
        <>
          <p className="mt-4" role="status">
            {t.t('l9.harness.counts', {
              pass: String(report.counts.pass),
              warn: String(report.counts.warn),
              fail: String(report.counts.fail),
              skipped: String(report.counts.skipped),
            })}
          </p>
          <p className="mt-1 text-sm opacity-70">{t.t('l9.harness.notUploaded')}</p>
          {report.diffSkipped ? (
            <p className="mt-1 text-sm opacity-70">{t.t('l9.harness.diffSkipped')}</p>
          ) : null}
          <ul className="mt-4 space-y-1">
            {report.findings.map((finding, index) => (
              // The mode is part of the key: a contrast or diff finding for the same token runs once
              // in light and once in dark, and two children with one key made React drop a row.
              <li
                key={`${index}-${finding.check}-${finding.mode ?? ''}-${finding.token ?? finding.fixture ?? ''}`}
              >
                <span className="font-mono text-xs">{finding.status}</span> · {finding.check}
                {finding.token ? ` · ${finding.token}` : ''}
                {finding.fixture ? ` · ${finding.fixture}` : ''} · {finding.detail}
              </li>
            ))}
          </ul>
          {report.notes.length > 0 ? (
            <ul className="mt-4 list-disc ps-5 text-sm opacity-70">
              {report.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
