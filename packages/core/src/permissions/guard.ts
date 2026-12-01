/**
 * Deny by default (PRM-080). A principal with no grant gets nothing, an unknown capability is
 * denied for every role, and a body workspace id never widens what the principal can reach.
 *
 * The route inventory below is the declaration half: a route that is not listed and not
 * declared public fails the route-access test, so an undeclared route is caught before it
 * ships rather than served to whoever asks.
 */
export type GuardRole = 'owner' | 'admin' | 'editor' | 'commenter' | 'viewer' | 'none'

export type GuardDecision = 'allow' | 'deny_403' | 'deny_404'

export interface GuardInput {
  role: GuardRole
  /** The capability the route declares, or null when it declares none. */
  capability: string | null
  /** Capabilities the role holds. */
  granted: readonly string[]
  /** Whether the target the request names exists at all. */
  knownTarget: boolean
}

/**
 * The one decision. A missing capability, an unknown capability and a role of `none` all deny:
 * a known target answers 403, an unknown one answers 404 so the refusal cannot confirm existence.
 */
export function decideAccess(input: GuardInput): GuardDecision {
  const { role, capability, granted, knownTarget } = input
  const denial: GuardDecision = knownTarget ? 'deny_403' : 'deny_404'
  if (role === 'none') return denial
  if (!capability) return denial
  if (!granted.includes(capability)) return denial
  return 'allow'
}

/**
 * The workspace a request may touch: the one it names only when the principal belongs to it.
 * A body workspace id outside the memberships is ignored, never trusted (rule 4).
 */
export function resolveWorkspace(
  memberships: readonly string[],
  bodyWorkspaceId: string | null | undefined,
  fallback: string | null,
): string | null {
  if (bodyWorkspaceId && memberships.includes(bodyWorkspaceId)) return bodyWorkspaceId
  return fallback
}

/** Routes that answer without a principal, each with the reason it is public. */
export const PUBLIC_ROUTES: Readonly<Record<string, string>> = {
  'api/calendar.ics/[token]':
    'a calendar app subscribes by address; it cannot send a session cookie, so the address is the credential',
  'api/f/[publicId]': 'a published form, opened by whoever holds the link',
  'api/f/[publicId]/submit': 'a public form submission',
  'api/f/[publicId]/plain': 'a published form, opened as plain HTML when JavaScript is off',
  'api/f/[publicId]/submit-plain': 'a public plain-HTML form submission',
  'api/f/[publicId]/embed': 'a published form inside a frame the owner allowed',
  'api/f/[publicId]/q/[fieldId]':
    'one question of a published form, embedded alone on a site the owner allowed',
  'api/embed/client.js': 'the static script an embed loads from this origin',
  'api/f/[publicId]/upload': 'a public form upload',
  'api/auth/pair': 'redeems a one-time pairing secret; there is no session yet',
  'api/s/[publicId]': 'a published site page, opened by whoever holds the site link',
  'api/s/[publicId]/plain': 'a published site page, read as plain HTML when JavaScript is off',
  'api/s/[publicId]/plain/search': 'a published site search, answered as a plain page',
  'api/s/[publicId]/sitemap.xml': 'a published site sitemap, served only when indexing is on',
  'api/auth/setup':
    'native first-run set-up; the handler itself refuses anything but an in-process call',
}

/** True when a route path is declared public. */
export function isPublicRoute(path: string): boolean {
  return Object.prototype.hasOwnProperty.call(PUBLIC_ROUTES, path)
}
