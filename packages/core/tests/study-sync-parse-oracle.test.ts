import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  CHUNKS_LIMITS,
  EMPTY_CHUNK_PLAN,
  parseChunkPlan,
  type ChunkPlanState,
} from '../src/study-sync/chunks-state'
import {
  EMPTY_RESURFACE,
  parseResurface,
  RESURFACE_LIMITS,
  type ResurfaceState,
} from '../src/study-sync/resurface-state'
import {
  EMPTY_RESURFACE_NOTES,
  parseResurfaceNotes,
  RESURFACE_NOTES_LIMITS,
} from '../src/study-sync/resurface-notes-state'

// Oracles: the three schemas this change removed, copied verbatim.
const id = z.string().min(1).max(100)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const instant = z.string().max(40)
const pageNo = z.number().int().min(1).max(CHUNKS_LIMITS.pages)

const chunkPlanSchemaOracle = z.object({
  title: z.string().max(CHUNKS_LIMITS.titleChars),
  pageCount: pageNo,
  parts: z
    .array(z.object({ id, name: z.string().max(200), start: pageNo, end: pageNo }))
    .max(CHUNKS_LIMITS.parts),
  done: z
    .array(
      z.object({
        id,
        doneAt: instant.nullable(),
        source: z.enum(['manual', 'auto']).nullable(),
        updatedAt: instant.nullable(),
      }),
    )
    .max(CHUNKS_LIMITS.parts),
  summaries: z
    .array(z.object({ id, text: z.string().max(CHUNKS_LIMITS.textChars).nullable() }))
    .max(CHUNKS_LIMITS.parts),
  highlights: z
    .array(
      z.object({
        id,
        page: z.number().int().min(0).max(CHUNKS_LIMITS.pages),
        text: z.string().max(CHUNKS_LIMITS.textChars),
        createdAt: instant.optional(),
      }),
    )
    .max(CHUNKS_LIMITS.highlights),
  goals: z.array(z.object({ id, name: z.string().max(200), dayKey: day })).max(CHUNKS_LIMITS.parts),
  page: z.number().int().min(1).max(CHUNKS_LIMITS.pages),
})

const resurfaceDayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const rowId = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)

const resurfaceSchemaOracle = z.object({
  rows: z
    .array(
      z.object({
        id: rowId,
        sourceId: rowId,
        text: z.string().max(RESURFACE_LIMITS.textChars),
        strength: z.number().min(0).max(1),
        lastReviewedAt: z.string().max(40).nullable().optional(),
        triaged: z.union([z.literal(0), z.literal(1), z.literal(2)]),
        lastShownOn: resurfaceDayKey.nullable().optional(),
        snoozedUntil: resurfaceDayKey.nullable().optional(),
      }),
    )
    .max(RESURFACE_LIMITS.rows),
  queue: z
    .object({
      day: resurfaceDayKey,
      items: z
        .array(
          z.object({
            id: rowId,
            text: z.string().max(RESURFACE_LIMITS.textChars),
            sourceId: rowId,
            weight: z.number(),
          }),
        )
        .max(RESURFACE_LIMITS.queue),
    })
    .nullable(),
})

const answerSchema = z.object({ excluded: z.boolean(), snoozedUntil: z.number().nullable() })

const resurfaceNotesSchemaOracle = z.object({
  day: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  picks: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        title: z.string().max(500),
        lastOpenedAt: z.number().nullable(),
        reason: z.enum(['recent-link', 'many-links', 'oldest']),
      }),
    )
    .max(RESURFACE_NOTES_LIMITS.picks),
  shown: z
    .array(z.object({ noteId: z.string().min(1).max(64), shownAt: z.number() }))
    .max(RESURFACE_NOTES_LIMITS.shown),
  answers: z
    .record(z.string(), answerSchema)
    .refine((r) => Object.keys(r).length <= RESURFACE_NOTES_LIMITS.answers, {
      message: 'too many standing answers',
    }),
})

const ROW = {
  id: 1,
  sourceId: 2,
  text: 'a line',
  strength: 0.5,
  triaged: 1,
}

const PLAN = {
  ...EMPTY_CHUNK_PLAN,
  parts: [{ id: 'part-1', name: 'One', start: 1, end: 60 }],
  done: [{ id: 'part-1', doneAt: null, source: 'manual', updatedAt: '2026-01-01T00:00:00Z' }],
  summaries: [{ id: 'part-1', text: null }],
  highlights: [{ id: 'h1', page: 3, text: 'note', createdAt: '2026-01-01' }],
  goals: [{ id: 'g1', name: 'Read', dayKey: '2026-01-01' }],
}

const CHUNK_CASES: unknown[] = [
  undefined,
  null,
  'plan',
  [],
  {},
  PLAN,
  { ...PLAN, title: 'x'.repeat(CHUNKS_LIMITS.titleChars + 1) },
  { ...PLAN, pageCount: 0 },
  { ...PLAN, pageCount: 1.5 },
  { ...PLAN, page: CHUNKS_LIMITS.pages + 1 },
  { ...PLAN, parts: [{ id: '', name: 'One', start: 1, end: 2 }] },
  { ...PLAN, parts: [{ id: 'p', name: 'One', start: 0, end: 2 }] },
  { ...PLAN, parts: 'nope' },
  { ...PLAN, done: [{ id: 'part-1', doneAt: null, source: 'robot', updatedAt: null }] },
  { ...PLAN, done: [{ id: 'part-1', source: null }] },
  { ...PLAN, summaries: [{ id: 'part-1', text: 'x'.repeat(CHUNKS_LIMITS.textChars + 1) }] },
  { ...PLAN, highlights: [{ id: 'h1', page: -1, text: 'note' }] },
  { ...PLAN, highlights: [{ id: 'h1', page: 1, text: 'note', createdAt: 'x'.repeat(41) }] },
  { ...PLAN, goals: [{ id: 'g1', name: 'Read', dayKey: '2026-1-1' }] },
  { ...PLAN, goals: [{ id: 'g1', name: 'Read' }] },
  { ...PLAN, unknownKey: 'dropped' },
]

