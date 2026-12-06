/**
 * Workspace capabilities and built-in roles (ADX-002, spec 15.4).
 *
 * The spec sent this slice to `packages/core/src/permissions/index.ts` for
 * "the capability model", but that file is the DEVICE permission catalog
 * (notifications, camera, prompt throttling); no workspace capability model
 * existed. This file is that model, kept deliberately small:
 *
 * - a capability is a stable, named ability (rule 9: a name is never reused
 *   for a different meaning, so an audit row from last year still reads
 *   correctly);
 * - a role is a NAMED SET of capabilities, not a single enum value (ADX-002);
 *   an admin check is a capability check, never `role === 'admin'`;
 * - the built-in roles are owner, admin, editor, commenter and viewer, and
 *   their sets live in ONE table here (rule 1) so the roles screen is
 *   generated from the same data the server enforces (rule 3);
 * - a workspace cannot edit a built-in set: changing one is a product change
 *   that ships in a release (rule 7).
 *
 * Every capability must be held by at least one built-in role (rule 10): the
 * table test enumerates both directions so no capability ships dead and no
 * role ships empty. The one exception is an allowlist-only capability
 * (rule 11, {@link ALLOWLIST_ONLY_CAPABILITIES}), which is held by no role on
 * purpose because it is granted only by an explicit allowlist row.
 *
 * Seat billing reads roles through `BILLABLE_ROLES` in `plans/seats.ts`
 * (ENT-004); this slice extends that table with editor and commenter so the
 * seat counter never meets an unknown role (countSeats throws on one).
 */

/** Areas a capability belongs to, used to group the checklist on screen (rule 3). */
export const CAPABILITY_AREAS = [
  'content',
  'sharing',
  'members',
  'settings',
  'billing',
  'danger',
] as const
export type CapabilityArea = (typeof CAPABILITY_AREAS)[number]

export interface CapabilityDef {
  /** Stable id, never reused for a different meaning (rule 9). */
  id: string
  area: CapabilityArea
  /** Plain-words description generated onto the roles screen (rule 3). */
  label: string
}

/**
 * The capability catalog. Add-only: a capability the product drops is removed
 * from every role in the same change, with an audit entry (rule 4), and a
 * stored custom role that referenced it resolves to the next narrower set
 * (see {@link resolveRoleCapabilities}).
 */
