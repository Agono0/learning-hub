/**
 * Schemas and validators for `text-schema` — split out so importing the
 * logic does not pull zod into every route that reaches it.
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
