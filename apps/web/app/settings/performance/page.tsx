'use client'

/**
 * /settings/performance — what this page downloaded, and what the app is allowed to download before
 * anyone asks for it (spec 16.40, SPD-003 for the budget, SPD-008 for the record).
 *
 * The measuring happens here and the reading happens in `PerfBudgetPanel`, which takes the whole model
 * as a prop. That split is what makes the screen renderable in a harness with fixture data: the panel
 * has no hooks and no clock.
 *
 * **What is measured, and what is not.** The number on this screen is the browser's own Resource Timing
 * for the script files this page loaded: `transferSize` (what came over the wire, compressed) falling
 * back to `encodedBodySize`. It is a real measurement of this load on this device, and it is labelled as
 * that. It is not a build-size report: a build report needs `next build`, which the record in
 * `docs/perf/` covers separately.
 *
 * Three cases are shown as what they are rather than as a number:
 *
 * - the browser reports no transfer size (cache hit, or another origin without timing headers): the
 *   screen says so instead of printing 0 KB;
 * - a development build: the files are unminified, so the number is printed with a warning that it is
 *   not comparable to the budget;
 * - nothing measured yet: the budget is shown and the row says "not measured".
 */
import { useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { budgetFor, budgetRows, evaluate } from '@learning-hub/core/perf/budgets'
import { classifyRoute } from '@learning-hub/core/perf/routes'
import { HEAVY_TABLE, heavyRows } from '@learning-hub/core/perf/heavy'
import { parseReport, reasonFor, sortFindings } from '@learning-hub/core/perf/report'
import { PerfBudgetPanel, type PerfPanelModel } from '@/components/perf/PerfBudgetPanel'
import { useStoredSetting } from '@/lib/settings-store'
import scanJson from '@/lib/perf-report.json'
import { useAppTranslator } from '@/lib/use-app-translator'

interface LiveMeasurement {
  kb: number | null
  requests: number
  note: 'no-timing' | 'dev-build' | null
}

const NOT_MEASURED: LiveMeasurement = { kb: null, requests: 0, note: null }

/** The scan artifact the check writes. It is a snapshot, so it is parsed defensively. */
const SCAN = (() => {
  try {
    return parseReport(scanJson)
  } catch {
    return null
  }
})()

const METHOD =
  'Resource Timing (transferSize, else encodedBodySize) for script resources, this load'

export default function PerformanceSettingsPage() {
  const pathname = usePathname()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [live, setLive] = useState<LiveMeasurement>(NOT_MEASURED)

  // Read after mount, and after the route's own chunks have landed: at first paint the measurement
  // would be a partial number that reads like a good one.
  useEffect(() => {
    // the path is the trigger: a new route is measured again
    void pathname
    setLive(NOT_MEASURED)
    const id = window.setTimeout(() => {
      if (typeof performance === 'undefined' || !performance.getEntriesByType) return
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      const scripts = entries.filter(
        (entry) => entry.initiatorType === 'script' || /\.m?js(\?|$)/.test(entry.name),
      )
      const bytes = scripts.reduce(
        (sum, entry) => sum + (entry.transferSize || entry.encodedBodySize || 0),
        0,
      )
      const dev = process.env.NODE_ENV !== 'production'
      setLive({
        kb: bytes > 0 ? Math.round((bytes / 1024) * 10) / 10 : null,
        requests: scripts.length,
        note: bytes === 0 ? 'no-timing' : dev ? 'dev-build' : null,
      })
    }, 1200)
    return () => window.clearTimeout(id)
  }, [pathname])

  const model = useMemo<PerfPanelModel>(() => {
    const classification = classifyRoute(pathname || '/')
    const budget = budgetFor(classification.surface)
    const measurement =
      live.kb === null
        ? null
        : {
            path: classification.path,
            initialJsKb: live.kb,
            measuredAt: new Date().toISOString(),
            device:
              typeof navigator === 'undefined'
                ? 'unknown browser'
                : `${navigator.userAgent.replace(/\s+/g, ' ').slice(0, 90)}`,
            method: METHOD,
          }
    const verdict = evaluate(classification.surface, measurement)
    const findings = SCAN ? sortFindings(SCAN.findings) : []
    return {
      t,
      route: {
        path: classification.path,
        surface: classification.surface,
        budgetKb: budget.initialJsKb,
        verdict: { status: verdict.status, detail: verdict.detail },
      },
      live: { kb: live.kb, requests: live.requests, note: live.note },
      budgets: budgetRows(),
      heavy: heavyRows().map((entry) => ({
        pkg: entry.pkg,
        publishedUnpackedKb: entry.publishedUnpackedKb,
        exempt: HEAVY_TABLE.alwaysEagerAllowed.some((exempt) => exempt.pkg === entry.pkg),
        eagerOn: entry.eagerOn,
      })),
      debt: findings.map((finding) => ({
        pkg: finding.pkg,
        kind: finding.kind,
        routeCount: finding.routeCount,
        importedBy: finding.importedBy,
        why: reasonFor(finding.pkg),
      })),
      scan: SCAN
        ? {
            dateLabel: SCAN.generatedAt.slice(0, 10),
            commit: SCAN.commit,
            pages: SCAN.pages,
          }
        : null,
    }
  }, [live, pathname, t])

  return (
    <div className="w-full space-y-6">
      <PerfBudgetPanel model={model} />
    </div>
  )
}
