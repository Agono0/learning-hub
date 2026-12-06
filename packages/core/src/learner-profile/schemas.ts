/**
 * Learner-profile schemas, split out of `./index` so that importing the
 * profile logic (presets, deriveProfile, applyProfile) does not pull zod into
 * the bundle of every route that touches it. Validate with these; compute with
 * `./index`.
 */
import { z } from 'zod'

// ── Traits ──────────────────────────────────────────────────────────────────

/** Chronotype in the standard morningness/eveningness sense (Horne & Östberg 1976). */
export const learnerChronotypeSchema = z.enum(['lark', 'intermediate', 'owl'])
export type ProfileChronotype = z.infer<typeof learnerChronotypeSchema>

/** How attention behaves across a block: one long dive, short bursts, or day-dependent. */
export const attentionStyleSchema = z.enum(['sustained', 'sprints', 'variable'])
export type AttentionStyle = z.infer<typeof attentionStyleSchema>

/** What the learner is optimizing for right now. */
export const goalHorizonSchema = z.enum(['exam', 'skill', 'lifelong'])
export type GoalHorizon = z.infer<typeof goalHorizonSchema>

/** Continuous trait, 0..1, derived from questionnaire weights. */
const trait01 = z.number().min(0).max(1)

export const learnerTraitsSchema = z.object({
  chronotype: learnerChronotypeSchema,
  attentionStyle: attentionStyleSchema,
  goalHorizon: goalHorizonSchema,
  /** Appetite for hard material: 0 = hard cards demotivate, 1 = hard cards are the point. */
  challengeAppetite: trait01,
  /** Need for explicit structure/scheduling: 0 = improvise, 1 = minute-by-minute plan. */
  structureNeed: trait01,
  /** Novelty drive: 0 = same routine comforts, 1 = routine drains. */
  noveltySeeking: trait01,
})
export type LearnerTraits = z.infer<typeof learnerTraitsSchema>

// ── Profile ─────────────────────────────────────────────────────────────────

export const learnerArchetypeSchema = z.enum([
  'steady',
  'sprinter',
  'marathoner',
  'explorer',
  'architect',
  'owl',
  'lark',
])
export type LearnerArchetype = z.infer<typeof learnerArchetypeSchema>

/** The knob values the profile recommended, as applied (kept for the undo banner + Settings display). */
export const appliedKnobsSchema = z.record(z.string(), z.union([z.number(), z.string()]))
export type AppliedKnobs = z.infer<typeof appliedKnobsSchema>

export const learnerProfileSchema = z.object({
  /** Profile-shape version; bump when trait semantics change so old rows can migrate. */
  version: z.literal(1),
  /** Which preset produced this profile, when one did. */
  presetId: z.string().optional(),
  archetypeId: learnerArchetypeSchema,
  archetypeLabel: z.string().min(1),
  traits: learnerTraitsSchema,
  /** Preferred block length in minutes (10–90); feeds sessionMinutes. */
  sessionLengthPref: z.number().int().min(10).max(90),
  /** Knob snapshot as applied by `applyProfile` — display + undo only, never re-read as truth. */
  appliedKnobs: appliedKnobsSchema,
  createdAt: z.string().min(1),
})
export type LearnerProfile = z.infer<typeof learnerProfileSchema>

/** Answers keyed by question id → option id. */
export const profileAnswersSchema = z.record(z.string(), z.string().min(1))
export type ProfileAnswers = z.infer<typeof profileAnswersSchema>
