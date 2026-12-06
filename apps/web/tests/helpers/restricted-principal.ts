/**
 * Test helper: a real API key with chosen scopes, so a route's capability gate can be seen refusing.
 *
 * The gate is `requirePrincipal` in `apps/web/src/lib/auth.ts` (the capability check is the
 * `hasCapability` line near the end). Before this helper the only principal a test could build was
 * the owner, whose session carries `*`, so every gated route answered 200 and a handler that
 * dropped its capability passed every test.
 *
 * A key is minted through `createApiKey` and sent as `Authorization: Bearer`, so the whole path
 * runs for real: `parseKey`, the prefix lookup, the constant-time hash compare, the revocation and
 * expiry reads, `principalActive`'s seat check, `capabilitiesForScopes` and `hasCapability`. The
 * refusal a test sees is therefore a real refusal of a real credential, not a stub answering.
 *
 * It used to replace `principalLookup` through `vi.mock('@learning-hub/db')` instead. That seam
 * broke silently-ish when #4814 moved `lib/auth.ts` onto `@learning-hub/db/repos/owner-auth`: the
 * package-index mock no longer intercepted the import the route actually used, so every suite built
 * on it authenticated nothing and saw a 401 where it asserted a 403. A key that is really in the
 * database cannot go out of date that way.
 *
 *   const key = mintRestrictedKey(owner)                       // page:write, its own workspace
 *   const key = mintRestrictedKey(owner, { workspaceId })      // pinned to a workspace the suite made
 *   const key = mintRestrictedKey(owner, { scopes: ['deck:read'] })
 *
 * `key.headers` is what a request carries; it reads the key's value once, at mint time.
 */
import { apiKeysRepo, createWorkspace } from '@learning-hub/db'
import type { TestOwner } from './principal'

export interface RestrictedKeyOptions {
  /**
   * Scopes the key carries. Defaults to `page:write`, which grants the content capabilities and no
   * capture, danger or admin ones, so those routes refuse it. Note that `SCOPE_CAPABILITIES` in
   * `packages/core/src/publicapi/scopes.ts` has no entry for capabilities such as `capture.organize`
   * or `backup.restore`, so no scope string can give a key one; only the owner's session holds them.
   */
  scopes?: readonly string[]
  /** Workspace the key is pinned to. A live one is created for the owner when this is omitted. */
  workspaceId?: string
  label?: string
  /** Origin the returned headers describe. Only the host is taken from it. */
  origin?: string
}

export interface RestrictedKey {
  /** The key value, shown once by `createApiKey` and never readable again. */
  value: string
  /** The workspace the key is pinned to: `requirePrincipal` refuses it anywhere else. */
  workspaceId: string
  /** Headers for a request authenticated by this key. No cookie, so no session can answer for it. */
  headers: Record<string, string>
}

let made = 0

/**
 * Create a live workspace owned by the test's owner.
 *
 * The owner holds a seat in every live workspace, which is what `principalActive` asks before it
 * accepts a key; a workspace that does not exist answers `principal_removed`, and the suite would
 * then be about the seat rather than about the capability.
 */
export function keyWorkspace(owner: TestOwner, name = 'Key gate'): string {
  made += 1
  return createWorkspace({
    name,
    slug: `key-gate-${process.pid}-${made}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
}

/** Mint a real key for the owner, with the scopes the caller names. */
export function mintRestrictedKey(
  owner: TestOwner,
  opts: RestrictedKeyOptions = {},
): RestrictedKey {
  const workspaceId = opts.workspaceId ?? keyWorkspace(owner)
  const value = apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: opts.label ?? 'restricted key',
    scopes: [...(opts.scopes ?? ['page:write'])],
  }).value
  const origin = opts.origin ?? 'http://localhost:3000'
  return {
    value,
    workspaceId,
    headers: {
      authorization: `Bearer ${value}`,
      host: new URL(origin).host,
      'sec-fetch-site': 'same-origin',
    },
  }
}
