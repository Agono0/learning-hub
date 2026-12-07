/**
 * Validators for `index` — split out so importing the logic does not pull a schema library into
 * every route that reaches it. These five shapes were the last zod door on 146 routes; the
 * validators below are plain TypeScript and report `{path, message}` issues.
 */
import {
  PERMISSION_DECISIONS,
  PERMISSION_IDS,
  PERMISSION_STATUSES,
  PROMPT_THROTTLE_MS,
} from './index'
import type { PermissionId, PermissionPromptPrefs, PermissionStatus } from './index'

/** How the user answered a prompt for one permission (device-local). */
export type PermissionPromptDecision = (typeof PERMISSION_DECISIONS)[number]

/** One validation problem, shaped like a schema-library issue so call sites keep their reads. */
export interface SchemaIssue {
  path: (string | number)[]
  message: string
}

type Parsed<T> = { success: true; data: T } | { success: false; error: { issues: SchemaIssue[] } }

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

const enumIssue = (allowed: readonly string[], raw: unknown, path: (string | number)[]) => ({
  path,
  message: `Invalid enum value. Expected ${allowed.map((a) => `'${a}'`).join(' | ')}, received ${describe(raw)}`,
})

/** Validate one of a fixed set of strings. Was `z.enum(...)`. */
function parseEnum<T extends string>(
  allowed: readonly T[],
  raw: unknown,
  path: (string | number)[] = [],
): { data: T } | { issues: SchemaIssue[] } {
  if (typeof raw === 'string' && (allowed as readonly string[]).includes(raw)) {
    return { data: raw as T }
  }
  return { issues: [enumIssue(allowed, raw, path)] }
}

/**
 * Keep only known ids (unknown ones = a newer/older catalog version on the
 * same storage — drop them instead of crashing).
 */

function pickKnown<V>(raw: Record<string, V>): Partial<Record<PermissionId, V>> {
  const clean: Partial<Record<PermissionId, V>> = {}
  for (const id of PERMISSION_IDS) {
    const value = raw[id]
    if (value !== undefined) clean[id] = value
  }
  return clean
}

/**
 * Validate a `{ id: value }` map, then keep only known ids. Was
 * `z.record(z.string(), <value>).transform(pickKnown)`.
 */
function parseKnownRecord<V>(
  raw: unknown,
  check: (value: unknown, path: (string | number)[]) => { data: V } | { issues: SchemaIssue[] },
  path: (string | number)[],
): { data: Partial<Record<PermissionId, V>> } | { issues: SchemaIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path, message: `Expected object, received ${describe(raw)}` }] }
  }
  const issues: SchemaIssue[] = []
  const parsed: Record<string, V> = {}
  for (const [key, value] of Object.entries(raw)) {
    const result = check(value, [...path, key])
    if ('issues' in result) issues.push(...result.issues)
    else parsed[key] = result.data
  }
  if (issues.length > 0) return { issues }
  return { data: pickKnown(parsed) }
}

function asString(
  value: unknown,
  path: (string | number)[],
): { data: string } | { issues: SchemaIssue[] } {
  return typeof value === 'string'
    ? { data: value }
    : { issues: [{ path, message: `Expected string, received ${describe(value)}` }] }
}

const throwIssues = (issues: SchemaIssue[]): never => {
  throw new Error(issues.map((i) => i.message).join('; '))
}

export const permissionIdSchema = {
  parse(raw: unknown): PermissionId {
    const result = parseEnum(PERMISSION_IDS, raw)
    return 'issues' in result ? throwIssues(result.issues) : result.data
  },
  safeParse(raw: unknown): Parsed<PermissionId> {
    const result = parseEnum(PERMISSION_IDS, raw)
    return 'issues' in result
      ? { success: false, error: { issues: result.issues } }
      : { success: true, data: result.data }
  },
  options: PERMISSION_IDS,
}

export const permissionStatusSchema = {
  parse(raw: unknown): PermissionStatus {
    const result = parseEnum(PERMISSION_STATUSES, raw)
    return 'issues' in result ? throwIssues(result.issues) : result.data
  },
  safeParse(raw: unknown): Parsed<PermissionStatus> {
    const result = parseEnum(PERMISSION_STATUSES, raw)
    return 'issues' in result
      ? { success: false, error: { issues: result.issues } }
      : { success: true, data: result.data }
  },
  options: PERMISSION_STATUSES,
}

export const permissionDecisionSchema = {
  parse(raw: unknown): PermissionPromptDecision {
    const result = parseEnum(PERMISSION_DECISIONS, raw)
    return 'issues' in result ? throwIssues(result.issues) : result.data
  },
  safeParse(raw: unknown): Parsed<PermissionPromptDecision> {
    const result = parseEnum(PERMISSION_DECISIONS, raw)
    return 'issues' in result
      ? { success: false, error: { issues: result.issues } }
      : { success: true, data: result.data }
  },
  options: PERMISSION_DECISIONS,
}

/** Device snapshot: permission id → current runtime status (any subset may be known). */

export function validatePermissionSnapshot(
  raw: unknown,
): { data: Partial<Record<PermissionId, PermissionStatus>> } | { issues: SchemaIssue[] } {
  return parseKnownRecord<PermissionStatus>(
    raw,
    (value, path) => parseEnum(PERMISSION_STATUSES, value, path),
    [],
  )
}

export const permissionSnapshotSchema = {
  parse(raw: unknown): Partial<Record<PermissionId, PermissionStatus>> {
    const result = validatePermissionSnapshot(raw)
    return 'issues' in result ? throwIssues(result.issues) : result.data
  },
  safeParse(raw: unknown): Parsed<Partial<Record<PermissionId, PermissionStatus>>> {
    const result = validatePermissionSnapshot(raw)
    return 'issues' in result
      ? { success: false, error: { issues: result.issues } }
      : { success: true, data: result.data }
  },
}

