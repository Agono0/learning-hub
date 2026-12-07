/**
 * Session history: a bounded archive of finished or stopped sessions.
 *
 * Every score here was typed in by the learner, so each step carries a
 * `source` of "self-reported". The field exists so a future graded source
 * (a review, a quiz) can be told apart from typed-in numbers instead of being
 * averaged together silently. Pure functions, JSON in and out, no clock: the
 * caller supplies timestamps and ids.
 */
import { BLUEPRINT_LIMITS, type Blueprint } from './schema'
import { roundsFor, summarizeSession, type BlueprintSession } from './runtime'

/** Most entries a history keeps (oldest are dropped first). */
export const MAX_HISTORY_ENTRIES = 200

/** Where a score came from. Only learner-typed scores exist today. */
export const SCORE_SOURCES = ['self-reported'] as const
/** One of {@link SCORE_SOURCES}. */
export type ScoreSource = (typeof SCORE_SOURCES)[number]

/** One validation problem, shaped like a schema-library issue so callers keep their reads. */
export interface HistoryIssue {
  path: (string | number)[]
  message: string
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

const typeIssue = (expected: string, raw: unknown, path: (string | number)[]): HistoryIssue => ({
  path,
  message: `Expected ${expected}, received ${describe(raw)}`,
})

/** A bounded string, or an issue naming the bound that failed. */
function boundedString(
  raw: unknown,
  path: (string | number)[],
  min: number,
  max: number,
): { data: string } | { issues: HistoryIssue[] } {
  if (typeof raw !== 'string') return { issues: [typeIssue('string', raw, path)] }
  if (raw.length < min) {
    return { issues: [{ path, message: `String must contain at least ${min} character(s)` }] }
  }
  if (raw.length > max) {
    return { issues: [{ path, message: `String must contain at most ${max} character(s)` }] }
  }
  return { data: raw }
}

/** A whole number in a range, or an issue naming the bound that failed. */
function boundedInteger(
  raw: unknown,
  path: (string | number)[],
  min: number,
  max: number,
): { data: number } | { issues: HistoryIssue[] } {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return { issues: [typeIssue('number', raw, path)] }
  }
  if (!Number.isInteger(raw))
    return { issues: [{ path, message: 'Expected integer, received float' }] }
  if (raw < min) {
    return { issues: [{ path, message: `Number must be greater than or equal to ${min}` }] }
  }
  if (raw > max) {
    return { issues: [{ path, message: `Number must be less than or equal to ${max}` }] }
  }
  return { data: raw }
}

/** A percentage, 0 to 100. Was the shared `pct` zod schema. */
function percentage(
  raw: unknown,
  path: (string | number)[],
): { data: number } | { issues: HistoryIssue[] } {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return { issues: [typeIssue('number', raw, path)] }
  }
  if (raw < 0) {
    return { issues: [{ path, message: 'Number must be greater than or equal to 0' }] }
  }
  if (raw > 100) {
    return { issues: [{ path, message: 'Number must be less than or equal to 100' }] }
  }
  return { data: raw }
}

/** The one enum value a score source may take today. */
function scoreSource(
  raw: unknown,
  path: (string | number)[],
): { data: ScoreSource } | { issues: HistoryIssue[] } {
  if (typeof raw === 'string' && (SCORE_SOURCES as readonly string[]).includes(raw)) {
    return { data: raw as ScoreSource }
  }
  return {
    issues: [
      { path, message: `Invalid enum value. Expected 'self-reported', received ${describe(raw)}` },
    ],
  }
}

const HISTORY_STEP_KEYS = [
  'phaseId',
  'title',
  'round',
  'rounds',
  'score',
  'confidence',
  'skipped',
  'at',
  'source',
] as const

const HISTORY_ENTRY_KEYS = [
  'id',
  'blueprintId',
  'blueprintVersion',
  'blueprintName',
  'endedAt',
  'status',
  'endReason',
  'params',
  'steps',
  'scoreAverage',
  'scoreCount',
  'skipped',
] as const

/** Both objects were `.strict()`, so an unknown key rejects rather than being dropped. */
function unknownKeyIssues(
  raw: Record<string, unknown>,
  allowed: readonly string[],
): HistoryIssue[] {
  const extra = Object.keys(raw).filter((key) => !allowed.includes(key))
  if (extra.length === 0) return []
  return [
    {
      path: [],
      message: `Unrecognized key(s) in object: ${extra.map((k) => `'${k}'`).join(', ')}`,
    },
  ]
}

/** One archived step (a phase round). */
export interface HistoryStep {
  phaseId: string
  title: string
  round: number
  rounds: number
  score?: number
  confidence?: number
  skipped?: boolean
  at?: string
  /** Present on every step that has a score. */
  source?: ScoreSource
}

/**
 * Validate one archived step. Was `historyStepSchema`, which was `.strict()`: an unknown key
 * rejects the object rather than being dropped, and that is kept.
 */
