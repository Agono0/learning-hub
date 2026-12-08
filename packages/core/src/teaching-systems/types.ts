/**
 * Teaching systems — how a course teaches, as data the review pipeline reads.
 *
 * Before this module a course had exactly one way to teach: the app's own queue. The only
 * per-course effect on a session was cram semantics plus lesson round-robin, both hardcoded in
 * `apps/web/src/server/handlers/review/route.ts`. The learning-science studios under
 * `apps/web/app/{interleaving,dual-coding,elaborative-interrogation,…}` each demonstrated a
 * mechanism and changed nothing about a session.
 *
 * This module is the contract between those mechanisms and the pipeline:
 *
 *   - a course names a teaching system (the approach it teaches with) and may override fields;
 *   - the learner's profile may adapt it, and the learner's own choice overrides both;
 *   - the resolved config carries, for every field, **which layer set it**, so a session can say
 *     honestly why it is 25 minutes and not 55, and so "two courses behave differently" is a
 *     comparison of two resolved configs rather than a screenshot of a dropdown.
 *
 * Precedence, lowest first: default ← deck ← system ← course ← profile ← override.
 *
 * Every field here changes a session in a way a learner would notice, and every field is honoured
 * by the pipeline today. Fields that only a screen would read do not belong here: a config value
 * nothing acts on is the exact failure this layer exists to end. (Worked-example-first,
 * explain-why/self-explain, relearn-to-criterion and passage-level free recall each need a session
 * surface before they earn a field — their rows add the field together with that surface.)
 *
 * Evidence for what is offered, and what was rejected and why, is recorded on each system in
 * `registry.ts`; the rejected rows are in issue #2221 so nobody re-adds them as labels.
 *
 * Pure module: no database, no clock, no randomness — the same input resolves to the same config
 * byte for byte, which is what makes it testable and identical on every device.
 */
// ─── Fields ─────────────────────────────────────────────────────────────────

/**
 * Session order.
 *
 *  - `auto`        follow the material, which is what the evidence supports: interleaving wins
 *                  overall (g = 0.42, Brunmair & Richter 2019) but blocking wins for word-like
 *                  material (g = -0.39), so one global switch would be wrong in one direction or
 *                  the other. Word-like decks block; everything else interleaves.
 *  - `interleaved` the app's own order, and already interleaved: `buildSession` round-robins
 *                  across decks, a course session alternates lessons, and a deck session is
 *                  shuffled by semantic distance when embeddings exist.
 *  - `blocked`     cards are grouped into deck (or lesson) blocks, undoing the queue's own
 *                  interleaving. This is the comparator the interleaving evidence is measured
 *                  against, and the only honest way to offer "one topic at a time".
 */
export const TEACHING_ORDER_MODES = ['auto', 'interleaved', 'blocked'] as const
export type TeachingOrderMode = (typeof TEACHING_ORDER_MODES)[number]

/** What the cards are made of, which is what `auto` order follows. */
export const TEACHING_MATERIALS = ['words', 'problems', 'prose', 'unknown'] as const
export type TeachingMaterial = (typeof TEACHING_MATERIALS)[number]

/**
 * How many never-seen cards enter a session.
 *
 *  - `fixed`          the cap is `newItemsPerSession`, or the session limit when that is null.
 *  - `target-accuracy` the dose moves with the learner's recent accuracy so the session lands near
 *                     the target success rate (default 0.85). This is a **heuristic**: Wilson et
 *                     al. (2019) derive ~85.87% as the fastest-learning point for gradient-descent
 *                     learners in a simulation, not a classroom result. The UI must label it as a
 *                     heuristic and must not claim it is proven for human learning.
 */
export const NEW_ITEM_POLICIES = ['fixed', 'target-accuracy'] as const
export type NewItemPolicy = (typeof NEW_ITEM_POLICIES)[number]

/** The values a course, a profile or a learner can change. Every one changes a session. */
export interface TeachingConfig {
  /** Session order — see TeachingOrderMode. */
  order: TeachingOrderMode
  /**
   * Cards a session may serve. A session with no stated end is the thing a learner who struggles to
   * stop cannot use, so the start surface always states a number and this is where it comes from.
   */
  sessionLimit: number
  /** Whether multiple-choice (recognition) cards may be served at all. */
  recognitionAllowed: boolean
  /** How the never-seen card dose is decided — see NewItemPolicy. */
  newItemPolicy: NewItemPolicy
  /** Cap on never-seen cards in one session; null = no cap beyond the session limit. */
  newItemsPerSession: number | null
  /** The success rate `target-accuracy` aims at. */
  targetAccuracy: number
}

