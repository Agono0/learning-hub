/**
 * What the Chunks screen keeps for a learner: the document, its parts, progress, summaries,
 * highlights and reading plan. One document per learner. The server stores this as one versioned
 * record; the device keeps a cache of it. See `reconcile.ts` for how two copies are joined.
 */
import { z } from 'zod'
import { mergeDone, type PartDone } from '../chunks/done'
import type { PageRange } from '../chunks/split'
import type { PartGoal } from '../chunks/schedule'
import type { PartHighlight } from '../chunks/highlights'
import type { PartSummary } from '../chunks/summary'
import { reconcile, type ReconcileRules } from './reconcile'

/** Largest plan the server will store, in parts and in entries. Bounds the row, not the learner. */
export const CHUNKS_LIMITS = {
  parts: 500,
  highlights: 5000,
  textChars: 5000,
  titleChars: 300,
  pages: 100_000,
} as const

export interface ChunkPlanState {
  title: string
  pageCount: number
  parts: PageRange[]
  done: PartDone[]
  summaries: PartSummary[]
  highlights: PartHighlight[]
  goals: PartGoal[]
  page: number
}

export const EMPTY_CHUNK_PLAN: Readonly<ChunkPlanState> = Object.freeze({
  title: 'Untitled document',
  pageCount: 120,
  parts: [],
  done: [],
  summaries: [],
  highlights: [],
  goals: [],
  page: 1,
})

const id = z.string().min(1).max(100)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const instant = z.string().max(40)
const pageNo = z.number().int().min(1).max(CHUNKS_LIMITS.pages)

export const chunkPlanSchema: z.ZodType<ChunkPlanState> = z.object({
  title: z.string().max(CHUNKS_LIMITS.titleChars),
  pageCount: pageNo,
  parts: z
    .array(
      z.object({
        id,
        name: z.string().max(200),
        start: pageNo,
        end: pageNo,
      }),
    )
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

/** Parse what a cache or a stored row holds into a plan, or null when it is not one. */
export function parseChunkPlan(raw: unknown): ChunkPlanState | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const parsed = chunkPlanSchema.safeParse({ ...EMPTY_CHUNK_PLAN, ...(raw as object) })
  return parsed.success ? parsed.data : null
}

const RULES: ReconcileRules<ChunkPlanState> = {
  title: { kind: 'value' },
  pageCount: { kind: 'value' },
  // The cut is one decision: parts from two cuts are never mixed.
  parts: { kind: 'value' },
  // Later change wins per part, undo included (core's own rule for two devices, one part).
  done: { kind: 'list', idOf: (e) => e.id, resolve: (a, b) => mergeDone([a], [b])[0]! },
  summaries: { kind: 'list', idOf: (e) => e.id },
  highlights: { kind: 'list', idOf: (e) => e.id },
  goals: { kind: 'list', idOf: (e) => e.id },
  page: { kind: 'value' },
}

/** Join this device's plan with the server's, given the last state the server confirmed here. */
export function reconcileChunkPlan(
  base: ChunkPlanState | null,
  local: ChunkPlanState,
  server: ChunkPlanState,
) {
  const result = reconcile(base ?? { ...EMPTY_CHUNK_PLAN }, local, server, RULES)
  // Entries that belong to a part no longer in the plan are dropped: a re-cut on one device must
  // not leave the other device's done marks pointing at parts that do not exist.
  const ids = new Set(result.merged.parts.map((p) => p.id))
  const merged: ChunkPlanState = {
    ...result.merged,
    done: result.merged.done.filter((e) => ids.has(e.id)),
    summaries: result.merged.summaries.filter((e) => ids.has(e.id)),
    goals: result.merged.goals.filter((e) => ids.has(e.id)),
  }
  return {
    ...result,
    merged,
    needsWrite: JSON.stringify(sortKeys(merged)) !== JSON.stringify(sortKeys(server)),
    changedLocal: JSON.stringify(sortKeys(merged)) !== JSON.stringify(sortKeys(local)),
  }
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, x]) => [k, sortKeys(x)]),
    )
  return v
}