export const CAPABILITIES: readonly CapabilityDef[] = [
  { id: 'content.read', area: 'content', label: 'Read shared pages and databases' },
  { id: 'content.comment', area: 'content', label: 'Comment on shared pages' },
  { id: 'content.create', area: 'content', label: 'Create pages, cards and collections' },
  { id: 'content.edit', area: 'content', label: 'Edit shared content' },
  // Capture is user work: these are the two abilities the capture routes ask for. They live in
  // the content area rather than an area of their own, because a new area is a change to the
  // roles screen and its grouping, and that belongs in its own change (rule 3).
  { id: 'capture.read', area: 'content', label: 'Read the capture inbox, review list and tags' },
  // No scope grants this ability: configuring the rules that will govern future captures is a
  // configuration write, not a content write, and the mapping is deliberately absent until there
  // is a scope for configuration writes. A key that presents it is refused.
  { id: 'capture.rules', area: 'content', label: 'Run and undo capture rules' },
  // Arranging captured items is reversible: it destroys nothing and grants nothing. Merging two
  // tags loses the distinction between them and removing a tag deletes it, and neither can be
  // undone, so a key is refused those two operations on the same route. Giving them an ability of
  // their own is a product decision, and until it is taken the route refuses them for key callers.
  { id: 'capture.organize', area: 'content', label: 'Organize captured items in bulk' },
  { id: 'content.delete', area: 'content', label: 'Delete shared content' },
  { id: 'sharing.invite', area: 'sharing', label: 'Share pages and manage share links' },
  { id: 'sharing.publish', area: 'sharing', label: 'Publish pages to the web' },
  { id: 'members.read', area: 'members', label: 'See the member list' },
  { id: 'members.invite', area: 'members', label: 'Invite new members' },
  { id: 'members.role', area: 'members', label: "Change a member's role" },
  { id: 'members.remove', area: 'members', label: 'Remove a member' },
  { id: 'settings.workspace', area: 'settings', label: 'Change workspace settings' },
  { id: 'settings.roles', area: 'settings', label: 'Create and edit custom roles' },
  { id: 'settings.domains', area: 'settings', label: 'Manage join domains' },
  { id: 'audit.read', area: 'settings', label: 'Read and export the audit log' },
  { id: 'billing.view', area: 'billing', label: 'See plan and usage' },
  { id: 'billing.manage', area: 'billing', label: 'Change the plan and billing details' },
  { id: 'danger.transfer-ownership', area: 'danger', label: 'Transfer workspace ownership' },
  { id: 'danger.delete-workspace', area: 'danger', label: 'Delete the workspace' },
  {
    id: 'marketplace.moderate',
    area: 'danger',
    label: 'Hide, remove or take down marketplace items',
  },
  // The next seven ids were strings at call sites before they were capabilities: `courses.staff`
  // in `server/curriculum-identity.ts`, `collab.edit` in `handlers/collab/presence/route.ts`,
  // `study.state` in `server/study-state.ts`, and the automation and exam ids an API key's scopes
  // translate to (`SCOPE_CAPABILITIES` in `core/publicapi/scopes.ts`). A route asked for them and
  // the catalog did not know them, so a capability check could never be answered from one place.
  // They sit in `content` because the areas are the roles screen's groups and a new group needs a
  // translated label; none of these seven is a new kind of power, only a new name for content work.
  { id: 'automation.read', area: 'content', label: 'See automations, their runs and their drops' },
  { id: 'automation.write', area: 'content', label: 'Create, edit, run and pause automations' },
  { id: 'exam.read', area: 'content', label: 'See exam profiles, sittings and results' },
  { id: 'exam.sit', area: 'content', label: 'Sit an exam and submit answers' },
  { id: 'courses.staff', area: 'content', label: 'Teach a course: manage its roster and banks' },
  { id: 'collab.edit', area: 'content', label: 'Edit a page with other people in real time' },
  { id: 'study.state', area: 'content', label: "Read and write a learner's study state" },
  // The ink routes asked for these two before the catalog knew them, so `hasCapability` could only
  // answer them through the owner's wildcard: a key's scopes are translated through
  // `SCOPE_CAPABILITIES`, which named neither, so the answer was always no for a key and the
  // roles screen never showed the power. Catalogued here, an id a route asks for is answerable
  // from one place.
  { id: 'ink.read', area: 'content', label: 'Read handwriting search and its recognized text' },
  {
    id: 'ink.write',
    area: 'content',
    label: 'Opt a notebook into handwriting search and write its recognized text',
  },
  // `reading.read` was the same shape and one step worse: the reader family asks for it at eight
  // call sites and the catalog did not know it, so a route could require a power that no role held
  // and the roles screen could never show or grant it. It sits in `content` beside the reading
  // siblings for the same reason as the seven above: it is a name for content work, not a new kind
  // of power.
  { id: 'reading.read', area: 'content', label: 'Read book pages and reader documents' },
  // The habits routes asked for no capability at all, so an API key reached them whatever its
  // scopes said (#2579, #3130). These two are the names they ask for now. No scope in
  // `SCOPE_CAPABILITIES` translates to either, so no key holds them today: the owner's session
  // does (`*`), and giving a key habits access later is a deliberate scope added next to these.
  { id: 'habits.read', area: 'content', label: 'See habits, their plans, entries and reminders' },
  { id: 'habits.write', area: 'content', label: 'Create, edit, check in and delete habits' },
  // The twenty-two below were the same defect as the seven and the habits pair above, found by
  // scanning every `capability:` argument in a handler instead of by noticing one at a time
  // (#2736): 45 distinct ids were asked for at call sites and the catalog declared 35. Each is a
  // live string in a route, not a typo, and none of them is a new kind of power - they are the
  // names the product already asks for, so the catalog is the thing that was wrong.
  //
  // The consequence worth knowing: a capability reaches a role through this table, so an id that
  // arrives here is held by owner and admin (the sets are `ALL` minus the two danger ids). These
  // were held by the owner's wildcard alone, which is why a route asking for one answered a member
  // session with a refusal it did not intend. `apps/web/tests/capability-catalog-ratchet.test.ts`
  // is the guard: a handler that asks for an id the catalog does not declare now fails.
  { id: 'anki.sync', area: 'content', label: 'Sync a deck to and from Anki' },
  { id: 'backup.read', area: 'content', label: 'Read backups, their snapshots and the legacy scan' },
  { id: 'backup.restore', area: 'danger', label: 'Restore a workspace from a backup' },
  { id: 'calendar.feeds', area: 'content', label: 'Connect, read and refresh calendar feeds' },
  { id: 'capture.sources', area: 'content', label: 'Connect and manage capture sources' },
  { id: 'collab.read', area: 'content', label: 'Follow a page someone else is editing live' },
  {
    id: 'courses.accommodations.manage',
    area: 'content',
    label: 'Manage learner accommodations on a course',
  },
  { id: 'courses.bank.manage', area: 'content', label: 'Create and edit question banks' },
  { id: 'courses.extensions.manage', area: 'content', label: 'Manage course extensions' },
  { id: 'courses.lifecycle.manage', area: 'content', label: 'Create, publish and retire courses' },
  { id: 'courses.log.read', area: 'content', label: 'Read a course change log' },
  { id: 'courses.teaching.manage', area: 'content', label: 'Manage who teaches a course' },
  { id: 'embeddings.manage', area: 'content', label: 'Build and rebuild the embedding index' },
  { id: 'insights.read', area: 'content', label: 'Read workspace insights' },
  { id: 'leagues.remote', area: 'content', label: 'Reach a remote league service' },
  { id: 'link-index.manage', area: 'content', label: 'Run and read the link-index diagnostics' },
  { id: 'online.manage', area: 'content', label: 'Manage presence, buddies and the online identity' },
  { id: 'push.manage', area: 'content', label: 'Manage push notifications' },
  {
    id: 'reading.write',
    area: 'content',
    label: 'Write reader documents: bookmarks, outline and progress',
  },
  { id: 'settings.read', area: 'settings', label: 'Read personal settings' },
  { id: 'settings.write', area: 'settings', label: 'Change personal settings' },
  { id: 'social.leaderboard', area: 'content', label: 'Read and sync the social leaderboard' },
] as const

