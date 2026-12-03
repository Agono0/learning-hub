/**
 * Feature flags without a vendor (spec 22/03 REL-407, 22/04 REL-506).
 *
 * A flag is declared in code with an owner, a default and, for an experiment,
 * an expiry. The value is resolved locally from the channel and a stable
 * install bucket, so the app works offline and no service keeps a list of who
 * is in which experiment. A kill switch overrides everything, because the
 * moment it is needed is not the moment to argue about rollout percentages.
 */

import type { ReleaseChannel } from '../release/version'
import { isInRollout } from '../release/rollout'

export const FLAG_KINDS = ['release', 'experiment', 'kill-switch'] as const
export type FlagKind = (typeof FLAG_KINDS)[number]

export type FlagValue = boolean | number | string

export interface FlagDefinition {
  /** A lowercase token, stable forever: logs and support scripts match on it. */
  readonly key: string
  readonly kind: FlagKind
  /** What the flag turns on, in one sentence. */
  readonly description: string
  /** Who is accountable for removing it. */
  readonly owner: string
  readonly defaultValue: FlagValue
  /** ISO date. Required for an experiment; a release flag may carry one too. */
  readonly expiresAt?: string
  /** Cumulative rollout percentages. Absent means the flag is on everywhere. */
  readonly rollout?: readonly number[]
  /** Channels where the flag is allowed to be on. Absent means every channel. */
  readonly channels?: readonly ReleaseChannel[]
}

export type FlagReason =
  'default' | 'override' | 'channel-off' | 'expired' | 'rollout-in' | 'rollout-out' | 'kill-switch'

export interface FlagResolution {
  readonly key: string
  readonly value: FlagValue
  readonly reason: FlagReason
}

export interface FlagContext {
  readonly channel: ReleaseChannel
  /** Stable per install; absent means "not bucketed", which resolves to the default. */
  readonly installId?: string
  /** A local override, e.g. from the developer screen. */
  readonly overrides?: Readonly<Record<string, FlagValue>>
  /** Kill switches that are currently pulled. */
  readonly killed?: readonly string[]
  /** Today, ISO date; injected so the expiry check is testable. */
  readonly today?: string
}

const KEY_PATTERN = /^[a-z][a-z0-9.-]{1,59}$/

/** Validate a definition; problems are reported rather than thrown, for a check script. */
export function validateFlag(flag: FlagDefinition): string[] {
  const problems: string[] = []
  if (!KEY_PATTERN.test(flag.key)) problems.push(`${flag.key}: key is not a lowercase token`)
  if (!FLAG_KINDS.includes(flag.kind)) problems.push(`${flag.key}: unknown kind`)
  if (flag.description.trim().length < 10) problems.push(`${flag.key}: needs a description`)
  if (flag.owner.trim().length < 2) problems.push(`${flag.key}: needs an owner`)
  if (flag.kind === 'experiment' && !flag.expiresAt) {
    problems.push(`${flag.key}: an experiment needs an expiry date`)
  }
  if (flag.expiresAt && !/^\d{4}-\d{2}-\d{2}$/.test(flag.expiresAt)) {
    problems.push(`${flag.key}: expiry is a YYYY-MM-DD date`)
  }
  if (flag.rollout) {
    let previous = 0
    for (const percent of flag.rollout) {
      if (!Number.isInteger(percent) || percent <= previous || percent > 100) {
        problems.push(`${flag.key}: rollout percentages increase and end at 100`)
        break
      }
      previous = percent
    }
    if (flag.rollout[flag.rollout.length - 1] !== 100) {
      problems.push(`${flag.key}: the last rollout percentage is 100`)
    }
  }
  if (flag.channels && flag.channels.length === 0) problems.push(`${flag.key}: channels is empty`)
  return problems
}

const registry = new Map<string, FlagDefinition>()

/** Register a flag; a conflicting redefinition is an error. */
export function registerFlag(flag: FlagDefinition): FlagDefinition {
  const problems = validateFlag(flag)
  if (problems.length > 0) throw new Error(`Flag "${flag.key}" is invalid: ${problems[0]}`)
  const existing = registry.get(flag.key)
  if (existing) {
    if (JSON.stringify(existing) !== JSON.stringify(flag)) {
      throw new Error(`Flag "${flag.key}" is already registered with a different definition`)
    }
    return existing
  }
  registry.set(flag.key, flag)
  return flag
}

