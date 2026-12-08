/**
 * Learning HUB — Max Focus Mode domain logic (pure, runtime-neutral).
 *
 * Implements precommitment and friction contracts (Ariely & Wertenbroch 2002;
 * Wood & Rünger 2016) to shield deep work sessions against distraction,
 * context switches, and attention residue (Leroy 2009).
 */
import { pinVaultSchema, type PinVault } from './pin'
import { asFocusLockSchema, COOLDOWN_SECONDS, type FocusLockIssue } from './session'

export { COOLDOWN_SECONDS }

// ─── Validation ────────────────────────────────────────────────────────────

type Validated<T> = { data: T } | { issues: FocusLockIssue[] }

function issue(path: (string | number)[], message: string): Validated<never> {
  return { issues: [{ path, message }] }
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** A whole number inside a closed window. */
function intBetween(raw: unknown, min: number, max: number, path: string): Validated<number> {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return issue([path], 'Expected an integer')
  if (raw < min || raw > max) {
    return issue([path], `Expected a number between ${min} and ${max}`)
  }
  return { data: raw }
}

/** A trimmed string inside a length window; the trimmed value is what the caller gets. */
function trimmedBetween(raw: unknown, min: number, max: number, path: string): Validated<string> {
  if (typeof raw !== 'string') return issue([path], 'Expected a string')
  const value = raw.trim()
  if (value.length < min) return issue([path], `Expected at least ${min} character(s)`)
  if (value.length > max) return issue([path], `Expected at most ${max} characters`)
  return { data: value }
}

/** A trimmed string list with a per-item window and a cap on the list itself. */
function trimmedList(
  raw: unknown,
  itemMin: number,
  itemMax: number,
  maxItems: number,
  path: string,
): Validated<string[]> {
  if (!Array.isArray(raw)) return issue([path], 'Expected an array')
  if (raw.length > maxItems) return issue([path], `Expected at most ${maxItems} items`)
  const out: string[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = trimmedBetween(raw[i], itemMin, itemMax, `${path}.${i}`)
    if ('issues' in item) return item
    out.push(item.data)
  }
  return { data: out }
}

function optionalStringOrNull(raw: unknown, path: string): Validated<string | null> {
  if (raw === null) return { data: null }
  if (typeof raw !== 'string') return issue([path], 'Expected a string or null')
  return { data: raw }
}


export const DEFAULT_ALLOWED_DOMAINS = [
  'youtube.com',
  'youtu.be',
  'ytimg.com',
  'googlevideo.com',
] as const

export const WINDOWS_SYSTEM_APPS = [
  'explorer.exe',
  'learning-hub.exe',
  'chrome.exe',
  'shellexperiencehost.exe',
  'startmenuexperiencehost.exe',
  'searchhost.exe',
  'textinputhost.exe',
  'lockapp.exe',
  'ctfmon.exe',
  'dwm.exe',
  'taskmgr.exe',
] as const

/**
 * @deprecated Alias of {@link WINDOWS_SYSTEM_APPS}. The Android dialer list is
 * `ANDROID_SYSTEM_APPS` in `./emergency`.
 */
export const SYSTEM_ALLOWED_APPS = WINDOWS_SYSTEM_APPS

/**
 * Normalizes a user-input domain or URL into a clean canonical hostname.
 * Strips scheme, credentials, ports, paths, queries, hashes, and leading `www.`.
 * IPv6 literals (`::1`, `[::1]:3000`) normalize to the bare address.
 */
export function normalizeDomain(input: string): string {
  if (!input) return ''
  let cleaned = input.trim().toLowerCase()
  // Strip protocol if present
  cleaned = cleaned.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  // Strip path/query/fragment
  cleaned = cleaned.split('/')[0]!.split('?')[0]!.split('#')[0]!
  // Strip credentials (everything up to the last @ of the authority)
  const at = cleaned.lastIndexOf('@')
  if (at >= 0) cleaned = cleaned.slice(at + 1)
  if (cleaned.startsWith('[')) {
    // Bracketed IPv6 literal, with or without a port: keep the text inside the brackets
    const end = cleaned.indexOf(']')
    cleaned = end > 0 ? cleaned.slice(1, end) : ''
  } else if (cleaned.split(':').length > 2) {
    // Bare IPv6 literal (more than one colon): there is no port to strip
  } else {
    // Strip port
    cleaned = cleaned.split(':')[0]!
  }
  // Strip leading www.
  cleaned = cleaned.replace(/^www\./, '')
  // A pasted entry may carry a leading dot (`.reddit.com` means the domain
  // itself) or a trailing one (`reddit.com.` is a valid FQDN form); both are
  // stripped so the stored pattern is a bare host that matches by label.
  cleaned = cleaned.replace(/^\.+/, '').replace(/\.+$/, '')
  return cleaned
}

/**
 * Evaluates whether a target hostname is permitted under the active allowlist.
 * Matches exact host or any subdomain label boundary. Always allows loopback.
 */
export function isDomainAllowed(host: string, allowedDomains: string[]): boolean {
  const normHost = normalizeDomain(host)
  if (!normHost) return false

  // Local loopback is always permitted for local app connectivity
  if (
    normHost === 'localhost' ||
    normHost === '127.0.0.1' ||
    normHost === '::1' ||
    normHost.endsWith('.localhost')
  ) {
    return true
  }

  for (const entry of allowedDomains) {
    const normAllowed = normalizeDomain(entry)
    if (!normAllowed) continue
    if (normHost === normAllowed || normHost.endsWith('.' + normAllowed)) {
      return true
    }
  }

  return false
}

/**
 * Extracts the base executable filename from an arbitrary file path.
 */
export function normalizeExeName(pathOrExe: string): string {
  if (!pathOrExe) return ''
  const trimmed = pathOrExe.trim().toLowerCase()
  const lastSlash = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  return lastSlash >= 0 ? trimmed.slice(lastSlash + 1) : trimmed
}

/**
 * Checks whether an application executable is permitted to run in the foreground.
 * Evaluates against mandatory system essentials (Task Manager, Windows shell)
 * and the user-specified session allowlist.
 */
export function isAppAllowed(exeNameOrPath: string, allowedApps: string[]): boolean {
  const exe = normalizeExeName(exeNameOrPath)
  if (!exe) return false

  for (const sys of WINDOWS_SYSTEM_APPS) {
    if (exe === sys) return true
  }

  for (const allowed of allowedApps) {
    if (exe === normalizeExeName(allowed)) return true
  }

  return false
}

export interface DnrRule {
  id: number
  priority: number
  action: {
    type: 'allow' | 'redirect' | 'block'
    redirect?: {
      extensionPath?: string
      url?: string
    }
  }
  condition: {
    requestDomains?: string[]
    resourceTypes?: string[]
    urlFilter?: string
  }
}

/**
 * Generates Chrome MV3 declarativeNetRequest dynamic rules.
 * Higher priority (2) allowrules permit traffic to specified domains and localhost,
 * while priority 1 catches main_frame navigations and redirects to blocked.html.
 */
export function buildDnrRules(options: {
  domains: string[]
  extensionBlockedPath?: string
  /**
   * The user's site block list (LOK-101 extension, see `./blocklist`). Each
   * entry becomes a priority 3 redirect, above the allowlist's 2, so a blocked
   * host is redirected even when a saved allowlist also lists it. Omitted or
   * empty means "no block list", which is the shipped behaviour.
   */
  blockedDomains?: string[]
}): DnrRule[] {
  const blockedPath = options.extensionBlockedPath ?? '/blocked.html'
  const rules: DnrRule[] = []
  let ruleId = 1

  // Deduplicate and normalize allowed domains
  const uniqueDomains = new Set<string>()
  for (const d of options.domains) {
    const norm = normalizeDomain(d)
    if (norm) uniqueDomains.add(norm)
  }
  for (const d of DEFAULT_ALLOWED_DOMAINS) {
    uniqueDomains.add(d)
  }

  // Priority 2: Allow rules for each permitted domain and its subdomains
  for (const domain of uniqueDomains) {
    rules.push({
      id: ruleId++,
      priority: 2,
      action: { type: 'allow' },
      condition: {
        requestDomains: [domain],
      },
    })
  }

  // Priority 2: Always allow loopback/localhost
  rules.push({
    id: ruleId++,
    priority: 2,
    action: { type: 'allow' },
    condition: {
      requestDomains: ['localhost', '127.0.0.1'],
    },
  })

  // Priority 2: IPv6 loopback (LOK-901). `requestDomains` takes hostnames, so
  // the literal is matched on the URL instead of the domain list; without this
  // rule a page served on [::1] is redirected to the blocked page.
  rules.push({
    id: ruleId++,
    priority: 2,
    action: { type: 'allow' },
    condition: {
      urlFilter: '[::1]',
    },
  })

  // Priority 3: the user's own block list. Above the allow rules, so an
  // entry that a saved allowlist also permits still blocks outside a lock;
  // inside a lock the allowlist wins in `decideNavigation`, and this rule set
  // is only applied by the extension while the lock is off.
  for (const domain of uniqueBlocked(options.blockedDomains)) {
    rules.push({
      id: ruleId++,
      priority: 3,
      action: { type: 'redirect', redirect: { extensionPath: blockedPath } },
      condition: {
        requestDomains: [domain],
        resourceTypes: ['main_frame'],
      },
    })
  }

  // Priority 1: Catch-all redirect for all top-level main_frame navigations
  rules.push({
    id: 999999,
    priority: 1,
    action: {
      type: 'redirect',
      redirect: {
        extensionPath: blockedPath,
      },
    },
    condition: {
      urlFilter: '|http*',
      resourceTypes: ['main_frame'],
    },
  })

  return rules
}

export type ExitGateState = 'locked' | 'cooldown' | 'can_confirm' | 'ended'

export interface ExitGateResult {
  state: ExitGateState
  cooldownEndsAt: string | null
  remainingCooldownSec: number
}

/**
 * State machine calculating the current early-exit status for a Max Focus session.
 * Enforces a strict 60-second reflection cooldown between exit request and confirmation.
 */
export function exitGate(
  session: {
    lockedUntil: string
    exitRequestedAt?: string | null
    endedEarly?: boolean
  },
  now: Date = new Date(),
): ExitGateResult {
  const lockedUntilMs = new Date(session.lockedUntil).getTime()
  if (session.endedEarly || now.getTime() >= lockedUntilMs) {
    return { state: 'ended', cooldownEndsAt: null, remainingCooldownSec: 0 }
  }

  if (!session.exitRequestedAt) {
    return { state: 'locked', cooldownEndsAt: null, remainingCooldownSec: 0 }
  }

  const requestedAtMs = new Date(session.exitRequestedAt).getTime()
  const cooldownEndsAtMs = requestedAtMs + COOLDOWN_SECONDS * 1000
  const cooldownEndsAtIso = new Date(cooldownEndsAtMs).toISOString()

  if (now.getTime() < cooldownEndsAtMs) {
    const remaining = Math.max(0, Math.ceil((cooldownEndsAtMs - now.getTime()) / 1000))
    return {
      state: 'cooldown',
      cooldownEndsAt: cooldownEndsAtIso,
      remainingCooldownSec: remaining,
    }
  }

  return {
    state: 'can_confirm',
    cooldownEndsAt: cooldownEndsAtIso,
    remainingCooldownSec: 0,
  }
}

// ─── Zod Schemas ───────────────────────────────────────────────────────────

export interface MaxFocusStartInput {
  minutes: number
  allowlistId?: number
  extraDomains?: string[]
  extraApps?: string[]
  task?: string
  /** #6251: the pre-session phone-protocol ticks, recorded with the session the same way the
   * standard start records them (#2311, `startSessionSchema` in
   * apps/web/src/server/handlers/focus/route.ts). Nothing gates on them: a person can start with
   * none ticked, and a start that sends none records null. */
  protocol?: Record<string, boolean>
}

/**
 * The start body, checked field by field. Unknown keys are dropped, which is what the schema did:
 * the handler reads this object and nothing else.
 */
export function validateMaxFocusStart(raw: unknown): Validated<MaxFocusStartInput> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  const out: MaxFocusStartInput = { minutes: 25 }
  if (raw.minutes !== undefined) {
    const minutes = intBetween(raw.minutes, 10, 240, 'minutes')
    if ('issues' in minutes) return minutes
    out.minutes = minutes.data
  }
  if (raw.allowlistId !== undefined) {
    const allowlistId = intBetween(raw.allowlistId, 1, Number.MAX_SAFE_INTEGER, 'allowlistId')
    if ('issues' in allowlistId) return allowlistId
    out.allowlistId = allowlistId.data
  }
  if (raw.extraDomains !== undefined) {
    const extraDomains = trimmedList(raw.extraDomains, 1, 255, 100, 'extraDomains')
    if ('issues' in extraDomains) return extraDomains
    out.extraDomains = extraDomains.data
  }
  if (raw.extraApps !== undefined) {
    const extraApps = trimmedList(raw.extraApps, 1, 100, 50, 'extraApps')
    if ('issues' in extraApps) return extraApps
    out.extraApps = extraApps.data
  }
  if (raw.task !== undefined) {
    const task = trimmedBetween(raw.task, 0, 500, 'task')
    if ('issues' in task) return task
    out.task = task.data
  }
  if (raw.protocol !== undefined) {
    if (!isPlainObject(raw.protocol)) return issue(['protocol'], 'Expected an object')
    const protocol: Record<string, boolean> = {}
    for (const [key, value] of Object.entries(raw.protocol)) {
      if (typeof value !== 'boolean') return issue(['protocol', key], 'Expected a boolean')
      protocol[key] = value
    }
    out.protocol = protocol
  }
  return { data: out }
}