export type CapabilityId = (typeof CAPABILITIES)[number]['id']

/**
 * The ids a route names in code, checked against the catalog at compile time.
 *
 * A route that asks `requirePrincipal(req, { capability: 'collab.edit' })` names a string nobody
 * validates, so the catalog and the call site drift and the roles screen never shows the power.
 * These entries are the call sites' names; `satisfies` refuses one that is not in {@link CAPABILITIES},
 * and `packages/core/tests/platform-capabilities.test.ts` checks the same thing at runtime.
 */
export const ROUTE_CAPABILITIES = {
  coursesStaff: 'courses.staff',
  collabEdit: 'collab.edit',
  studyState: 'study.state',
  automationRead: 'automation.read',
  automationWrite: 'automation.write',
  examRead: 'exam.read',
  examSit: 'exam.sit',
  inkRead: 'ink.read',
  inkWrite: 'ink.write',
  readingPage: 'reading.read',
  habitsRead: 'habits.read',
  habitsWrite: 'habits.write',
} as const satisfies Record<string, CapabilityId>

/**
 * The workspace destinations whose screen reads a workspace capability, and the capability each
 * one's own route asks for (the same string the handler passes to `requirePrincipal`).
 *
 * The navigation and the admin console both read this table, so a destination is offered only to a
 * viewer whose powers - the ones the route itself would answer with - include its capability.
 * Before this table the nav offered Members, Roles and the audit log to every seat, and a viewer
 * without the power clicked into a refusal.
 */
export const NAV_DESTINATION_CAPABILITIES: Readonly<Record<string, CapabilityId>> = {
  '/workspace-members': 'members.read',
  '/workspace-roles': 'settings.roles',
  '/workspace-audit': 'audit.read',
}

/**
 * Whether a viewer holding `held` may be offered `href`.
 *
 * `held` is null when the viewer's powers are not known yet (or there is no workspace in scope):
 * an unknown answer is not a yes, so a gated destination stays out until the powers arrive.
 */
export function destinationVisible(held: readonly string[] | null, href: string): boolean {
  const needed = NAV_DESTINATION_CAPABILITIES[href]
  if (!needed) return true
  return held !== null && held.includes(needed)
}

/**
 * The admin console's panels, keyed by their tab, and the capabilities the panel's own route asks
 * for: the string its handler passes to `requirePrincipal`, or the one the repo's
 * `requireCapability` asks for a write the panel cannot work without.
 *
 * The console's tabs are not destinations the nav offers, so they are a table of their own beside
 * {@link NAV_DESTINATION_CAPABILITIES} rather than rows in it. The question is the same one - may
 * this seat use this screen - and both tables live here so no screen keeps its own copy of the
 * answer.
 *
 * `members.read` rides along where the panel reads the member list, because a panel that lists
 * people the seat cannot read draws a picker with nobody in it.
 */
