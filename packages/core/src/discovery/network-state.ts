/**
 * Network environments (spec 26, DISC-045 to DISC-049).
 *
 * Local sync has to work on the networks people actually have: hotel portals
 * that intercept traffic, office networks with client isolation, a phone
 * hotspot, a VPN tunnel that captures everything, and a laptop that moves
 * between two of them mid-session.
 *
 * Two rules run through this module:
 *
 * 1. Nothing here may block syncing. Every signal is best effort, and a wrong
 *    guess changes what the app says, never whether a session may start
 *    (DISC-046 rule 4). Local pairing and local sync never need the internet
 *    (DISC-045 rules 1 to 3), so a failed internet check is a note, not a gate.
 * 2. The app never tells the user to change router settings as the main path
 *    (DISC-047 rule 3), and never demands that a VPN be turned off
 *    (DISC-046 rule 2). It names the likely cause and offers the direct-radio
 *    fallback.
 *
 * The module returns typed reasons rather than copy: the sheet and the error
 * banner map them to catalog keys in the UI slice.
 */

// ─── Signals and state (DISC-045, DISC-047, DISC-048) ───────────────────────

export interface NetworkSignals {
  /** Whether the internet check succeeded. `null` when it has not run. */
  internetReachable: boolean | null
  /** Whether an intercepting portal was detected. `null` when not checked. */
  captivePortal: boolean | null
  /** A VPN tunnel is up. Best effort (DISC-046 rule 4). */
  vpnActive: boolean
  /** The connection reports itself as metered (DISC-048 rule 3). */
  metered: boolean
  /** This device is sharing its connection as a hotspot (DISC-048). */
  hotspot: boolean
  /** mDNS resolves peers but sessions cannot start (DISC-047 rule 1). */
  clientIsolationSuspected: boolean
}

export type NetworkKind = 'plain' | 'captive-portal' | 'isolated' | 'hotspot'

/** A reason the Nearby sheet can explain; the UI owns the wording. */
export type NetworkNote = 'limited-network' | 'client-isolation'

export interface NetworkState {
  kind: NetworkKind
  /** The internet is missing or intercepted. Local sync still works. */
  limited: boolean
  vpnActive: boolean
  metered: boolean
  notes: NetworkNote[]
}

/**
 * Reads the signals into the state the sheet shows. Discovery and pairing do
 * not consult this: it decides copy, never permission.
 */
export function readNetworkState(signals: NetworkSignals): NetworkState {
  const limited = signals.internetReachable === false || signals.captivePortal === true
  const kind: NetworkKind =
    signals.captivePortal === true
      ? 'captive-portal'
      : signals.clientIsolationSuspected
        ? 'isolated'
        : signals.hotspot
          ? 'hotspot'
          : 'plain'
  const notes: NetworkNote[] = []
  if (limited) notes.push('limited-network')
  if (signals.clientIsolationSuspected) notes.push('client-isolation')
  return {
    kind,
    limited,
    vpnActive: signals.vpnActive,
    metered: signals.metered,
    notes,
  }
}

// ─── The limited-network note (DISC-045 rule 4) ─────────────────────────────

/** The note is dismissed per network for a day. */
export const LIMITED_NETWORK_NOTE_WINDOW_MS = 24 * 60 * 60 * 1000

/**
 * True when the limited-network note should appear: the network is limited and
 * this network has not been dismissed inside the window. A different network
 * starts fresh.
 */
export function shouldShowLimitedNetworkNote(opts: {
  limited: boolean
  networkId: string
  dismissals: Readonly<Record<string, number>>
  now: number
  windowMs?: number
}): boolean {
  if (!opts.limited) return false
  const dismissedAt = opts.dismissals[opts.networkId]
  if (dismissedAt === undefined) return true
  const windowMs = opts.windowMs ?? LIMITED_NETWORK_NOTE_WINDOW_MS
  return opts.now - dismissedAt >= windowMs
}

// ─── Scanning duty (DISC-015, DISC-048 rule 3) ──────────────────────────────

/** Background scanning: 15 seconds on, 105 seconds off (DISC-015, a proposal). */
export const DISCOVERY_DUTY = { onMs: 15_000, offMs: 105_000 } as const

/**
 * Metered scanning stretches the quiet part to 5 minutes. The spec asks for a
 * reduced duty on metered connections without naming numbers, so this is a
 * proposal and lives next to the base cycle where a review can change it.
 */
export const METERED_DISCOVERY_DUTY = { onMs: 15_000, offMs: 285_000 } as const

export interface DutyCycle {
  /** True while the sheet is open: scanning runs continuously. */
  continuous: boolean
  onMs: number
  offMs: number
}

/**
 * The scan cycle to run now, or null when nothing should scan. With the sheet
 * open scanning is continuous; otherwise the background duty applies, and
 * battery saver or a screen-off device without background scanning stops it
 * (DISC-015, LSYN-024).
 */
