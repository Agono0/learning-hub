/**
 * Access seam for the nearby (local sync) API routes (spec 26-local-sync).
 *
 * Every nearby route calls {@link requirePrincipal} before it reads a body or touches state,
 * so the default-deny rollout has an explicit declaration to work from instead of an implicit
 * "no guard here". Today the app runs single-user local, so the principal is the local owner;
 * lane L8's `requirePrincipal` guard replaces the body of this function in one place when it
 * lands, and every nearby route inherits it.
 */
export interface NearbyPrincipal {
  principalId: string
}

/**
 * Returns the caller's principal or throws a 401/403 once lane L8's guard is wired in. Today
 * the local owner is the only principal, and the pairing/peers routes never leave the device.
 */
export function requirePrincipal(_req: Request): NearbyPrincipal {
  return { principalId: 'local' }
}
