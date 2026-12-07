/**
 * What the Chunks screen keeps for a learner: the document, its parts, progress, summaries,
 * highlights and reading plan. One document per learner. The server stores this as one versioned
 * record; the device keeps a cache of it. See `reconcile.ts` for how two copies are joined.
 */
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

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const ID_MAX = 100

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const boundedString = (v: unknown, min: number, max: number): string | null =>
  typeof v === 'string' && v.length >= min && v.length <= max ? v : null

const intInRange = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null

const instant = (v: unknown): string | null => boundedString(v, 0, 40)
const pageNo = (v: unknown): number | null => intInRange(v, 1, CHUNKS_LIMITS.pages)

function boundedList<T>(raw: unknown, max: number, item: (v: unknown) => T | null): T[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null
  const out: T[] = []
  for (const entry of raw) {
    const parsed = item(entry)
    if (parsed === null) return null
    out.push(parsed)
  }
  return out
}

function parsePart(raw: unknown): PageRange | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, ID_MAX)
  const name = boundedString(raw.name, 0, 200)
  const start = pageNo(raw.start)
  const end = pageNo(raw.end)
  return id === null || name === null || start === null || end === null
    ? null
    : { id, name, start, end }
}

/** `null` is a value here, so invalid has to be its own answer: `undefined`. */
const instantOrNull = (v: unknown): string | null | undefined =>
  v === null ? null : (instant(v) ?? undefined)

function parseDone(raw: unknown): PartDone | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, ID_MAX)
  const doneAt = instantOrNull(raw.doneAt)
  const updatedAt = instantOrNull(raw.updatedAt)
  const source = raw.source === null ? null : raw.source
  if (id === null || doneAt === undefined || updatedAt === undefined) return null
  if (source !== null && source !== 'manual' && source !== 'auto') return null
  return { id, doneAt, source, updatedAt }
}

function parseSummary(raw: unknown): PartSummary | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, ID_MAX)
  const text =
    raw.text === null ? null : (boundedString(raw.text, 0, CHUNKS_LIMITS.textChars) ?? undefined)
  if (id === null || text === undefined) return null
  return { id, text }
}

function parseHighlight(raw: unknown): PartHighlight | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, ID_MAX)
  const page = intInRange(raw.page, 0, CHUNKS_LIMITS.pages)
  const text = boundedString(raw.text, 0, CHUNKS_LIMITS.textChars)
  if (id === null || page === null || text === null) return null
  const highlight: PartHighlight = { id, page, text }
  if (raw.createdAt !== undefined) {
    const createdAt = instant(raw.createdAt)
    if (createdAt === null) return null
    highlight.createdAt = createdAt
  }
  return highlight
}

function parseGoal(raw: unknown): PartGoal | null {
  if (!isObject(raw)) return null
  const id = boundedString(raw.id, 1, ID_MAX)
  const name = boundedString(raw.name, 0, 200)
  const dayKey = raw.dayKey
  if (id === null || name === null) return null
  if (typeof dayKey !== 'string' || !DAY_KEY.test(dayKey)) return null
  return { id, name, dayKey }
}

/**
 * What a cache or a stored row holds, as a plan, or null when it is not one.
 * Non-strict like the schema it replaced: unknown keys are dropped, not refused.
 */
export function parseChunkPlanState(raw: unknown): ChunkPlanState | null {
  if (!isObject(raw)) return null
  const title = boundedString(raw.title, 0, CHUNKS_LIMITS.titleChars)
  const pageCount = pageNo(raw.pageCount)
  const page = pageNo(raw.page)
  if (title === null || pageCount === null || page === null) return null
  const parts = boundedList(raw.parts, CHUNKS_LIMITS.parts, parsePart)
  const done = boundedList(raw.done, CHUNKS_LIMITS.parts, parseDone)
  const summaries = boundedList(raw.summaries, CHUNKS_LIMITS.parts, parseSummary)
  const highlights = boundedList(raw.highlights, CHUNKS_LIMITS.highlights, parseHighlight)
  const goals = boundedList(raw.goals, CHUNKS_LIMITS.parts, parseGoal)
  if (!parts || !done || !summaries || !highlights || !goals) return null
  return { title, pageCount, parts, done, summaries, highlights, goals, page }
}

/** Parse what a cache or a stored row holds into a plan, or null when it is not one. */
export function parseChunkPlan(raw: unknown): ChunkPlanState | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  return parseChunkPlanState({ ...EMPTY_CHUNK_PLAN, ...(raw as object) })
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
