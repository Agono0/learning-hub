/**
 * Schemas for `toulmin-engine` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'

export const toulminNodeTypeSchema = z.enum([
  'claim', // The central assertion or conclusion
  'ground', // Empirical data, observational evidence, measurements
  'warrant', // Inferential rule / bridge legitimizing movement from ground to claim
  'backing', // Secondary theoretical or empirical support validating the warrant
  'qualifier', // Degree of force / modal certainty ('necessarily', 'probably', 'ceteris paribus')
  'rebuttal', // Boundary exceptions, defeaters, counter-conditions where warrant fails
])

export type ToulminNodeType = z.infer<typeof toulminNodeTypeSchema>

export const toulminRelationSchema = z.enum([
  'supports', // Ground supports Claim
  'warrants', // Warrant connects Ground to Claim
  'backs', // Backing strengthens Warrant
  'qualifies', // Qualifier limits Claim
  'rebuts', // Rebuttal challenges Claim or Warrant
])

export type ToulminRelation = z.infer<typeof toulminRelationSchema>

export const toulminNodeSchema = z.object({
  id: z.string().min(1),
  type: toulminNodeTypeSchema,
  text: z.string().min(1),
  authorRole: z.enum(['thesis', 'antithesis', 'learner', 'neutral']).default('neutral'),
  confidence: z.number().min(0).max(1).default(0.8),
  verified: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export type ToulminNode = z.infer<typeof toulminNodeSchema>

export const toulminEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1), // Source node id
  target: z.string().min(1), // Target node id
  relation: toulminRelationSchema,
  strength: z.number().min(0).max(1).default(1.0),
})

export type ToulminEdge = z.infer<typeof toulminEdgeSchema>

export const toulminArgumentGraphSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  primaryClaimId: z.string().min(1),
  nodes: z.array(toulminNodeSchema),
  edges: z.array(toulminEdgeSchema),
  createdAt: z.string().optional(),
})

export type ToulminArgumentGraph = z.infer<typeof toulminArgumentGraphSchema>

// ─── 2. Expanded 12-Fallacy Cognitive Taxonomy ─────────────────────────────

export const expandedFallacySchema = z.enum([
  // Original 6
  'straw_man',
  'ad_hominem',
  'false_dichotomy',
  'circular_reasoning',
  'appeal_to_authority',
  'slippery_slope',
  // Advanced 6
  'post_hoc_ergo_propter_hoc', // Confusing temporal sequence with causation
  'equivocation', // Semantic shift of a crucial term
  'red_herring', // Distraction by tangential irrelevance
  'tu_quoque', // Deflecting via opponent hypocrisy ("you too")
  'no_true_scotsman', // Ad-hoc purity qualification to dodge counterexample
  'hasty_generalization', // Drawing universal conclusions from insufficient sample
])

export type ExpandedFallacy = z.infer<typeof expandedFallacySchema>

export const lakatosTacticSchema = z.enum([
  'monster_barring', // Redefining definitions to exclude the counterexample as an illegitimate monster
  'exception_incorporation', // Narrowing the conjecture's boundary domain to explicitly exclude the exception
  'lemma_incorporation', // Unpacking the hidden lemma presupposed by the proof and embedding it into the theorem
  'heuristic_surrender', // Abandoning the conjecture entirely in light of a lethal global counterexample
])

export type LakatosTactic = z.infer<typeof lakatosTacticSchema>
