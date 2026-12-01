/**
 * Access seam for the nearby (local sync) API routes (spec 26-local-sync).
 *
 * Every nearby route calls {@link requirePrincipal} before it reads a body or touches state, so
 * the default-deny rollout has an explicit declaration to work from instead of an implicit
 * "no guard here". `apps/web/tests/nearby-access.test.ts` fails when a nearby route skips it.
 *
 * The app ships single-user per device today, so this answers with the local owner. It fails
 * closed: a caller that arrives with credentials we cannot verify yet is refused rather than
 * treated as the owner, because that means a real principal exists and lane L8's guard has not
 * been swapped in.
 */
import { ApiError } from '@/lib/api'

export interface NearbyPrincipal {
  principalId: string
}

/**
 * Local single-user mode: one owner per device, no accounts, no remote callers. Lane L8's
 * default-deny `requirePrincipal` flips this to false and replaces the swap point below.
 */
const LOCAL_SINGLE_USER_MODE = true

/** The local owner's principal id, used while the device has a single user. */
const LOCAL_OWNER_PRINCIPAL_ID = 'local'

/**
 * Returns the caller's principal or throws 401. One line to swap:
 * `return requireLane8Principal(req)` once lane L8's guard lands.
 */
export function requirePrincipal(req: Request): NearbyPrincipal {
  // SWAP POINT: replace the body of this function with lane L8's requirePrincipal(req).
  if (!LOCAL_SINGLE_USER_MODE) throw new ApiError(401, 'principal required')
  if (req.headers.get('authorization')) {
    // Fail closed: credentials mean a real principal this build cannot verify yet.
    throw new ApiError(401, 'principal guard not wired')
  }
  return { principalId: LOCAL_OWNER_PRINCIPAL_ID }
}
