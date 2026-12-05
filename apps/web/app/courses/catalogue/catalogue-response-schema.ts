import { z } from 'zod'

/**
 * The catalogue's body, checked at the boundary (rule 5: zod at every boundary). `apiGet<T>` is a
 * type assertion, so a 200 was taken as a CatalogueResponse and the first render read `count` and
 * mapped `rows`: a body without `rows` threw inside the page and took the whole catalogue down
 * instead of landing on the page's own error line.
 *
 * Only the fields this page reads are modelled. Row shapes inside `rows` are not: the defect is the
 * top-level dereference, and a row contract that drifts is a different failure with a different fix.
 *
 * Loaded with `await import()` from the page's own fetch handler, not statically: the schema is
 * only needed once a body has arrived, and a static import put zod in the route's first load.
 * scripts/check-perf-budget.mjs reported zod as a direct eager import on three routes because of
 * it. The boundary check itself is unchanged.
 */
export const catalogueResponseSchema = z.object({
  count: z.number(),
  rows: z.array(z.unknown()),
  levels: z.array(z.unknown()),
  bands: z.array(z.unknown()),
  languages: z.array(z.unknown()),
  emptyReason: z.object({ kind: z.string() }).nullable().optional(),
})
