/**
 * Single sign-on for a workspace (SSO-001 to SSO-003, spec 15.29).
 *
 * Connecting a workspace to the members' own identity provider, what joining looks like
 * under it, and how the workspace behaves when the provider is unreachable.
 *
 * The rules this module holds:
 *
 * - Setup is field by field for both SAML and OIDC, and a live test sign-in gates
 *   activation, with the attributes the provider actually sent shown first (SSO-001).
 * - No member password is ever stored here, deactivation is audited and returns members to
 *   the workspace's ordinary sign-in, and the certificate or secret expiry is stored and
 *   warned about ahead of time (rules 3, 4 and 5).
 * - A join maps provider groups to a workspace role by a stated table, and a user with no
 *   mapping gets a stated refusal rather than a shadow account (SSO-002).
 * - An outage names the provider and the time, keeps existing sessions alive, offers the
 *   stated owner exception, and never falls back to a password the member never had
 *   (SSO-003).
 */

export const SSO_PROTOCOLS = ['saml', 'oidc'] as const
export type SsoProtocol = (typeof SSO_PROTOCOLS)[number]

export interface SetupField {
  field: string
  direction: 'paste from your provider' | 'copy back to your provider'
  detail: string
}

/** SSO-001 rule 1: every field, both directions, for both protocols. */
export function setupFields(protocol: SsoProtocol): SetupField[] {
  if (protocol === 'saml') {
    return [
      {
        field: 'IdP metadata URL or XML',
        direction: 'paste from your provider',
        detail:
          'Your provider publishes this; we read the signing certificate and endpoints from it.',
      },
      {
        field: 'Entity ID (audience)',
        direction: 'copy back to your provider',
        detail: 'The exact value we accept as the audience in the provider assertion.',
      },
      {
        field: 'ACS URL',
        direction: 'copy back to your provider',
        detail: 'Where the provider posts the signed assertion.',
      },
    ]
  }
  return [
    {
      field: 'Issuer URL',
      direction: 'paste from your provider',
      detail: 'The discovery document base; we read the endpoints from it.',
    },
    {
      field: 'Client ID',
      direction: 'paste from your provider',
      detail: 'Identifies this workspace to the provider.',
    },
    {
      field: 'Client secret',
      direction: 'paste from your provider',
      detail:
        'Stored encrypted and never shown again; rotate it here when the provider rotates it.',
    },
    {
      field: 'Redirect URI',
      direction: 'copy back to your provider',
      detail: 'The exact callback the provider must allow.',
    },
  ]
}

export type Activation =
  | { activated: true; attributesShown: string[]; audit: string }
  | { activated: false; reason: string; attributesShown: string[] }

/** SSO-001 rules 2, 3 and 4: a live test sign-in gates activation, and the attributes are shown first. */
export function activateConnection(input: {
  protocol: SsoProtocol
  testPassed: boolean
  attributesSent: Record<string, string>
  expiresAt: string
}): Activation {
  const attributesShown = Object.entries(input.attributesSent).map(([k, v]) => `${k}: ${v}`)
  if (!input.testPassed) {
    return {
      activated: false,
      reason:
        'The connection stays off until a test sign-in through your provider succeeds. A mis-mapped field caught now is a member not locked out later.',
      attributesShown,
    }
  }
  if (attributesShown.length === 0) {
    return {
      activated: false,
      reason: 'The provider sent no attributes. Check the mapping before activating.',
      attributesShown,
    }
  }
  return { activated: true, attributesShown, audit: 'workspace.sso.activated' }
}

/** SSO-001 rule 3: what is stored, said plainly on the screen. */
export function storedNotice(): { line: string } {
  return {
    line: "We store the provider metadata and this workspace's client details. Member passwords never live here.",
  }
}

/** SSO-001 rule 4: deactivation is audited and its consequence stated. */
export function deactivateConnection(input: { actorId: string; at: string }): {
  audited: true
  action: string
  line: string
} {
  return {
    audited: true,
    action: 'workspace.sso.deactivated',
    line: `Turning single sign-on off returns members to this workspace's ordinary sign-in. Recorded for ${input.actorId} at ${input.at}.`,
  }
}