export function discoveryDutyCycle(opts: {
  sheetOpen: boolean
  metered: boolean
  batterySaver: boolean
  screenOff: boolean
  backgroundScan: boolean
}): DutyCycle | null {
  if (opts.sheetOpen) return { continuous: true, onMs: 0, offMs: 0 }
  if (opts.batterySaver) return null
  if (opts.screenOff && !opts.backgroundScan) return null
  const cycle = opts.metered ? METERED_DISCOVERY_DUTY : DISCOVERY_DUTY
  return { continuous: false, onMs: cycle.onMs, offMs: cycle.offMs }
}

// ─── Session failure advice (DISC-046 rule 2, DISC-047 rules 1 to 3) ────────

export type SessionAdviceReason = 'client-isolation' | 'vpn-likely' | 'limited-network' | 'generic'

export interface SessionAdvice {
  reason: SessionAdviceReason
  /** Offer Wi-Fi Direct or BLE pairing from the error (DISC-047 rule 2). */
  offerDirectRadio: boolean
  /** Router settings are a last-resort footnote, never the primary path (rule 3). */
  routerChangeIsFootnote: boolean
}

/**
 * What to tell the user when a session could not start. Peers that resolve but
 * cannot exchange a byte point at client isolation; otherwise a VPN is named as
 * a likely cause, then a limited network. The advice never blocks a retry.
 */
export function sessionFailureAdvice(opts: {
  /** Discovery found the peer on this network. */
  peerResolved: boolean
  /** The session exchanged at least one frame. */
  sessionStarted: boolean
  vpnActive: boolean
  limited: boolean
}): SessionAdvice {
  const reason: SessionAdviceReason =
    opts.peerResolved && !opts.sessionStarted
      ? 'client-isolation'
      : opts.vpnActive
        ? 'vpn-likely'
        : opts.limited
          ? 'limited-network'
          : 'generic'
  return {
    reason,
    offerDirectRadio: reason === 'client-isolation' || reason === 'vpn-likely',
    routerChangeIsFootnote: true,
  }
}

// ─── Network change and flapping (DISC-049) ─────────────────────────────────

/** More than three changes inside a minute counts as flapping (DISC-049 rule 3). */
export const NETWORK_FLAP_LIMIT = 3
export const NETWORK_FLAP_WINDOW_MS = 60_000
/** Flapping pauses scanning for two minutes. */
export const NETWORK_FLAP_PAUSE_MS = 120_000

export interface FlapState {
  /** Scanning is paused because the network is flapping. */
  paused: boolean
  /** When the pause ends, or null. */
  resumeAt: number | null
  /** Changes inside the window, for the diagnostics log. */
  changesInWindow: number
}

/** Drops change times that fell out of the window, keeping the array bounded. */
export function recentNetworkChanges(
  changeTimes: readonly number[],
  now: number,
  windowMs: number = NETWORK_FLAP_WINDOW_MS,
): number[] {
  return changeTimes.filter((at) => now - at < windowMs).sort((a, b) => a - b)
}

/**
 * The flap decision for the current moment. A device that bounces between two
 * networks should not burn the radio retrying; scanning pauses for two minutes
 * from the last change and then resumes on its own.
 */
export function flapState(
  changeTimes: readonly number[],
  now: number,
  opts: { limit?: number; windowMs?: number; pauseMs?: number } = {},
): FlapState {
  const limit = opts.limit ?? NETWORK_FLAP_LIMIT
  const windowMs = opts.windowMs ?? NETWORK_FLAP_WINDOW_MS
  const pauseMs = opts.pauseMs ?? NETWORK_FLAP_PAUSE_MS
  const recent = recentNetworkChanges(changeTimes, now, windowMs)
  if (recent.length <= limit) {
    return { paused: false, resumeAt: null, changesInWindow: recent.length }
  }
  const last = recent[recent.length - 1]!
  const resumeAt = last + pauseMs
  return { paused: now < resumeAt, resumeAt, changesInWindow: recent.length }
}

// ─── Bind addresses (DISC-046 rule 3) ───────────────────────────────────────

/**
 * True for an address local sync may bind to: the private LAN, or the IPv6
 * link-local and unique-local ranges. Anything else, including tunnel ranges
 * such as 100.64/10, is refused so local traffic never rides a VPN on purpose
 * (DISC-046 rule 3).
 */
export function isLinkLocalBindAddress(address: string): boolean {
  const value = address.trim()
  if (value.length === 0) return false
  if (value.includes(':')) {
    const lower = value.toLowerCase()
    if (lower === '::1') return true
    return (
      lower.startsWith('fe80:') || lower.startsWith('fe80::') || /^f[cd][0-9a-f]{2}:/.test(lower)
    )
  }
  const parts = value.split('.')
  if (parts.length !== 4) return false
  const octets = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : Number.NaN))
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false
  const [a, b] = octets as [number, number, number, number]
  if (a === 10) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  // Link-local, which is where a device with no DHCP address still works.
  if (a === 169 && b === 254) return true
  return false
}
