/**
 * Workspace settings (ADX-005, spec 15.4).
 *
 * A workspace has a SMALL, TYPED set of settings. Every entry in
 * {@link WORKSPACE_SETTINGS} carries a type, a default and a stated effect
 * (rule 1): a setting with no visible effect is not added. Both the server
 * and the UI read this one registry (rule 9), so the settings screen and the
 * write path can never disagree about what a setting is called or what it
 * accepts.
 *
 * Two rules deserve their caller's attention:
 *
 * - member precedence (rule 3): the workspace default language and week
 *   start shape the UI only for members who have not chosen their own; a
 *   member's own choice always wins. {@link resolveWorkspaceSetting} takes
 *   the member's own value and applies that precedence in one place.
 * - retention (rules 5 and 6): shortening a retention period deletes data at
 *   the next scheduled run, never immediately, and the write requires a
 *   confirmation naming what will go. The write path returns
 *   `needsConfirmation` for a shortening so the handler can refuse an
 *   unconfirmed write.
 */

import { isNamedZone } from './timezone'

export type WorkspaceSettingType =
  'string' | 'locale' | 'weekday' | 'timezone' | 'iana-timezone' | 'boolean' | 'retention-days'

export interface WorkspaceSettingDef {
  key: string
  type: WorkspaceSettingType
  /** The default a new workspace starts with (WCR-003 reads these). */
  default: unknown
  /** The stated effect (rule 1); a setting without one is not added. */
  effect: string
  /**
   * The plan that unlocks writes, or null when every plan can write (rule 8:
   * a setting the plan gates is shown disabled with the reason, not hidden).
   */
  minPlan: 'free' | 'pro' | null
}

export const WORKSPACE_SETTINGS: readonly WorkspaceSettingDef[] = [
  {
    key: 'name',
    type: 'string',
    default: '',
    effect: 'The workspace name shown in the switcher, in invites and on shared links.',
    minPlan: null,
  },
  {
    key: 'defaultLanguage',
    type: 'locale',
    default: 'en',
    effect:
      'The UI language for members who have not chosen their own; a member choice always wins.',
    minPlan: null,
  },
  {
    key: 'weekStart',
    type: 'weekday',
    default: 'monday',
    effect: 'The first day of the week in calendars for members without their own choice.',
    minPlan: null,
  },
  {
    key: 'billingTimezone',
    type: 'timezone',
    default: 'UTC',
    effect:
      'The timezone future usage windows are counted in; past usage is never moved (USE-002 rule 5).',
    minPlan: null,
  },
  {
    key: 'defaultTimezone',
    type: 'iana-timezone',
    default: 'UTC',
    effect:
      "The one clock workspace schedules fall back to when they carry no zone of their own; it never overrides a person's own zone and never touches the billing timezone (WTZ-001).",
    minPlan: null,
  },
  {
    key: 'notifyNewMember',
    type: 'boolean',
    default: true,
    effect:
      'Whether owners are told when a new member joins; applies to new members, never overrides a member setting.',
    minPlan: null,
  },
  {
    key: 'retentionTrashDays',
    type: 'retention-days',
    default: 90,
    effect:
      'Days trashed content is kept before the retention job deletes it; shortening deletes at the next run.',
    minPlan: null,
  },
  {
    key: 'retentionExportArchivesDays',
    type: 'retention-days',
    default: 30,
    effect:
      'Days an export archive is kept before it is deleted (RET-004); shortening deletes at the next run.',
    minPlan: 'pro',
  },
  {
    key: 'auditRetentionDays',
    type: 'retention-days',
    default: 90,
    effect:
      'Days audit events are kept, from 30 to 730; shortening deletes whole days at the next retention run (PRM-041).',
    minPlan: null,
  },
  {
    key: 'auditReads',
    type: 'boolean',
    default: false,
    effect:
      'Whether page reads by members are recorded with principal, page and time only. Owner only; anonymous link reads are never recorded (PRM-039).',
    minPlan: null,
  },
  {
    key: 'auditClientMeta',
    type: 'boolean',
    default: false,
    effect:
      'Whether events also keep a salted hash of the client address and browser. Only hashes are stored (PRM-040 rule 4).',
    minPlan: null,
  },
] as const

