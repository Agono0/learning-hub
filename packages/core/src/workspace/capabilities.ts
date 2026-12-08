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
  /**
   * Plain-words description generated onto the roles screen (rule 3), and the thing that makes a
   * capability a capability a person can be asked to grant. A capability with no label is one no
   * human grants - it is held through `ALL` or by an allowlist row, and it is asked for by a route
   * that decides for itself - so the roles screen and the effective-capabilities list filter on
   * this being present rather than on a list of ids to exclude. A new capability earns its label
   * before anyone is shown a checkbox for it.
   */
  label?: string
}

/**
 * The capability catalog. Add-only: a capability the product drops is removed
 * from every role in the same change, with an audit entry (rule 4), and a
 * stored custom role that referenced it resolves to the next narrower set
 * (see {@link resolveRoleCapabilities}).
 *
 * Ids no handler asks for by name, and what each is for. Every one of them is either held by a
 * built-in role or allowlist-only (rule 11), so none is dead: the line here says where its use is,
 * because "no `capability:` literal in `handlers`" is not the same as "nothing reads it".
 *
 *   automation.read       `SCOPE_CAPABILITIES` (`automation:read`) and `ROUTE_CAPABILITIES.automationRead`
 *   automation.write      `SCOPE_CAPABILITIES` (`automation:write`) and `ROUTE_CAPABILITIES.automationWrite`
 *   billing.manage        the billing routes (`handlers/billing/*`) through their own `BillingCapability`
 *   billing.view          `SCOPE_CAPABILITIES` (`billing:read`, `usage:read`) and `handlers/billing/workspace.ts`
 *   habits.read           `ROUTE_CAPABILITIES.habitsRead`, asked by the habits routes through that table
 *   habits.write          `ROUTE_CAPABILITIES.habitsWrite`, asked by the habits routes through that table
 *   marketplace.moderate  allowlist-only: `handlers/marketplace/moderators`, `hub/handlers-registry`
 *   members.remove        `handlers/access/overview`, `handlers/vault/epoch`, `WorkspacePrincipalsStudio`
 *   members.role          `core/access/ceiling.ts`, `core/access/audit-denials.ts`, `handlers/access/overview`
 *   online.manage         reserved: install-scoped and allowlist-only, with no route asking yet. Kept
 *                         because removing a capability from a role is a product change (rule 7)
 *   sharing.invite        the share routes (`access/links`, `collections/[id]/share`, `pages/[id]/access-requests`)
 */
