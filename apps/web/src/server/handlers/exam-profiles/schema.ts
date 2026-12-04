/**
 * Boundary schemas for the exam profile and sitting routes (rule 5: zod at
 * every boundary). The shape mirrors `ExamProfileConfig` in core; semantic
 * rules (clocks that must add up, bands without gaps) are checked by
 * `validateExamProfile`, and both layers run on save.
 */
import { z } from 'zod'

const sectionCountSchema = z.union([
  z.number().int().min(1).max(500),
  z.object({ min: z.number().int().min(1).max(500), max: z.number().int().min(1).max(500) }),
])

const mixEntrySchema = z.object({
  type: z.string().min(1).max(40),
  weight: z.number().min(0).max(100),
})

const sectionSchema = z.object({
  id: z.string().min(1).max(60),
  nameEn: z.string().max(120),
  nameAr: z.string().max(120),
  count: sectionCountSchema,
  minutes: z.number().int().min(1).max(600).nullable(),
  mix: z.array(mixEntrySchema).max(20),
  lockOnLeave: z.boolean(),
})

const bandSchema = z.object({
  nameEn: z.string().max(80),
  nameAr: z.string().max(80),
  from: z.number().min(0).max(1),
  to: z.number().min(0).max(1),
})

const configSchema = z.object({
  timing: z.object({
    totalMinutes: z.number().int(),
    allowPause: z.boolean(),
    randomSectionOrder: z.boolean(),
  }),
  scoring: z.object({
    pointsPerQuestion: z.number(),
    negativeFraction: z.number(),
    partialCredit: z.enum(['none', 'per_part']),
    sectionWeights: z.record(z.string(), z.number()).nullable(),
    passFraction: z.number().nullable(),
    bands: z.array(bandSchema).max(12),
  }),
  sections: z.array(sectionSchema).max(20),
  offlineAllowed: z.boolean().optional(),
  retake: z
    .discriminatedUnion('kind', [
      z.object({ kind: z.literal('unlimited') }),
      z.object({ kind: z.literal('cooldown'), hours: z.number() }),
      z.object({ kind: z.literal('max_per_day'), perDay: z.number() }),
    ])
    .optional(),
})

/** A profile as the editor submits it. */
export const examProfileDraftSchema = z.object({
  nameEn: z.string().max(120),
  nameAr: z.string().max(120),
  regionTag: z.string().max(60),
  language: z.enum(['en', 'ar']),
  sourceNote: z.string().max(400),
  config: configSchema,
})

/** Create: a blank draft, a copy of a bundled preset, or a duplicate of one profile (ARE-018). */
export const createExamProfileSchema = z.union([
  z.object({ presetId: z.string().min(1) }),
  z.object({ draft: examProfileDraftSchema }),
  z.object({ duplicateId: z.number().int().positive() }),
])

/** Update: the full draft (the editor always sends the whole paper). */
export const updateExamProfileSchema = z.object({ draft: examProfileDraftSchema })

/** Start a sitting from one or more decks. */
export const startAttemptSchema = z.object({
  deckIds: z.array(z.number().int().positive()).min(1).max(20),
  /** Fixed by the caller so a resumed sitting rebuilds the same paper. */
  seed: z.number().int().min(0).max(2_147_483_647).optional(),
  smallPool: z.enum(['scale', 'refuse']).optional(),
  /** Sitting length in minutes; defaults to the profile's total clock. */
  minutes: z.number().int().min(1).max(600).optional(),
})

/** Open a timed drill on one section of a closed sitting (ARE-316, ARE-230). */
export const drillRequestSchema = z.object({
  /** The closed sitting whose section is drilled. */
  fromAttemptId: z.number().int().positive(),
  sectionId: z.string().min(1).max(60),
  /** The learner's own deck choice; the sitting's recorded decks are used when absent. */
  deckIds: z.array(z.number().int().positive()).max(20).optional(),
  /** A clock the learner picked, in whole minutes; the plan's pace is used when absent. */
  minutes: z.number().int().min(1).max(600).optional(),
  seed: z.number().int().min(0).max(2_147_483_647).optional(),
})

/** Save or submit answers. */
export const answersSchema = z.object({
  answers: z
    .array(
      z.object({
        cardId: z.number().int().positive(),
        value: z.union([z.string().max(2000), z.number(), z.null()]),
        savedAtMs: z.number().int().nonnegative(),
        /**
         * When the question first appeared on screen, on the same device clock
         * (ARE-407). Optional: a client that does not record it sends nothing, and
         * the sitting then reports no question times instead of a zero.
         */
        firstSeenAtMs: z.number().int().nonnegative().optional(),
        /** Times the answer was changed after the first save (ARE-409). */
        changes: z.number().int().nonnegative().max(1000).optional(),
      }),
    )
    .max(500),
  /** Diacritics policy used to grade typed answers (ARE-041). */
  diacriticsPolicy: z
    .enum(['strict', 'ignore-diacritics', 'ignore-diacritics-and-hamza'])
    .optional(),
})
