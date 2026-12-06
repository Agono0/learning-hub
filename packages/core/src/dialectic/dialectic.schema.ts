/**
 * Schemas for `index` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'

export const logicalFallacySchema = z.enum([
  'straw_man',
  'ad_hominem',
  'false_dichotomy',
  'circular_reasoning',
  'appeal_to_authority',
  'slippery_slope',
])

export type LogicalFallacy = z.infer<typeof logicalFallacySchema>

export const debateTurnSchema = z.object({
  id: z.string().min(1),
  speaker: z.enum(['thesis_agent', 'antithesis_agent', 'human_judge']),
  speakerName: z.string(),
  // Trimmed like the request path's topic and role fields (DIA-506): a turn of
  // spaces only is no longer accepted.
  argumentText: z.string().trim().min(1),
  fallaciesFlagged: z.array(logicalFallacySchema).default([]),
  timestamp: z.string(),
})

export type DebateTurn = z.infer<typeof debateTurnSchema>

export const debateTopicSchema = z.object({
  topic: z.string().min(1),
  domain: z.string().default('General'),
  thesisRole: z.string(),
  thesisStatement: z.string(),
  antithesisRole: z.string(),
  antithesisStatement: z.string(),
  coreConcepts: z.array(z.string()).default([]),
})

export type DebateTopic = z.infer<typeof debateTopicSchema>
