/**
 * The rules behind the discovery and local sync settings (spec 26, LSYN-021 to
 * LSYN-028). The declarations live in `settings/local-sync-defaults.ts`; this
 * module turns stored values into behaviour, and every function here is pure so
 * the UI, the scheduler and the session can share one answer.
 *
 * Two rules shape the design:
 *
 * 1. Overrides never overwrite a stored preference. Stealth mode forces
 *    advertising off when the value is resolved instead of writing
 *    `discovery.advertise` to false, so turning stealth off restores whatever
 *    the user had before (LSYN-025 rule 4) with nothing remembered on the side.
 *    The same holds for battery saver, which overrides the two power toggles
 *    only while it is active (LSYN-024 rule 4).
 * 2. Nothing here is an authentication or privacy guarantee by itself. Stealth
 *    trims what this device says; it does not stop a peer that already paired.
 *
 * Every setting in this slice is device scope, so none of it may enter a sync
 * payload (SET-004 rule 1).
 */
import { normalizeDeviceName } from '../device-discovery/device-name'
import type { DevicePlatform } from '../device-discovery/device-name'

// ─── Per-peer sync mode (LSYN-026) ──────────────────────────────────────────

/** How a trusted peer syncs: only when asked, on meeting, or on a schedule (LSYN-005). */
export const SYNC_MODES = ['manual', 'on_meeting', 'scheduled'] as const
export type SyncMode = (typeof SYNC_MODES)[number]

/** Every new pair starts manual: nothing moves without the user asking (LSYN-026 rule 1). */
export const DEFAULT_SYNC_MODE: SyncMode = 'manual'

/**
 * Coerces a stored per-peer mode. An invalid value falls back to manual rather
 * than throwing, because a corrupt row must never make a peer sync more than
 * the user asked for (LSYN-026 rule 2).
 */
export function normalizeSyncMode(value: unknown): SyncMode {
  return typeof value === 'string' && (SYNC_MODES as readonly string[]).includes(value)
    ? (value as SyncMode)
    : DEFAULT_SYNC_MODE
}

/** True when the mode lets a session start without the user tapping sync (LSYN-005). */
export function syncModeStartsSession(mode: SyncMode): boolean {
  return mode !== 'manual'
}

// ─── Session byte budget (LSYN-027) ─────────────────────────────────────────

export const SESSION_BUDGET_MIN_BYTES = 100 * 1024 * 1024
export const SESSION_BUDGET_MAX_BYTES = 50 * 1024 * 1024 * 1024
export const SESSION_BUDGET_DEFAULT_BYTES = 2 * 1024 * 1024 * 1024
/**
 * The stepper moves in 1 MB steps, and every bound (100 MB, 2 GB, 50 GB) is a
 * whole number of them, so a stored budget is always a value the UI can show
 * without rounding surprises.
 */
export const SESSION_BUDGET_STEP_BYTES = 1024 * 1024

/** Why a typed budget is not used exactly as given. Shown to the user, never silent. */
export type BudgetNotice = 'below-minimum' | 'above-maximum' | 'rounded-down'

export interface SessionBudgetChoice {
  /** The budget to apply. */
  bytes: number
  /** True when the requested value was changed. */
  clamped: boolean
  /** What changed, or null when the value was used as given. */
  notice: BudgetNotice | null
}

/**
 * Applies the allowed range to a requested session budget (LSYN-027 rule 2).
 * Out-of-range input clamps and says so; a value between steps rounds down, so
 * the cap never ends up larger than the number the user typed.
 */
export function chooseSessionBudgetBytes(input: unknown): SessionBudgetChoice {
  if (typeof input !== 'number' || !Number.isFinite(input)) {
    return { bytes: SESSION_BUDGET_DEFAULT_BYTES, clamped: false, notice: null }
  }
  const requested = Math.floor(input)
  if (requested < SESSION_BUDGET_MIN_BYTES) {
    return { bytes: SESSION_BUDGET_MIN_BYTES, clamped: true, notice: 'below-minimum' }
  }
  if (requested > SESSION_BUDGET_MAX_BYTES) {
    return { bytes: SESSION_BUDGET_MAX_BYTES, clamped: true, notice: 'above-maximum' }
  }
  const stepped = Math.floor(requested / SESSION_BUDGET_STEP_BYTES) * SESSION_BUDGET_STEP_BYTES
  if (stepped !== requested) {
    return { bytes: stepped, clamped: true, notice: 'rounded-down' }
  }
  return { bytes: requested, clamped: false, notice: null }
}