export const maxFocusStartSchema = asFocusLockSchema(validateMaxFocusStart)

/**
 * Enforcement tier a Max Focus session actually reached (M2-03; mirrors the
 * `tier` column written by migration 033):
 *
 * - `owner` — Android Device Owner + Lock Task Mode (Tier 1, M2-11)
 * - `accessibility` — Android Tier 2 watcher + overlay (M2-12/M2-13)
 * - `windows-admin` — Windows elevated: hooks + DisableTaskMgr + watchdog (M2-08)
 * - `windows-basic` — Windows hooks + refocus loop only (M2-05…M2-07)
 *
 * The native layer reports which tier it achieved; the session row keeps it
 * so the report card and test plan can reason about the actual enforcement.
 */
export const FOCUS_TIERS = ['owner', 'accessibility', 'windows-admin', 'windows-basic'] as const

/** The {@link FOCUS_TIERS} union. */
export type FocusSessionTier = (typeof FOCUS_TIERS)[number]

export interface FocusLockStatus {
  active: boolean
  sessionId: number | null
  mode: 'standard' | 'max'
  endsAt: string | null
  lockedUntil: string | null
  exitRequestedAt: string | null
  exitState: 'none' | 'locked' | 'cooldown' | 'can_confirm' | 'ended'
  cooldownRemainingSec: number
  allowlist: { domains: string[]; apps: string[] }
  lastHeartbeatAt: string | null
  task: string | null
  /** M2-03: persisted lock phase of the session row (null when no max session). */
  state?: 'locked' | 'cooldown' | 'can_confirm' | 'ended' | null
  /** M2-03: enforcement tier reached (null when unknown / no max session). */
  tier?: FocusSessionTier | null
  /** M2-03: absolute hard-cap timestamp (ISO) past which the session auto-unlocks. */
  hardCapAt?: string | null
}