export const CONSOLE_PANEL_CAPABILITIES: Readonly<Record<string, readonly CapabilityId[]>> = {
  members: ['members.read'],
  ownership: ['danger.transfer-ownership', 'members.read'],
  domain: ['settings.domains', 'members.read'],
  plan: ['billing.view'],
  policy: ['settings.workspace'],
  announcements: ['settings.workspace', 'members.read'],
  handover: ['settings.workspace', 'members.read'],
  danger: ['danger.delete-workspace', 'members.read'],
}

/**
 * Whether a seat holding `held` may be offered the console panel `panel`.
 *
 * Unknown powers are not a yes, the rule the nav uses: a panel appears once the seat's
 * capabilities arrive, never before.
 */
export function consolePanelVisible(held: readonly string[] | null, panel: string): boolean {
  const needed = CONSOLE_PANEL_CAPABILITIES[panel]
  if (!needed) return true
  return held !== null && needed.every((id) => held.includes(id))
}

const CAPABILITY_ID_SET: ReadonlySet<string> = new Set(CAPABILITIES.map((c) => c.id))

/**
 * Capabilities no role holds (rule 11), granted only by an explicit allowlist row.
 *
 * A moderation decision can hide or remove someone else's work, so it must never arrive with a
 * role: a new workspace member, or a role edit, would otherwise hand it out silently. These
 * capabilities therefore default to nobody, and the only way to hold one is a row in its allowlist
 * (for moderation, `marketplace_moderators`). Removing the row takes it back.
 */
export const ALLOWLIST_ONLY_CAPABILITIES = ['marketplace.moderate'] as const

/** True when this capability is granted by an allowlist row and never by a role (rule 11). */
export function isAllowlistOnly(id: string): boolean {
  return (ALLOWLIST_ONLY_CAPABILITIES as readonly string[]).includes(id)
}

/** The five built-in roles (rule 1). Custom roles copy one of these. */
export const BUILTIN_ROLES = ['owner', 'admin', 'editor', 'commenter', 'viewer'] as const
export type BuiltinRole = (typeof BUILTIN_ROLES)[number]

const ALL: readonly CapabilityId[] = CAPABILITIES.map((c) => c.id)

/**
 * Capabilities the catalog declares and no built-in role below `owner` holds yet (#2736, #5052).
 *
 * These are the ids handlers already ask for. They were absent from the catalog, so the only answer
 * that ever reached them was the owner's wildcard, and declaring them without this list would hand
 * every one of them to the admin role, because `admin` is `ALL` minus the danger ids. That is a
 * permission change, and the change that declared them is a bookkeeping one: the role question -
 * which of these an admin should hold, which stay owner-only, which want an allowlist - is open and
 * belongs to AG. The table on #5052 carries the ids, the routes that ask for each, and the question.
 *
 * They stay in `owner`, which is where rule 10 requires a declared capability to sit, and out of
 * every narrower set. Deleting an id from here is the act of granting it.
 */
export const UNDECIDED_ROLE_CAPABILITIES = [
  'anki.sync',
  'backup.read',
  'backup.restore',
  'calendar.feeds',
  'capture.sources',
  'collab.read',
  'courses.accommodations.manage',
  'courses.bank.manage',
  'courses.extensions.manage',
  'courses.lifecycle.manage',
  'courses.log.read',
  'courses.teaching.manage',
  'embeddings.manage',
  'insights.read',
  'leagues.remote',
  'link-index.manage',
  'online.manage',
  'push.manage',
  'reading.write',
  'settings.read',
  'settings.write',
  'social.leaderboard',
] as const satisfies readonly CapabilityId[]

function caps(...ids: CapabilityId[]): readonly CapabilityId[] {
  return ids
}

/**
 * The built-in capability sets. Order is from widest to narrowest; the
 * "next narrower set" a removed capability resolves to (rule 4) walks this
 * order, so keep it strictly decreasing in power.
 */