/**
 * The budget a session runs under. A change applies to the next session, so a
 * running one keeps the number it started with (LSYN-027 rule 3).
 */
export function sessionBudgetFor(opts: {
  /** The stored setting value, already loaded through the registry. */
  storedBytes: unknown
  /** The budget a live session started with, or null when no session is running. */
  runningSessionBytes?: number | null
}): number {
  if (typeof opts.runningSessionBytes === 'number' && Number.isFinite(opts.runningSessionBytes)) {
    return opts.runningSessionBytes
  }
  return chooseSessionBudgetBytes(opts.storedBytes).bytes
}

// ─── Attachments on demand (LSYN-028) ───────────────────────────────────────

export type AttachmentPolicy = 'on-demand' | 'all'

export interface AttachmentEstimate {
  files: number
  bytes: number
}

export type DownloadAllRefusal = 'on-demand-policy' | 'needs-estimate' | 'needs-confirmation'

export type DownloadAllDecision =
  | { allowed: true }
  | { allowed: false; reason: DownloadAllRefusal; estimate: AttachmentEstimate | null }

/** On-demand moves metadata only; the alternative pulls every binary (LSYN-028 rule 1). */
export function attachmentPolicy(onDemand: boolean): AttachmentPolicy {
  return onDemand ? 'on-demand' : 'all'
}

/**
 * Gates a download-all request: the estimated total is shown first and the
 * user confirms it (LSYN-028 rule 3). Nothing is fetched before both happen.
 */
export function decideDownloadAll(input: {
  onDemand: boolean
  estimate: AttachmentEstimate | null
  confirmed: boolean
}): DownloadAllDecision {
  if (input.onDemand) return { allowed: false, reason: 'on-demand-policy', estimate: null }
  if (!input.estimate) return { allowed: false, reason: 'needs-estimate', estimate: null }
  if (!input.confirmed)
    return { allowed: false, reason: 'needs-confirmation', estimate: input.estimate }
  return { allowed: true }
}

// ─── Instance display name (LSYN-023) ───────────────────────────────────────

/** 30 characters and 63 octets of UTF-8 are the spec's two budgets (LSYN-023 rule 2). */
export const INSTANCE_NAME_MAX_CHARS = 30
export const INSTANCE_NAME_MAX_BYTES = 63

export type InstanceNameRefusal = 'too-long' | 'too-many-bytes'

export type InstanceNameCheck =
  | { ok: true; value: string; isDefault: boolean }
  | {
      ok: false
      reason: InstanceNameRefusal
      chars: number
      bytes: number
      maxChars: number
      maxBytes: number
    }

/**
 * Checks a typed instance name (LSYN-023). The name is cleaned by the shared
 * device-name normalizer first (control characters, bidi overrides and
 * zero-width characters removed), then measured: over-length input is refused
 * with the budget rather than silently cut, because the name is what other
 * devices show. An empty name resolves to this platform's short device label,
 * never to a MAC address or a serial (LSYN-023 rule 1).
 */
export function checkInstanceName(
  input: string,
  platform: DevicePlatform = 'web',
): InstanceNameCheck {
  const cleaned = normalizeDeviceName(input ?? '', platform)
  const isDefault = (input ?? '').trim().length === 0
  const chars = Array.from(cleaned).length
  const bytes = new TextEncoder().encode(cleaned).length
  if (chars > INSTANCE_NAME_MAX_CHARS) {
    return {
      ok: false,
      reason: 'too-long',
      chars,
      bytes,
      maxChars: INSTANCE_NAME_MAX_CHARS,
      maxBytes: INSTANCE_NAME_MAX_BYTES,
    }
  }
  if (bytes > INSTANCE_NAME_MAX_BYTES) {
    return {
      ok: false,
      reason: 'too-many-bytes',
      chars,
      bytes,
      maxChars: INSTANCE_NAME_MAX_CHARS,
      maxBytes: INSTANCE_NAME_MAX_BYTES,
    }
  }
  return { ok: true, value: cleaned, isDefault }
}

