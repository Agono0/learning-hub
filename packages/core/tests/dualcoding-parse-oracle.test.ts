import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { dualCodeItemSchema, dualCodingAnalysisSchema, dualCodingModalitySchema } from '../src/dualcoding'

/**
 * The oracle: the schemas this module used to export, kept verbatim, put through the same inputs as
 * the validators that replaced them. Acceptance must match, the fields a refusal names must match in
 * order, and an accepted input must parse to a deep-equal object - which is what proves the two
 * default fills still fill.
 */
const oracleModality = z.enum([
  'sketch_diagram',
  'spatial_map',
  'sensory_metaphor',
  'concrete_exemplar',
])

const oracleItem = z.object({
  id: z.string().min(1),
  cardId: z.number().int().positive().optional(),
  verbalText: z.string().min(1),
  visualAnchor: z.string().min(1),
  modality: oracleModality,
  spatialCoordinates: z
    .object({
      x: z.number(),
      y: z.number(),
      z: z.number().optional(),
    })
    .optional(),
  verbalRetention: z.number().min(0).max(1).default(0.7),
  visualRetention: z.number().min(0).max(1).default(0.75),
  createdAt: z.string().datetime().optional(),
})

const oracleAnalysis = z.object({
  cardId: z.number().int().positive().optional(),
  isDualCoded: z.boolean(),
  verbalRetention: z.number().min(0).max(1),
  visualRetention: z.number().min(0).max(1),
  compositeRetention: z.number().min(0).max(1),
  forgettingReductionFactor: z.number().positive(),
  recommendedModality: oracleModality,
  visualPromptSuggestion: z.string(),
})

const baseItem = {
  id: 'dc-1',
  cardId: 101,
  verbalText: 'The citric acid cycle generates ATP through oxidative phosphorylation.',
  visualAnchor: 'Three-stage circular diagram of the mitochondrial matrix.',
  modality: 'sketch_diagram' as const,
}

const itemCases: { name: string; input: unknown }[] = [
  { name: 'a complete item', input: { ...baseItem, verbalRetention: 0.72, visualRetention: 0.85 } },
  { name: 'an item with no retention fields, which fills both', input: baseItem },
  { name: 'an item with coordinates and a depth', input: { ...baseItem, spatialCoordinates: { x: 120, y: 340, z: 0 } } },
  { name: 'an item with coordinates and no depth', input: { ...baseItem, spatialCoordinates: { x: 120, y: 340 } } },
  { name: 'an item with a UTC timestamp', input: { ...baseItem, createdAt: '2026-12-08T00:00:00.000Z' } },
  { name: 'an item with an unknown key', input: { ...baseItem, extra: 'dropped' } },
  { name: 'an item with an empty id', input: { ...baseItem, id: '' } },
  { name: 'an item with a non-string id', input: { ...baseItem, id: 7 } },
  { name: 'an item with no verbal text', input: { id: 'dc-1', visualAnchor: 'x', modality: 'sketch_diagram' } },
  { name: 'an item with an unknown modality', input: { ...baseItem, modality: 'mime' } },
  { name: 'an item with retention above one', input: { ...baseItem, verbalRetention: 1.5 } },
  { name: 'an item with retention below zero', input: { ...baseItem, visualRetention: -0.1 } },
  { name: 'an item with a fractional cardId', input: { ...baseItem, cardId: 1.5 } },
  { name: 'an item with a zero cardId', input: { ...baseItem, cardId: 0 } },
  { name: 'an item with a string coordinate', input: { ...baseItem, spatialCoordinates: { x: '120', y: 340 } } },
  { name: 'an item with a date that is not a timestamp', input: { ...baseItem, createdAt: '2026-12-08' } },
  { name: 'an item that is not an object', input: 'dc-1' },
]

const analysis = {
  cardId: 101,
  isDualCoded: true,
  verbalRetention: 0.7,
  visualRetention: 0.8,
  compositeRetention: 0.94,
  forgettingReductionFactor: 5,
  recommendedModality: 'spatial_map' as const,
  visualPromptSuggestion: 'Draw the cycle as three stages.',
}

const analysisCases: { name: string; input: unknown }[] = [
  { name: 'a complete analysis', input: analysis },
  { name: 'an analysis without a cardId', input: { ...analysis, cardId: undefined } },
  { name: 'an analysis missing a field', input: { ...analysis, compositeRetention: undefined } },
  { name: 'an analysis with a zero reduction factor', input: { ...analysis, forgettingReductionFactor: 0 } },
  { name: 'an analysis with a non-boolean flag', input: { ...analysis, isDualCoded: 'yes' } },
]

function pathsOf(issues: { path: (string | number)[] }[]): string {
  return issues.map((issue) => issue.path.join('.')).join('|')
}

describe('dualcoding schemas: the validators against the zod schemas they replaced', () => {
  it('agrees on the modality enum', () => {
    for (const value of ['sketch_diagram', 'spatial_map', 'sensory_metaphor', 'concrete_exemplar', 'mime', '']) {
      const oracle = oracleModality.safeParse(value)
      const current = dualCodingModalitySchema.safeParse(value)
      expect(current.success, value).toBe(oracle.success)
      if (oracle.success && current.success) expect(current.data).toBe(oracle.data)
    }
    expect(dualCodingModalitySchema.options).toEqual(oracleModality.options)
  })

  it('agrees on every item case', () => {
    for (const { name, input } of itemCases) {
      const oracle = oracleItem.safeParse(input)
      const current = dualCodeItemSchema.safeParse(input)
      expect(current.success, name).toBe(oracle.success)
      if (oracle.success && current.success) {
        expect(current.data, name).toEqual(oracle.data)
      } else if (!oracle.success && !current.success) {
        expect(pathsOf(current.error.issues), name).toBe(pathsOf(oracle.error.issues))
      }
    }
  })

  it('agrees on every analysis case', () => {
    for (const { name, input } of analysisCases) {
      const oracle = oracleAnalysis.safeParse(input)
      const current = dualCodingAnalysisSchema.safeParse(input)
      expect(current.success, name).toBe(oracle.success)
      if (oracle.success && current.success) {
        expect(current.data, name).toEqual(oracle.data)
      } else if (!oracle.success && !current.success) {
        expect(pathsOf(current.error.issues), name).toBe(pathsOf(oracle.error.issues))
      }
    }
  })

  it('throws where the schema throws', () => {
    expect(() => dualCodeItemSchema.parse({ id: '' })).toThrow()
    expect(dualCodeItemSchema.parse(baseItem).verbalRetention).toBe(0.7)
  })
})