const EXIT_STATES = ['none', 'locked', 'cooldown', 'can_confirm', 'ended'] as const
const SESSION_STATES = ['locked', 'cooldown', 'can_confirm', 'ended'] as const

function oneOf<T extends string>(raw: unknown, allowed: readonly T[], path: string): Validated<T> {
  if (typeof raw !== 'string' || !(allowed as readonly string[]).includes(raw)) {
    return issue([path], `Expected one of ${allowed.join(', ')}`)
  }
  return { data: raw as T }
}

export function validateFocusLockStatus(raw: unknown): Validated<FocusLockStatus> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  if (typeof raw.active !== 'boolean') return issue(['active'], 'Expected a boolean')
  if (raw.sessionId !== null && (typeof raw.sessionId !== 'number' || !Number.isInteger(raw.sessionId))) {
    return issue(['sessionId'], 'Expected an integer or null')
  }
  const mode = oneOf(raw.mode, ['standard', 'max'] as const, 'mode')
  if ('issues' in mode) return mode
  const exitState = oneOf(raw.exitState, EXIT_STATES, 'exitState')
  if ('issues' in exitState) return exitState
  if (typeof raw.cooldownRemainingSec !== 'number' || !Number.isInteger(raw.cooldownRemainingSec) || raw.cooldownRemainingSec < 0) {
    return issue(['cooldownRemainingSec'], 'Expected a non-negative integer')
  }
  if (!isPlainObject(raw.allowlist)) return issue(['allowlist'], 'Expected an object')
  const domains = raw.allowlist.domains
  const apps = raw.allowlist.apps
  if (!Array.isArray(domains) || domains.some((d) => typeof d !== 'string')) {
    return issue(['allowlist', 'domains'], 'Expected an array of strings')
  }
  if (!Array.isArray(apps) || apps.some((a) => typeof a !== 'string')) {
    return issue(['allowlist', 'apps'], 'Expected an array of strings')
  }
  const out: FocusLockStatus = {
    active: raw.active,
    sessionId: raw.sessionId,
    mode: mode.data,
    endsAt: null,
    lockedUntil: null,
    exitRequestedAt: null,
    exitState: exitState.data,
    cooldownRemainingSec: raw.cooldownRemainingSec,
    allowlist: { domains: domains as string[], apps: apps as string[] },
    lastHeartbeatAt: null,
    task: null,
  }
  for (const field of ['endsAt', 'lockedUntil', 'exitRequestedAt', 'lastHeartbeatAt', 'task'] as const) {
    const parsed = optionalStringOrNull(raw[field], field)
    if ('issues' in parsed) return parsed
    out[field] = parsed.data
  }
  if (raw.state !== undefined) {
    if (raw.state === null) out.state = null
    else {
      const state = oneOf(raw.state, SESSION_STATES, 'state')
      if ('issues' in state) return state
      out.state = state.data
    }
  }
  if (raw.tier !== undefined) {
    if (raw.tier === null) out.tier = null
    else {
      const tier = oneOf(raw.tier, FOCUS_TIERS, 'tier')
      if ('issues' in tier) return tier
      out.tier = tier.data
    }
  }
  if (raw.hardCapAt !== undefined) {
    const parsed = optionalStringOrNull(raw.hardCapAt, 'hardCapAt')
    if ('issues' in parsed) return parsed
    out.hardCapAt = parsed.data
  }
  return { data: out }
}