// ─── Master switches and overrides (LSYN-021, 022, 024, 025) ────────────────

export interface DiscoverySettingsState {
  /** `discovery.enabled`: master switch for scanning (LSYN-021). */
  enabled: boolean
  /** `discovery.advertise`: the user's preference for being discoverable (LSYN-022). */
  advertise: boolean
  /** `discovery.background-scan`: scan while the sheet is closed (LSYN-024 rule 1). */
  backgroundScan: boolean
  /** `discovery.advertise-screen-off`: advertise with the screen off (LSYN-024 rule 2). */
  advertiseScreenOff: boolean
  /** `discovery.stealth`: force advertising off and trim the record (LSYN-025). */
  stealth: boolean
}

export interface DiscoveryContext {
  /** Battery saver is on right now (LSYN-024 rule 4, DISC-015). */
  batterySaver?: boolean
  /** The screen is off right now (LSYN-024 rule 2). */
  screenOff?: boolean
  /** A pairing window is open: advertise for the window only, even in stealth (LSYN-025 rule 3). */
  pairingWindow?: boolean
}

export type DiscoveryOverride = 'stealth' | 'battery-saver' | 'screen-off' | 'pairing-window'

export type DiscoveryToggle = 'advertise' | 'background-scan' | 'advertise-screen-off'

export interface EffectiveDiscovery {
  /** Continuous scanning runs now. */
  scanning: boolean
  /** This device is discoverable right now. */
  advertising: boolean
  /** The advertisement is trimmed to the minimum fields (stealth). */
  trimAdvertisement: boolean
  /** Why the effective values differ from the stored ones. */
  overrides: DiscoveryOverride[]
  /** Toggles the UI greys out, with the override named above as the explanation. */
  lockedToggles: DiscoveryToggle[]
  /**
   * The Nearby sheet's pull-to-refresh still runs a one-shot scan when
   * discovery is off (LSYN-021 rule 2), so this is always allowed.
   */
  manualScanAllowed: boolean
}

/**
 * Resolves the stored switches plus the current context into what the device
 * actually does. Stored values are never modified here: stealth and battery
 * saver only override them for as long as they apply.
 */
export function resolveDiscoverySettings(
  state: DiscoverySettingsState,
  context: DiscoveryContext = {},
): EffectiveDiscovery {
  const overrides: DiscoveryOverride[] = []
  const lockedToggles: DiscoveryToggle[] = []
  if (state.stealth) {
    overrides.push('stealth')
    lockedToggles.push('advertise')
  }
  if (context.batterySaver) {
    overrides.push('battery-saver')
    lockedToggles.push('background-scan', 'advertise-screen-off')
  }
  if (context.screenOff) overrides.push('screen-off')
  if (context.pairingWindow) overrides.push('pairing-window')

  const scanning =
    state.enabled && !context.batterySaver && (!context.screenOff || state.backgroundScan)

  let advertising = state.advertise && !state.stealth
  if (context.screenOff) {
    advertising = advertising && state.advertiseScreenOff && !context.batterySaver
  }
  // A pairing window is an explicit, short-lived user action: it advertises
  // even from stealth, and stealth comes back when the window closes.
  if (context.pairingWindow) advertising = true

  return {
    scanning,
    advertising,
    trimAdvertisement: state.stealth,
    overrides,
    lockedToggles,
    manualScanAllowed: true,
  }
}

/** True when the one-time advertising explainer must be shown before the first packet (LSYN-022 rule 1). */
export function needsAdvertisingExplainer(opts: {
  explainerShown: boolean
  advertise: boolean
  stealth: boolean
}): boolean {
  return opts.advertise && !opts.stealth && !opts.explainerShown
}

/**
 * The patch for turning stealth on or off. Turning it off restores the stored
 * advertising preference untouched (LSYN-025 rule 4): stealth is the only field
 * that changes either way.
 */
export function stealthPatch(next: boolean): { stealth: boolean } {
  return { stealth: next }
}