export function validateHistoryStep(
  raw: unknown,
): { data: HistoryStep } | { issues: HistoryIssue[] } {
  if (!isPlainObject(raw)) return { issues: [typeIssue('object', raw, [])] }
  const issues: HistoryIssue[] = unknownKeyIssues(raw, HISTORY_STEP_KEYS)
  const push = (result: { data?: unknown; issues?: readonly HistoryIssue[] }) => {
    if (result.issues) issues.push(...result.issues)
  }

  const phaseId = boundedString(raw.phaseId, ['phaseId'], 1, 48)
  push(phaseId)
  const title = boundedString(raw.title, ['title'], 1, 80)
  push(title)
  const round = boundedInteger(raw.round, ['round'], 1, BLUEPRINT_LIMITS.maxRepeat)
  push(round)
  const rounds = boundedInteger(raw.rounds, ['rounds'], 1, BLUEPRINT_LIMITS.maxRepeat)
  push(rounds)

  const optional: Partial<HistoryStep> = {}
  if (raw.score !== undefined) {
    const score = percentage(raw.score, ['score'])
    push(score)
    if ('data' in score) optional.score = score.data
  }
  if (raw.confidence !== undefined) {
    const confidence = percentage(raw.confidence, ['confidence'])
    push(confidence)
    if ('data' in confidence) optional.confidence = confidence.data
  }
  if (raw.skipped !== undefined) {
    if (typeof raw.skipped !== 'boolean')
      issues.push(typeIssue('boolean', raw.skipped, ['skipped']))
    else optional.skipped = raw.skipped
  }
  if (raw.at !== undefined) {
    const at = boundedString(raw.at, ['at'], 0, 40)
    push(at)
    if ('data' in at) optional.at = at.data
  }
  if (raw.source !== undefined) {
    const source = scoreSource(raw.source, ['source'])
    push(source)
    if ('data' in source) optional.source = source.data
  }

  if (issues.length > 0) return { issues }
  return {
    data: {
      phaseId: (phaseId as { data: string }).data,
      title: (title as { data: string }).data,
      round: (round as { data: number }).data,
      rounds: (rounds as { data: number }).data,
      ...optional,
    },
  }
}

/** One archived session. */
export interface HistoryEntry {
  id: string
  blueprintId: string
  blueprintVersion: string
  blueprintName: string
  endedAt: string
  status: 'finished' | 'aborted'
  endReason: 'finished' | 'aborted' | 'step-limit'
  params: Record<string, number | string | boolean>
  steps: HistoryStep[]
  scoreAverage: number | null
  scoreCount: number
  skipped: number
}

/**
 * Validate one archived session. Was `historyEntrySchema`, which was `.strict()` as well, and
 * whose `params` had three rules at once: a key of at most 48 characters, a value that is a
 * finite number, a string of at most 60, or a boolean, and at most `BLUEPRINT_LIMITS.maxParams`
 * entries in all.
 */