export const focusLockStatusSchema = asFocusLockSchema(validateFocusLockStatus)

export type FocusExitAction =
  | { action: 'request' }
  | {
      action: 'confirm'
      reflection: string
      /** M2-04: the PIN attempt, verified by the handler against {@link PinVault}. */
      pin?: string
      vault?: PinVault
    }
  | { action: 'cancel' }

/**
 * The exit body: which of the three actions, and for `confirm` the reflection and the optional PIN
 * attempt. The reflection's 20-character floor is the friction the flow is built on, so its message
 * is the one the reader sees.
 */
export function validateFocusExitAction(raw: unknown): Validated<FocusExitAction> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  const action = raw.action
  if (action === 'request') return { data: { action: 'request' } }
  if (action === 'cancel') return { data: { action: 'cancel' } }
  if (action !== 'confirm') {
    return issue(['action'], "Expected 'request', 'confirm' or 'cancel'")
  }
  if (typeof raw.reflection !== 'string' || raw.reflection.trim().length < 20) {
    return issue(
      ['reflection'],
      'Reflection must be at least 20 characters before early exit.',
    )
  }
  const out: FocusExitAction = { action: 'confirm', reflection: raw.reflection.trim() }
  if (raw.pin !== undefined) {
    if (typeof raw.pin !== 'string' || raw.pin.length > 12) {
      return issue(['pin'], 'Expected at most 12 characters')
    }
    out.pin = raw.pin
  }
  if (raw.vault !== undefined) {
    const vault = pinVaultSchema.safeParse(raw.vault)
    if (!vault.success) {
      return { issues: vault.error.issues.map((i) => ({ ...i, path: ['vault', ...i.path] })) }
    }
    out.vault = vault.data
  }
  return { data: out }
}

