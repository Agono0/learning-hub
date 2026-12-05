import { z } from 'zod'

/**
 * The audit body, checked at the boundary (rule 5: zod at every boundary). `apiGet<T>` is a type
 * assertion, so a 200 was stored as an AuditResponse and the first render read `report.headline`,
 * `audit.scanned` and `report.advice`: a body without `report` or `audit` threw inside the page and
 * took the whole guard down instead of showing the load failure this page already has.
 *
 * Only the fields the page dereferences unconditionally are modelled. The cluster and rescue rows
 * are not: the defect is the top-level dereference, and a row contract that drifts is a different
 * failure with a different fix.
 *
 * Loaded with `await import()` from the page's own fetch handler, not statically: the schema is
 * only needed once a body has arrived, and a static import put zod in the route's first load.
 * scripts/check-perf-budget.mjs reported zod as a direct eager import on three routes because of
 * it. The boundary check itself is unchanged.
 */
export const auditResponseSchema = z.object({
  audit: z.object({
    scanned: z.number(),
    clustered: z.number(),
    meanRisk: z.number(),
    truncatedScope: z.boolean(),
    clusters: z.array(z.unknown()),
  }),
  report: z.object({
    headline: z.string(),
    advice: z.array(z.unknown()),
    caveats: z.array(z.unknown()),
  }),
  rescue: z.array(z.unknown()),
  dismissed: z.array(z.unknown()),
  history: z.array(z.unknown()),
})