export function validateHistoryEntry(
  raw: unknown,
): { data: HistoryEntry } | { issues: HistoryIssue[] } {
  if (!isPlainObject(raw)) return { issues: [typeIssue('object', raw, [])] }
  const issues: HistoryIssue[] = unknownKeyIssues(raw, HISTORY_ENTRY_KEYS)
  const push = (result: { data?: unknown; issues?: readonly HistoryIssue[] }) => {
    if (result.issues) issues.push(...result.issues)
  }

  const id = boundedString(raw.id, ['id'], 1, 64)
  push(id)
  const blueprintId = boundedString(raw.blueprintId, ['blueprintId'], 1, 48)
  push(blueprintId)
  const blueprintVersion = boundedString(raw.blueprintVersion, ['blueprintVersion'], 1, 20)
  push(blueprintVersion)
  const blueprintName = boundedString(raw.blueprintName, ['blueprintName'], 1, 60)
  push(blueprintName)
  const endedAt = boundedString(raw.endedAt, ['endedAt'], 1, 40)
  push(endedAt)

  const statuses = ['finished', 'aborted'] as const
  if (typeof raw.status !== 'string' || !(statuses as readonly string[]).includes(raw.status)) {
    issues.push({
      path: ['status'],
      message: `Invalid enum value. Expected 'finished' | 'aborted', received ${describe(raw.status)}`,
    })
  }
  const reasons = ['finished', 'aborted', 'step-limit'] as const
  if (
    typeof raw.endReason !== 'string' ||
    !(reasons as readonly string[]).includes(raw.endReason)
  ) {
    issues.push({
      path: ['endReason'],
      message: `Invalid enum value. Expected 'finished' | 'aborted' | 'step-limit', received ${describe(raw.endReason)}`,
    })
  }

  const params: Record<string, number | string | boolean> = {}
  if (!isPlainObject(raw.params)) {
    issues.push(typeIssue('object', raw.params, ['params']))
  } else {
    const keys = Object.keys(raw.params)
    if (keys.length > BLUEPRINT_LIMITS.maxParams) {
      issues.push({ path: ['params'], message: 'too many params' })
    }
    for (const key of keys) {
      const value = raw.params[key]
      if (key.length > 48) {
        issues.push({
          path: ['params', key],
          message: 'String must contain at most 48 character(s)',
        })
        continue
      }
      if (typeof value === 'number') {
        if (!Number.isFinite(value)) {
          issues.push({ path: ['params', key], message: 'Number must be finite' })
          continue
        }
        params[key] = value
        continue
      }
      if (typeof value === 'string') {
        if (value.length > 60) {
          issues.push({
            path: ['params', key],
            message: 'String must contain at most 60 character(s)',
          })
          continue
        }
        params[key] = value
        continue
      }
      if (typeof value === 'boolean') {
        params[key] = value
        continue
      }
      issues.push({
        path: ['params', key],
        message: `Invalid input, expected number | string | boolean, received ${describe(value)}`,
      })
    }
  }

  const steps: HistoryStep[] = []
  if (!Array.isArray(raw.steps)) {
    issues.push(typeIssue('array', raw.steps, ['steps']))
  } else {
    if (raw.steps.length > BLUEPRINT_LIMITS.maxSteps) {
      issues.push({
        path: ['steps'],
        message: `Array must contain at most ${BLUEPRINT_LIMITS.maxSteps} element(s)`,
      })
    }
    raw.steps.forEach((step, index) => {
      const parsed = validateHistoryStep(step)
      if ('issues' in parsed) {
        issues.push(
          ...parsed.issues.map((issue) => ({ ...issue, path: ['steps', index, ...issue.path] })),
        )
        return
      }
      steps.push(parsed.data)
    })
  }

  let scoreAverage: number | null = null
  if (raw.scoreAverage !== null) {
    const parsed = percentage(raw.scoreAverage, ['scoreAverage'])
    push(parsed)
    if ('data' in parsed) scoreAverage = parsed.data
  }
  const scoreCount = boundedInteger(raw.scoreCount, ['scoreCount'], 0, Number.MAX_SAFE_INTEGER)
  push(scoreCount)
  const skipped = boundedInteger(raw.skipped, ['skipped'], 0, Number.MAX_SAFE_INTEGER)
  push(skipped)

  if (issues.length > 0) return { issues }
  return {
    data: {
      id: (id as { data: string }).data,
      blueprintId: (blueprintId as { data: string }).data,
      blueprintVersion: (blueprintVersion as { data: string }).data,
      blueprintName: (blueprintName as { data: string }).data,
      endedAt: (endedAt as { data: string }).data,
      status: raw.status as HistoryEntry['status'],
      endReason: raw.endReason as HistoryEntry['endReason'],
      params,
      steps,
      scoreAverage,
      scoreCount: (scoreCount as { data: number }).data,
      skipped: (skipped as { data: number }).data,
    },
  }
}

/**
 * Archive a session that is no longer running. Returns null while it still
 * runs. `id` and `now` come from the caller (no hidden clock or randomness).
 */
export function entryFromSession(
  blueprint: Blueprint,
  session: BlueprintSession,
  meta: { id: string; now: string },
): HistoryEntry | null {
  if (session.status === 'running') return null
  const sum = summarizeSession(session)
  return {
    id: meta.id,
    blueprintId: blueprint.id,
    blueprintVersion: blueprint.version,
    blueprintName: blueprint.name,
    endedAt: meta.now,
    status: session.status,
    endReason: session.endReason ?? (session.status === 'aborted' ? 'aborted' : 'finished'),
    params: { ...session.params },
    steps: session.history.map((h) => ({
      phaseId: h.phaseId,
      title: blueprint.phases.find((p) => p.id === h.phaseId)?.title ?? h.phaseId,
      round: h.round,
      rounds: roundsFor(blueprint, session, h.phaseId),
      ...(h.score !== undefined ? { score: h.score, source: 'self-reported' as const } : {}),
      ...(h.confidence !== undefined ? { confidence: h.confidence } : {}),
      ...(h.skipped ? { skipped: true } : {}),
      ...(h.at ? { at: h.at } : {}),
    })),
    scoreAverage: sum.scoreAverage,
    scoreCount: sum.scoreCount,
    skipped: sum.skipped,
  }
}

/** Newest first, no duplicate ids, capped at {@link MAX_HISTORY_ENTRIES}. */
export function addToHistory(
  history: readonly HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  return [entry, ...history.filter((h) => h.id !== entry.id)].slice(0, MAX_HISTORY_ENTRIES)
}

/** Read an untrusted value as a history list. Invalid entries are dropped and counted. */
export function readHistory(data: unknown): { history: HistoryEntry[]; dropped: number } {
  if (!Array.isArray(data)) return { history: [], dropped: data === undefined ? 0 : 1 }
  const history: HistoryEntry[] = []
  let dropped = 0
  const seen = new Set<string>()
  for (const item of data) {
    const res = validateHistoryEntry(item)
    if ('issues' in res || seen.has(res.data.id)) {
      dropped++
      continue
    }
    if (history.length >= MAX_HISTORY_ENTRIES) {
      dropped++
      continue
    }
    seen.add(res.data.id)
    history.push(res.data)
  }
  return { history, dropped }
}
