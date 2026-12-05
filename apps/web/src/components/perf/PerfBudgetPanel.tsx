'use client'

/**
 * Settings > Performance: what this page downloaded, what its budget is, and what the app loads before
 * anyone asks for it (spec 16.40, SPD-003 and SPD-008).
 *
 * The component is presentational on purpose. Every number, verdict and formatted date arrives in
 * `model`, which is what lets the render harness feed it a fixture and screenshot the real markup in
 * both directions without a build. The page owns the measuring; this file owns the reading.
 *
 * Two honesty rules are built into the markup rather than left to the copy:
 *
 * 1. A page with no measurement says "not measured" and shows the budget. It never shows 0 KB, because a
 *    zero would read as the best possible result.
 * 2. A development build says so before the number: unminified files are not comparable to a compressed
 *    budget, and a screen that prints them side by side without saying that is lying by layout.
 */
import React from 'react'
import { ScrollFade } from '@/ui/ScrollFade'
import type { SurfaceId, VerdictStatus } from '@learning-hub/core/perf/budgets'
import './perf-lane-catalogs'

export interface PerfTranslate {
  (key: string, params?: Record<string, string | number>): string
}

export interface PerfPanelModel {
  readonly t: PerfTranslate
  readonly route: {
    readonly path: string
    readonly surface: SurfaceId
    readonly budgetKb: number
    readonly verdict: { readonly status: VerdictStatus; readonly detail: string }
  }
  readonly live: {
    /** Measured KB, or null when the browser gave nothing usable. */
    readonly kb: number | null
    readonly requests: number
    readonly note: 'no-timing' | 'dev-build' | null
  }
  readonly budgets: ReadonlyArray<{
    readonly surface: SurfaceId
    readonly budgetKb: number
    readonly why: string
    readonly routes: number
  }>
  readonly heavy: ReadonlyArray<{
    readonly pkg: string
    readonly publishedUnpackedKb: number
    readonly exempt: boolean
    readonly eagerOn: readonly string[]
  }>
  readonly debt: ReadonlyArray<{
    readonly pkg: string
    readonly kind: 'direct' | 'indirect'
    readonly routeCount: number
    readonly importedBy: string
    readonly why: string | null
  }>
  readonly scan: {
    readonly dateLabel: string
    readonly commit: string | null
    readonly pages: number
  } | null
}

