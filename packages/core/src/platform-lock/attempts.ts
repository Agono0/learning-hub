/**
 * @file attempts.ts
 * @description Failed unlock attempts: input lockout and fallback backoff (spec 25, PLAT-220 rule 4,
 * PLAT-747).
 *
 * Pure, no I/O. The platform layer counts failures and asks here when input is allowed again.
 * Biometric lockout messaging always comes from the platform prompt, never from these rules
 * (PLAT-747 rule 2).
 */

/** Failures before the unlock input pauses (PLAT-220 rule 4, proposal). */
export const MAX_FAILED_ATTEMPTS = 5
/** How long the unlock input pauses after the limit (PLAT-220 rule 4, proposal). */
export const INPUT_LOCKOUT_MS = 30_000

/**
 * Whether the unlock input accepts another attempt. After MAX_FAILED_ATTEMPTS consecutive failures
 * the input pauses for INPUT_LOCKOUT_MS from the last failure (PLAT-220 rule 4).
 */
export function unlockInputAllowed(
  consecutiveFailures: number,
  lastFailureAt: number | null,
  now: number,
): boolean {
  if (consecutiveFailures < MAX_FAILED_ATTEMPTS) return true
  if (lastFailureAt === null || !Number.isFinite(lastFailureAt) || now < lastFailureAt) return false
  return now - lastFailureAt >= INPUT_LOCKOUT_MS
}

/** Fallback backoff steps in milliseconds, doubling to a cap (PLAT-747 rule 4, proposal). */
export const FALLBACK_BACKOFF_STEPS_MS = [1_000, 2_000, 4_000, 8_000, 16_000, 30_000] as const

/**
 * Delay before the next fallback (device credential) attempt is accepted. Index is the count of
 * consecutive fallback failures; the last step repeats after the list ends (PLAT-747 rule 4).
 */
export function fallbackBackoffMs(consecutiveFallbackFailures: number): number {
  if (consecutiveFallbackFailures <= 0) return 0
  const index = Math.min(consecutiveFallbackFailures - 1, FALLBACK_BACKOFF_STEPS_MS.length - 1)
  return FALLBACK_BACKOFF_STEPS_MS[index]
}

/**
 * Whether the fallback prompt may open now, given consecutive fallback failures, the last failure
 * time and the current time (PLAT-747 rule 4).
 */
export function fallbackAllowed(
  consecutiveFallbackFailures: number,
  lastFallbackFailureAt: number | null,
  now: number,
): boolean {
  const wait = fallbackBackoffMs(consecutiveFallbackFailures)
  if (wait === 0) return true
  if (lastFallbackFailureAt === null || !Number.isFinite(lastFallbackFailureAt)) return false
  if (now < lastFallbackFailureAt) return false
  return now - lastFallbackFailureAt >= wait
}

/** Whether the platform offers a credential fallback at all (PLAT-747 rule 1). */
export type FallbackAvailability = 'device-credential' | 'none'

export function chooseFallback(platformAllowsCredential: boolean): FallbackAvailability {
  return platformAllowsCredential ? 'device-credential' : 'none'
}
