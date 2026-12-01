/**
 * The Apple local network privilege (spec 26, DISC-026 to DISC-030).
 *
 * On iOS, iPadOS, macOS and visionOS, any local network operation needs a
 * per-app privilege with three states: undetermined, allowed, denied. This
 * module is the executable version of that matrix, so the networking stack asks
 * one question instead of every call site remembering the rules.
 *
 * The rules that change behaviour:
 *
 * 1. Inbound-only operations work before the grant. A listener can start while
 *    the privilege is undetermined; browsing, advertising and outbound connects
 *    wait (DISC-028 rule 6).
 * 2. The system may deny an operation before the user answers the alert, so a
 *    blocked operation is a wait or a retry, never a permanent failure
 *    (DISC-026 rule 4).
 * 3. A background operation while undetermined is denied without showing the
 *    alert and the decision is not recorded, so discovery never auto-starts from
 *    a background context (rule 7).
 * 4. Denial lands on a state with an explanation and a Settings path (rule 3).
 *
 * The declarations themselves (Info.plist and the multicast entitlement) live in
 * the native project; this module states what must be there and checks that a
 * declared Bonjour type matches the one the session is initialized with.
 */

// ─── Privilege states and decisions (DISC-026) ──────────────────────────────

export type LocalNetworkPrivilege = 'undetermined' | 'allowed' | 'denied'

export type ApplePlatform = 'ios' | 'ipados' | 'macos' | 'visionos'

export type PrivilegeRefusal = 'denied' | 'waiting-for-prompt' | 'background-while-undetermined'

export interface PrivilegeDecision {
  allowed: boolean
  reason: PrivilegeRefusal | null
  /** This operation is the one that shows the system alert. */
  promptNow: boolean
  /** Offer the Settings path; only denial needs it. */
  settingsDeepLink: boolean
  /** A refusal here is a wait or a retry, never a permanent failure (rule 4). */
  retryable: boolean
}

/**
 * What to do with an operation right now. An operation that does not need the
 * privilege is always allowed, whatever the state.
 */
export function localNetworkDecision(opts: {
  privilege: LocalNetworkPrivilege
  foreground: boolean
  operation: LocalNetworkOperation
}): PrivilegeDecision {
  if (!operationNeedsPrivilege(opts.operation)) {
    return {
      allowed: true,
      reason: null,
      promptNow: false,
      settingsDeepLink: false,
      retryable: false,
    }
  }
  if (opts.privilege === 'allowed') {
    return {
      allowed: true,
      reason: null,
      promptNow: false,
      settingsDeepLink: false,
      retryable: false,
    }
  }
  if (opts.privilege === 'denied') {
    return {
      allowed: false,
      reason: 'denied',
      promptNow: false,
      settingsDeepLink: true,
      retryable: false,
    }
  }
  // Undetermined: the first foreground operation prompts, a background one does not.
  if (!opts.foreground) {
    return {
      allowed: false,
      reason: 'background-while-undetermined',
      promptNow: false,
      settingsDeepLink: false,
      retryable: true,
    }
  }
  return {
    allowed: false,
    reason: 'waiting-for-prompt',
    promptNow: true,
    settingsDeepLink: false,
    retryable: true,
  }
}

// ─── The operation matrix (DISC-028) ────────────────────────────────────────

export type LocalNetworkOperation =
  | 'tcp-outgoing'
  | 'tcp-listen'
  | 'tcp-accept'
  | 'udp-unicast-send'
  | 'udp-unicast-receive'
  | 'udp-multicast-send'
  | 'udp-multicast-receive'
  | 'udp-connect'
  | 'resolve-local-name'
  | 'resolve-public-name'
  | 'bonjour-register'
  | 'bonjour-browse'
  | 'bonjour-resolve'

/** The rows that need the privilege (DISC-028 rule 1). */
export const OPERATIONS_REQUIRING_PRIVILEGE: readonly LocalNetworkOperation[] = [
  'tcp-outgoing',
  'udp-unicast-send',
  'udp-multicast-send',
  'udp-connect',
  'udp-multicast-receive',
  'resolve-local-name',
  'bonjour-register',
  'bonjour-browse',
  'bonjour-resolve',
]

