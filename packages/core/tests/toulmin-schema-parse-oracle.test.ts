import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  parseToulminArgumentGraph,
  validateToulminArgumentGraph,
} from '../src/dialectic/toulmin-engine.schema'

// Oracle: the zod definitions this change removed, copied verbatim.
const toulminNodeTypeSchemaOracle = z.enum([
  'claim',
  'ground',
  'warrant',
  'backing',
  'qualifier',
  'rebuttal',
])
const toulminRelationSchemaOracle = z.enum([
  'supports',
  'warrants',
  'backs',
  'qualifies',
  'rebuts',
])
const toulminNodeSchemaOracle = z.object({
  id: z.string().min(1),
  type: toulminNodeTypeSchemaOracle,
  text: z.string().min(1),
  authorRole: z.enum(['thesis', 'antithesis', 'learner', 'neutral']).default('neutral'),
  confidence: z.number().min(0).max(1).default(0.8),
  verified: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).optional(),
})
const toulminEdgeSchemaOracle = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  relation: toulminRelationSchemaOracle,
  strength: z.number().min(0).max(1).default(1.0),
})
const toulminArgumentGraphSchemaOracle = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  primaryClaimId: z.string().min(1),
  nodes: z.array(toulminNodeSchemaOracle),
  edges: z.array(toulminEdgeSchemaOracle),
  createdAt: z.string().optional(),
})

const node = (patch: Record<string, unknown> = {}): unknown => ({
  id: 'n1',
  type: 'claim',
  text: 't',
  ...patch,
})
const edge = (patch: Record<string, unknown> = {}): unknown => ({
  id: 'e1',
  source: 'n1',
  target: 'n2',
  relation: 'supports',
  ...patch,
})
const graph = (patch: Record<string, unknown> = {}): unknown => ({
  id: 'g',
  topic: 't',
  primaryClaimId: 'n1',
  nodes: [node()],
  edges: [edge()],
  ...patch,
})

const CASES: unknown[] = [
  graph(),
  graph({ createdAt: '2026-01-01' }),
  graph({ createdAt: 5 }),
  'x',
  null,
  {},
  graph({ id: '' }),
  graph({ topic: 3 }),
  graph({ nodes: {} }),
  graph({ nodes: undefined }),
  graph({ nodes: ['x'] }),
  graph({ nodes: [node({ type: 'nope' })] }),
  graph({ nodes: [{ id: 'n1', text: 't' }] }),
  graph({ nodes: [node({ confidence: 1.5 })] }),
  graph({ nodes: [node({ confidence: -0.1 })] }),
  graph({ nodes: [node({ confidence: '0.5' })] }),
  graph({ nodes: [node({ confidence: null })] }),
  graph({ nodes: [node({ confidence: NaN })] }),
  graph({ nodes: [node({ verified: 'yes' })] }),
  graph({ nodes: [node({ authorRole: 'other' })] }),
  graph({ nodes: [node({ metadata: [] })] }),
  graph({ nodes: [node({ metadata: null })] }),
  graph({ nodes: [node({ metadata: { a: 1, b: null } })] }),
  graph({ nodes: [node({ x: 1 })] }),
  graph({ edges: [edge({ relation: 'x' })] }),
  graph({ edges: [edge({ strength: 2 })] }),
  graph({ edges: [edge({ strength: -1 })] }),
  graph({ edges: [{ id: 'e1', target: 'n2', relation: 'supports' }] }),
  graph({ edges: [edge({ x: 1 })] }),
  {
    id: '',
    topic: 3,
    primaryClaimId: '',
    nodes: [node({ confidence: 9 })],
    edges: [edge({ strength: -1 })],
  },
  {
    id: 'g',
    topic: 't',
    primaryClaimId: 'n1',
    nodes: [{ id: 'n', type: 'claim', text: 'x' }],
    edges: [{ id: 'e', source: 'a', target: 'b', relation: 'backs' }],
  },
]

describe('toulminArgumentGraphSchema conversion', () => {
  it.each(CASES.map((c, i) => [`case ${i}: ${JSON.stringify(c) ?? String(c)}`, c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = toulminArgumentGraphSchemaOracle.safeParse(input)
      const ours = validateToulminArgumentGraph(input)
      expect('issues' in ours).toBe(!oracle.success)
      if (oracle.success) {
        expect(ours).toEqual({ data: oracle.data })
      } else {
        const issues = (ours as { issues: { path: (string | number)[]; message: string }[] }).issues
        expect(issues.map((i) => ({ path: i.path, message: i.message }))).toEqual(
          oracle.error.issues.map((i) => ({ path: i.path, message: i.message })),
        )
      }
    },
  )

  it('keeps the defaults for authorRole, confidence, verified and strength', () => {
    expect(validateToulminArgumentGraph(graph())).toEqual({
      data: {
        id: 'g',
        topic: 't',
        primaryClaimId: 'n1',
        nodes: [
          {
            id: 'n1',
            type: 'claim',
            text: 't',
            authorRole: 'neutral',
            confidence: 0.8,
            verified: false,
          },
        ],
        edges: [{ id: 'e1', source: 'n1', target: 'n2', relation: 'supports', strength: 1 }],
      },
    })
  })

  it('throws from parseToulminArgumentGraph with the failing paths', () => {
    expect(parseToulminArgumentGraph(graph()).id).toBe('g')
    expect(() => parseToulminArgumentGraph(graph({ id: '' }))).toThrow(
      /id: Too small: expected string to have >=1 characters/,
    )
  })
})