export const CAPABILITIES = [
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
  // Database rows get two abilities of their own because a row is not a page: reading a page must
  // not read a database, and writing a deck must not write one. No scope grants these yet, so a key
  // is refused every database route until a scope names them. That mapping is a product decision and
  // is deliberately absent here rather than guessed.
  { id: 'row.read', area: 'content', label: 'Read database rows' },
  { id: 'row.write', area: 'content', label: 'Create and edit database rows' },
  // No scope grants this ability either, and for the reason `ADMIN_ONLY_RESOURCES` in
  // `core/publicapi/scopes.ts` names `export` among the resources no key may hold at all. The route
  // that takes a deck or a course out of the app asks it by this name so the refusal is reachable:
  // `content.read` - which five scopes grant - was the only door that route had.
  { id: 'content.export', area: 'content', label: 'Take content out of the app as a file' },
  { id: 'sharing.invite', area: 'sharing', label: 'Share pages and manage share links' },
  { id: 'sharing.publish', area: 'sharing', label: 'Publish pages to the web' },
  // Closing a report is moderation of the channel the reported card was shared into: it decides
  // someone else's report about someone else's card, which is not the authority `content.edit`
  // names. No scope in `SCOPE_CAPABILITIES` grants it, so a key is refused however it was minted,
  // while the editor, admin and owner roles hold it - the same set `content.edit` admitted before.
  { id: 'channel.moderate', area: 'sharing', label: 'Close reports on a share channel' },
  { id: 'members.read', area: 'members', label: 'See the member list' },
  { id: 'members.invite', area: 'members', label: 'Invite new members' },
  { id: 'members.role', area: 'members', label: "Change a member's role" },
  { id: 'members.remove', area: 'members', label: 'Remove a member' },
  { id: 'settings.workspace', area: 'settings', label: 'Change workspace settings' },
  // API-key webhook access uses independent read, write, secrets, and deliver grants.
  { id: 'webhooks.read', area: 'settings', label: 'Read webhook endpoints, events and deliveries' },
  { id: 'webhooks.write', area: 'settings', label: 'Create and update webhook endpoints' },
  { id: 'webhooks.secrets', area: 'settings', label: 'Rotate webhook secrets' },
  {
    id: 'webhooks.deliver',
    area: 'settings',
    label: 'Replay webhook deliveries and test inbound webhooks',
  },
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
  // The install-scoped names below were strings at call sites before they were capabilities. Each
  // one reaches past a single workspace to the install itself - the backup of its database, the
  // model provider's embeddings, the push keys, the remote leagues and leaderboard service, the
  // calendar feeds it fetches - so no workspace role may hand one out. They are declared here so a
  // route can ask for them by a name the catalog knows, and they are allowlist-only
  // (`ALLOWLIST_ONLY_CAPABILITIES`) with no allowlist of their own, so the only thing that satisfies
  // them is the owner's wildcard and no key can hold one.
  { id: 'backup.read', area: 'settings', label: "Read this install's backups" },
  { id: 'backup.restore', area: 'danger', label: 'Restore this install from a backup' },
  { id: 'calendar.feeds', area: 'settings', label: "Manage this install's calendar feeds" },
  { id: 'embeddings.manage', area: 'settings', label: "Rebuild this install's embeddings" },
  { id: 'insights.read', area: 'content', label: "Read this install's usage insights" },
  { id: 'leagues.remote', area: 'content', label: 'Reach the remote leagues service' },
  { id: 'online.manage', area: 'content', label: "Manage this install's online presence" },
  { id: 'push.manage', area: 'settings', label: "Manage this install's push keys" },
  { id: 'settings.read', area: 'settings', label: "Read this install's settings" },
  { id: 'settings.write', area: 'settings', label: "Change this install's settings" },
  { id: 'social.leaderboard', area: 'content', label: "Sync this install's leaderboard" },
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
  // `anki.sync` was the last string a route asked for that the catalog did not know (#2736): two
  // call sites in `handlers/anki/connect`, so `hasCapability` could only ever answer it from the
  // owner's wildcard, the roles screen could not show it, and no scope translated to it. It sits in
  // `content` beside the reading siblings for the same reason they do: syncing a deck is content
  // work, not a new kind of power.
  { id: 'anki.sync', area: 'content' },
  // Journal privacy changes who may read the owner's journal, so no API-key scope grants it.
  // Journal privacy changes who may read the owner's journal; this is the deliberate fail-closed key boundary.
  { id: 'journal.privacy', area: 'content' },
  // Five more names a route asked for through a local constant rather than a literal, so they were
  // invisible to a grep for `capability: '...'` and to the catalog both (#2736). Each one is asked
  // for by an owner-only route today, so cataloguing it changes no answer: what it changes is that
  // the name is one the catalog knows, which is what typing the option requires.
  { id: 'cognitive.metacognition', area: 'content' },
  { id: 'devices.pair', area: 'settings' },
  { id: 'platform.intake', area: 'settings' },
  // None of those five carries a label, and that is the point: no person is asked to grant
  // `anki.sync` or `devices.pair`, so no row for them belongs on a screen that exists to let an
  // admin subtract powers from a role. They stay held by owner and admin through `ALL`, which is
  // computed from the catalog rather than from labels, and they stay off the checklist because it
  // filters on the label being present. The rule is in {@link CapabilityDef.label}.
  //
  // `tutor.practice` was the sixth id on that list and it now carries a label, because `editor`
  // holds it (#6794): the voice tutor route reads and writes only the caller's own practice rows
  // (`principal.actorId` in handlers/tutor/voice-session/route.ts), so the seat that writes content
  // is the narrowest role that can use it, and a role holding a power the roles screen cannot show
  // or subtract is what rule 3 forbids. The other five are asked for by owner-only routes and stay
  // off the screen.
  { id: 'tutor.practice', area: 'content', label: 'Practise with the voice tutor' },
  // The habits routes asked for no capability at all, so an API key reached them whatever its
  // scopes said (#2579, #3130). These two are the names they ask for now. No scope in
  // `SCOPE_CAPABILITIES` translates to either, so no key holds them today: the owner's session
  // does (`*`), and giving a key habits access later is a deliberate scope added next to these.
  { id: 'habits.read', area: 'content', label: 'See habits, their plans, entries and reminders' },
  { id: 'habits.write', area: 'content', label: 'Create, edit, check in and delete habits' },
  // The ten below are ids a handler asks for that the catalog did not declare (#2736): every
  // `capability:` argument in a route was scanned, and each of these is a live string at a call
  // site, not a typo. The rest of that scan's findings are already declared above, so they are
  // not repeated here. No scope in `SCOPE_CAPABILITIES` translates to any of these, so a key
  // holds none of them today: the owner's wildcard does.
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
  { id: 'link-index.manage', area: 'content', label: 'Run and read the link-index diagnostics' },
  {
    id: 'reading.write',
    area: 'content',
    label: 'Write reader documents: bookmarks, outline and progress',
  },
  // The vault is the user's own secret store, and the sign-in sessions are the user's own
  // sessions: neither is workspace content, and neither belongs to a key. They are ordinary
  // capabilities, held by every built-in role because a member must be able to open their own
  // vault and end their own sessions, and no scope in `SCOPE_CAPABILITIES` translates to either,
  // so a key is refused whatever it was minted for.
  { id: 'vault.read', area: 'content', label: 'Read the secret vault' },
  { id: 'vault.write', area: 'content', label: 'Add to and change the secret vault' },
  { id: 'session.manage', area: 'content', label: 'Read, record and change focus-session records' },
  // Quarantine is a staff decision about someone else's content, so it rides with admin and the
  // owner only; no scope grants it and a key is refused.
  { id: 'security.staff', area: 'danger', label: 'Review and act on quarantined content' },
  // AI calls can send private text to a configured provider and spend the owner's credit. A key
  // needs an explicit `ai:invoke` scope; neither content reads nor writes imply it.
  { id: 'ai:invoke', area: 'content', label: 'Run AI features and use your AI credit' },
] as const satisfies readonly CapabilityDef[]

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
  vaultRead: 'vault.read',
  vaultWrite: 'vault.write',
  sessionManage: 'session.manage',
  securityStaff: 'security.staff',
  aiInvoke: 'ai:invoke',
  ankiSync: 'anki.sync',
  auditRead: 'audit.read',
  backupRead: 'backup.read',
  backupRestore: 'backup.restore',
  calendarFeeds: 'calendar.feeds',
  captureOrganize: 'capture.organize',
  captureRead: 'capture.read',
  captureRules: 'capture.rules',
  channelModerate: 'channel.moderate',
  contentComment: 'content.comment',
  contentCreate: 'content.create',
  contentDelete: 'content.delete',
  contentEdit: 'content.edit',
  contentRead: 'content.read',
  dangerDeleteWorkspace: 'danger.delete-workspace',
  embeddingsManage: 'embeddings.manage',
  insightsRead: 'insights.read',
  leaguesRemote: 'leagues.remote',
  membersInvite: 'members.invite',
  membersRead: 'members.read',
  membersRemove: 'members.remove',
  membersRole: 'members.role',
  pushManage: 'push.manage',
  settingsDomains: 'settings.domains',
  settingsRead: 'settings.read',
  settingsRoles: 'settings.roles',
  settingsWorkspace: 'settings.workspace',
  settingsWrite: 'settings.write',
  socialLeaderboard: 'social.leaderboard',
  webhooksDeliver: 'webhooks.deliver',
  webhooksRead: 'webhooks.read',
  webhooksSecrets: 'webhooks.secrets',
  webhooksWrite: 'webhooks.write',
} as const satisfies Record<string, CapabilityId>