/** Every registered flag, ordered by key. */
export function registeredFlags(): FlagDefinition[] {
  return [...registry.values()].sort((a, b) => a.key.localeCompare(b.key))
}

/** Drop the registry. Tests only. */
export function resetFlags(): void {
  registry.clear()
}

/** The percentage currently active for a flag: the last stage, once released. */
function activePercent(rollout: readonly number[] | undefined): number {
  if (!rollout || rollout.length === 0) return 100
  return rollout[rollout.length - 1] ?? 100
}

/**
 * Resolve one flag. The order is the rule: kill switch, then a local override,
 * then expiry, then channel, then rollout, then the default. The reason is part
 * of the result, so a support screen can say why a feature is off.
 */
export function resolveFlag(flag: FlagDefinition, context: FlagContext): FlagResolution {
  const today = context.today ?? new Date().toISOString().slice(0, 10)
  if (flag.kind === 'kill-switch' && (context.killed ?? []).includes(flag.key)) {
    return { key: flag.key, value: flag.defaultValue, reason: 'kill-switch' }
  }
  const override = context.overrides?.[flag.key]
  if (override !== undefined) return { key: flag.key, value: override, reason: 'override' }
  if (flag.expiresAt && today > flag.expiresAt) {
    return { key: flag.key, value: flag.defaultValue, reason: 'expired' }
  }
  if (flag.channels && !flag.channels.includes(context.channel)) {
    return { key: flag.key, value: flag.defaultValue, reason: 'channel-off' }
  }
  if (typeof flag.defaultValue === 'boolean' && flag.rollout) {
    if (!context.installId) return { key: flag.key, value: flag.defaultValue, reason: 'default' }
    const percent = activePercent(flag.rollout)
    const inside = isInRollout(context.installId, flag.key, percent)
    // Inside the rollout the flag is on; outside it keeps the declared default.
    return {
      key: flag.key,
      value: inside ? true : flag.defaultValue,
      reason: inside ? 'rollout-in' : 'rollout-out',
    }
  }
  return { key: flag.key, value: flag.defaultValue, reason: 'default' }
}

/** Resolve every registered flag, for a diagnostics or developer screen. */
export function resolveAllFlags(context: FlagContext): FlagResolution[] {
  return registeredFlags().map((flag) => resolveFlag(flag, context))
}

export interface FlagHygiene {
  /** Experiments whose expiry has passed; they must be removed or extended. */
  readonly expired: FlagDefinition[]
  /** Release flags that carry no expiry, listed so the list cannot grow silently. */
  readonly openEnded: FlagDefinition[]
  /** Flags with no owner. */
  readonly ownerless: FlagDefinition[]
}

/** What a periodic check reports about the flag list itself. */
export function flagHygiene(today: string): FlagHygiene {
  const flags = registeredFlags()
  return {
    expired: flags.filter((f) => f.expiresAt !== undefined && today > f.expiresAt),
    openEnded: flags.filter((f) => f.kind === 'release' && !f.expiresAt),
    ownerless: flags.filter((f) => !f.owner.trim()),
  }
}

/** A kill switch that is on: the flag name and what it disables. */
export interface KillSwitch {
  readonly key: string
  readonly disables: string
}

export const KILL_SWITCHES: readonly KillSwitch[] = [
  { key: 'kill.worker-rooms', disables: 'Leagues, duels and boss raids (worker rooms)' },
  {
    key: 'kill.ai-calls',
    disables: 'Every outbound AI provider call; manual mode stays available',
  },
  { key: 'kill.updates', disables: 'The in-app updater' },
  { key: 'kill.telemetry', disables: 'Crash upload and telemetry, leaving local diagnostics on' },
]

/**
 * Whether a kill switch is pulled. An unknown switch is an error, because a
 * typo in an incident must fail loudly instead of quietly doing nothing.
 */
export function isKilled(key: string, killed: readonly string[]): boolean {
  if (!KILL_SWITCHES.some((s) => s.key === key)) throw new Error(`Unknown kill switch "${key}"`)
  return killed.includes(key)
}
