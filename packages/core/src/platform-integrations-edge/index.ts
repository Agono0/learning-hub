/**
 * @file index.ts
 * @description Deep-link fallbacks, system search scope, search localization, background network
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * limits, certificate pinning and CLI/MCP compatibility
 * (spec 25, PLAT-311..313, PLAT-539, PLAT-542, PLAT-544, PLAT-631, PLAT-694, PLAT-714, PLAT-720,
 * PLAT-757, PLAT-758).
 *
 * Pure, no I/O. Two themes run through these entries: the app keeps user content out of system
 * indexes it does not control (PLAT-311..313), and every link or client that fails says why in a
 * way that leaks nothing (PLAT-539 rule 2, PLAT-544 rule 2).
 */

/** System search surfaces the app deliberately stays out of in v1 (PLAT-311..313). */
export const SYSTEM_SEARCH_SURFACES = ['windows-search', 'android-app-search', 'spotlight'] as const
export type SystemSearchSurface = (typeof SYSTEM_SEARCH_SURFACES)[number]

/**
 * v1 registers no handler and indexes nothing, so an upgrade from that state needs no cleanup
 * (PLAT-311 rule 4, PLAT-312 rule 4, PLAT-313 rule 4).
 */
export function systemSearchIndexed(surface: SystemSearchSurface): false {
  void surface
  return false
}

/** A future integration would follow the same minimization rules (PLAT-311..313 rule 3). */
export function futureIntegrationNeedsMinimization(): true {
  return true
}

/** The states a link can land in (PLAT-539, PLAT-544). */
export const LINK_STATES = ['resolved', 'not-found', 'expired'] as const
export type LinkState = (typeof LINK_STATES)[number]

/**
 * A dead link lands on a not-found view with a search affordance that never reveals whether the
 * item ever existed (PLAT-539 rules 1 and 2).
 */
export interface NotFoundView {
  state: 'not-found'
  searchAffordance: true
  revealsExistence: false
}

export function notFoundView(): NotFoundView {
  return { state: 'not-found', searchAffordance: true, revealsExistence: false }
}

/** A moved item resolves through its stable id where the format supports one (PLAT-539 rule 3). */
export function movedItemResolves(hasStableId: boolean): 'resolved' | 'not-found' {
  return hasStableId ? 'resolved' : 'not-found'
}

/**
 * A universal link falls back to the web app when the app is missing, and the web shows the same
 * content or an install prompt (PLAT-542 rules 1 and 2).
 */
export function universalLinkFallback(
  webSupportsContent: boolean,
): 'web-content' | 'install-prompt' {
  return webSupportsContent ? 'web-content' : 'install-prompt'
}

/** A custom-scheme link never falls back to web (PLAT-542 rule 4). */
export function customSchemeFallsBackToWeb(): false {
  return false
}

/** Broken association files are monitored and page the release process (PLAT-542 rule 3). */
export function brokenAssociationFilePages(): true {
  return true
}

/**
 * An expired or revoked share shows one expired state with no reason detail, and expiry is
 * enforced by the service or by metadata rather than the client clock (PLAT-544 rules 1 to 3).
 */
export function expiredShareState(reason: 'expired' | 'revoked'): {
  state: 'expired'
  reasonDetail: null
} {
  void reason
  return { state: 'expired', reasonDetail: null }
}

/** Expiry enforcement belongs to the service or to metadata, never the client clock alone (r3). */
export function expiryEnforcedByClientClock(): false {
  return false
}

/** The sharer sees expiry in the share management UI (PLAT-544 rule 4). */
export function sharerSeesExpiry(): true {
  return true
}

/** Languages with a search fixture set (PLAT-631 rule 4). */
export const SEARCH_FIXTURE_LANGUAGES = ['en', 'ar', 'zh', 'ja'] as const
export type SearchLanguage = (typeof SEARCH_FIXTURE_LANGUAGES)[number]

/** Tokenization and stemming come from the platform or ICU, unverified per platform (PLAT-631 r1). */
export const SEARCH_TOKENIZER_VERIFIED_PER_PLATFORM = false

/** Arabic search uses the shared normalization, and CJK works without spaces (PLAT-631 r2, r3). */
export function arabicSearchUsesNormalization(): true {
  return true
}

export function cjkSearchNeedsSpaces(): false {
  return false
}

/** The CLI announces its version and the server rejects a version below the minimum (PLAT-694 r1). */
export function cliAccepted(version: number, minimum: number): boolean {
  return Number.isFinite(version) && Number.isFinite(minimum) && version >= minimum
}

/** Version skew warnings appear in machine output metadata, not only human text (PLAT-694 r2). */
export function versionSkewInMachineOutput(): true {
  return true
}

/** A breaking CLI change bumps the major version with migration notes (PLAT-694 rule 3). */
export function breakingCliChangeBumpsMajor(): true {
  return true
}

/** Supported MCP clients are listed with tested versions (PLAT-714 rule 1). */
export interface McpClientSupport {
  client: string
  testedVersion: string
}

export function mcpClientSupport(client: string, testedVersion: string): McpClientSupport {
  return { client, testedVersion }
}

/**
 * Capability negotiation happens per protocol and an unknown capability degrades safely
 * (PLAT-714 rule 2).
 */
export function unknownCapabilityOutcome(): 'degrade-safely' {
  return 'degrade-safely'
}

/** Tool descriptions are complete and current, and overlap merges rather than grows (PLAT-720). */
export interface McpToolDescription {
  name: string
  description: string
  parameterExamples: number
}

export function mcpToolDescription(
  name: string,
  description: string,
  parameterExamples: number,
): McpToolDescription {
  return { name, description, parameterExamples }
}

/** A tool description is complete only with prose and at least one parameter example (PLAT-720 r2). */
export function mcpToolDescriptionComplete(tool: McpToolDescription): boolean {
  return tool.description.trim().length > 0 && tool.parameterExamples > 0
}

/** Overlapping tools merge; the tool count stays small (PLAT-720 rule 3). */
export function mcpToolsMergeOverlapping(overlapping: boolean): 'merge' | 'keep' {
  return overlapping ? 'merge' : 'keep'
}

/**
 * Background transfers use the platform's designated APIs, and a throttled transfer surfaces as
 * deferred rather than failed (PLAT-757 rules 1 and 2).
 */
export function throttledTransferState(): 'deferred' {
  return 'deferred'
}

/** Foreground resume continues deferred work immediately (PLAT-757 rule 3). */
export function foregroundResumesDeferred(): true {
  return true
}

/** Pinning policy covers the pin set, rotation and failure behavior (PLAT-758 rule 1). */
export interface PinningPolicy {
  pins: readonly string[]
  rotationPlan: string
  failureBehavior: 'refuse-and-explain'
}

export function pinningPolicy(pins: readonly string[], rotationPlan: string): PinningPolicy {
  return { pins, rotationPlan, failureBehavior: 'refuse-and-explain' }
}

/** Pin failure copy is distinct from a generic TLS failure (PLAT-758 rule 2). */
export function pinFailureCode(): 'pin-mismatch' {
  return 'pin-mismatch'
}

/** Pin rotation ships ahead of the certificate change with an overlap window (PLAT-758 rule 3). */
export function pinRotationOverlaps(): true {
  return true
}

/** A debugging override exists only in developer builds (PLAT-758 rule 4). */
export function pinOverrideAllowed(developerBuild: boolean): boolean {
  return developerBuild === true
}