/**
 * The workspace destinations whose screen reads a workspace capability, and the capability each
 * one's own route asks for (the same string the handler passes to `requirePrincipal`).
 *
 * The navigation and the admin console both read this table, so a destination is offered only to a
 * viewer whose powers - the ones the route itself would answer with - include its capability.
 * Before this table the nav offered Members, Roles and the audit log to every seat, and a viewer
 * without the power clicked into a refusal.
 *
 * `/workspace-admin` is here for the console's OWN first read, not for a panel: the page opens by
 * asking `GET /api/admin/workspaces` for the workspace to point its panels at, and that route asks
 * `audit.read`. A seat without it landed on the generic "That did not load" callout with a Try
 * again button that could never succeed, so the entry is offered to the seats the page can open
 * for. The panel table below still decides which panels that page then draws (#4439).
 */
export const NAV_DESTINATION_CAPABILITIES: Readonly<Record<string, CapabilityId>> = {
  '/workspace-members': 'members.read',
  '/workspace-roles': 'settings.roles',
  '/workspace-audit': 'audit.read',
  '/workspace-admin': 'audit.read',
  // The access review (#7628): its screen reads `GET /api/access/review`, which asks
  // `members.read`, and its workspace picker reads `GET /api/workspaces`, which asks the same
  // capability, so one exact row covers the entry and the screen behind it. `/access` itself stays
  // public and is not a prefix row.
  '/access/review': 'members.read',
  // The admin-shaped settings screens (#6794), each on the one capability that says "change this
  // workspace's settings". A `/settings` prefix row would be wrong: `/settings` also holds the
  // personal screens a member uses, and `/settings/account` answers an editor seat 200 in the sweep
  // this issue reports. These four are the ones the issue names as admin-shaped and the nav already
  // marks owner-only.
  '/settings/admin': 'settings.workspace',
  '/settings/security': 'settings.workspace',
  '/settings/operator': 'settings.workspace',
  '/settings/vault-erasure': 'settings.workspace',
  // The areas that are admin-shaped end to end, as prefixes: a row here covers the next screen in
  // the area without another row, which is what keeps this a table rather than a page list. An exact
  // row above wins over a prefix, because the longest match is the one that counts.
  '/workspace-': 'members.read',
  '/admin': 'audit.read',
  '/operator': 'audit.read',
  '/audit': 'audit.read',
  '/billing': 'billing.view',
  // Hand-marking overrules a course's automatic alignment and Bloom readings, so it is course
  // staff's work (#7600). The screen itself reads the author's saved draft out of this browser and
  // calls no route, so this row is the only gate there is: it says who the work belongs to, and it
  // is deliberately not an `ownerOnly` claim that a route refuses someone.
  '/course-authoring/hand-marks': 'courses.staff',
}

