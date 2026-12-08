/**
 * Card content validation — the per-format zod schemas that match
 * types.ts CardContent. The text utilities live in ./cards-text and are
 * re-exported below; a client that only needs those should import
 * '@learning-hub/core/cards-text' so its route does not pull zod.
 */
import { z } from 'zod'
import type { CardContent, CardFormat } from './types'
import { exerciseSchema } from './practice/schema'
import { hasClozeMarker } from './cards-text'

// ─── Validation (zod schemas per format, matching types.ts CardContent) ─────

const rectSchema = z.object({
  id: z.string().min(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0).max(1),
  h: z.number().min(0).max(1),
  label: z.string().optional(),
  shape: z.enum(['rect', 'ellipse']).optional().default('rect'),
})

const contentSchemas = {
  basic: z.object({
    front: z.string().min(1),
    back: z.string().min(1),
    // dual coding (Paivio): optional image shown with the card front
    imageId: z.number().int().min(1).optional(),
    // desirable difficulty (Bjork): alternate phrasings, rotated per exposure
    variants: z.array(z.string().min(1)).max(5).optional(),
  }),
  cloze: z.object({
    text: z
      .string()
      .min(1)
      .refine((t) => hasClozeMarker(t), 'text must contain {{cN::answer}} markers'),
    answers: z.array(z.string().min(1)).min(1),
    mode: z.enum(['basic', 'typein', 'enumeration']),
    hint: z.string().optional(),
  }),
  mcq: z
    .object({
      question: z.string().min(1),
      options: z.array(z.string().min(1)).min(2),
      correctIndex: z.number().int().min(0),
      rationale: z.string().optional(),
      // desirable difficulty (Bjork): alternate phrasings, rotated per exposure
      variants: z.array(z.string().min(1)).max(5).optional(),
    })
    .refine((v) => v.correctIndex < v.options.length, 'correctIndex out of bounds'),
  typein: z.object({
    question: z.string().min(1),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
    // desirable difficulty (Bjork): alternate phrasings, rotated per exposure
    variants: z.array(z.string().min(1)).max(5).optional(),
  }),
  occlusion: z.object({
    imageId: z.number().int().min(1),
    rects: z.array(rectSchema).min(1),
    mode: z
      .enum(['hide-all-guess-one', 'hide-one-guess-one'])
      .optional()
      .default('hide-all-guess-one'),
    activeRectId: z.string().optional(),
    groupId: z.string().optional(),
  }),
  sketch: z.object({
    prompt: z.string().min(1),
    referenceImageId: z.number().int().min(1).optional(),
    referenceImageUrl: z.string().optional(),
    referenceText: z.string().optional(),
    rubric: z.array(z.string().min(1)).optional(),
  }),
  proof_step: z
    .object({
      theorem: z.string().min(1),
      proofSteps: z.array(z.string().min(1)).min(1),
      stepIndex: z.number().int().min(0),
      justification: z.string().min(1),
      sourceLemma: z.string().optional(),
    })
    .refine((v) => v.stepIndex < v.proofSteps.length, 'stepIndex out of bounds'),
  grammar: z.object({
    sentence: z.string().min(1),
    pattern: z.string().min(1),
    target: z.string().min(1),
    translation: z.string().optional(),
  }),
  matching: z.object({
    pairs: z.array(z.object({ left: z.string().min(1), right: z.string().min(1) })).min(2),
  }),
  // Any practice-engine exercise (mcq, numeric, code, …) — one schedulable card each.
  exercise: exerciseSchema,
}

/** Result of card-content validation (wrapped CardContent or issue strings). */
export type ValidatedContent =
  { ok: true; data: CardContent; errors: [] } | { ok: false; data: null; errors: string[] }

/** Validate card content for a format; returns zod issue strings on failure. */
/** Type guard: `v` names a card format this build can validate and render. */
export function isCardFormat(v: unknown): v is CardFormat {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(contentSchemas, v)
}

export function validateCardContent(format: CardFormat, content: unknown): ValidatedContent {
  const schema = contentSchemas[format]
  if (!schema) return { ok: false, data: null, errors: [`unknown format: ${format}`] }
  // Unroll if content is already wrapped in { [format]: payload } (e.g. CardContent)
  const raw =
    content && typeof content === 'object' && format in (content as Record<string, unknown>)
      ? (content as Record<string, unknown>)[format]
      : content
  const result = schema.safeParse(raw)
  if (result.success) {
    return { ok: true, data: { [format]: result.data } as CardContent, errors: [] }
  }
  return {
    ok: false,
    data: null,
    errors: result.error.issues.map((i) => `${i.path.join('.') || format}: ${i.message}`),
  }
}

export * from './cards-text'