export const BUILTIN_ROLE_CAPABILITIES: Readonly<Record<BuiltinRole, readonly CapabilityId[]>> = {
  owner: ALL.filter((id) => !isAllowlistOnly(id)),
  admin: ALL.filter(
    (id) =>
      !isAllowlistOnly(id) &&
      id !== 'danger.transfer-ownership' &&
      id !== 'danger.delete-workspace' &&
      // Declared, not yet assigned: see UNDECIDED_ROLE_CAPABILITIES. Keeping them out of this row
      // is what makes the catalog change a declaration rather than a grant.
      !(UNDECIDED_ROLE_CAPABILITIES as readonly string[]).includes(id),
  ),
  editor: caps(
    'content.read',
    'content.comment',
    'content.create',
    'content.edit',
    'content.delete',
    'sharing.invite',
    'reading.read',
    'capture.read',
    'capture.rules',
    'capture.organize',
  ),
  commenter: caps('content.read', 'content.comment', 'reading.read'),
  // `reading.read` is granted to the same three roles that hold `content.read`, and only to those:
  // it mirrors the family's read capability rather than deciding who should be able to read a
  // book. No reader route admits a member session anyway (`requirePrincipal` without
  // `allowMember` refuses one first), so the grant keeps the catalog honest without widening a
  // single route's reach.
  viewer: caps('content.read', 'reading.read'),
}

/** Role names ordered widest to narrowest; the narrowing walk for rule 4. */
export const ROLE_LADDER: readonly BuiltinRole[] = [
  'owner',
  'admin',
  'editor',
  'commenter',
  'viewer',
]

export function isCapabilityId(id: string): id is CapabilityId {
  return CAPABILITY_ID_SET.has(id)
}

export function isBuiltinRole(role: string): role is BuiltinRole {
  return (BUILTIN_ROLES as readonly string[]).includes(role)
}

/**
 * The effective capability set of a role.
 *
 * A built-in role resolves to its table row. A custom role is stored as a
 * base role plus an explicit capability list (always a subset of the base,
 * enforced at creation); resolution intersects the stored list with the
 * CURRENT base set, so a capability the product removed since the role was
 * stored silently drops out and the role resolves to the next narrower real
 * set instead of granting a dead ability (rule 4).
 */
export function resolveRoleCapabilities(role: {
  baseRole: BuiltinRole
  capabilities?: readonly string[]
}): readonly CapabilityId[] {
  const base = BUILTIN_ROLE_CAPABILITIES[role.baseRole]
  if (!role.capabilities) return base
  const baseSet = new Set<string>(base)
  return role.capabilities.filter((id): id is CapabilityId => isCapabilityId(id) && baseSet.has(id))
}

/**
 * Validate a custom role against its creator (rule 2): the new set must be a
 * subset of the base role's set AND of the creator's own effective set, so a
 * custom role can never exceed what its creator can do.
 *
 * Returns the refusal reason, or null when the role is allowed.
 */
export function validateCustomRole(input: {
  baseRole: BuiltinRole
  capabilities: readonly string[]
  creatorCapabilities: readonly string[]
}): string | null {
  if (!isBuiltinRole(input.baseRole)) return `unknown base role "${input.baseRole}"`
  const baseSet = new Set<string>(BUILTIN_ROLE_CAPABILITIES[input.baseRole])
  const creatorSet = new Set<string>(input.creatorCapabilities)
  for (const id of input.capabilities) {
    if (!isCapabilityId(id)) return `unknown capability "${id}"`
    if (!baseSet.has(id)) return `"${id}" is not in the ${input.baseRole} role a custom role copies`
    if (!creatorSet.has(id)) return `"${id}" exceeds the creator's own capabilities`
  }
  return null
}

/** Capability check: the only question the rest of the app asks (ADX-002). */
export function roleCan(
  role: { baseRole: BuiltinRole; capabilities?: readonly string[] },
  capability: CapabilityId,
): boolean {
  return resolveRoleCapabilities(role).includes(capability)
}

/**
 * The effective role when a member holds more than one grant (rule 5): the
 * highest grant wins unless a narrower deny applies. This slice has one grant
 * per member (the workspace role); page-tree grants arrive with the
 * permissions bundle and combine here. Deny entries are explicit capability
 * ids removed from the combined set.
 */
export function effectiveCapabilities(
  grants: readonly { baseRole: BuiltinRole; capabilities?: readonly string[] }[],
  denies: readonly CapabilityId[] = [],
): readonly CapabilityId[] {
  const combined = new Set<CapabilityId>()
  for (const grant of grants) {
    for (const id of resolveRoleCapabilities(grant)) combined.add(id)
  }
  for (const deny of denies) combined.delete(deny)
  return [...combined]
}