const REGISTRY: ReadonlyMap<string, WorkspaceSettingDef> = new Map(
  WORKSPACE_SETTINGS.map((s) => [s.key, s]),
)

export function workspaceSettingDef(key: string): WorkspaceSettingDef | null {
  return REGISTRY.get(key) ?? null
}

const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

/**
 * Validate a value against its setting's type (rule 10: an invalid value is
 * refused at write time with the field named, never stored and repaired
 * later). Returns the refusal, or null when the value is acceptable.
 */
export function validateSettingValue(key: string, value: unknown): string | null {
  const def = workspaceSettingDef(key)
  if (!def) return `unknown workspace setting "${key}"`
  switch (def.type) {
    case 'string':
      return typeof value === 'string' && value.trim().length > 0
        ? null
        : `"${key}" needs a non-empty string`
    case 'locale':
      return typeof value === 'string' && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(value)
        ? null
        : `"${key}" needs a locale tag like "en" or "ar-EG"`
    case 'weekday':
      return typeof value === 'string' && (WEEKDAYS as readonly string[]).includes(value)
        ? null
        : `"${key}" needs a weekday name`
    case 'timezone':
      if (typeof value !== 'string') return `"${key}" needs an IANA timezone name`
      try {
        new Intl.DateTimeFormat('en', { timeZone: value })
        return null
      } catch {
        return `"${key}" needs an IANA timezone name`
      }
    case 'iana-timezone':
      return isNamedZone(value)
        ? null
        : `"${key}" needs a named IANA timezone like "Africa/Cairo", not an offset`
    case 'boolean':
      return typeof value === 'boolean' ? null : `"${key}" needs true or false`
    case 'retention-days':
      if (key === 'auditRetentionDays') {
        return typeof value === 'number' && Number.isInteger(value) && value >= 30 && value <= 730
          ? null
          : `"${key}" needs a whole number of days between 30 and 730`
      }
      return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 3650
        ? null
        : `"${key}" needs a whole number of days between 1 and 3650`
  }
}

export interface SettingWriteDecision {
  allowed: boolean
  /** Why a write is refused (unknown key, invalid value, plan gate). */
  reason: string | null
  /**
   * True when the write SHORTENS a retention period (rule 5): the caller must
   * collect a confirmation naming what the next run will delete before it
   * writes. Lengthening never asks.
   */
  needsConfirmation: boolean
}

/**
 * Decide a settings write. `planId` gates `minPlan` settings (rule 8); the
 * reason names the plan needed so the screen can show the setting disabled
 * with that reason rather than hiding it.
 */
export function decideSettingWrite(input: {
  key: string
  value: unknown
  currentValue: unknown
  planId: string
}): SettingWriteDecision {
  const def = workspaceSettingDef(input.key)
  if (!def)
    return {
      allowed: false,
      reason: `unknown workspace setting "${input.key}"`,
      needsConfirmation: false,
    }
  const invalid = validateSettingValue(input.key, input.value)
  if (invalid) return { allowed: false, reason: invalid, needsConfirmation: false }
  if (def.minPlan === 'pro' && input.planId === 'free') {
    return {
      allowed: false,
      reason: `"${input.key}" changes on the pro plan; the workspace is on free`,
      needsConfirmation: false,
    }
  }
  const shortening =
    def.type === 'retention-days' &&
    typeof input.currentValue === 'number' &&
    typeof input.value === 'number' &&
    input.value < input.currentValue
  return { allowed: true, reason: null, needsConfirmation: shortening }
}

/**
 * Resolve one setting for one member (rule 3): the member's own choice wins;
 * the workspace value applies only when the member never chose; the registry
 * default backs both, so a fresh workspace with no rows still reads.
 */
export function resolveWorkspaceSetting<T>(input: {
  key: string
  workspaceValue: T | undefined
  memberValue: T | undefined
}): T {
  if (input.memberValue !== undefined && input.memberValue !== null) return input.memberValue
  if (input.workspaceValue !== undefined && input.workspaceValue !== null)
    return input.workspaceValue
  const def = workspaceSettingDef(input.key)
  if (!def) throw new Error(`resolveWorkspaceSetting: unknown key "${input.key}"`)
  return def.default as T
}