const RESURFACE_CASES: unknown[] = [
  undefined,
  null,
  'state',
  [],
  {},
  { rows: [], queue: null },
  { rows: [ROW], queue: null },
  { rows: [ROW], queue: { day: '2026-01-01', items: [] } },
  {
    rows: [],
    queue: { day: '2026-01-01', items: [{ id: 1, text: 't', sourceId: 2, weight: 1.5 }] },
  },
  { rows: [], queue: { day: '2026-1-1', items: [] } },
  { rows: [], queue: { items: [] } },
  { rows: [], queue: 'later' },
  { rows: [{ ...ROW, strength: 1.5 }], queue: null },
  { rows: [{ ...ROW, strength: -0.1 }], queue: null },
  { rows: [{ ...ROW, strength: 'high' }], queue: null },
  { rows: [{ ...ROW, triaged: 3 }], queue: null },
  { rows: [{ ...ROW, triaged: 'new' }], queue: null },
  { rows: [{ ...ROW, lastReviewedAt: null }], queue: null },
  { rows: [{ ...ROW, lastReviewedAt: 'x'.repeat(41) }], queue: null },
  { rows: [{ ...ROW, lastShownOn: '2026-01-01', snoozedUntil: null }], queue: null },
  { rows: [{ ...ROW, lastShownOn: '2026-1-1' }], queue: null },
  { rows: [{ ...ROW, id: -1 }], queue: null },
  { rows: [{ ...ROW, id: 1.5 }], queue: null },
  { rows: [{ ...ROW, text: 'x'.repeat(RESURFACE_LIMITS.textChars + 1) }], queue: null },
  { rows: [ROW], queue: null, unknownKey: 'dropped' },
]

const NOTES = {
  ...EMPTY_RESURFACE_NOTES,
  day: '2026-01-01',
  picks: [{ id: 'p1', title: 'Note', lastOpenedAt: null, reason: 'oldest' as const }],
  shown: [{ noteId: 'p1', shownAt: 1_700_000_000_000 }],
  answers: { p1: { excluded: false, snoozedUntil: null } },
}

const NOTES_CASES: unknown[] = [
  undefined,
  null,
  'notes',
  [],
  {},
  NOTES,
  { ...NOTES, day: null },
  { ...NOTES, day: '2026-1-1' },
  { ...NOTES, day: 'x'.repeat(20) },
  { ...NOTES, picks: [{ id: 'p1', title: 'Note', lastOpenedAt: null, reason: 'newest' }] },
  { ...NOTES, picks: [{ id: '', title: 'Note', lastOpenedAt: null, reason: 'oldest' }] },
  { ...NOTES, picks: [{ id: 'p1', title: 'x'.repeat(501), lastOpenedAt: null, reason: 'oldest' }] },
  { ...NOTES, shown: [{ noteId: 'p1' }] },
  { ...NOTES, answers: { p1: { excluded: 'no', snoozedUntil: null } } },
  { ...NOTES, answers: { p1: { excluded: true, snoozedUntil: 5 } } },
  { ...NOTES, answers: 'none' },
  { ...NOTES, unknownKey: 'dropped' },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('study-sync parse conversion', () => {
  it.each(CHUNK_CASES.map((v) => [label(v), v] as const))(
    'chunk plan agrees on %s',
    (_l, input) => {
      const mergeable = input !== null && typeof input === 'object' && !Array.isArray(input)
      const oracle = mergeable
        ? chunkPlanSchemaOracle.safeParse({ ...EMPTY_CHUNK_PLAN, ...(input as object) })
        : { success: false as const }
      const ours = parseChunkPlan(input)
      expect(ours === null).toBe(!oracle.success)
      if (oracle.success) expect(ours).toEqual(oracle.data as ChunkPlanState)
    },
  )

  it.each(RESURFACE_CASES.map((v) => [label(v), v] as const))(
    'resurface state agrees on %s',
    (_l, input) => {
      const mergeable = input !== null && typeof input === 'object' && !Array.isArray(input)
      const oracle = mergeable
        ? resurfaceSchemaOracle.safeParse({ ...EMPTY_RESURFACE, ...(input as object) })
        : { success: false as const }
      const ours = parseResurface(input)
      expect(ours === null).toBe(!oracle.success)
      if (oracle.success) expect(ours).toEqual(oracle.data as ResurfaceState)
    },
  )

  it.each(NOTES_CASES.map((v) => [label(v), v] as const))(
    'resurface notes agree on %s',
    (_l, input) => {
      const oracle = resurfaceNotesSchemaOracle.safeParse(input)
      const ours = parseResurfaceNotes(input)
      expect(ours === null).toBe(!oracle.success)
      if (oracle.success) expect(ours).toEqual(oracle.data)
    },
  )

  it('drops unknown keys rather than refusing them, as the schemas did', () => {
    const ours = parseChunkPlan({ ...PLAN, unknownKey: 'dropped' })
    expect(ours).not.toBeNull()
    expect(ours).not.toHaveProperty('unknownKey')
    expect(
      chunkPlanSchemaOracle.parse({ ...EMPTY_CHUNK_PLAN, ...PLAN, unknownKey: 'dropped' }),
    ).toEqual(ours)
  })
})