/** The app's behaviour with no teaching system chosen: identical to the pipeline before this layer. */
export const DEFAULT_TEACHING_CONFIG: TeachingConfig = {
  order: 'auto',
  sessionLimit: 20,
  recognitionAllowed: true,
  newItemPolicy: 'fixed',
  newItemsPerSession: null,
  targetAccuracy: 0.85,
}

/** Bounds every layer is clamped to, so no layer can push a session past what the queue serves. */
export const TEACHING_LIMITS = {
  minSessionLimit: 5,
  maxSessionLimit: 100,
  maxNewItemsPerSession: 100,
  minTargetAccuracy: 0.5,
  maxTargetAccuracy: 0.99,
} as const

/** A partial set of fields, as stored on a course row or sent by a screen. */
export interface TeachingConfigPatch {
  order?: TeachingOrderMode
  sessionLimit?: number
  recognitionAllowed?: boolean
  newItemPolicy?: NewItemPolicy
  newItemsPerSession?: number | null
  targetAccuracy?: number
}

/** One validation problem: the field, what is wrong, and the keys a strict object refused. */
export interface TeachingPatchIssue {
  path: readonly PropertyKey[]
  message: string
  /**
   * Unrecognised keys, listed on the issue the way zod lists them. `mergeTeachingConfig` reads this
   * to name the field a screen got wrong, so it has to stay on the issue.
   */
  keys?: string[]
}

export type TeachingPatchParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: TeachingPatchIssue[] } }

/**
 * What every caller used on this schema: `parse` returns the value or throws,
 * `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface TeachingPatchValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): TeachingPatchParseResult<T>
}

const PATCH_FIELDS = [
  'order',
  'sessionLimit',
  'recognitionAllowed',
  'newItemPolicy',
  'newItemsPerSession',
  'targetAccuracy',
] as const

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function oneOf<T extends string>(
  value: unknown,
  path: readonly PropertyKey[],
  allowed: readonly T[],
): TeachingPatchIssue[] {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? []
    : [{ path, message: `Invalid enum value. Expected one of ${allowed.join(' | ')}` }]
}

function integerIn(
  value: unknown,
  path: readonly PropertyKey[],
  min: number,
  max: number,
): TeachingPatchIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (value < min) return [{ path, message: `Number must be greater than or equal to ${min}` }]
  if (value > max) return [{ path, message: `Number must be less than or equal to ${max}` }]
  return []
}

function numberIn(
  value: unknown,
  path: readonly PropertyKey[],
  min: number,
  max: number,
): TeachingPatchIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (value < min) return [{ path, message: `Number must be greater than or equal to ${min}` }]
  if (value > max) return [{ path, message: `Number must be less than or equal to ${max}` }]
  return []
}

/**
 * The patch schema, written out: every field optional, every bound kept, and an
 * unknown key refused rather than dropped - a screen that sends `sesionLimit`
 * has to hear about the typo.
 */
function checkTeachingPatch(raw: unknown): TeachingPatchParseResult<TeachingConfigPatch> {
  if (!isPlainObject(raw)) {
    return { success: false, error: { issues: [{ path: [], message: 'Expected an object' }] } }
  }
  const issues: TeachingPatchIssue[] = []
  const data: TeachingConfigPatch = {}
  if (raw.order !== undefined) {
    const found = oneOf(raw.order, ['order'], TEACHING_ORDER_MODES)
    if (found.length > 0) issues.push(...found)
    else data.order = raw.order as TeachingOrderMode
  }
  if (raw.sessionLimit !== undefined) {
    const found = integerIn(
      raw.sessionLimit,
      ['sessionLimit'],
      TEACHING_LIMITS.minSessionLimit,
      TEACHING_LIMITS.maxSessionLimit,
    )
    if (found.length > 0) issues.push(...found)
    else data.sessionLimit = raw.sessionLimit as number
  }
  if (raw.recognitionAllowed !== undefined) {
    if (typeof raw.recognitionAllowed !== 'boolean') {
      issues.push({ path: ['recognitionAllowed'], message: 'Expected a boolean' })
    } else {
      data.recognitionAllowed = raw.recognitionAllowed
    }
  }
  if (raw.newItemPolicy !== undefined) {
    const found = oneOf(raw.newItemPolicy, ['newItemPolicy'], NEW_ITEM_POLICIES)
    if (found.length > 0) issues.push(...found)
    else data.newItemPolicy = raw.newItemPolicy as NewItemPolicy
  }
  if (raw.newItemsPerSession !== undefined) {
    if (raw.newItemsPerSession === null) {
      data.newItemsPerSession = null
    } else {
      const found = integerIn(
        raw.newItemsPerSession,
        ['newItemsPerSession'],
        0,
        TEACHING_LIMITS.maxNewItemsPerSession,
      )
      if (found.length > 0) issues.push(...found)
      else data.newItemsPerSession = raw.newItemsPerSession as number
    }
  }
  if (raw.targetAccuracy !== undefined) {
    const found = numberIn(
      raw.targetAccuracy,
      ['targetAccuracy'],
      TEACHING_LIMITS.minTargetAccuracy,
      TEACHING_LIMITS.maxTargetAccuracy,
    )
    if (found.length > 0) issues.push(...found)
    else data.targetAccuracy = raw.targetAccuracy as number
  }
  const unknown = Object.keys(raw).filter(
    (key) => !(PATCH_FIELDS as readonly string[]).includes(key),
  )
  if (unknown.length > 0) {
    issues.push({
      path: [],
      message: `Unrecognized key(s) in object: ${unknown.map((key) => `'${key}'`).join(', ')}`,
      keys: unknown,
    })
  }
  return issues.length > 0 ? { success: false, error: { issues } } : { success: true, data }
}

