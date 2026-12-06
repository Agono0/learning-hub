/**
 * Test helper: a principal that holds some capabilities and not others, so a route's capability
 * gate can be seen refusing.
 *
 * The gate is `requirePrincipal` in `apps/web/src/lib/auth.ts` (the capability check is the
 * `hasCapability` line near the end). Nothing in the repo could reach it before this helper: the
 * only principal a test could build was the owner, whose session carries `*`, so every gated route
 * answered 200 and a handler that dropped its capability passed every test.
 *
 * This does not construct a Principal and does not mock the gate. It replaces the one function that
 * decides what a credential carries (`authenticateKey`), and leaves `resolvePrincipal`,
 * `hasCapability` and `requirePrincipal` running for real. A test using it gets a genuine 403
 * `capability_missing` from the handler.
 *
 * It takes the real lookup rather than importing one, because the test that uses it mocks the
 * module `apps/web/src/lib/auth.ts` reads `principalLookup` from; a helper that imported that module
 * itself would receive the mock and recurse.
 *
 * That module is `@learning-hub/db/repos/owner-auth`, not the `@learning-hub/db` index. #4814
 * (5e81df2a2) moved the import off the index, so a mock on the index no longer reaches the resolver:
 * the real `authenticateKey` runs, refuses the test bearer as `key_refused`, and every request in
 * the suite answers 401 before any route code runs. Mocking the wrong module does not fail loudly
 * at import time - it just makes the suite test the real gate instead of the stubbed one.
 *
 *   vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
 *     const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
 *     return { ...real, principalLookup: () => restrictedPrincipalLookup(real.principalLookup()) }
 *   })
 */
import type { PrincipalLookup } from '@learning-hub/core/auth/index'

/** The bearer value the stub authenticates. Any other bearer is refused as an unknown key. */
export const RESTRICTED_BEARER = 'test-restricted-key'

export interface RestrictedKeyOptions {
  /**
   * Scopes the key carries. Defaults to `page:write`, which grants content capabilities and no
   * capture ones, so the capture automation routes refuse it. Note that `SCOPE_CAPABILITIES` in
   * `packages/core/src/publicapi/scopes.ts` has no capture entries at all, so no scope string can
   * give a key `capture.organize`; only the owner's session holds it.
   */
  scopes?: readonly string[]
  workspaceId?: string
  /** Actor the key speaks for. Defaults to the paired owner, so the member check does not fire first. */
  actorId?: string
}

/**
 * The real lookup, with authentication replaced by a key of known scopes.
 *
 * `actorOwnsOrBelongs` answers true: this helper is about capabilities, and a seat check failing
 * first would hide the refusal under test.
 */
export function restrictedPrincipalLookup(
  real: PrincipalLookup,
  opts: RestrictedKeyOptions = {},
): PrincipalLookup {
  return {
    sessionByTokenHash: (hash) => real.sessionByTokenHash(hash),
    touchSession: (id, nowIso) => real.touchSession(id, nowIso),
    ownerActorId: () => real.ownerActorId(),
    actorOwnsOrBelongs: () => true,
    authenticateKey: (presented) =>
      presented === RESTRICTED_BEARER
        ? {
            ok: true,
            // Resolved at request time, not at construction: the lookup is built before the owner
            // is paired in some suites, and a stale null here reads as a member and the seat check
            // fires before the capability check.
            actorId: opts.actorId ?? real.ownerActorId() ?? 'actor-test',
            workspaceId: opts.workspaceId ?? 'ws-test',
            scopes: opts.scopes ?? ['page:write'],
            keyId: 'key-test',
          }
        : { ok: false, reason: 'unknown_key' },
  }
}

/** Headers for a request that authenticates as the restricted key. */
export function restrictedBearerHeaders(origin = 'http://localhost:3000'): Record<string, string> {
  return {
    authorization: `Bearer ${RESTRICTED_BEARER}`,
    host: new URL(origin).host,
    'sec-fetch-site': 'same-origin',
  }
}
