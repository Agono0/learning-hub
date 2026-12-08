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

/**
 * One validator issue in a form a reader can word (#7903): the code decides the sentence, `params`
 * fills it, and `message` is the validator's own English so an uncovered code still says something
 * true instead of rendering a raw key. `path` is machine text (`basic.front`), never prose.
 */
export interface CardIssue {
  path: string
  code: string
  params?: Record<string, string | number>
  message: string
}

/**
 * The issue codes this validator emits and a reader's catalog is expected to word. Both spellings of
 * the renamed string and enum codes are listed so the set holds across a zod upgrade; the enumeration
 * test fails when a payload produces a code that is not here, which is the only thing standing between
 * a zod release and English text in an Arabic screen.
 */
export const CARD_ISSUE_CODES = [
  'custom',
  'invalid_enum_value',
  'invalid_format',
  'invalid_string',
  'invalid_type',
  'invalid_union',
  'invalid_value',
  'too_big',
  'too_small',
  'unknown_format',
] as const

/** The param fields a sentence can use, copied only when the issue carries them. */
const ISSUE_PARAM_KEYS = [
  'minimum',
  'maximum',
  'expected',
  'received',
  'inclusive',
  'format',
  'validation',
  'options',
] as const

function issueParams(issue: object): Record<string, string | number> | undefined {
  const bag = issue as Record<string, unknown>
  const out: Record<string, string | number> = {}
  for (const key of ISSUE_PARAM_KEYS) {
    const value = bag[key]
    if (typeof value === 'string' || typeof value === 'number') out[key] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}

function issueCode(issue: object): string {
  const code = (issue as { code?: unknown }).code
  return typeof code === 'string' ? code : 'unknown_format'
}

function issueMessage(issue: object, format: string): string {
  const bag = issue as { path?: unknown; message?: unknown }
  const path = Array.isArray(bag.path) ? bag.path.join('.') : ''
  const message = typeof bag.message === 'string' ? bag.message : 'invalid'
  return `${path || format}: ${message}`
}

/** Result of card-content validation (wrapped CardContent, issue strings and the same issues keyed). */
export type ValidatedContent =
  | { ok: true; data: CardContent; errors: []; issues: [] }
  | { ok: false; data: null; errors: string[]; issues: CardIssue[] }

/** Validate card content for a format; returns zod issue strings on failure. */
/** Type guard: `v` names a card format this build can validate and render. */
export function isCardFormat(v: unknown): v is CardFormat {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(contentSchemas, v)
}

export function validateCardContent(format: CardFormat, content: unknown): ValidatedContent {
  const schema = contentSchemas[format]
  if (!schema) {
    return {
      ok: false,
      data: null,
      errors: [`unknown format: ${format}`],
      issues: [
        {
          path: '',
          code: 'unknown_format',
          params: { format },
          message: `unknown format: ${format}`,
        },
      ],
    }
  }
  // Unroll if content is already wrapped in { [format]: payload } (e.g. CardContent)
  const raw =
    content && typeof content === 'object' && format in (content as Record<string, unknown>)
      ? (content as Record<string, unknown>)[format]
      : content
  const result = schema.safeParse(raw)
  if (result.success) {
    return { ok: true, data: { [format]: result.data } as CardContent, errors: [], issues: [] }
  }
  return {
    ok: false,
    data: null,
    errors: result.error.issues.map((i) => issueMessage(i, format)),
    issues: result.error.issues.map((i) => ({
      path: i.path.join('.'),
      code: issueCode(i),
      params: issueParams(i),
      message: issueMessage(i, format),
    })),
  }
}

export * from './cards-text'
