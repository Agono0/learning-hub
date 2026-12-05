/**
 * The zod schemas for block text runs, kept out of `text.ts`.
 *
 * `text.ts` holds the pure run helpers - `toPlainText`, `normalizeRuns`, `splitAt` and the rest - and
 * the editor, the printed sheet, the public reader and the link graph all import it. The schemas are a
 * validation concern for the storage and API edges only, so a module that reads text should not have
 * a validator in scope to call a pure helper.
 *
 * Measured at c30dee8a9: 154 KB of zod v4 was reachable from the /pages/canvas route graph through
 * this edge (`blocks/index` and `blocks/designer-page` -> `blocks/text`), and 103 KB on /p/<token>.
 * Cutting it alone moved neither route's total, because zod stays reachable from other modules in
 * both graphs; the route bytes came down when `apps/web/src/lib/settings-store.ts` stopped importing
 * the `@learning-hub/core` barrel. The split is kept for the dependency it removes, not for a number
 * it moved.
 */
import { z } from 'zod'

const marksSchema = z
  .object({
    b: z.literal(true).optional(),
    i: z.literal(true).optional(),
    u: z.literal(true).optional(),
    s: z.literal(true).optional(),
    code: z.literal(true).optional(),
    sup: z.literal(true).optional(),
    sub: z.literal(true).optional(),
    color: z.string().max(64).optional(),
    bg: z.string().max(64).optional(),
    href: z.string().max(4096).optional(),
    lang: z.string().max(35).optional(),
  })
  .strict()

const refSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('page'),
    pageId: z.string().optional(),
    title: z.string().optional(),
    alias: z.string().optional(),
    heading: z.string().optional(),
    blockId: z.string().optional(),
    embed: z.literal(true).optional(),
  }),
  z.object({ kind: z.literal('block'), blockId: z.string(), pageId: z.string().optional() }),
  z.object({ kind: z.literal('date'), iso: z.string(), end: z.string().optional() }),
  z.object({ kind: z.literal('person'), userId: z.string(), name: z.string().optional() }),
  z.object({ kind: z.literal('equation'), tex: z.string() }),
  z.object({ kind: z.literal('reminder'), iso: z.string() }),
  z.object({ kind: z.literal('emoji'), char: z.string(), shortcode: z.string().optional() }),
  z.object({ kind: z.literal('footnote'), id: z.string() }),
])

export const runSchema = z.object({
  t: z.string(),
  m: marksSchema.optional(),
  ref: refSchema.optional(),
})
export const runsSchema = z.array(runSchema)
