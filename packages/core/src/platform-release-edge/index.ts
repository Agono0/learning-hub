/**
 * @file index.ts
 * @description Signing and distribution edge rules (spec 25, PLAT-650..657).
 *
 * Pure, no I/O. Certificate expiry alerts at 90, 30 and 7 days (PLAT-650 rule 1, proposal);
 * renewal never changes app identity (rule 2); notarization failures block release, never
 * get skipped (PLAT-651 rule 1).
 */

/** Certificate expiry alert thresholds in days (PLAT-650 rule 1, proposal). */
export const CERT_EXPIRY_ALERT_DAYS = [90, 30, 7] as const

export function certExpiryAlert(daysRemaining: number): boolean {
  return CERT_EXPIRY_ALERT_DAYS.some((d) => daysRemaining <= d)
}

export function renewalChangesIdentity(): false {
  return false
}

/** Notarization is never skipped as a workaround (PLAT-651 rule 1). */
export function notarizationSkippable(): false {
  return false
}

/** Rejections record the cited rule and resolution; metadata fixes need no build where allowed (PLAT-652). */
export function metadataRejectionNeedsBuild(): false {
  return false
}

/** Sideload builds are signed, checksummed and behave like store builds except the update channel (PLAT-653). */
export function sideloadBuildUnsigned(): false {
  return false
}

export function sideloadDiffersFromStore(): readonly ['update-channel'] {
  return ['update-channel']
}

/** Key rotation is rehearsed in a staging channel first (PLAT-654 rule 3). */
export function rotationRehearsal(): 'staging-channel-first' {
  return 'staging-channel-first'
}

/** Beta builds are versioned distinctly and report their channel in diagnostics (PLAT-655 rule 1). */
export function betaReportsChannel(): true {
  return true
}

/** Enterprise distribution uses platform-sanctioned channels only (PLAT-656 rule 1). */
export function enterpriseChannel(): 'platform-sanctioned' {
  return 'platform-sanctioned'
}

/** Third-party notices regenerate from the dependency manifest per release (PLAT-657 rule 2). */
export function noticesSource(): 'dependency-manifest-per-release' {
  return 'dependency-manifest-per-release'
}
