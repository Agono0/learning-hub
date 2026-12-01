/**
 * @file index.ts
 * @description Signing and distribution rules (spec 25, PLAT-230..234).
 *
 * Pure, no I/O. Release keys live in CI secrets; nothing signing-related is ever committed
 * (PLAT-230 rule 1, PLAT-231 rule 1); version codes increase monotonically across every
 * channel (PLAT-230 rule 3).
 */

/** Debug keystores never ship and are never committed (PLAT-230 rule 1). */
export function debugKeystoreShipped(): false {
  return false
}

/** Direct-distribution APKs are signed with the same key as Play so updates cross over (PLAT-230 rule 2). */
export function directApkSigningKey(): 'same-as-play' {
  return 'same-as-play'
}

/** Version codes increase monotonically across every channel; no resets (PLAT-230 rule 3). */
export function versionCodeValid(candidate: number, previousMax: number): boolean {
  return candidate > previousMax
}

/** Ad-hoc iOS distribution is not a channel (PLAT-231 rule 2). */
export function iosAdHocChannel(): false {
  return false
}

/** Every entitlement carries a justification comment (PLAT-231 rule 4, PLAT-233 rule 4). */
export function entitlementJustified(comment: string): boolean {
  return comment.trim().length > 0
}

/** Unsigned Windows builds never reach users, including betas (PLAT-232 rule 1). */
export function unsignedBuildReachesUsers(): false {
  return false
}

/** Windows store distribution is out of scope for v1 (PLAT-232 rule 3). */
export function windowsStoreInScope(): false {
  return false
}

/** An unstapled macOS build is a failed release (PLAT-233 rule 2). */
export function unstapledBuildReleasable(): false {
  return false
}

/** Gatekeeper never warns on a supported install path (PLAT-233 rule 1). */
export function supportedPathGatekeeperWarning(): false {
  return false
}

/** Linux v1 formats: AppImage plus deb; rpm and Flatpak are later (PLAT-234 rule 1, proposal). */
export const LINUX_V1_FORMATS = ['appimage', 'deb'] as const

/** Release checksums publish with the release notes (PLAT-234 rule 2). */
export function checksumsPublished(): true {
  return true
}

/** No post-install script requires root beyond what the format itself needs (PLAT-234 rule 4). */
export function postInstallNeedsExtraRoot(): false {
  return false
}