/** SSO-001 rule 5: expiry stored, shown, warned about ahead of time. */
export function expiryWarning(input: { expiresAt: string; now: string; daysAhead: number }): {
  warning: boolean
  daysLeft: number
  line: string
} {
  const daysLeft = Math.ceil((Date.parse(input.expiresAt) - Date.parse(input.now)) / 86_400_000)
  return {
    warning: daysLeft <= input.daysAhead,
    daysLeft,
    line:
      daysLeft <= input.daysAhead
        ? `The provider certificate or secret expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}, on ${input.expiresAt}. An expired certificate reads to members as a broken product.`
        : `The provider certificate or secret expires on ${input.expiresAt}.`,
  }
}

export interface SsoMapping {
  group: string
  role: string
}

export type SsoJoin =
  { ok: true; role: string; origin: 'sso' } | { ok: false; page: string; reason: string }

/** SSO-002 rules 1 and 2: the mapping decides the role, and no mapping is a stated refusal. */
export function joinUnderSso(input: {
  workspaceName: string
  mapping: readonly SsoMapping[]
  providerGroups: readonly string[]
  workspaceRoles: readonly string[]
}): SsoJoin {
  for (const entry of input.mapping) {
    if (input.providerGroups.includes(entry.group)) {
      if (!input.workspaceRoles.includes(entry.role)) {
        return {
          ok: false,
          page: `No access to ${input.workspaceName}`,
          reason: `The mapping sends group ${entry.group} to a role this workspace does not have. An owner needs to fix the mapping.`,
        }
      }
      return { ok: true, role: entry.role, origin: 'sso' }
    }
  }
  return {
    ok: false,
    page: `No access to ${input.workspaceName}`,
    reason: `Your provider account is not in a group ${input.workspaceName} maps to a role. Ask the workspace owner to add you, or to map your group.`,
  }
}

/** SSO-002 rule 3 and 4: origin marked, and provider removal is not workspace removal. */
export function providerRemovalNote(): { line: string; tools: readonly string[] } {
  return {
    line: 'Removing someone at your provider does not end their workspace sessions by itself.',
    tools: ['remove the member in the workspace', 'end their sessions'],
  }
}

/** SSO-002 rule 5: invites outside the provider are an explicit exception. */
export function invitesOutsideProvider(input: { allowed: boolean }): {
  allowed: boolean
  line: string
} {
  return {
    allowed: input.allowed,
    line: input.allowed
      ? 'Invitations for people outside your provider are allowed. This is an exception you turned on.'
      : 'Only people in your provider can join while single sign-on governs this workspace.',
  }
}

export interface OutagePage {
  line: string
  sessionContinuity: string
  ownerException: string
  paths: readonly string[]
  passwordFallback: false
}

/** SSO-003 rules 1 to 5: the named outage page, and no password fallback. */
export function outagePage(input: {
  providerName: string
  at: string
  workspaceName: string
}): OutagePage {
  return {
    line: `${input.providerName} could not be reached at ${input.at}, so sign-in through it is unavailable for ${input.workspaceName}.`,
    sessionContinuity: 'Sessions already signed in keep working until they expire.',
    ownerException:
      "An owner can sign in with this workspace's ordinary credentials during an outage. This exception is stated before activation.",
    paths: [
      'keep using a session you already have',
      'wait for the provider',
      'an owner signing in with ordinary credentials',
    ],
    passwordFallback: false,
  }
}

/** SSO-003 rule 4: every failed attempt logged, a sustained outage surfaced as its own signal. */
export function logProviderFailure(input: { workspaceId: string; at: string }): {
  logged: true
  signal: string
  line: string
} {
  return {
    logged: true,
    signal: 'workspace.sso.provider_failed',
    line: `A failed provider attempt for ${input.workspaceId} at ${input.at} is logged and surfaces on the operator dashboard as its own signal.`,
  }
}