function kb(value: number): string {
  // A published package tarball runs to megabytes, and a column of 20538 KB is a number nobody reads.
  if (value >= 1024) return `${(value / 1024).toFixed(1)} MB`
  const rounded = Math.round(value * 10) / 10
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} KB`
}

function surfaceLabel(t: PerfTranslate, surface: SurfaceId): string {
  return t(`l8e.perf.surface.${surface}`)
}

function statusLabel(t: PerfTranslate, status: VerdictStatus): string {
  return t(`l8e.perf.status.${status}`)
}

/**
 * A reason is a catalog key with the stored sentence as its fallback. `budgets.json` and the
 * eager-reach baseline keep their English prose because the record and the gate read them and have
 * no locale; the panel is the display layer, so a translation wins when one exists and a missing one
 * degrades to English rather than to an empty cell.
 */
function reason(t: PerfTranslate, key: string, fallback: string | null): string | null {
  if (!fallback) return null
  const translated = t(key)
  return translated === key ? fallback : translated
}

/** `@dnd-kit/core` -> `dnd-kit-core`, so a package name can be a catalog key segment. */
function packageSlug(pkg: string): string {
  return pkg.replace(/^@/, '').replace(/[/.]/g, '-')
}

function statusTone(status: VerdictStatus): string {
  if (status === 'over') return 'border-rose-500/40 bg-rose-500/10 text-rose-300'
  if (status === 'under') return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
  return 'border-neutral-200 dark:border-hub-border bg-neutral-100 dark:bg-hub-panel-2 text-tertiary'
}

export function PerfBudgetPanel({ model }: { model: PerfPanelModel }) {
  const { t, route, live, budgets, heavy, debt, scan } = model
  const measured = live.kb !== null

  return (
    <div className="space-y-8 text-start">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{t('l8e.perf.title')}</h1>
        <p className="max-w-2xl text-sm text-tertiary">{t('l8e.perf.intro')}</p>
      </header>

      <section className="space-y-3" aria-labelledby="perf-this-page">
        <h2
          id="perf-this-page"
          className="text-sm font-semibold uppercase tracking-wide text-tertiary"
        >
          {t('l8e.perf.thisPage.heading')}
        </h2>
        <div className="rounded-xl border border-neutral-200 dark:border-hub-border bg-white dark:bg-hub-panel p-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <code className="break-all text-xs text-faint" dir="ltr">
              {route.path}
            </code>
            <span className="text-sm text-tertiary">{surfaceLabel(t, route.surface)}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${statusTone(route.verdict.status)}`}
            >
              {statusLabel(t, route.verdict.status)}
            </span>
          </div>
          <p className="mt-2 text-sm text-tertiary">
            {measured
              ? t('l8e.perf.thisPage.measured', {
                  kb: kb(live.kb ?? 0),
                  budget: kb(route.budgetKb),
                  surface: surfaceLabel(t, route.surface),
                })
              : t('l8e.perf.thisPage.unmeasured', {
                  budget: kb(route.budgetKb),
                  surface: surfaceLabel(t, route.surface),
                })}
          </p>
          {measured ? (
            <p className="mt-1 text-xs text-faint">
              {t('l8e.perf.thisPage.requests', { count: live.requests })}
            </p>
          ) : null}
          {live.note === 'dev-build' ? (
            <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-status-warning-text">
              {t('l8e.perf.thisPage.devBuild')}
            </p>
          ) : null}
          {live.note === 'no-timing' ? (
            <p className="mt-2 rounded-lg border border-neutral-200 dark:border-hub-border bg-neutral-100 dark:bg-hub-panel-2 p-2 text-xs text-faint">
              {t('l8e.perf.thisPage.noTiming')}
            </p>
          ) : null}
          {route.verdict.status === 'over' || route.verdict.status === 'under' ? (
            <p className="mt-2 text-xs text-rose-300">
              {live.kb === null
                ? route.verdict.detail
                : t(`l8e.perf.verdict.${route.verdict.status}`, {
                    kb: kb(live.kb),
                    budget: kb(route.budgetKb),
                    diff: kb(Math.abs(Math.round((live.kb - route.budgetKb) * 10) / 10)),
                  })}
            </p>
          ) : null}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="perf-budget">
        <h2
          id="perf-budget"
          className="text-sm font-semibold uppercase tracking-wide text-tertiary"
        >
          {t('l8e.perf.budget.heading')}
        </h2>
        <div className="rounded-xl border border-neutral-200 dark:border-hub-border">
          <ScrollFade>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-neutral-100 dark:bg-hub-panel-2 text-start text-xs uppercase tracking-wide text-tertiary">
                  <th scope="col" className="p-3 text-start font-medium">
                    {t('l8e.perf.budget.column.screen')}
                  </th>
                  <th
                    scope="col"
                    className="p-3 text-start font-medium tabular-nums whitespace-nowrap"
                  >
                    {t('l8e.perf.budget.column.budget')}
                  </th>
                  <th
                    scope="col"
                    className="p-3 text-start font-medium tabular-nums whitespace-nowrap"
                  >
                    {t('l8e.perf.budget.column.routes')}
                  </th>
                  <th scope="col" className="p-3 text-start font-medium">
                    {t('l8e.perf.budget.column.why')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {budgets.map((row) => (
                  <tr key={row.surface} className="border-t border-hub-border align-top">
                    <th scope="row" className="p-3 text-start font-medium">
                      {surfaceLabel(t, row.surface)}
                      {row.surface === route.surface ? (
                        <span className="ms-2 rounded-full border border-hub-border px-2 py-0.5 text-xs text-faint">
                          {t('l8e.perf.thisPage.heading')}
                        </span>
                      ) : null}
                    </th>
                    <td className="p-3 tabular-nums">{kb(row.budgetKb)}</td>
                    <td className="p-3 tabular-nums">{row.routes}</td>
                    <td className="p-3 text-xs text-tertiary">
                      {reason(t, `l8e.perf.budget.why.${row.surface}`, row.why)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollFade>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="perf-debt">
        <h2 id="perf-debt" className="text-sm font-semibold uppercase tracking-wide text-tertiary">
          {t('l8e.perf.debt.heading')}
        </h2>
        <p className="max-w-2xl text-xs text-faint">{t('l8e.perf.debt.note')}</p>
        {debt.length === 0 ? (
          <p className="text-sm text-tertiary">{t('l8e.perf.debt.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {debt.map((finding) => {
              const why = reason(t, `l8e.perf.debt.why.${packageSlug(finding.pkg)}`, finding.why)
              return (
                <li
                  key={`${finding.pkg}-${finding.kind}`}
                  className="rounded-lg border border-neutral-200 dark:border-hub-border bg-white dark:bg-hub-panel p-3"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <code className="text-sm" dir="ltr">
                      {finding.pkg}
                    </code>
                    <span className="rounded-full border border-hub-border px-2 py-0.5 text-xs text-tertiary">
                      {t(`l8e.perf.debt.${finding.kind}`)}
                    </span>
                    <span className="text-xs text-faint">
                      {t('l8e.perf.debt.routes', { count: finding.routeCount })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-faint" dir="auto">
                    {t('l8e.perf.debt.viaLabel')}{' '}
                    <bdi dir="ltr" className="break-all">
                      {finding.importedBy}
                    </bdi>
                  </p>
                  {why ? <p className="mt-1 text-xs text-tertiary">{why}</p> : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="perf-heavy">
        <h2 id="perf-heavy" className="text-sm font-semibold uppercase tracking-wide text-tertiary">
          {t('l8e.perf.heavy.heading')}
        </h2>
        <div className="rounded-xl border border-neutral-200 dark:border-hub-border">
          <ScrollFade>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-neutral-100 dark:bg-hub-panel-2 text-start text-xs uppercase tracking-wide text-tertiary">
                  <th scope="col" className="p-3 text-start font-medium">
                    {t('l8e.perf.heavy.column.package')}
                  </th>
                  <th scope="col" className="p-3 text-start font-medium tabular-nums">
                    {t('l8e.perf.heavy.column.weight')}
                  </th>
                  <th scope="col" className="p-3 text-start font-medium">
                    {t('l8e.perf.heavy.column.rule')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {heavy.map((row) => (
                  <tr key={row.pkg} className="border-t border-hub-border">
                    <th scope="row" className="p-3 text-start font-medium">
                      <code dir="ltr">{row.pkg}</code>
                    </th>
                    <td className="p-3 tabular-nums">{kb(row.publishedUnpackedKb)}</td>
                    <td className="p-3 text-xs text-tertiary">
                      {row.exempt
                        ? t('l8e.perf.heavy.always')
                        : row.eagerOn.length > 0
                          ? t('l8e.perf.heavy.allowedOn', { routes: row.eagerOn.join(', ') })
                          : t('l8e.perf.heavy.onDemand')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollFade>
        </div>
        <p className="max-w-2xl text-xs text-faint">{t('l8e.perf.heavy.weightNote')}</p>
      </section>

      <footer className="space-y-1 border-t border-hub-border pt-3 text-xs text-faint">
        <p>
          {scan
            ? scan.commit
              ? t('l8e.perf.scan.taken', {
                  date: scan.dateLabel,
                  commit: scan.commit,
                  pages: scan.pages,
                })
              : t('l8e.perf.scan.unknownCommit', { date: scan.dateLabel, pages: scan.pages })
            : t('l8e.perf.scan.missing')}
        </p>
        <p>{t('l8e.perf.record.note')}</p>
      </footer>
    </div>
  )
}

export default PerfBudgetPanel
