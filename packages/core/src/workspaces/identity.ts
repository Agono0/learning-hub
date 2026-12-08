/**
 * A workspace's display name and icon (WIC-001 to WIC-003, spec 15.56).
 *
 * The workspace's face: a name in any script, an optional icon, and the rule that
 * the name is never the address.
 *
 * The rules this module holds:
 *
 * - The name is free text with a stated bound, owner-editable, and it is never the
 *   slug: the two are separate fields and a name change leaves the slug alone
 *   (WIC-001 rules 1 and 2).
 * - Without an icon the workspace shows a generated mark from the name's first
 *   letters (rule 4), because an empty square reads as broken.
 * - Every change is audited with actor and time (rule 5).
 * - The icon is one square image in stated formats under a stated size bound, a
 *   crop preview at the sizes it renders, and an animation renders as its first
 *   frame (WIC-002 rules 1 to 3).
 * - The icon never appears on respondent-facing pages, and removing it restores
 *   the generated mark at once (rules 4 and 5).
 * - A rename reaches live surfaces on the next render, while sent mails, sent
 *   invitations and issued documents keep what they carried, and nobody is
 *   notified (WIC-003).
 */

export const WORKSPACE_NAME_MAX = 80

export const WORKSPACE_ICON_FORMATS = ['image/png', 'image/jpeg', 'image/webp'] as const
export type IconFormat = (typeof WORKSPACE_ICON_FORMATS)[number]

export const WORKSPACE_ICON_MAX_BYTES = 2 * 1024 * 1024
export const WORKSPACE_ICON_SIZES = [32, 64, 256] as const

export const NAME_VERSUS_SLUG_NOTE =
  'The display name is what people read. The slug is the address and stays as it is.'

export interface WorkspaceIdentity {
  name: string
  slug: string
  iconUrl: string | null
}

export type IdentityChange =
  | {
      ok: true
      identity: WorkspaceIdentity
      audit: { action: 'workspace.identity.changed'; actorId: string; at: string; fields: string[] }
      notifiesMembers: false
    }
  | { ok: false; reason: string }

/** WIC-001 rules 1, 2 and 5, WIC-003 rule 4: the name change, with the slug left alone. */
export function renameWorkspace(input: {
  /**
   * Whether the caller may change this workspace's settings, which the route's own gate has already
   * decided: `settings.workspace`, held by the owner and by an admin seat (the catalog's authority -
   * `packages/core/src/workspace/capabilities.ts`, where `admin` holds every capability except the
   * two danger ones).
   *
   * This replaced an `actorIsOwner` flag that every caller passed as `true`, so the owner-only
   * refusal below could never fire: a boolean that cannot be false is dead code that reads as a
   * policy, and it said the opposite of the catalog (#8315).
   */
  canRename: boolean
  actorId: string
  at: string
  current: WorkspaceIdentity
  name: string
}): IdentityChange {
  if (!input.canRename)
    return { ok: false, reason: 'changing a workspace name needs settings.workspace' }
  const name = input.name.trim()
  if (name === '') return { ok: false, reason: 'a workspace needs a name' }
  if (name.length > WORKSPACE_NAME_MAX) {
    return { ok: false, reason: `the name is at most ${WORKSPACE_NAME_MAX} characters` }
  }
  return {
    ok: true,
    identity: { ...input.current, name },
    notifiesMembers: false,
    audit: {
      action: 'workspace.identity.changed',
      actorId: input.actorId,
      at: input.at,
      fields: ['name'],
    },
  }
}

/** WIC-001 rule 4: the mark a workspace shows when it has no icon. */
export function generatedMark(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w !== '')
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0] ?? '')
  return letters.join('').toUpperCase() || '?'
}

export type IconUpload =
  | {
      ok: true
      iconUrl: string
      sizes: readonly number[]
      firstFrameOnly: boolean
      note: string
      audit: { action: 'workspace.identity.changed'; actorId: string; at: string; fields: string[] }
    }
  | { ok: false; reason: string }

/** WIC-002 rules 1 to 3: one square image, validated with the reason shown. */
export function uploadIcon(input: {
  actorIsOwner: boolean
  actorId: string
  at: string
  mimeType: string
  bytes: number
  square: boolean
  animated: boolean
  iconUrl: string
}): IconUpload {
  if (!input.actorIsOwner) return { ok: false, reason: 'only the owner changes the workspace icon' }
  if (!WORKSPACE_ICON_FORMATS.includes(input.mimeType as IconFormat)) {
    return { ok: false, reason: `the icon is one of ${WORKSPACE_ICON_FORMATS.join(', ')}` }
  }
  if (input.bytes > WORKSPACE_ICON_MAX_BYTES) {
    return { ok: false, reason: `the icon is at most ${WORKSPACE_ICON_MAX_BYTES} bytes` }
  }
  if (!input.square) {
    return {
      ok: false,
      reason: 'crop the icon to a square first, so it renders the same everywhere',
    }
  }
  return {
    ok: true,
    iconUrl: input.iconUrl,
    sizes: WORKSPACE_ICON_SIZES,
    firstFrameOnly: input.animated,
    note: input.animated
      ? 'An animated image shows its first frame here. Nothing in the app animates a workspace icon.'
      : 'The icon is stored at the sizes this workspace renders.',
    audit: {
      action: 'workspace.identity.changed',
      actorId: input.actorId,
      at: input.at,
      fields: ['icon'],
    },
  }
}

/** WIC-002 rule 4: removing the icon restores the generated mark at once, audited. */
export function removeIcon(input: {
  actorIsOwner: boolean
  actorId: string
  at: string
  current: WorkspaceIdentity
}):
  | {
      ok: true
      identity: WorkspaceIdentity
      mark: string
      audit: { action: string; actorId: string; at: string }
    }
  | { ok: false; reason: string } {
  if (!input.actorIsOwner) return { ok: false, reason: 'only the owner changes the workspace icon' }
  const identity: WorkspaceIdentity = { ...input.current, iconUrl: null }
  return {
    ok: true,
    identity,
    mark: generatedMark(identity.name),
    audit: { action: 'workspace.identity.changed', actorId: input.actorId, at: input.at },
  }
}

/** WIC-002 rule 5: respondent-facing pages carry the site's own branding, never this icon. */
export function showsOnRespondentPages(): false {
  return false
}

/** WIC-003 rules 1 to 3: live surfaces follow the new name; history keeps what it carried. */
export function renameReach(): {
  liveSurfaces: string[]
  historicalKeeps: string[]
  documentsRewritten: false
} {
  return {
    liveSurfaces: [
      'workspace picker',
      'invitations',
      'workspace mails',
      'admin console',
      'member list',
    ],
    historicalKeeps: ['sent invitations', 'sent mails', 'issued invoices and documents'],
    documentsRewritten: false,
  }
}