export const teachingConfigPatchSchema: TeachingPatchValidator<TeachingConfigPatch> = {
  parse(raw: unknown): TeachingConfigPatch {
    const result = checkTeachingPatch(raw)
    if (!result.success) {
      const detail = result.error.issues
        .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
        .join('; ')
      throw new Error(detail)
    }
    return result.data
  },
  safeParse: checkTeachingPatch,
}

// ─── Provenance ─────────────────────────────────────────────────────────────

/**
 * Which layer a value came from, lowest precedence first. `deck` sits above `default` because the
 * per-deck switches are older than this layer and must keep working when no course has chosen a
 * system; `system` is the preset a course named, `course` is that course's own overrides.
 */
export const TEACHING_LAYERS = [
  'default',
  'deck',
  'system',
  'course',
  'profile',
  'override',
] as const
export type TeachingLayer = (typeof TEACHING_LAYERS)[number]

/** One resolved field: its value and the layer that set it, with a line a screen can show. */
export interface TeachingValue<T> {
  value: T
  layer: TeachingLayer
  /** Human line naming the layer: 'the course's teaching system ("Blocked practice")'. */
  detail: string
}

/** Every field resolved, each carrying its own provenance. */
export type ResolvedTeachingConfig = {
  [K in keyof TeachingConfig]: TeachingValue<TeachingConfig[K]>
}

/** What a resolved config did to one session, for the response and for the proof. */
export interface SessionShape {
  /** Cards the session serves. */
  served: number
  /** Never-seen cards among them. */
  newCards: number
  /** Cards with at least one review among them. */
  reviewCards: number
  /** The order actually applied (`auto` already resolved to interleaved or blocked). */
  order: Exclude<TeachingOrderMode, 'auto'>
  /** The order the config asked for, before `auto` was resolved. */
  orderMode: TeachingOrderMode
  /** The material `auto` was decided on, when the caller supplied one. */
  material: TeachingMaterial | null
  /** The session limit the config set. */
  sessionLimit: number
  /** How many never-seen cards this session was allowed. */
  newItemDose: number
  /** Never-seen cards held back by the dose (they stay due; nothing is rewritten). */
  newHeldBack: number
  /** Recent accuracy the dose was derived from, when known. */
  recentAccuracy: number | null
  recognitionAllowed: boolean
}

// ─── Merging ────────────────────────────────────────────────────────────────

export type TeachingMergeResult =
  | { ok: true; config: TeachingConfigPatch }
  | { ok: false; error: string; field: keyof TeachingConfig }

/**
 * Validate a patch and merge it over `base`. Unknown keys are refused rather than ignored: a
 * screen that sends `sesionLimit` should hear about the typo, not silently keep the default.
 */
export function mergeTeachingConfig(base: TeachingConfig, patch: unknown): TeachingMergeResult {
  const parsed = teachingConfigPatchSchema.safeParse(patch ?? {})
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    // An unrecognised key reports the key itself (zod lists it on the issue), not an empty path:
    // a screen that sent `sesionLimit` should hear the name it got wrong.
    const unknownKey = (first as { keys?: string[] } | undefined)?.keys?.[0]
    const field = String(unknownKey ?? first?.path?.[0] ?? 'order') as keyof TeachingConfig
    return { ok: false, field, error: first?.message ?? 'invalid teaching config' }
  }
  // `base` is accepted so callers can show "old → new"; the merge itself is the patch, applied by
  // `resolveTeachingConfig` in layer order. Keeping that in one place is what makes provenance right.
  void base
  return { ok: true, config: parsed.data }
}

/** Field names in a stable order, so every resolved config prints and diffs the same way. */
export const TEACHING_CONFIG_FIELDS: readonly (keyof TeachingConfig)[] = [
  'order',
  'sessionLimit',
  'recognitionAllowed',
  'newItemPolicy',
  'newItemsPerSession',
  'targetAccuracy',
]