export function operationNeedsPrivilege(operation: LocalNetworkOperation): boolean {
  return OPERATIONS_REQUIRING_PRIVILEGE.includes(operation)
}

/** The rows that keep working before the grant (rule 2). */
export function operationAllowedBeforeGrant(operation: LocalNetworkOperation): boolean {
  return !operationNeedsPrivilege(operation)
}

// ─── Declarations (DISC-027, DISC-029 rule 1) ───────────────────────────────

/** The Bonjour type passed to the session initializer (proposal name). */
export const SYNC_BONJOUR_TYPE = 'learninghub-sync'
/** The same type in the underscored form `NSBonjourServices` expects. */
export const SYNC_BONJOUR_SERVICE = '_learninghub-sync._tcp'

export interface AppleDeclarations {
  usageDescriptionKey: 'NSLocalNetworkUsageDescription'
  /** Every service type the app registers or browses. */
  bonjourServices: string[]
  /** iOS multicast send and receive needs the entitlement; macOS does not. */
  requiresMulticastEntitlement: boolean
}

/**
 * What the bundle must declare for a platform (DISC-027). Only the app's own
 * service type is declared, never a wildcard browse of every advertised type.
 */
export function appleDeclarations(platform: ApplePlatform): AppleDeclarations {
  return {
    usageDescriptionKey: 'NSLocalNetworkUsageDescription',
    bonjourServices: [SYNC_BONJOUR_SERVICE],
    requiresMulticastEntitlement: platform !== 'macos',
  }
}

/** `learninghub-sync` becomes `_learninghub-sync._tcp`, which is what the plist needs. */
export function bonjourServiceEntry(type: string): string {
  const trimmed = type.trim().replace(/^_/, '')
  const bare = trimmed.endsWith('._tcp') ? trimmed.slice(0, -'._tcp'.length) : trimmed
  return `_${bare}._tcp`
}

/**
 * True when the declared list contains the service for this type, byte for byte
 * (DISC-029 acceptance 1). A near miss is a failure, not a match.
 */
export function declaredServiceMatches(declared: readonly string[], type: string): boolean {
  return declared.includes(bonjourServiceEntry(type))
}

// ─── Multipeer banner (DISC-029 rule 5) ─────────────────────────────────────

/** Three failed sessions in a row with peers visible means the privilege is the likely cause. */
export const MULTIPEER_BANNER_THRESHOLD = 3

export function multipeerBannerDue(opts: {
  peersFound: boolean
  consecutiveFailedSessions: number
}): boolean {
  return opts.peersFound && opts.consecutiveFailedSessions >= MULTIPEER_BANNER_THRESHOLD
}

// ─── Edge cases (DISC-030) ──────────────────────────────────────────────────

export interface AppleDiscoveryContext {
  platform: ApplePlatform
  isAppClip: boolean
  isExtension: boolean
  isSimulator: boolean
  sharedIpad: boolean
}

export type DiscoveryStartRefusal = 'app-clip' | 'extension'

/**
 * Whether discovery may start at all in this context. App Clips cannot do local
 * network operations, and an extension runs in the background where an
 * undetermined privilege is denied without a prompt (DISC-030 rules 1 and 5).
 */
export function discoveryStartRefusal(
  context: AppleDiscoveryContext,
): DiscoveryStartRefusal | null {
  if (context.isAppClip) return 'app-clip'
  if (context.isExtension) return 'extension'
  return null
}

/** The simulator does not model local network privacy; discovery tests need devices. */
export function simulatorSupportsLocalNetworkPrivacy(): false {
  return false
}

/** Shared iPad gives every user the same privilege state; never imply per-user privacy. */
export function privilegeIsPerUser(context: AppleDiscoveryContext): boolean {
  if (context.sharedIpad) return false
  return context.platform === 'macos'
}