export const focusExitActionSchema = asFocusLockSchema(validateFocusExitAction)

export interface FocusAllowlistInput {
  name: string
  domains: string[]
  apps: string[]
  isDefault: boolean
}

/** A new allowlist: the name is required, the two lists and the default flag are not. */
export function validateFocusAllowlistInput(raw: unknown): Validated<FocusAllowlistInput> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  const name = trimmedBetween(raw.name, 1, 100, 'name')
  if ('issues' in name) return name
  const out: FocusAllowlistInput = { name: name.data, domains: [], apps: [], isDefault: false }
  if (raw.domains !== undefined) {
    const domains = trimmedList(raw.domains, 1, 255, Number.MAX_SAFE_INTEGER, 'domains')
    if ('issues' in domains) return domains
    out.domains = domains.data
  }
  if (raw.apps !== undefined) {
    const apps = trimmedList(raw.apps, 1, 100, Number.MAX_SAFE_INTEGER, 'apps')
    if ('issues' in apps) return apps
    out.apps = apps.data
  }
  if (raw.isDefault !== undefined) {
    if (typeof raw.isDefault !== 'boolean') return issue(['isDefault'], 'Expected a boolean')
    out.isDefault = raw.isDefault
  }
  return { data: out }
}

export const focusAllowlistInputSchema = asFocusLockSchema(validateFocusAllowlistInput)