/**
 * The capability a destination requires, exact href first and then the longest matching prefix.
 *
 * A row is either a whole href or a prefix of one. `/admin/members/7` has no row and still resolves,
 * through the `/admin` prefix, to the capability that area's routes ask; `/settings/account` has no
 * row and no prefix above it, so it resolves to nothing and every seat may be offered it. `null`
 * means the destination asks for nothing.
 */
export function capabilityForDestination(path: string): CapabilityId | null {
  const href = path.split(/[?#]/)[0] ?? path
  const exact = NAV_DESTINATION_CAPABILITIES[href]
  if (exact !== undefined) return exact
  let matched: { prefix: string; capability: CapabilityId } | null = null
  for (const [key, capability] of Object.entries(NAV_DESTINATION_CAPABILITIES)) {
    if (!href.startsWith(key)) continue
    if (matched === null || key.length > matched.prefix.length)
      matched = { prefix: key, capability }
  }
  return matched === null ? null : matched.capability
}

/**
 * Whether a viewer holding `held` may be offered `href`.
 *
 * `held` is null when the viewer's powers are not known yet (or there is no workspace in scope):
 * an unknown answer is not a yes, so a gated destination stays out until the powers arrive.
 *
 * A destination with no row and no prefix asks for nothing and is offered to every seat. That is
 * the one place absence answers yes, and it is deliberate: the nav offers 196 destinations and 9 of
 * them resolve to a capability, so the other 187 are the personal study and settings screens whose
 * routes refuse a member session at the gate. Failing closed here would need a second table naming
 * all 187, and a new screen missing from that table would disappear from its own seats - a worse
 * failure than the one it prevents. A gated destination that nobody registers therefore still
 * appears, with its route as the backstop; the console panels above are the closed set, and they
 * fail closed.
 *
 * The one tightening that would fail closed without a second table is `held === null` itself:
 * unknown powers hide every destination, registered or not. It is deliberately unspent. It blanks
 * the nav on every cold load for every seat, which is a real cost paid against a hypothetical
 * gated destination that nobody registered - and the route guard already answers that case.
 */
export function destinationVisible(held: readonly string[] | null, href: string): boolean {
  const needed = capabilityForDestination(href)
  if (needed === null) return true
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
  // A panel with no row is not a yes. The console's tabs are a CLOSED set (`ADMIN_TABS`), and every
  // key it draws has a row here, so a key with no row is a tab someone added without saying who may
  // open it - and answering yes showed that panel to every seat, with its own route as the only
  // refusal. The destinations table below cannot answer this way: it is open-ended by design, and
  // the note on `destinationVisible` says why.
  if (needed === undefined) return false
  return held !== null && needed.every((id) => held.includes(id))
}

const CAPABILITY_ID_SET: ReadonlySet<string> = new Set(CAPABILITIES.map((c) => c.id))

/**
 * Capabilities no role holds (rule 11), granted only by an explicit allowlist row.
 *
 * A moderation decision can hide or remove someone else's work, so it must never arrive with a
 * role: a new workspace member, or a role edit, would otherwise hand it out silently. These
 * capabilities therefore default to nobody, and the only way to hold one is a row in its allowlist
 * (for moderation, `marketplace_moderators`). These are not in any built-in role. `ai:invoke` and
 * webhook capabilities are ordinary role capabilities, but an API key still needs its explicit
 * matching scope because key scopes are intersected with the holder's seat.
 */
export const ALLOWLIST_ONLY_CAPABILITIES = [
  'marketplace.moderate',
  // Install-scoped powers. `admin` is every id except the two danger ones, so declaring these as
  // ordinary capabilities would hand a workspace admin the install's database backup, its model
  // provider spend and its push keys. They are allowlist-only with no allowlist table, which is the
  // shape that means "the owner, and nobody else": no role holds them, and a key's scopes translate
  // through `SCOPE_CAPABILITIES`, which names none of them.
  'backup.read',
  'backup.restore',
  'calendar.feeds',
  'embeddings.manage',
  'insights.read',
  'leagues.remote',
  'online.manage',
  'push.manage',
  'settings.read',
  'settings.write',
  'social.leaderboard',
] as const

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
    'channel.moderate',
    'reading.read',
    'capture.read',
    'capture.rules',
    'capture.organize',
    'vault.read',
    // A reader who may open a book may write its text layer, its outline and its annotations. The
    // id was declared and assigned to no role, which is a broken catalog rather than a boundary: a
    // capability nobody holds is a capability that does not exist. It sits with the role that
    // writes content, and not with `commenter` or `viewer`, which read.
    'reading.write',
    // `ai:invoke` is here because the AI routes always asked for `content.edit` first, and
    // `POST /api/ai/ask` admits a member session (`allowMember: true`): an editor asking about
    // pages they can open is the behaviour `tests/ai-ask-deny.test.ts` pins. Declaring the
    // capability and not granting it to the role that could already reach the route would take AI
    // away from every member while leaving it with `page:write` keys, which carry `content.edit`
    // and nothing else. The grant keeps member sessions where they were; a key still needs
    // `ai:invoke` in its own scopes, because key scopes are intersected with the seat.
    'ai:invoke',
    // `row.read` is granted to the same three roles that hold `content.read`, for the reason
    // `reading.read` is: it mirrors the family's read capability rather than deciding who should be
    // able to read a table. The databases routes admit a member session and decide by the member's
    // seat in the named workspace (`databaseScope` in handlers/databases/route.ts, #7567), so this
    // grant is the reach itself: without it a member who may open a shared database is refused at
    // the capability check the seat check was meant to reach. `row.write` is deliberately NOT here:
    // writing a table stays with the roles that may change the workspace's content, and a member
    // who may only read is refused at the same check.
    'row.read',
    // `tutor.practice` is here for the same reason, and it is the one grant of the study-surface
    // slice that changes a role (#6794). `handlers/tutor/voice-session/route.ts` asks for it on both
    // GET and POST, and both touch only the caller's own rows: the GET lists
    // `listTutorPracticeSessions(principal.actorId, ...)` and the POST writes a practice turn keyed
    // on the same actor. A capability that guards only the caller's own records is a capability
    // about a surface, not about the install, so the seat that writes content is the narrowest one
    // that makes the route real. `commenter` and `viewer` stay off it because the POST writes.
    //
    // Without this grant the route's `allowMember: true` would have been a no-op: a member would
    // pass the member arm and be refused 403 `capability_missing` on the next line, which reads as
    // done and is not. That is the databases lesson (#7567), and it is why the option and the grant
    // ship together.
    'tutor.practice',
    // `study.state` is here because the study spine serves a member seat (#6794): a workspace where a
    // member opens Review and is refused by the API is not a workspace. Until this grant, `POST
    // /api/review` and its undo were owner-only for two reasons at once - `requirePrincipal` refuses
    // a member session without `allowMember`, and the capability that gate names is held by admin and
    // the owner only. Adding the option alone would have been a no-op: the member passes the member
    // arm and is refused `capability_missing` on the very next line, which reads as done and is not.
    // The option and this grant ship together, the way `tutor.practice` did.
    //
    // What the grant admits on its own is nothing, which is why it is not wider than the change that
    // carries it. The member arm is the door, and the routes that name `study.state` and already set
    // `allowMember` - `/api/chunks`, `/api/resurface`, its notes list - ask for it through
    // `requireKeyHolds`, which bounds a key rather than a seat, so a member is admitted there by the
    // arm and not by this id. Every other route in the family refuses a member at `requirePrincipal`
    // before the capability is read. The reach is the routes that ship with this grant.
    'study.state',
  ),
  commenter: caps('content.read', 'content.comment', 'reading.read', 'vault.read', 'row.read'),
  // `reading.read` is granted to the same three roles that hold `content.read`, and only to those:
  // it mirrors the family's read capability rather than deciding who should be able to read a
  // book. The reader family admits a member session and decides by the member's seat in the
  // source's workspace (`sourceFor` in handlers/reading/guard.ts), so this grant is the reach
  // itself: without it a member who may open a shared book cannot annotate it.
  //
  // `vault.write` and `session.manage` are not here, and not on `commenter` or `editor` either:
  //   - `vault.write` says a reader may add to and change the workspace's secret vault. A reader
  //     who may not edit the workspace's content may not write its secrets, and the capability was
  //     the only thing standing between a viewer and the vault on any handler that asks for it by
  //     name. `vault.read` stays: reading a vault the workspace shares is the same reach as reading
  //     its content.
  //   - `session.manage` gates focus-session records (handlers/sessions/route.ts:31, :113, :156,
  //     handlers/sessions/[id]/route.ts:32, :46, handlers/sessions/custom/route.ts:32), and its
  //     label says so. Those handlers read and delete every record in the workspace with no actor
  //     or owner predicate (packages/db/src/repos/sessions.ts:92-100, :199-207, :226-232), so the
  //     capability can only be held safely by a role allowed to touch everyone's records. It sits
  //     with admin and the owner until those routes can say whose record they are; the follow-up is
  //     the missing column, not a wider grant.
  viewer: caps('content.read', 'reading.read', 'vault.read', 'row.read'),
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
