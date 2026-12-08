/**
 * Differential oracle for the spatial palace validators.
 *
 * The zod schemas below are the ones `packages/core/src/spatial/types.ts` used to export, kept here
 * verbatim as the reference implementation. The hand-written validators have to answer the same
 * thing for every input: same defaults, same dropped unknown keys, same issue paths and messages -
 * `apps/web/src/server/handlers/spatial/palace-3d/route.ts` parses a request body with the scene
 * validator through `readJson`, so those messages reach a client. When the last zod import leaves
 * `packages/core/src`, this file and its schemas retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  palace3dSceneSchema,
  spatialLocusSchema,
  spatialVector3Schema,
} from '../src/spatial/types'

const oracleVector3 = z.tuple([z.number(), z.number(), z.number()])

const oracleLocus = z.object({
  id: z.string().min(1),
  cardId: z.number().int().positive().optional(),
  title: z.string().default('Locus Anchor'),
  position: oracleVector3,
  rotationY: z.number().default(0),
  assetType: z
    .enum(['pedestal_plaque', 'wall_canvas', 'holographic_orb'])
    .default('pedestal_plaque'),
  contentPreview: z.string().optional(),
})

const oracleScene = z.object({
  palaceId: z.number().int().positive(),
  title: z.string().min(1),
  environmentArchetype: z
    .enum([
      'roman_villa',
      'modern_gallery',
      'cyber_sanctum',
      'renaissance_library',
      'zen_monastery',
    ])
    .default('roman_villa'),
  cameraStartPos: z.object({
    x: z.number().default(0),
    y: z.number().default(1.6),
    z: z.number().default(5),
    pitch: z.number().default(0),
    yaw: z.number().default(0),
  }),
  loci: z.array(oracleLocus).default([]),
  audioPanningEnabled: z.boolean().default(true),
})

const VECTOR_CASES: { label: string; input: unknown }[] = [
  { label: 'a vector', input: [1, 2, 3] },
  { label: 'fractional and negative', input: [-1.5, 0, 2.25] },
  { label: 'too short', input: [1, 2] },
  { label: 'too long', input: [1, 2, 3, 4] },
  { label: 'empty', input: [] },
  { label: 'bad element', input: [1, 2, 'x'] },
  { label: 'null element', input: [1, null, 3] },
  { label: 'not an array', input: 'x' },
  { label: 'null', input: null },
]

const LOCUS_CASES: { label: string; input: unknown }[] = [
  { label: 'minimal locus takes every default', input: { id: 'locus-1', position: [0, 0, 0] } },
  {
    label: 'every field set',
    input: {
      id: 'locus-1',
      cardId: 7,
      title: 'The arch',
      position: [1, 2, 3],
      rotationY: 1.57,
      assetType: 'wall_canvas',
      contentPreview: 'A card',
    },
  },
  { label: 'unknown keys dropped', input: { id: 'l', position: [0, 0, 0], extra: 1 } },
  { label: 'empty id', input: { id: '', position: [0, 0, 0] } },
  { label: 'missing position', input: { id: 'l' } },
  { label: 'zero card id', input: { id: 'l', position: [0, 0, 0], cardId: 0 } },
  { label: 'fractional card id', input: { id: 'l', position: [0, 0, 0], cardId: 1.5 } },
  { label: 'negative card id', input: { id: 'l', position: [0, 0, 0], cardId: -2 } },
  { label: 'bad asset type', input: { id: 'l', position: [0, 0, 0], assetType: 'statue' } },
  { label: 'title wrong type', input: { id: 'l', position: [0, 0, 0], title: 5 } },
  { label: 'rotation wrong type', input: { id: 'l', position: [0, 0, 0], rotationY: 'x' } },
  { label: 'position not a vector', input: { id: 'l', position: { x: 0 } } },
  { label: 'not an object', input: 3 },
]

const SCENE_CASES: { label: string; input: unknown }[] = [
  {
    label: 'minimal scene takes every default',
    input: { palaceId: 1, title: 'Palace', cameraStartPos: {} },
  },
  {
    label: 'every field set',
    input: {
      palaceId: 12,
      title: 'Palace',
      environmentArchetype: 'zen_monastery',
      cameraStartPos: { x: 1, y: 2, z: 3, pitch: 0.1, yaw: 0.2 },
      loci: [{ id: 'l', position: [0, 0, 0] }],
      audioPanningEnabled: false,
    },
  },
  {
    label: 'unknown keys dropped',
    input: { palaceId: 1, title: 'P', cameraStartPos: { extra: 1 }, extra: 2 },
  },
  { label: 'zero palace id', input: { palaceId: 0, title: 'P', cameraStartPos: {} } },
  { label: 'fractional palace id', input: { palaceId: 1.5, title: 'P', cameraStartPos: {} } },
  { label: 'empty title', input: { palaceId: 1, title: '', cameraStartPos: {} } },
  { label: 'missing camera', input: { palaceId: 1, title: 'P' } },
  {
    label: 'bad archetype',
    input: { palaceId: 1, title: 'P', cameraStartPos: {}, environmentArchetype: 'temple' },
  },
  {
    label: 'camera field wrong type',
    input: { palaceId: 1, title: 'P', cameraStartPos: { y: 'high' } },
  },
  {
    label: 'bad locus inside',
    input: { palaceId: 1, title: 'P', cameraStartPos: {}, loci: [{ id: '', position: [0, 0, 0] }] },
  },
  { label: 'loci not an array', input: { palaceId: 1, title: 'P', cameraStartPos: {}, loci: {} } },
  {
    label: 'audio flag wrong type',
    input: { palaceId: 1, title: 'P', cameraStartPos: {}, audioPanningEnabled: 'yes' },
  },
  { label: 'not an object', input: [] },
]

type IssueLike = { path: readonly PropertyKey[]; message: string }
type Answer = { success: true; data: unknown } | { success: false; issues: IssueLike[] }

interface SchemaLike {
  safeParse(raw: unknown):
    | { success: true; data: unknown }
    | { success: false; error: { issues: readonly IssueLike[] } }
}

interface ValidatorLike extends SchemaLike {
  parse(raw: unknown): unknown
}

const answer = (schema: SchemaLike, input: unknown): Answer => {
  const parsed = schema.safeParse(input)
  return parsed.success
    ? { success: true, data: parsed.data }
    : {
        success: false,
        issues: parsed.error.issues.map((i) => ({ path: [...i.path], message: i.message })),
      }
}

const compare = (
  name: string,
  oracle: SchemaLike,
  ours: ValidatorLike,
  cases: { label: string; input: unknown }[],
) => {
  describe(`${name}: the validator answers what zod answered`, () => {
    for (const { label, input } of cases) {
      it(label, () => {
        expect(answer(ours, input)).toEqual(answer(oracle, input))
      })
    }
  })
}

compare('spatialVector3Schema', oracleVector3, spatialVector3Schema, VECTOR_CASES)
compare('spatialLocusSchema', oracleLocus, spatialLocusSchema, LOCUS_CASES)
compare('palace3dSceneSchema', oracleScene, palace3dSceneSchema, SCENE_CASES)

describe('parse answers the oracle data', () => {
  it('every validator, every valid case', () => {
    const pairs: [string, SchemaLike, ValidatorLike, { label: string; input: unknown }[]][] = [
      ['vector', oracleVector3, spatialVector3Schema, VECTOR_CASES],
      ['locus', oracleLocus, spatialLocusSchema, LOCUS_CASES],
      ['scene', oracleScene, palace3dSceneSchema, SCENE_CASES],
    ]
    for (const [name, oracle, ours, cases] of pairs) {
      for (const { label, input } of cases) {
        const expected = oracle.safeParse(input)
        if (!expected.success) continue
        expect({ name, label, data: ours.parse(input) }).toEqual({
          name,
          label,
          data: expected.data,
        })
      }
    }
  })
})