/** A patch to an existing allowlist: every field optional, each one still checked when present. */
export function validateFocusAllowlistInputPatch(
  raw: unknown,
): Validated<Partial<FocusAllowlistInput>> {
  if (!isPlainObject(raw)) return issue([], 'Expected an object')
  const out: Partial<FocusAllowlistInput> = {}
  if (raw.name !== undefined) {
    const name = trimmedBetween(raw.name, 1, 100, 'name')
    if ('issues' in name) return name
    out.name = name.data
  }
  if (raw.domains !== undefined) {
    const domains = trimmedList(raw.domains, 1, 255, Number.MAX_SAFE_INTEGER, 'domains')
    if ('issues' in domains) return domains
    out.domains = domains.data
  }
  if (raw.apps !== undefined) {
    const apps = trimmedList(raw.apps, 1, 100, Number.MAX_SAFE_INTEGER, 'apps')
    if ('issues' in apps) return apps
    out.apps = apps.data
  }
  if (raw.isDefault !== undefined) {
    if (typeof raw.isDefault !== 'boolean') return issue(['isDefault'], 'Expected a boolean')
    out.isDefault = raw.isDefault
  }
  return { data: out }
}

export const focusAllowlistInputPatchSchema = asFocusLockSchema(validateFocusAllowlistInputPatch)

// Session state machine (M2-01) — re-exported so hosts consume one entry.
export * from './session'

// Emergency dialer always-allowed set (M2-15) — the safety invariant.
export * from './emergency'

// Battery auto-unlock gate (M2-19) — pure decision behind the native monitors.
export * from './battery'

// Boot/kill resume (M2-24) — persisted-session contract + fresh-anchor rule.
export * from './resume'

// Per-tier permission checklist (M2-32) — granted-vs-needed matrix the
// pre-session checklist (M2-16) renders.
export * from './tiers'

// PIN vault (M2-02) — PBKDF2 hashing + verification for the exit gate (M2-04).
export * from './pin'
export * from './fallback-proof'

// Scene-driven locked start (AMB-1301) — the flag lives in the user's own
// per-scene settings, so an imported scene can never bring it on.
export * from './scene-lock'

// Honest lock reporting (AMB-1305) — no stat reads the lock, and the copy
// checklist ships with the module.
export * from './lock-reporting'

/** Normalizes and de-duplicates block list domains, dropping empties. */
function uniqueBlocked(domains: string[] | undefined): string[] {
  if (!domains || domains.length === 0) return []
  const out = new Set<string>()
  for (const d of domains) {
    const norm = normalizeDomain(d)
    if (norm) out.add(norm)
  }
  return [...out]
}