/** Persisted, device-local record of the user's asking preferences. */

/**
 * Validate stored prefs: three `{ id: value }` maps, each keeping only known ids and each
 * defaulting to `{}` when the key is absent. Unknown top-level keys are dropped, not rejected.
 *
 * `claims` is the one field that is not only a shape. It is the person's own record that they
 * turned a manual permission on (PRM-064 rule 5), so "they said yes" and "we never asked" have to
 * stay distinguishable after a round trip; it is validated exactly like `decisions` and
 * `lastAskedAt`, and a bad value anywhere rejects the whole object, which `parsePermissionPrefs`
 * turns into the complete empty default rather than a partial one (issue #5682).
 */
export function validatePermissionPromptPrefs(
  raw: unknown,
): { data: PermissionPromptPrefs } | { issues: SchemaIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: `Expected object, received ${describe(raw)}` }] }
  }
  const decisions = parseKnownRecord<PermissionPromptDecision>(
    raw.decisions === undefined ? {} : raw.decisions,
    (value, path) => parseEnum(PERMISSION_DECISIONS, value, path),
    ['decisions'],
  )
  const lastAskedAt = parseKnownRecord<string>(
    raw.lastAskedAt === undefined ? {} : raw.lastAskedAt,
    asString,
    ['lastAskedAt'],
  )
  const claims = parseKnownRecord<string>(raw.claims === undefined ? {} : raw.claims, asString, [
    'claims',
  ])
  const issues: SchemaIssue[] = []
  for (const result of [decisions, lastAskedAt, claims]) {
    if ('issues' in result) issues.push(...result.issues)
  }
  if (issues.length > 0) return { issues }
  return {
    data: {
      decisions: (decisions as { data: Partial<Record<PermissionId, PermissionPromptDecision>> })
        .data,
      lastAskedAt: (lastAskedAt as { data: Partial<Record<PermissionId, string>> }).data,
      claims: (claims as { data: Partial<Record<PermissionId, string>> }).data,
    },
  }
}

export const permissionPromptPrefsSchema = {
  parse(raw: unknown): PermissionPromptPrefs {
    const result = validatePermissionPromptPrefs(raw)
    return 'issues' in result ? throwIssues(result.issues) : result.data
  },
  safeParse(raw: unknown): Parsed<PermissionPromptPrefs> {
    const result = validatePermissionPromptPrefs(raw)
    return 'issues' in result
      ? { success: false, error: { issues: result.issues } }
      : { success: true, data: result.data }
  },
}

/* ------------------------------------------------------------------ */
/* Pure helpers — the only place ask/ask-not decisions are computed.   */
/* ------------------------------------------------------------------ */

/** Statuses where the capability is usable or verifiable — never re-ask. */

/**
 * The value every path returns when nothing is stored, or what is stored cannot be read.
 *
 * One function rather than a literal at each site: `claims` was missing from three of the four
 * paths (a parse failure, a read with no window, and the reset), so a caller reading
 * `prefs.claims[id]` got a value on one path and a TypeError on the others. The claim is the
 * person's own record that a manual permission is on (PRM-064 rule 5), and a corrupt store turned
 * it into "never said" on exactly the paths where the store was already in trouble (issue #5682).
 */
export function emptyPermissionPrefs(): PermissionPromptPrefs {
  return { decisions: {}, lastAskedAt: {}, claims: {} }
}

export function parsePermissionPrefs(raw: unknown): PermissionPromptPrefs {
  const parsed = validatePermissionPromptPrefs(raw)
  if ('data' in parsed) return parsed.data
  return emptyPermissionPrefs()
}

/**
 * Record the user's decision for a permission, returning the next prefs
 * object (pure — callers persist the result to localStorage).
 */

export function withDecision(
  prefs: PermissionPromptPrefs,
  id: PermissionId,
  decision: PermissionPromptDecision,
  now: string | Date = new Date(),
): PermissionPromptPrefs {
  const iso = new Date(now).toISOString()
  // A second "later" is a "no": asking a third time is nagging, and the user has now told us twice.
  if (decision === 'later' && isSecondLater(prefs, id, now)) {
    return {
      // `...prefs` first: `claims` is the person's own record that a manual permission is on, and a
      // decision must not erase it. `claimManualPermission` already kept it; this path dropped it.
      ...prefs,
      decisions: { ...prefs.decisions, [id]: 'never' },
      lastAskedAt: prefs.lastAskedAt,
    }
  }
  return {
    ...prefs,
    decisions: { ...prefs.decisions, [id]: decision },
    // "later" carries a date too, or the three days it promises could never start.
    lastAskedAt:
      decision === 'ask_now' || decision === 'later'
        ? { ...prefs.lastAskedAt, [id]: iso }
        : prefs.lastAskedAt,
  }
}

/** Whether this "later" follows an earlier one whose three days are already up. */

function isSecondLater(
  prefs: PermissionPromptPrefs,
  id: PermissionId,
  now: string | Date,
): boolean {
  if (prefs.decisions[id] !== 'later') return false
  const last = prefs.lastAskedAt[id]
  if (!last) return true
  const elapsed = new Date(now).getTime() - new Date(last).getTime()
  return !Number.isFinite(elapsed) || elapsed >= PROMPT_THROTTLE_MS
}

/**
 * Merge a fresh runtime snapshot into a possibly-stale one. Only entries
 * present in `next` are updated; unknown ids are dropped so the snapshot
 * always matches the catalog (forward-compat when ids get added later).
 */
