/**
 * Schemas and validators for `index` — split out so importing the
 * logic does not pull zod into every route that reaches it.
 */
import { z } from 'zod'
import { PERMISSION_DECISIONS, PERMISSION_IDS, PERMISSION_STATUSES, PROMPT_THROTTLE_MS } from './index'
import type { PermissionId, PermissionPromptPrefs } from './index'

export const permissionIdSchema = z.enum(PERMISSION_IDS)

export const permissionStatusSchema = z.enum(PERMISSION_STATUSES)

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

/** Device snapshot: permission id → current runtime status (any subset may be known). */

export const permissionSnapshotSchema = z
  .record(z.string(), permissionStatusSchema)
  .transform(pickKnown)

export const permissionDecisionSchema = z.enum(PERMISSION_DECISIONS)

export type PermissionPromptDecision = z.infer<typeof permissionDecisionSchema>

/** Persisted, device-local record of the user's asking preferences. */

export const permissionPromptPrefsSchema = z.object({
  decisions: z.record(z.string(), permissionDecisionSchema).transform(pickKnown).default({}),
  lastAskedAt: z.record(z.string(), z.string()).transform(pickKnown).default({}),
  claims: z.record(z.string(), z.string()).transform(pickKnown).default({}),
}) satisfies z.ZodType<PermissionPromptPrefs>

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
  const parsed = permissionPromptPrefsSchema.safeParse(raw)
  if (parsed.success) return parsed.data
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
      decisions: { ...prefs.decisions, [id]: 'never' },
      lastAskedAt: prefs.lastAskedAt,
    }
  }
  return {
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
