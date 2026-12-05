import { z } from 'zod'

/**
 * The payload is checked at the boundary (rule 5: zod at every boundary) because a 200 is not a
 * promise about its body. `apiGet<T>` is a type assertion, and the first render below dereferences
 * `viewer` and maps `questions`, so one missing field threw inside the lesson page and blanked the
 * whole screen instead of landing on this panel's own error line.
 *
 * Only the fields the panel reads unconditionally are modelled. The row shapes inside the arrays
 * are not: the defect this closes is the top-level dereference, and a row contract that drifts is a
 * different failure with a different fix.
 *
 * Loaded with `await import()` from the page's own fetch handler, not statically: the schema is
 * only needed once a body has arrived, and a static import put zod in the route's first load.
 * scripts/check-perf-budget.mjs reported zod as a direct eager import on three routes because of
 * it. The boundary check itself is unchanged.
 */
export const discussionPayloadSchema = z.object({
  ok: z.literal(true),
  viewer: z.object({ actorId: z.string(), teacher: z.boolean(), enrolled: z.boolean() }),
  questions: z.array(z.unknown()),
  count: z.number(),
  showsSearch: z.boolean(),
  unanswered: z.array(z.unknown()).nullable(),
  reports: z.array(z.unknown()).nullable(),
  appeals: z.array(z.unknown()).nullable(),
})
